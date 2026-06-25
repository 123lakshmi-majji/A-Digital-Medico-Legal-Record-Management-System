import logging

from django.db import DatabaseError, IntegrityError
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenRefreshView

from .models import User, AuditLog
from .serializers import (
    AccountStatusSerializer,
    DynamicRegistrationSerializer,
    EmailVerifySerializer,
    FaceVerifySerializer,
    LoginStartSerializer,
    OtpVerifySerializer,
    PendingApprovalSerializer,
    UserSerializer,
)
from .services import FaceVerificationUnavailable, write_audit, create_otp_challenge
from .permissions import IsAdminRole

logger = logging.getLogger(__name__)


def first_error(value):
    if isinstance(value, (list, tuple)) and value:
        return first_error(value[0])
    if isinstance(value, dict):
        if {'field', 'message'}.issubset(value.keys()):
            return str(value.get('message'))
        for nested in value.values():
            message = first_error(nested)
            if message:
                return message
    if value in (None, '', False):
        return ''
    return str(value)


def registration_error_response(exc):
    detail = getattr(exc, 'detail', exc)
    if isinstance(detail, dict) and {'success', 'field', 'message'}.issubset(detail.keys()):
        return Response({
            'success': False,
            'field': first_error(detail.get('field')) or 'non_field_errors',
            'message': first_error(detail.get('message')) or 'Validation failed.',
        }, status=status.HTTP_400_BAD_REQUEST)
    if isinstance(detail, dict):
        for field, messages in detail.items():
            if field == 'success':
                continue
            message = first_error(messages)
            return Response({'success': False, 'field': field, 'message': message}, status=status.HTTP_400_BAD_REQUEST)
    if isinstance(detail, list) and detail:
        return Response({'success': False, 'field': 'non_field_errors', 'message': str(detail[0])}, status=status.HTTP_400_BAD_REQUEST)
    return Response({'success': False, 'field': 'non_field_errors', 'message': str(detail)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])   # <-- Ensure this is present
