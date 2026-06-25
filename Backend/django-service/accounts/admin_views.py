from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .permissions import IsAdminRole
from .admin_serializers import (
    AdminUserListSerializer,
    AdminUserCreateSerializer,
    AdminUserUpdateSerializer,
)

class AdminUserListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated, IsAdminRole]
    queryset = User.objects.all().order_by('-created_at')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return AdminUserCreateSerializer
        return AdminUserListSerializer

class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated, IsAdminRole]
    queryset = User.objects.all()
    lookup_field = 'id'

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return AdminUserUpdateSerializer
        return AdminUserListSerializer

class AdminUserStatusView(generics.UpdateAPIView):
    permission_classes = [IsAuthenticated, IsAdminRole]
    queryset = User.objects.all()
    lookup_field = 'id'
    serializer_class = AdminUserUpdateSerializer

    def patch(self, request, *args, **kwargs):
        user = self.get_object()
        new_status = request.data.get('status')
        if new_status is None:
            new_status = 'inactive' if user.status == 'active' else 'active'
        # Validate status
        valid_statuses = [choice[0] for choice in User.Status.choices]
        if new_status not in valid_statuses:
            return Response({'error': 'Invalid status'}, status=400)
        user.status = new_status
        user.save(update_fields=['status'])
        return Response({'status': user.status})

class RolesView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        roles = [
            {'id': 'admin', 'name': 'Admin', 'description': 'Full access'},
            {'id': 'doctor', 'name': 'Doctor', 'description': 'Medical professional'},
            {'id': 'patient', 'name': 'Patient', 'description': 'Patient portal'},
            {'id': 'legal', 'name': 'Legal Authority', 'description': 'Legal officer'},
            {'id': 'forensic', 'name': 'Forensic Expert', 'description': 'Forensic analyst'},
            {'id': 'police', 'name': 'Police Officer', 'description': 'Law enforcement'},
        ]
        return Response(roles)

class PermissionsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        permissions = {
            'admin': ['view_cases', 'create_cases', 'edit_cases', 'delete_cases',
                      'upload_evidence', 'download_reports', 'manage_users'],
            'doctor': ['view_cases', 'create_cases', 'edit_cases', 'upload_evidence', 'download_reports'],
            'patient': ['view_cases', 'download_reports'],
            'legal': ['view_cases', 'download_reports'],
            'forensic': ['view_cases', 'upload_evidence', 'download_reports'],
            'police': ['view_cases', 'download_reports'],
        }
        return Response(permissions)

class UpdatePermissionsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def put(self, request, roleId):
        return Response({'message': f'Permissions updated for {roleId} (mock)'})