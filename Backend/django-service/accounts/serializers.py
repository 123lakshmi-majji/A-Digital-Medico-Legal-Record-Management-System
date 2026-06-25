from django.contrib.auth import authenticate
from django.db import IntegrityError, transaction
import logging
import json
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import AdminProfile, AuthChallenge, DoctorProfile, IdentityProfile, LegalAuthorityProfile, PatientProfile, User
from .services import FaceService, create_otp_challenge, save_face_samples, try_generate_face_embedding, verify_otp

logger = logging.getLogger(__name__)

ROLE_ALIASES = {
    'admin': User.Role.ADMIN,
    'doctor': User.Role.DOCTOR,
    'lab_specialist': User.Role.LAB_SPECIALIST,
    'lab-specialist': User.Role.LAB_SPECIALIST,
    'lab specialist': User.Role.LAB_SPECIALIST,
    'patient': User.Role.PATIENT,
    'legal': User.Role.LEGAL_AUTHORITY,
    'legal-authority': User.Role.LEGAL_AUTHORITY,
    'legal_authority': User.Role.LEGAL_AUTHORITY,
    'forensic': User.Role.FORENSIC,
    'court': User.Role.COURT,
}

LEGAL_PROFILE_ROLES = (User.Role.LEGAL_AUTHORITY, User.Role.FORENSIC, User.Role.COURT)

def normalize_role(role):
    normalized = str(role or '').strip().lower().replace('-', '_').replace(' ', '_')
    try:
        return ROLE_ALIASES[normalized]
    except KeyError as exc:
        raise serializers.ValidationError('Invalid role.') from exc

def token_payload(user):
    refresh = RefreshToken.for_user(user)
    logger.info('JWT generated', extra={'user_id': user.id, 'email': user.email, 'role': user.role})
    return {
        'accessToken': str(refresh.access_token),
        'refreshToken': str(refresh),
        'user': UserSerializer(user).data,
    }

def activate_enrolled_pending_user(user):
    if user.status != User.Status.PENDING_APPROVAL:
        return
    if user.role not in (User.Role.ADMIN, User.Role.DOCTOR, *LEGAL_PROFILE_ROLES):
        return
    if not hasattr(user, 'face_samples'):
        return

    FaceService().enroll_from_saved_samples(user)
    user.status = User.Status.ACTIVE
    user.save(update_fields=['status'])
    if user.role == User.Role.ADMIN and hasattr(user, 'admin_profile'):
        AdminProfile.objects.filter(user=user).update(face_verified=True)
    elif user.role == User.Role.DOCTOR and hasattr(user, 'doctor_profile'):
        DoctorProfile.objects.filter(user=user).update(face_verified=True, account_approved=True)
    elif user.role in LEGAL_PROFILE_ROLES and hasattr(user, 'legal_authority_profile'):
        LegalAuthorityProfile.objects.filter(user=user).update(face_verified=True, account_approved=True)
    logger.info('Pending enrolled account activated after face embedding recovery', extra={
        'user_id': user.id,
        'email': user.email,
        'role': user.role,
    })

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'uuid', 'full_name', 'email', 'phone_number', 'role', 'status', 'email_verified')

