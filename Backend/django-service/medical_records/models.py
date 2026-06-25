from django.db import models
from cases.models import Case
from patients.models import Patient
from doctors.models import Doctor

class MedicalReport(models.Model):
    case = models.ForeignKey(Case, on_delete=models.CASCADE)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE)
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE)
    report_date = models.DateField()
    diagnosis = models.TextField()
    prescription = models.TextField()
    file_path = models.CharField(max_length=500)
    verification_status = models.CharField(max_length=20, choices=[('unverified','Unverified'),('verified_by_doctor','Verified by Doctor'),('verified_by_legal','Verified by Legal'),('rejected','Rejected')], default='unverified')
    legal_verification_notes = models.TextField(blank=True)