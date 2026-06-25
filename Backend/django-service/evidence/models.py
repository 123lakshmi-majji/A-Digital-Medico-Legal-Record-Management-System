from django.db import models
from django.contrib.auth.models import AbstractUser
from accounts.models import User  # custom user

class Case(models.Model):
    STATUS_CHOICES = [('open','Open'),('under_investigation','Under Investigation'),
                      ('pending_approval','Pending Approval'),('closed','Closed')]
    case_number = models.CharField(max_length=50, unique=True)
    title = models.CharField(max_length=255)
    description = models.TextField()
    patient = models.ForeignKey('patients.Patient', on_delete=models.CASCADE)
    assigned_doctor = models.ForeignKey('doctors.Doctor', null=True, on_delete=models.SET_NULL)
    assigned_legal = models.ForeignKey('legal_authorities.LegalAuthority', null=True, on_delete=models.SET_NULL)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='open')
    priority = models.CharField(max_length=20, default='medium')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return self.case_number

class Evidence(models.Model):
    investigation = models.ForeignKey('investigations.Investigation', on_delete=models.CASCADE)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    file_path = models.CharField(max_length=500)
    file_type = models.CharField(max_length=50)
    extracted_text = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=[('pending','Pending'),('approved','Approved'),('rejected','Rejected')], default='pending')
    uploaded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='uploaded_evidence')
    verified_by = models.ForeignKey('legal_authorities.LegalAuthority', null=True, on_delete=models.SET_NULL)
    verification_notes = models.TextField(blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    
    def approve(self, legal_user, notes):
        self.status = 'approved'
        self.verified_by = legal_user
        self.verification_notes = notes
        self.save()
        AuditLog.objects.create(user=legal_user, action='EVIDENCE_APPROVED', entity_type='evidence', entity_id=self.id)

class AuditLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=255)
    entity_type = models.CharField(max_length=50)
    entity_id = models.IntegerField()
    details = models.JSONField(default=dict)
    ip_address = models.GenericIPAddressField(null=True)
    user_agent = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        indexes = [models.Index(fields=['entity_type','entity_id']), models.Index(fields=['created_at'])]