def register(request, role=None):
    effective_role = role or request.data.get('role')
    logger.info('Registration request received', extra={'role': effective_role, 'email': request.data.get('email')})
    payload = request.data.copy()
    if role:
        payload['role'] = role
    serializer = DynamicRegistrationSerializer(data=payload, context={'request': request})
    try:
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
    except FaceVerificationUnavailable as exc:
        logger.exception('Face service unavailable during registration')
        return Response({'success': False, 'field': 'face_images', 'message': str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    except ValidationError as exc:
        response = registration_error_response(exc)
        logger.warning(response.data.get('message', 'Registration validation failed'), extra={
            'field': response.data.get('field'),
            'role': effective_role,
            'email': request.data.get('email')
        })
        return response
    except IntegrityError as exc:
        logger.exception('Database constraint violation')
        return Response({'success': False, 'message': 'Database constraint violation'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    except DatabaseError as exc:
        logger.exception('Database connection failed')
        return Response({'success': False, 'message': 'Database connection failed'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    except Exception as exc:
        logger.exception('Registration failed: %s', str(exc))
        return registration_error_response(exc)

    write_audit(request, AuditLog.Event.ACCOUNT_CHANGE, user=user, role=user.role, details={'status': user.status})
    challenge = create_otp_challenge(user, purpose='email_verification')
    created_at = user.created_at or timezone.now()
    application_id = f'{user.role[:3].upper()}-{created_at.year}-{user.id:05d}'
    logger.info('Account created successfully', extra={'user_id': user.id, 'application_id': application_id})
    next_steps_message = 'Verify email.' if user.role in (User.Role.PATIENT, User.Role.LAB_SPECIALIST) else 'Verify email and wait for administrator approval.'
    return Response({
        'success': True,
        'message': 'Admin account created successfully' if user.role == 'admin' else 'Account created successfully',
        'application_id': application_id,
        'applicationId': str(user.uuid),
        'role': user.role,
        'status': user.status,
        'nextSteps': next_steps_message,
        'faceProcessing': getattr(user, 'registration_result', {}),
        'user': UserSerializer(user).data,
        'emailVerificationSessionId': str(challenge.id),
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def login_start(request):
    serializer = LoginStartSerializer(data=request.data)
    try:
        serializer.is_valid(raise_exception=True)
    except ValidationError as exc:
        message = first_error(getattr(exc, 'detail', exc)) or 'Login validation failed.'
        logger.warning('Login validation failed', extra={'email': request.data.get('email'), 'role': request.data.get('role'), 'reason': message})
        return Response({'success': False, 'message': message}, status=status.HTTP_400_BAD_REQUEST)
    role = serializer.validated_data['role']
    try:
        response = serializer.execute()
    except ValidationError as exc:
        message = first_error(getattr(exc, 'detail', exc)) or 'Login failed.'
        logger.warning('Login failed', extra={'email': request.data.get('email'), 'role': role, 'reason': message})
        write_audit(request, AuditLog.Event.LOGIN_FAILURE, role=role, details={'email': request.data.get('email'), 'message': message})
        status_code = status.HTTP_403_FORBIDDEN if message.startswith('Account status is') else status.HTTP_400_BAD_REQUEST
        return Response({'success': False, 'message': message}, status=status_code)
    except Exception as exc:
        logger.exception('Login failed: server error')
        write_audit(request, AuditLog.Event.LOGIN_FAILURE, role=role, details={'email': request.data.get('email'), 'reason': str(exc)})
        return Response({'success': False, 'message': 'Server error during login. Please check server logs.'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    write_audit(request, AuditLog.Event.LOGIN_ATTEMPT, role=role, details={'email': request.data.get('email'), 'nextStep': response.get('nextStep')})
    if response.get('nextStep') == 'otp':
        write_audit(request, AuditLog.Event.OTP_SENT, role=role, details={'sessionId': response.get('sessionId')})
    if response.get('nextStep') == 'complete':
        write_audit(request, AuditLog.Event.LOGIN_SUCCESS, role=role, details={'email': request.data.get('email')})
    if response.get('nextStep') == 'pending_approval':
        write_audit(request, AuditLog.Event.LOGIN_FAILURE, role=role, details={'email': request.data.get('email'), 'status': response.get('status')})
    return Response(response)


@api_view(['POST'])
@permission_classes([AllowAny])
def otp_verify(request):
    serializer = OtpVerifySerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    try:
        response = serializer.execute()
    except Exception:
        write_audit(request, AuditLog.Event.OTP_FAILED, details={'sessionId': request.data.get('session_id')})
        raise
    write_audit(request, AuditLog.Event.OTP_VERIFIED, details={'sessionId': request.data.get('session_id'), 'nextStep': response.get('nextStep')})
    return Response(response)


@api_view(['POST'])
@permission_classes([AllowAny])
def face_verify(request):
    serializer = FaceVerifySerializer(data=request.data)
    try:
        serializer.is_valid(raise_exception=True)
    except ValidationError as exc:
        message = first_error(getattr(exc, 'detail', exc)) or 'Face verification validation failed.'
        logger.warning('Face verification validation failed', extra={'sessionId': request.data.get('session_id'), 'reason': message})
        return Response({'success': False, 'message': message}, status=status.HTTP_400_BAD_REQUEST)
    try:
        response = serializer.execute()
    except FaceVerificationUnavailable as exc:
        logger.exception('Face verification service unavailable')
        return Response({'success': False, 'message': str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    except ValidationError as exc:
        message = first_error(getattr(exc, 'detail', exc)) or 'Face verification failed.'
        logger.warning('Face verification failed', extra={'sessionId': request.data.get('session_id'), 'reason': message})
        write_audit(request, AuditLog.Event.FACE_FAILED, details={'sessionId': request.data.get('session_id'), 'message': message})
        return Response({'success': False, 'message': message}, status=status.HTTP_400_BAD_REQUEST)
    except Exception as exc:
        logger.exception('Face verification failed: server error')
        write_audit(request, AuditLog.Event.FACE_FAILED, details={'sessionId': request.data.get('session_id'), 'message': str(exc)})
        raise
    write_audit(request, AuditLog.Event.FACE_VERIFIED, details={'sessionId': request.data.get('session_id')})
    write_audit(request, AuditLog.Event.LOGIN_SUCCESS, user=serializer.instance if hasattr(serializer, 'instance') else None)
    return Response(response)


@api_view(['POST'])
@permission_classes([AllowAny])
def email_verify(request):
    serializer = EmailVerifySerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user_data = serializer.execute()
    write_audit(request, AuditLog.Event.ACCOUNT_CHANGE, role=user_data['role'], details={'email_verified': True})
    return Response({'user': user_data})


@api_view(['PATCH'])
@permission_classes([IsAdminRole])
def account_status(request, user_id):
    target = User.objects.get(id=user_id)
    serializer = AccountStatusSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.update_user(target, request.user)
    write_audit(request, AuditLog.Event.ACCOUNT_CHANGE, user=user, role=user.role, details={'status': user.status})
    return Response({
        'success': True,
        'message': f'Account {user.get_status_display().lower()}.',
        'user': UserSerializer(user).data
    })


@api_view(['GET'])
@permission_classes([IsAdminRole])
def pending_approvals(request):
    users = User.objects.filter(status=User.Status.PENDING_APPROVAL).select_related(
        'doctor_profile',
        'legal_authority_profile',
        'admin_profile',
    ).order_by('-date_joined')
    return Response({'results': PendingApprovalSerializer(users, many=True).data})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile(request):
    return Response(UserSerializer(request.user).data)


class RefreshView(TokenRefreshView):
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == status.HTTP_200_OK and 'access' in response.data:
            response.data['accessToken'] = response.data['access']
        return response