from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import (
    AdminProfile,
    AuditLog,
    AuthChallenge,
    DoctorProfile,
    FaceEmbedding,
    FaceSample,
    IdentityProfile,
    LegalAuthorityProfile,
    PatientProfile,
    User,
)


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    model = User
    list_display = ('email', 'full_name', 'role', 'status', 'email_verified', 'is_staff', 'is_active')
    list_filter = ('role', 'status', 'email_verified', 'is_staff', 'is_active')
    search_fields = ('email', 'first_name', 'last_name', 'phone_number')
    ordering = ('email',)
    readonly_fields = ('uuid',)
    fieldsets = UserAdmin.fieldsets + (
        ('Medico-Legal Identity', {'fields': ('uuid', 'full_name', 'role', 'status', 'phone_number', 'email_verified', 'approved_by', 'approved_at')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'password1', 'password2', 'role', 'status', 'is_staff', 'is_superuser'),
        }),
    )


admin.site.register(IdentityProfile)
admin.site.register(PatientProfile)
admin.site.register(DoctorProfile)
admin.site.register(LegalAuthorityProfile)
admin.site.register(AdminProfile)
admin.site.register(FaceSample)
admin.site.register(FaceEmbedding)
admin.site.register(AuthChallenge)
admin.site.register(AuditLog)