class DynamicRegistrationSerializer(serializers.Serializer):
    role = serializers.CharField()
    full_name = serializers.CharField(max_length=160)
    email = serializers.EmailField()
    phone_number = serializers.CharField(max_length=20)
    password = serializers.CharField(write_only=True, min_length=8)
    patient_id = serializers.CharField(required=False, allow_blank=True)
    date_of_birth = serializers.DateField(required=False)
    gender = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    medical_registration_number = serializers.CharField(required=False, allow_blank=True)
    specialization = serializers.CharField(required=False, allow_blank=True)
    hospital_name = serializers.CharField(required=False, allow_blank=True)
    department = serializers.CharField(required=False, allow_blank=True)
    authority_id = serializers.CharField(required=False, allow_blank=True)
    authority_identification_number = serializers.CharField(required=False, allow_blank=True)
    designation = serializers.CharField(required=False, allow_blank=True)
    office_address = serializers.CharField(required=False, allow_blank=True)
    employee_id = serializers.CharField(required=False, allow_blank=True)
    qualification = serializers.CharField(required=False, allow_blank=True)
    identity_card = serializers.FileField(required=False)
    authorization_document = serializers.FileField(required=False)
    employee_identity_card = serializers.FileField(required=False)
    face_images = serializers.ListField(child=serializers.CharField(), required=False, allow_empty=True)
    face_images_json = serializers.CharField(required=False, allow_blank=True, write_only=True)
    liveness_metadata = serializers.JSONField(required=False)

    role_required_fields = {
        User.Role.PATIENT: ('patient_id', 'date_of_birth', 'gender', 'address'),
        User.Role.DOCTOR: ('medical_registration_number', 'specialization', 'hospital_name', 'department'),
        User.Role.LAB_SPECIALIST: ('employee_id', 'department', 'qualification'),
        User.Role.LEGAL_AUTHORITY: ('authority_id', 'department', 'designation', 'office_address'),
        User.Role.FORENSIC: ('authority_id', 'department', 'designation', 'office_address'),
        User.Role.COURT: ('authority_id', 'department', 'designation', 'office_address'),
        User.Role.ADMIN: ('employee_id', 'designation', 'department'),
    }

    def fail(self, field, message):
        raise serializers.ValidationError({'success': False, 'field': field, 'message': message})

    def validate(self, attrs):
        attrs['role'] = normalize_role(attrs['role'])
        if attrs.get('authority_identification_number') and not attrs.get('authority_id'):
            attrs['authority_id'] = attrs['authority_identification_number']
        if attrs.get('face_images_json') and not attrs.get('face_images'):
            try:
                attrs['face_images'] = json.loads(attrs.pop('face_images_json') or '[]')
            except json.JSONDecodeError:
                self.fail('face_images', 'Face samples payload is invalid.')
        if isinstance(attrs.get('liveness_metadata'), str):
            try:
                attrs['liveness_metadata'] = json.loads(attrs['liveness_metadata'] or '{}')
            except json.JSONDecodeError:
                self.fail('liveness_metadata', 'Liveness metadata payload is invalid.')

        role = attrs['role']
        required_fields = self.role_required_fields.get(role, ())
        for field in required_fields:
            if not attrs.get(field):
                self.fail(field, f'{field.replace("_", " ").title()} is required.')

        if User.objects.filter(email__iexact=attrs['email']).exists():
            self.fail('email', 'Email already registered.')
        if role == User.Role.PATIENT and PatientProfile.objects.filter(patient_id=attrs['patient_id']).exists():
            self.fail('patient_id', 'Patient ID already exists.')
        if role == User.Role.DOCTOR and DoctorProfile.objects.filter(medical_registration_number=attrs['medical_registration_number']).exists():
            self.fail('medical_registration_number', 'Medical Registration Number already exists.')
        if role in LEGAL_PROFILE_ROLES and LegalAuthorityProfile.objects.filter(authority_id=attrs['authority_id']).exists():
            self.fail('authority_id', 'Authority Identification Number already exists.')
        if role == User.Role.ADMIN and AdminProfile.objects.filter(employee_id=attrs['employee_id']).exists():
            self.fail('employee_id', 'Employee ID already exists.')

        face_images = attrs.get('face_images') or []
        if role in (User.Role.DOCTOR, *LEGAL_PROFILE_ROLES, User.Role.ADMIN) and len(face_images) < 1:
            self.fail('face_images', 'At least one face sample is required for this role.')
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        role = validated_data.pop('role')
        password = validated_data.pop('password')
        face_images = validated_data.pop('face_images', [])
        validated_data.pop('face_images_json', None)
        liveness_metadata = validated_data.pop('liveness_metadata', {})
        full_name = validated_data.pop('full_name')
        email = validated_data.pop('email')
        phone_number = validated_data.pop('phone_number')
        status = User.Status.ACTIVE if role in (User.Role.PATIENT, User.Role.LAB_SPECIALIST) else User.Status.PENDING_APPROVAL

        logger.info('Database Save Started', extra={'role': role, 'email': email})
        try:
            user = User.objects.create_user(
                email=email,
                password=password,
                role=role,
                status=status,
                full_name=full_name,
                first_name=full_name.split(' ', 1)[0],
                last_name=full_name.split(' ', 1)[1] if ' ' in full_name else '',
                phone_number=phone_number,
            )

            if role == User.Role.PATIENT:
                PatientProfile.objects.create(
                    user=user,
                    patient_id=validated_data.pop('patient_id'),
                    date_of_birth=validated_data.pop('date_of_birth'),
                    gender=validated_data.pop('gender'),
                    address=validated_data.pop('address'),
                )
            elif role == User.Role.DOCTOR:
                DoctorProfile.objects.create(
                    user=user,
                    medical_registration_number=validated_data.pop('medical_registration_number'),
                    specialization=validated_data.pop('specialization'),
                    hospital_name=validated_data.pop('hospital_name'),
                    department=validated_data.pop('department'),
                )
            elif role == User.Role.LAB_SPECIALIST:
                IdentityProfile.objects.create(
                    user=user,
                    employee_id=validated_data.pop('employee_id'),
                    department=validated_data.pop('department'),
                    designation=validated_data.pop('qualification', ''),
                )
            elif role in LEGAL_PROFILE_ROLES:
                LegalAuthorityProfile.objects.create(
                    user=user,
                    authority_id=validated_data.pop('authority_id'),
                    department=validated_data.pop('department'),
                    designation=validated_data.pop('designation'),
                    office_address=validated_data.pop('office_address'),
                    identity_card=validated_data.pop('identity_card', None),
                    authorization_document=validated_data.pop('authorization_document', None),
                )
            elif role == User.Role.ADMIN:
                AdminProfile.objects.create(
                    user=user,
                    employee_id=validated_data.pop('employee_id'),
                    designation=validated_data.pop('designation'),
                    department=validated_data.pop('department'),
                    employee_identity_card=validated_data.pop('employee_identity_card', None),
                )
        except IntegrityError as exc:
            logger.exception('Database constraint violation')
            message = str(exc).lower()
            if 'email' in message:
                self.fail('email', 'Email already registered.')
            if 'employee' in message:
                self.fail('employee_id', 'Employee ID already exists.')
            raise serializers.ValidationError({'success': False, 'field': 'non_field_errors', 'message': 'Database constraint violation.'}) from exc

        logger.info('Database Save Successful', extra={'user_id': user.id, 'role': role, 'email': email})

        try:
            if face_images:
                save_face_samples(user, face_images)
                embedding_result = try_generate_face_embedding(user, face_images, liveness_metadata)
                generated = bool(embedding_result.get('generated'))
                if role == User.Role.DOCTOR:
                    DoctorProfile.objects.filter(user=user).update(face_verified=generated)
                elif role in LEGAL_PROFILE_ROLES:
                    LegalAuthorityProfile.objects.filter(user=user).update(face_verified=generated)
                elif role == User.Role.ADMIN:
                    AdminProfile.objects.filter(user=user).update(face_verified=generated)
                if generated and role in (User.Role.DOCTOR, *LEGAL_PROFILE_ROLES, User.Role.ADMIN):
                    user.status = User.Status.ACTIVE
                    user.save(update_fields=['status'])
                logger.info('Face Verification Passed', extra={'user_id': user.id, 'sample_count': len(face_images)})
            else:
                embedding_result = {'generated': False, 'message': 'Face enrollment skipped.'}
        except Exception as exc:
            logger.exception('Face image upload failed', extra={'user_id': user.id})
            raise serializers.ValidationError({'success': False, 'field': 'face_images', 'message': 'Face image upload failed.'}) from exc

        user.registration_result = embedding_result
        return user

