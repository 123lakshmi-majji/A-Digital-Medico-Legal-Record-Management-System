from django.db import models
from cases.models import Case
from legal_authorities.models import LegalAuthority

class Investigation(models.Model):
    case = models.ForeignKey(Case, on_delete=models.CASCADE)
    title = models.CharField(max_length=255)
    description = models.TextField()
    status = models.CharField(max_length=20, choices=[('draft','Draft'),('in_progress','In Progress'),('awaiting_evidence','Awaiting Evidence'),('completed','Completed')], default='draft')
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    assigned_to = models.ForeignKey(LegalAuthority, null=True, on_delete=models.SET_NULL)