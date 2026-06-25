import base64
import hashlib
import json
import logging
import secrets
from io import BytesIO

import numpy as np
from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core import signing
from django.core.files.base import ContentFile
from django.core.mail import send_mail
from django.utils import timezone

from .models import AuditLog, AuthChallenge, FaceEmbedding, FaceSample

logger = logging.getLogger(__name__)


def client_ip(request):
    forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if forwarded_for:
        return forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')


def write_audit(request, event, user=None, role='', details=None):
    AuditLog.objects.create(
        user=user if getattr(user, 'is_authenticated', False) or user else None,
        event=event,
        role=role or getattr(user, 'role', ''),
        ip_address=client_ip(request),
        user_agent=request.META.get('HTTP_USER_AGENT', ''),
        details=details or {},
    )


def decode_and_compress_face(image_base64, quality=72, max_size=(720, 720)):
    if ',' in image_base64:
        image_base64 = image_base64.split(',', 1)[1]
    decoded = base64.b64decode(image_base64)
    try:
        from PIL import Image
    except ModuleNotFoundError:
        return decoded
    image = Image.open(BytesIO(decoded)).convert('RGB')
    image.thumbnail(max_size)
    buffer = BytesIO()
    image.save(buffer, format='JPEG', quality=quality, optimize=True)
    return buffer.getvalue()


def save_face_samples(user, images):
    images = [image for image in images if image]
    sample_record, _created = FaceSample.objects.get_or_create(user=user)
    for index, image in enumerate(images[:5], start=1):
        data = decode_and_compress_face(image)
        filename = f'{user.uuid}_sample_{index}.jpg'
        getattr(sample_record, f'face_sample_{index}').save(filename, ContentFile(data), save=False)
    sample_record.sample_count = min(len(images), 5)
    sample_record.save()
    logger.info('Face samples uploaded', extra={'user_id': user.id, 'count': sample_record.sample_count})
    return sample_record


def try_generate_face_embedding(user, images, liveness_metadata=None):
    if not images:
        return {'generated': False, 'message': 'No face samples submitted.'}
    try:
        FaceService().enroll(user, images, liveness_metadata or {})
        return {'generated': True, 'message': 'Face embedding generated.'}
    except Exception as exc:
        logger.warning('Face embedding generation skipped', extra={'user_id': user.id, 'reason': str(exc)})
        return {'generated': False, 'message': str(exc)}


def generate_otp():
    return f'{secrets.randbelow(1000000):06d}'


def create_otp_challenge(user, purpose=AuthChallenge.ChallengeType.LOGIN_OTP, metadata=None):
    otp = generate_otp()
    challenge = AuthChallenge.objects.create(
        user=user,
        challenge_type=purpose,
        hashed_otp=make_password(otp),
        expires_at=AuthChallenge.otp_expiry(),
        metadata=metadata or {},
    )
    send_mail(
        subject='MediLegal Secure verification code',
        message=f'Your MediLegal Secure OTP is {otp}. It expires in 5 minutes.',
        from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'no-reply@medilegalsecure.gov'),
        recipient_list=[user.email],
        fail_silently=True,
    )
    return challenge


def verify_otp(challenge, otp):
    if challenge.is_consumed or challenge.is_expired:
        return False, 'OTP has expired. Please request a new code.'
    if challenge.attempts >= challenge.max_attempts:
        return False, 'Maximum OTP attempts exceeded.'

    challenge.attempts += 1
    challenge.save(update_fields=['attempts'])

    if not check_password(str(otp), challenge.hashed_otp):
        return False, 'Invalid verification code.'

    challenge.consume()
    return True, ''


def _fernet():
    from cryptography.fernet import Fernet

    digest = hashlib.sha256(settings.SECRET_KEY.encode('utf-8')).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def encrypt_embedding(values):
    payload = json.dumps([float(value) for value in values]).encode('utf-8')
    try:
        return 'fernet:' + _fernet().encrypt(payload).decode('utf-8')
    except ModuleNotFoundError:
        return 'signed:' + signing.dumps(payload.decode('utf-8'))


def decrypt_embedding(value):
    if value.startswith('signed:'):
        return np.array(json.loads(signing.loads(value.removeprefix('signed:'))), dtype=np.float64)
    payload = _fernet().decrypt(value.removeprefix('fernet:').encode('utf-8'))
    return np.array(json.loads(payload.decode('utf-8')), dtype=np.float64)


class FaceVerificationUnavailable(Exception):
    pass