class RegistrationSerializer(serializers.Serializer):
    role = serializers.CharField()
    full_name = serializers.CharField(max_length=160)
    email = serializers.EmailField()
    phone_number = serializers.CharField(max_length=20)
    password = serializers.CharField(write_only=True, min_length=6)
    date_of_birth = serializers.DateField(required=False)
    gender = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    patient_id = serializers.CharField(required=False, allow_blank=True)
    employee_id = serializers.CharField(required=False, allow_blank=True)
    medical_registration_number = serializers.CharField(required=False, allow_blank=True)
    authority_identification_number = serializers.CharField(required=False, allow_blank=True)
    specialization = serializers.CharField(required=False, allow_blank=True)
    hospital_name = serializers.CharField(required=False, allow_blank=True)
    department = serializers.CharField(required=False, allow_blank=True)
    designation = serializers.CharField(required=False, allow_blank=True)
    office_address = serializers.CharField(required=False, allow_blank=True)
    qualification = serializers.CharField(required=False, allow_blank=True)
    face_images = serializers.ListField(child=serializers.CharField(), required=False, allow_empty=True)
    face_images_json = serializers.CharField(required=False, allow_blank=True, write_only=True)
    liveness_metadata = serializers.JSONField(required=False)
    identity_card = serializers.FileField(required=False)
    authorization_document = serializers.FileField(required=False)
    employee_identity_card = serializers.FileField(required=False)

    def validate(self, attrs):
        role = normalize_role(attrs['role'])
        attrs['role'] = role
        if attrs.get('face_images_json') and not attrs.get('face_images'):
            import json
            attrs['face_images'] = json.loads(attrs.pop('face_images_json'))
        required_by_role = {
            User.Role.PATIENT: ['date_of_birth', 'gender', 'address', 'patient_id'],
            User.Role.DOCTOR: ['medical_registration_number', 'specialization', 'hospital_name', 'department'],
            User.Role.LEGAL_AUTHORITY: ['authority_identification_number', 'department', 'designation', 'office_address'],
            User.Role.ADMIN: ['employee_id', 'department', 'designation'],
        }
        for field in required_by_role[role]:
            if not attrs.get(field):
                raise serializers.ValidationError({field: 'This field is required for this role.'})
        if User.objects.filter(email__iexact=attrs['email']).exists():
            raise serializers.ValidationError({'email': 'An account already exists for this email.'})
        return attrs

    def create(self, validated_data):
        role = validated_data.pop('role')
        password = validated_data.pop('password')
        face_images = validated_data.pop('face_images', [])
        liveness_metadata = validated_data.pop('liveness_metadata', {})
        full_name = validated_data.pop('full_name')
        parts = full_name.strip().split(' ', 1)

        status = User.Status.PENDING_VERIFICATION if role == User.Role.PATIENT else User.Status.PENDING_APPROVAL
        if role == User.Role.ADMIN:
            request = self.context.get('request')
            if not request.user.is_authenticated or not request.user.is_superuser:
                raise serializers.ValidationError('Only a Super Admin can create administrator accounts.')

        user = User.objects.create_user(
            email=validated_data.pop('email'),
            password=password,
            role=role,
            status=status,
            first_name=parts[0],
            last_name=parts[1] if len(parts) > 1 else '',
            phone_number=validated_data.pop('phone_number'),
            is_active=True,
        )
        IdentityProfile.objects.create(user=user, **validated_data)

        if face_images:
            FaceService().enroll(user, face_images, liveness_metadata)

        return user

