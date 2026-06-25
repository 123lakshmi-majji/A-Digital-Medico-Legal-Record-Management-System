from django.db.models.signals import post_save, pre_delete
from django.dispatch import receiver
from cases.models import Case
from evidence.models import Evidence, AuditLog

@receiver(post_save, sender=Case)
def log_case_save(sender, instance, created, **kwargs):
    action = 'CASE_CREATED' if created else 'CASE_UPDATED'
    AuditLog.objects.create(user=get_current_user(), action=action, entity_type='case', entity_id=instance.id)

# Similarly for Evidence, MedicalReport, Investigation