class FaceService:
    def __init__(self):
        try:
            import cv2  # noqa: F401
            import face_recognition  # noqa: F401
            import mediapipe as mp  # noqa: F401
        except Exception as exc:
            self.available = False
            self.import_error = exc
        else:
            self.available = True
            self.import_error = None

    def _decode_image(self, image_base64):
        try:
            import cv2
            from PIL import Image
        except Exception as exc:
            raise FaceVerificationUnavailable(str(exc)) from exc

        if ',' in image_base64:
            image_base64 = image_base64.split(',', 1)[1]
        image_bytes = base64.b64decode(image_base64)
        image = Image.open(BytesIO(image_bytes)).convert('RGB')
        rgb = np.array(image)
        return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), rgb

    def _decode_rgb_image(self, image_base64):
        try:
            from PIL import Image
        except Exception as exc:
            raise FaceVerificationUnavailable(str(exc)) from exc

        if ',' in image_base64:
            image_base64 = image_base64.split(',', 1)[1]
        image_bytes = base64.b64decode(image_base64)
        image = Image.open(BytesIO(image_bytes)).convert('RGB')
        return np.array(image)

    def fallback_embedding_from_rgb(self, rgb):
        from PIL import Image

        image = Image.fromarray(rgb).convert('L').resize((32, 32))
        values = np.asarray(image, dtype=np.float64).flatten()
        std = float(values.std())
        if std == 0:
            raise ValueError('Capture must contain a clear face image.')
        return (values - float(values.mean())) / std

    def fallback_embedding_from_image(self, image_base64):
        return self.fallback_embedding_from_rgb(self._decode_rgb_image(image_base64))

    def fallback_embedding_from_file(self, file_field):
        try:
            from PIL import Image
        except Exception as exc:
            raise FaceVerificationUnavailable(str(exc)) from exc

        file_field.open('rb')
        try:
            image = Image.open(BytesIO(file_field.read())).convert('RGB')
        finally:
            file_field.close()
        return self.fallback_embedding_from_rgb(np.array(image))

    def _embedding_from_rgb(self, rgb):
        if not self.available:
            raise FaceVerificationUnavailable('Face recognition dependencies are not installed.')
        import face_recognition

        encodings = face_recognition.face_encodings(rgb)
        if len(encodings) != 1:
            raise ValueError('Capture must contain exactly one clear face.')
        return encodings[0]

    def embedding_from_image(self, image_base64):
        if not self.available:
            return self.fallback_embedding_from_image(image_base64)
        _bgr, rgb = self._decode_image(image_base64)
        return self._embedding_from_rgb(rgb)

    def embedding_from_file(self, file_field):
        if not self.available:
            return self.fallback_embedding_from_file(file_field)
        try:
            from PIL import Image
        except Exception as exc:
            raise FaceVerificationUnavailable(str(exc)) from exc

        file_field.open('rb')
        try:
            image = Image.open(BytesIO(file_field.read())).convert('RGB')
        finally:
            file_field.close()
        return self._embedding_from_rgb(np.array(image))

    def liveness_check(self, image_base64, metadata=None):
        metadata = metadata or {}
        if not self.available:
            blink_detected = bool(metadata.get('blink_detected'))
            head_movement_detected = bool(metadata.get('head_movement_detected'))
            if not blink_detected or not head_movement_detected:
                return False, 'Blink and head movement liveness checks are required.'
            return True, ''

        if not self.available:
            raise FaceVerificationUnavailable('Face liveness dependencies are not installed.')
        import mediapipe as mp

        _bgr, rgb = self._decode_image(image_base64)
        face_mesh = mp.solutions.face_mesh.FaceMesh(static_image_mode=True, refine_landmarks=True, max_num_faces=1)
        results = face_mesh.process(rgb)
        if not results.multi_face_landmarks:
            return False, 'No live face landmarks detected.'

        blink_detected = bool(metadata.get('blink_detected'))
        head_movement_detected = bool(metadata.get('head_movement_detected'))
        if not blink_detected or not head_movement_detected:
            return False, 'Blink and head movement liveness checks are required.'
        return True, ''

    def enroll(self, user, images, liveness_metadata=None):
        images = [image for image in images if image]
        if len(images) < 1:
            raise ValueError('Capture one clear front-facing face sample.')
        embeddings = [self.embedding_from_image(image) for image in images[:5]]
        averaged = np.mean(np.vstack(embeddings), axis=0)
        FaceEmbedding.objects.update_or_create(
            user=user,
            defaults={
                'encrypted_embedding': encrypt_embedding(averaged),
                'sample_count': len(embeddings),
                'liveness_baseline': liveness_metadata or {},
            },
        )
        return True

    def enroll_from_saved_samples(self, user):
        if not hasattr(user, 'face_samples'):
            raise ValueError('Face enrollment is required before login.')

        sample_record = user.face_samples
        files = [
            getattr(sample_record, f'face_sample_{index}')
            for index in range(1, 6)
            if getattr(sample_record, f'face_sample_{index}')
        ]
        if not files:
            raise ValueError('Face enrollment is required before login.')

        embeddings = [self.embedding_from_file(file_field) for file_field in files]
        averaged = np.mean(np.vstack(embeddings), axis=0)
        FaceEmbedding.objects.update_or_create(
            user=user,
            defaults={
                'encrypted_embedding': encrypt_embedding(averaged),
                'sample_count': len(embeddings),
                'liveness_baseline': {},
            },
        )
        logger.info('Face embedding regenerated from saved samples', extra={'user_id': user.id, 'sample_count': len(embeddings)})

    def verify(self, user, image, liveness_metadata=None, threshold=0.48):
        if not hasattr(user, 'face_embedding'):
            try:
                self.enroll_from_saved_samples(user)
            except Exception as exc:
                logger.warning('Face verification failed: missing usable enrollment', extra={'user_id': user.id, 'reason': str(exc)})
                return False, 'Face enrollment is required before login.'
        live, message = self.liveness_check(image, liveness_metadata)
        if not live:
            return False, message

        stored_embedding = FaceEmbedding.objects.get(user=user)
        stored = decrypt_embedding(stored_embedding.encrypted_embedding)
        candidate = self.embedding_from_image(image)
        effective_threshold = threshold if stored.shape[0] == 128 else 42.0
        distance = float(np.linalg.norm(stored - candidate))
        logger.info('Face match score calculated', extra={
            'user_id': user.id,
            'distance': distance,
            'threshold': effective_threshold,
            'engine': 'face_recognition' if stored.shape[0] == 128 else 'fallback_image_fingerprint',
        })
        if distance > effective_threshold:
            return False, 'Face verification failed.'
        return True, {'distance': distance, 'threshold': effective_threshold}