class LoginStartSerializer(serializers.Serializer):
    role = serializers.CharField()
    method = serializers.ChoiceField(choices=('password', 'otp', 'face'), required=False)
    email = serializers.EmailField()
    password = serializers.CharField(required=False, allow_blank=True)
    authority_id = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        attrs['role'] = normalize_role(attrs['role'])
        role = attrs['role']
        method = attrs.get('method') or 'password'
        attrs['method'] = method
        if method == 'password' and not attrs.get('password'):
            raise serializers.ValidationError({'password': 'Password is required.'})
        if role in LEGAL_PROFILE_ROLES and not attrs.get('authority_id'):
            raise serializers.ValidationError({'authority_id': 'Authority Identification Number is required.'})
        return attrs

    def execute(self):
        role = self.validated_data['role']
        method = self.validated_data['method']
        email = self.validated_data['email']
        raw_password = self.validated_data.get('password')

        # 1. Find user by email and role
        try:
            user = User.objects.get(email__iexact=email, role=role)
        except User.DoesNotExist:
            logger.warning('Login failed: user not found or role mismatch',
                           extra={'email': email, 'role': role, 'method': method})
            raise serializers.ValidationError('Invalid credentials or role.')

        logger.info(f"Found user: {user.email}, role={user.role}, status={user.status}")

        # 2. Activate pending user if needed
        try:
            activate_enrolled_pending_user(user)
            user.refresh_from_db()
        except Exception as exc:
            logger.warning('Pending account activation skipped', extra={'user_id': user.id, 'reason': str(exc)})

        # 3. Check if user can login
        if not user.can_login():
            logger.warning('Login failed: inactive account', extra={'user_id': user.id, 'status': user.status})
            if user.status == User.Status.PENDING_APPROVAL:
                return {
                    'success': False,
                    'message': f'Account status is {user.get_status_display()}. Login is not permitted.',
                    'nextStep': 'pending_approval',
                    'status': user.status,
                }
            raise serializers.ValidationError(f'Account status is {user.get_status_display()}. Login is not permitted.')

        # 4. For legal roles, verify authority_id
        if role in LEGAL_PROFILE_ROLES:
            authority_id = self.validated_data.get('authority_id')
            if hasattr(user, 'legal_authority_profile') and user.legal_authority_profile.authority_id != authority_id:
                logger.warning('Login failed: authority id mismatch', extra={'user_id': user.id, 'email': email, 'role': role})
                raise serializers.ValidationError('Authority Identification Number does not match this account.')

        # 5. Handle face / OTP
        if method == 'face':
            if not hasattr(user, 'face_embedding') and not hasattr(user, 'face_samples'):
                logger.warning('Face login failed: missing enrollment', extra={'user_id': user.id, 'email': email, 'role': role})
                raise serializers.ValidationError('Face enrollment is required before login.')
            challenge = AuthChallenge.objects.create(
                user=user,
                challenge_type=AuthChallenge.ChallengeType.FACE_VERIFICATION,
                expires_at=AuthChallenge.otp_expiry(),
                metadata={'role': role, 'method': method},
            )
            return {'nextStep': 'face', 'sessionId': str(challenge.id)}

        if method == 'otp' and role == User.Role.PATIENT:
            challenge = create_otp_challenge(user, metadata={'role': role, 'method': method})
            return {'nextStep': 'otp', 'sessionId': str(challenge.id), 'message': 'OTP sent to registered email.'}

        # 6. Password login – manual hash check with debug logging
        from django.contrib.auth.hashers import check_password
        logger.info(f"Checking password for {email}. Raw password length: {len(raw_password)}")
        is_valid = check_password(raw_password, user.password)
        logger.info(f"Password check result: {is_valid}")

        if not is_valid:
            logger.warning('Login failed: password mismatch', extra={'email': email, 'role': role})
            # Fallback: try authenticate with username
            user = authenticate(username=email, password=raw_password)
            if user is not None and user.is_active:
                logger.info('Fallback authenticate succeeded')
                return {'nextStep': 'complete', **token_payload(user)}
            raise serializers.ValidationError('Invalid credentials or role.')

        logger.info('Password login successful', extra={'user_id': user.id, 'email': email, 'role': role})
        return {'nextStep': 'complete', **token_payload(user)}

