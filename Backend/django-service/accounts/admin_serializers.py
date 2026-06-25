from rest_framework import serializers
from django.contrib.auth.hashers import make_password
from django.utils import timezone
import uuid
import logging
from django.db import transaction, IntegrityError
from .models import (
    User,
    AdminProfile,
    DoctorProfile,
    PatientProfile,
    LegalAuthorityProfile,
    IdentityProfile
)
from . import services

logger = logging.getLogger(__name__)

# =====================================================================
# AdminUserListSerializer
# =====================================================================
class AdminUserListSerializer(serializers.ModelSerializer):
    profile = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'email', 'full_name', 'phone_number', 'role', 'status', 'created_at', 'profile')

    def get_profile(self, user):
        if hasattr(user, 'patient_profile'):
            return {
                'patient_id': user.patient_profile.patient_id,
                'date_of_birth': user.patient_profile.date_of_birth,
                'gender': user.patient_profile.gender,
                'address': user.patient_profile.address,
            }
        # other roles...
        return {}

# =====================================================================
# AdminUserCreateSerializer – with full error visibility
# =====================================================================
class AdminUserCreateSerializer(serializers.Serializer):
    role = serializers.CharField()
    full_name = serializers.CharField(max_length=160)
    email = serializers.EmailField()
    phone_number = serializers.CharField(max_length=20)
    password = serializers.CharField(write_only=True, min_length=8)
    status = serializers.ChoiceField(choices=User.Status.choices, default=User.Status.ACTIVE)
    department = serializers.CharField(required=False, allow_blank=True)

    # Patient fields
    patient_id = serializers.CharField(required=False, allow_blank=True)
    date_of_birth = serializers.DateField(required=False, allow_null=True)
    gender = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)

    # Other role fields
    medical_registration_number = serializers.CharField(required=False, allow_blank=True)
    specialization = serializers.CharField(required=False, allow_blank=True)
    hospital_name = serializers.CharField(required=False, allow_blank=True)
    authority_id = serializers.CharField(required=False, allow_blank=True)
    designation = serializers.CharField(required=False, allow_blank=True)
    office_address = serializers.CharField(required=False, allow_blank=True)
    employee_id = serializers.CharField(required=False, allow_blank=True)
    qualification = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        role = attrs.get('role')
        attrs['role'] = services.normalize_role(role)

        if User.objects.filter(email__iexact=attrs['email']).exists():
            raise serializers.ValidationError({'email': 'Email already registered.'})

        # Auto‑generate patient_id if missing
        if attrs['role'] == User.Role.PATIENT and not attrs.get('patient_id'):
            attrs['patient_id'] = f'PAT-{uuid.uuid4().hex[:8].upper()}'

        # Normalize empty gender to 'prefer_not_to_say'
        if attrs.get('gender') == '':
            attrs['gender'] = 'prefer_not_to_say'

        # Convert empty date to None
        if attrs.get('date_of_birth') == '':
            attrs['date_of_birth'] = None

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        try:
            password = validated_data.pop('password')
            role = validated_data.pop('role')
            status = validated_data.pop('status', User.Status.ACTIVE)
            department = validated_data.pop('department', '')

            full_name = validated_data['full_name']
            first_name, *rest = full_name.split(' ', 1)
            last_name = rest[0] if rest else ''

            # 1. Create user
            user = User.objects.create_user(
                email=validated_data['email'],
                password=password,
                role=role,
                status=status,
                full_name=full_name,
                phone_number=validated_data['phone_number'],
                first_name=first_name,
                last_name=last_name,
            )

            # 2. Create profile (only for PATIENT now, but handle others too)
            if role == User.Role.PATIENT:
                # Ensure every field has a value
                patient_id = validated_data.get('patient_id') or f'PAT-{uuid.uuid4().hex[:8].upper()}'
                date_of_birth = validated_data.get('date_of_birth') or timezone.now().date()
                gender = validated_data.get('gender', 'prefer_not_to_say') or 'prefer_not_to_say'
                address = validated_data.get('address', '')

                PatientProfile.objects.create(
                    user=user,
                    patient_id=patient_id,
                    date_of_birth=date_of_birth,
                    gender=gender,
                    address=address,
                )
            elif role == User.Role.DOCTOR:
                DoctorProfile.objects.create(
                    user=user,
                    medical_registration_number=validated_data.get('medical_registration_number', ''),
                    specialization=validated_data.get('specialization', ''),
                    hospital_name=validated_data.get('hospital_name', ''),
                    department=department,
                )
            elif role in (User.Role.LEGAL_AUTHORITY, User.Role.FORENSIC, User.Role.COURT):
                LegalAuthorityProfile.objects.create(
                    user=user,
                    authority_id=validated_data.get('authority_id', ''),
                    department=department,
                    designation=validated_data.get('designation', ''),
                    office_address=validated_data.get('office_address', ''),
                )
            elif role == User.Role.ADMIN:
                AdminProfile.objects.create(
                    user=user,
                    employee_id=validated_data.get('employee_id', ''),
                    designation=validated_data.get('designation', ''),
                    department=department,
                )
            elif role == User.Role.LAB_SPECIALIST:
                IdentityProfile.objects.create(
                    user=user,
                    employee_id=validated_data.get('employee_id', ''),
                    department=department,
                    designation=validated_data.get('qualification', ''),
                )

            return user

        except IntegrityError as e:
            # Catch DB constraint errors (duplicate key, etc.)
            logger.error(f"IntegrityError: {str(e)}")
            raise serializers.ValidationError(f"Database constraint error: {str(e)}")
        except Exception as e:
            logger.error(f"Unexpected error: {str(e)}", exc_info=True)
            raise serializers.ValidationError(f"Creation failed: {str(e)}")

# =====================================================================
# AdminUserUpdateSerializer
# =====================================================================
class AdminUserUpdateSerializer(serializers.Serializer):
    # ... (keep the previous update serializer)
    pass