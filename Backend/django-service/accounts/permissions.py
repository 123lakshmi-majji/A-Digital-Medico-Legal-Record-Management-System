from rest_framework.permissions import BasePermission


class IsActiveUser(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.can_login())


class HasRole(BasePermission):
    roles = ()

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.can_login()
            and request.user.role in self.roles
        )


class IsAdminRole(HasRole):
    roles = ('admin',)


class IsDoctorRole(HasRole):
    roles = ('doctor',)


class IsPatientRole(HasRole):
    roles = ('patient',)


class IsLegalAuthorityRole(HasRole):
    roles = ('legal_authority',)

class IsForensicRole(HasRole):
    roles = ('forensic',)

class IsCourtRole(HasRole):
    roles = ('court',)

class MedicoLegalObjectPermission(BasePermission):
    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated or not user.can_login():
            return False
        if user.role == 'admin':
            return True
        if user.role == 'patient':
            return getattr(getattr(obj, 'patient', None), 'user_id', None) == user.id
        if user.role == 'doctor':
            return getattr(getattr(obj, 'assigned_doctor', None), 'user_id', None) == user.id
        if user.role == 'legal_authority':
            return getattr(getattr(obj, 'assigned_legal', None), 'user_id', None) == user.id
        if user.role == 'forensic':
            return getattr(getattr(obj, 'assigned_forensic', None), 'user_id', None) == user.id
        if user.role == 'court':
            return getattr(getattr(obj, 'assigned_court', None), 'user_id', None) == user.id
        return False