class OtpVerifySerializer(serializers.Serializer):
    session_id = serializers.UUIDField()
    otp = serializers.CharField(min_length=6, max_length=6)

    def execute(self):
        try:
            challenge = AuthChallenge.objects.select_related('user').get(id=self.validated_data['session_id'])
        except AuthChallenge.DoesNotExist:
            raise serializers.ValidationError('Invalid or expired authentication session.')
        ok, message = verify_otp(challenge, self.validated_data['otp'])
        if not ok:
            raise serializers.ValidationError(message)
        user = challenge.user
        if user.role == User.Role.PATIENT:
            return {'nextStep': 'complete', **token_payload(user)}
        face = AuthChallenge.objects.create(
            user=user,
            challenge_type=AuthChallenge.ChallengeType.FACE_VERIFICATION,
            expires_at=AuthChallenge.otp_expiry(),
            metadata={'role': user.role, 'previous_session': str(challenge.id)},
        )
        return {'nextStep': 'face', 'sessionId': str(face.id)}

class FaceVerifySerializer(serializers.Serializer):
    session_id = serializers.UUIDField()
    face_image = serializers.CharField()
    liveness_metadata = serializers.JSONField(required=False)

    def execute(self):
        try:
            challenge = AuthChallenge.objects.select_related('user').get(id=self.validated_data['session_id'])
        except AuthChallenge.DoesNotExist:
            raise serializers.ValidationError('Invalid or expired authentication session.')
        if challenge.is_consumed or challenge.is_expired:
            raise serializers.ValidationError('Face verification session expired.')
        if challenge.challenge_type != AuthChallenge.ChallengeType.FACE_VERIFICATION:
            raise serializers.ValidationError('This session is not waiting for face verification.')
        ok, result = FaceService().verify(
            challenge.user,
            self.validated_data['face_image'],
            self.validated_data.get('liveness_metadata') or {},
        )
        if not ok:
            logger.warning('Face verification failed', extra={'user_id': challenge.user.id, 'session_id': str(challenge.id), 'reason': result})
            raise serializers.ValidationError(result)
        challenge.consume()
        logger.info('Face verification successful', extra={'user_id': challenge.user.id, 'session_id': str(challenge.id)})
        return {'nextStep': 'complete', **token_payload(challenge.user), 'faceMatch': result}

