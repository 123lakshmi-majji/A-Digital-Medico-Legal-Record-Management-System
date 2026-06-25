from django.db import models
from accounts.models import User
from patients.models import Patient
from doctors.models import Doctor
from legal_authorities.models import LegalAuthority

class Case(models.Model):
    STATUS_CHOICES = [('open','Open'),('under_investigation','Under Investigation'),('pending_approval','Pending Approval'),('closed','Closed')]
    PRIORITY_CHOICES = [('low','Low'),('medium','Medium'),('high','High'),('critical','Critical')]
    case_number = models.CharField(max_length=50, unique=True)
    title = models.CharField(max_length=255)
    description = models.TextField()
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE)
    assigned_doctor = models.ForeignKey(Doctor, null=True, on_delete=models.SET_NULL)
    assigned_legal = models.ForeignKey(LegalAuthority, null=True, on_delete=models.SET_NULL)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='open')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='medium')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)