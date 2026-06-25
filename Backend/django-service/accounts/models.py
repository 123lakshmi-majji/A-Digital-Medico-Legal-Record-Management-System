import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, email, password, **extra_fields):
        if not email:
            raise ValueError('Email address is required')
        email = self.normalize_email(email)
        user = self.model(email=email, username=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', False)
        extra_fields.setdefault('is_superuser', False)
        return self._create_user(email, password, **extra_fields)

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('role', User.Role.ADMIN)
        extra_fields.setdefault('status', User.Status.ACTIVE)
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self._create_user(email, password, **extra_fields)


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = 'admin', 'Admin'
        DOCTOR = 'doctor', 'Doctor'
        LAB_SPECIALIST = 'lab_specialist', 'Lab Specialist'
        PATIENT = 'patient', 'Patient'
        LEGAL_AUTHORITY = 'legal_authority', 'Legal Authority'
        FORENSIC = 'forensic', 'Forensic Specialist'
        COURT = 'court', 'Court / Judiciary'

    class Status(models.TextChoices):
        PENDING_VERIFICATION = 'pending_verification', 'Pending Verification'
        PENDING_APPROVAL = 'pending_approval', 'Pending Approval'
        ACTIVE = 'active', 'Active'
        SUSPENDED = 'suspended', 'Suspended'
        REJECTED = 'rejected', 'Rejected'

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False, db_index=True)
    full_name = models.CharField(max_length=160, db_index=True)
    email = models.EmailField(unique=True, db_index=True)
    role = models.CharField(max_length=32, choices=Role.choices)
    status = models.CharField(max_length=32, choices=Status.choices, default=Status.PENDING_VERIFICATION)
    phone_number = models.CharField(max_length=20, blank=True)
    email_verified = models.BooleanField(default=False)
    approved_by = models.ForeignKey('self', null=True, blank=True, on_delete=models.SET_NULL, related_name='approved_users')
    approved_at = models.DateTimeField(null=True, blank=True)
    failed_login_attempts = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True, null=True)
    updated_at = models.DateTimeField(auto_now=True, null=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    objects = UserManager()

    def can_login(self):
        return self.status == self.Status.ACTIVE and self.is_active

    @property
    def password_hash(self):
        return self.password


class IdentityProfile(models.Model):
    class Gender(models.TextChoices):
        FEMALE = 'female', 'Female'
        MALE = 'male', 'Male'
        OTHER = 'other', 'Other'
        PREFER_NOT_TO_SAY = 'prefer_not_to_say', 'Prefer Not To Say'
        NOT_SPECIFIED = 'not_specified', 'Not Specified'   # ✅ added

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='identity_profile')
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=24, choices=Gender.choices, blank=True, default=Gender.NOT_SPECIFIED)
    address = models.TextField(blank=True)
    patient_id = models.CharField(max_length=80, blank=True, db_index=True)
    employee_id = models.CharField(max_length=80, blank=True, db_index=True)
    medical_registration_number = models.CharField(max_length=120, blank=True, db_index=True)
    authority_identification_number = models.CharField(max_length=120, blank=True, db_index=True)
    specialization = models.CharField(max_length=120, blank=True)
    hospital_name = models.CharField(max_length=160, blank=True)
    department = models.CharField(max_length=120, blank=True)
    designation = models.CharField(max_length=120, blank=True)
    office_address = models.TextField(blank=True)
    identity_card = models.FileField(upload_to='identity_cards/', null=True, blank=True)
    authorization_document = models.FileField(upload_to='authorization_documents/', null=True, blank=True)
    employee_identity_card = models.FileField(upload_to='employee_identity_cards/', null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class PatientProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='patient_profile')
    patient_id = models.CharField(max_length=80, unique=True, db_index=True)
    # ✅ Allow null and blank for all fields
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(
        max_length=24,
        choices=IdentityProfile.Gender.choices,
        blank=True,
        default=IdentityProfile.Gender.NOT_SPECIFIED
    )
    address = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class DoctorProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='doctor_profile')
    medical_registration_number = models.CharField(max_length=120, unique=True, db_index=True)
    specialization = models.CharField(max_length=120)
    hospital_name = models.CharField(max_length=160)
    department = models.CharField(max_length=120, db_index=True)
    face_verified = models.BooleanField(default=False)
    account_approved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=['department', 'account_approved']),
        ]


class LegalAuthorityProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='legal_authority_profile')
    authority_id = models.CharField(max_length=120, unique=True, db_index=True)
    department = models.CharField(max_length=120, db_index=True)
    designation = models.CharField(max_length=120)
    office_address = models.TextField()
    identity_card = models.FileField(upload_to='identity_cards/', null=True, blank=True)
    authorization_document = models.FileField(upload_to='authorization_documents/', null=True, blank=True)
    face_verified = models.BooleanField(default=False)
    account_approved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=['department', 'account_approved']),
        ]


class AdminProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='admin_profile')
    employee_id = models.CharField(max_length=80, unique=True, db_index=True)
    designation = models.CharField(max_length=120)
    department = models.CharField(max_length=120, db_index=True)
    employee_identity_card = models.FileField(upload_to='employee_identity_cards/', null=True, blank=True)
    face_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=['department']),
        ]


class FaceSample(models.Model):
    class Angle(models.TextChoices):
        FRONT = 'front', 'Front'
        LEFT = 'left', 'Left'
        RIGHT = 'right', 'Right'
        UP = 'up', 'Up'
        DOWN = 'down', 'Down'

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='face_samples')
    face_sample_1 = models.FileField(upload_to='faces/', null=True, blank=True)
    face_sample_2 = models.FileField(upload_to='faces/', null=True, blank=True)
    face_sample_3 = models.FileField(upload_to='faces/', null=True, blank=True)
    face_sample_4 = models.FileField(upload_to='faces/', null=True, blank=True)
    face_sample_5 = models.FileField(upload_to='faces/', null=True, blank=True)
    sample_count = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class FaceEmbedding(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='face_embedding')
    encrypted_embedding = models.TextField()
    sample_count = models.PositiveSmallIntegerField(default=0)
    liveness_baseline = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class AuthChallenge(models.Model):
    class ChallengeType(models.TextChoices):
        EMAIL_VERIFICATION = 'email_verification', 'Email Verification'
        LOGIN_OTP = 'login_otp', 'Login OTP'
        FACE_VERIFICATION = 'face_verification', 'Face Verification'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='auth_challenges')
    challenge_type = models.CharField(max_length=32, choices=ChallengeType.choices)
    hashed_otp = models.CharField(max_length=128, blank=True)
    attempts = models.PositiveSmallIntegerField(default=0)
    max_attempts = models.PositiveSmallIntegerField(default=5)
    expires_at = models.DateTimeField()
    consumed_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @classmethod
    def otp_expiry(cls):
        return timezone.now() + timedelta(minutes=5)

    @property
    def is_expired(self):
        return timezone.now() >= self.expires_at

    @property
    def is_consumed(self):
        return self.consumed_at is not None

    def consume(self):
        self.consumed_at = timezone.now()
        self.save(update_fields=['consumed_at'])


class AuditLog(models.Model):
    class Event(models.TextChoices):
        LOGIN_ATTEMPT = 'login_attempt', 'Login Attempt'
        LOGIN_SUCCESS = 'login_success', 'Login Success'
        LOGIN_FAILURE = 'login_failure', 'Login Failure'
        OTP_SENT = 'otp_sent', 'OTP Sent'
        OTP_VERIFIED = 'otp_verified', 'OTP Verified'
        OTP_FAILED = 'otp_failed', 'OTP Failed'
        FACE_ENROLLED = 'face_enrolled', 'Face Enrolled'
        FACE_VERIFIED = 'face_verified', 'Face Verified'
        FACE_FAILED = 'face_failed', 'Face Failed'
        ACCOUNT_CHANGE = 'account_change', 'Account Change'
        ROLE_CHANGE = 'role_change', 'Role Change'

    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    event = models.CharField(max_length=40, choices=Event.choices)
    role = models.CharField(max_length=32, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    details = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']