class EmailVerifySerializer(serializers.Serializer):
    session_id = serializers.UUIDField()
    otp = serializers.CharField(min_length=6, max_length=6)

    def execute(self):
        try:
            challenge = AuthChallenge.objects.select_related('user').get(
                id=self.validated_data['session_id'],
                challenge_type=AuthChallenge.ChallengeType.EMAIL_VERIFICATION,
            )
        except AuthChallenge.DoesNotExist:
            raise serializers.ValidationError('Invalid email verification session.')
        ok, message = verify_otp(challenge, self.validated_data['otp'])
        if not ok:
            raise serializers.ValidationError(message)
        user = challenge.user
        user.email_verified = True
        if user.role == User.Role.PATIENT:
            user.status = User.Status.ACTIVE
        user.save(update_fields=['email_verified', 'status'])
        return UserSerializer(user).data

class AccountStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=(User.Status.ACTIVE, User.Status.SUSPENDED, User.Status.REJECTED, User.Status.PENDING_APPROVAL))

    def update_user(self, user, approver):
        user.status = self.validated_data['status']
        if user.status == User.Status.ACTIVE:
            from django.utils import timezone
            user.approved_by = approver
            user.approved_at = timezone.now()
        user.save(update_fields=['status', 'approved_by', 'approved_at'])
        approved = user.status == User.Status.ACTIVE
        if hasattr(user, 'doctor_profile'):
            user.doctor_profile.account_approved = approved
            user.doctor_profile.save(update_fields=['account_approved'])
        if hasattr(user, 'legal_authority_profile'):
            user.legal_authority_profile.account_approved = approved
            user.legal_authority_profile.save(update_fields=['account_approved'])
        return user

class PendingApprovalSerializer(serializers.ModelSerializer):
    profile = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'uuid', 'full_name', 'email', 'phone_number', 'role', 'status', 'created_at', 'profile')

    def get_profile(self, user):
        if hasattr(user, 'doctor_profile'):
            profile = user.doctor_profile
            return {
                'medical_registration_number': profile.medical_registration_number,
                'specialization': profile.specialization,
                'hospital_name': profile.hospital_name,
                'department': profile.department,
                'face_verified': profile.face_verified,
                'account_approved': profile.account_approved,
            }
        if hasattr(user, 'legal_authority_profile'):
            profile = user.legal_authority_profile
            return {
                'authority_id': profile.authority_id,
                'department': profile.department,
                'designation': profile.designation,
                'office_address': profile.office_address,
                'face_verified': profile.face_verified,
                'account_approved': profile.account_approved,
            }
        if hasattr(user, 'admin_profile'):
            profile = user.admin_profile
            return {
                'employee_id': profile.employee_id,
                'designation': profile.designation,
                'department': profile.department,
                'face_verified': profile.face_verified,
            }
        return {}