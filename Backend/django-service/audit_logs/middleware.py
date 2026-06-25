from .models import AuditLog
import json

class AuditMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.user and request.user.is_authenticated:
            # Log only state-changing methods
            if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
                AuditLog.objects.create(
                    user=request.user,
                    action=f"{request.method}_{request.path}",
                    entity_type=request.path.split('/')[2] if len(request.path.split('/')) > 2 else 'unknown',
                    details={'body': str(request.body)},
                    ip_address=request.META.get('REMOTE_ADDR'),
                    user_agent=request.META.get('HTTP_USER_AGENT', '')
                )
        return response