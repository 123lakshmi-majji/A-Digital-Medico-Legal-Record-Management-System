from django.urls import path, re_path
from . import views
from . import admin_views

urlpatterns = [
    # Auth endpoints
    path('auth/register', views.register),
    path('auth/register/<str:role>', views.register),
    path('auth/register/legal-authority', views.register, {'role': 'legal-authority'}),
    path('auth/login', views.login_start),
    path('auth/login/start', views.login_start),
    path('auth/otp/verify', views.otp_verify),
    path('auth/face/verify', views.face_verify),
    path('auth/email/verify', views.email_verify),
    path('auth/refresh', views.RefreshView.as_view()),

    # Profile & approvals
    path('users/pending-approvals', views.pending_approvals, name='pending-approvals'),
    path('users/<int:user_id>/account-status', views.account_status, name='account-status'),
    path('users/profile', views.profile, name='profile'),

    # Admin user management – no trailing slashes
    path('users', admin_views.AdminUserListCreateView.as_view(), name='admin-users'),
    path('users/<int:id>', admin_views.AdminUserDetailView.as_view(), name='admin-user-detail'),
    path('users/<int:id>/status', admin_views.AdminUserStatusView.as_view(), name='admin-user-status'),

    # Roles & Permissions
    path('roles', admin_views.RolesView.as_view(), name='roles'),
    path('permissions', admin_views.PermissionsView.as_view(), name='permissions'),
    path('permissions/<str:roleId>', admin_views.UpdatePermissionsView.as_view(), name='update-permissions'),

    # Optional: if you want to support both with and without slash during development
    # Uncomment this if you still get 404:
    # re_path(r'^users/?$', admin_views.AdminUserListCreateView.as_view(), name='admin-users-fallback'),
]