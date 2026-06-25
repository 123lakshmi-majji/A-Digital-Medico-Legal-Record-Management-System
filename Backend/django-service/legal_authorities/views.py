from rest_framework.viewsets import ModelViewSet
from rest_framework.decorators import action
from rest_framework.response import Response
from cases.models import Case
from investigations.models import Investigation
from evidence.models import Evidence
from .serializers import CaseSerializer, InvestigationSerializer, EvidenceSerializer
from rest_framework.permissions import IsAuthenticated
from .permissions import IsLegalAuthority

class LegalDashboardViewSet(ModelViewSet):
    permission_classes = [IsAuthenticated, IsLegalAuthority]
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        total_cases = Case.objects.filter(assigned_legal=request.user.legal_authority).count()
        pending_evidence = Evidence.objects.filter(status='pending').count()
        return Response({'total_cases': total_cases, 'pending_evidence': pending_evidence})
    
    @action(detail=False, methods=['get'])
    def timeline(self, request):
        case_id = request.query_params.get('case_id')
        timeline = CaseTimeline.objects.filter(case_id=case_id).order_by('timestamp')
        return Response(timeline.values())
    
    @action(detail=True, methods=['post'])
    def approve_case(self, request, pk=None):
        case = self.get_object()
        case.status = 'closed'
        case.save()
        return Response({'status': 'approved'})