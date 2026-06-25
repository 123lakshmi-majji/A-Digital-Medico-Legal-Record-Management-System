from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0002_dynamic_profiles_and_face_samples'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='created_at',
            field=models.DateTimeField(auto_now_add=True, db_index=True, null=True),
        ),
        migrations.AddField(
            model_name='user',
            name='updated_at',
            field=models.DateTimeField(auto_now=True, null=True),
        ),
        migrations.AddIndex(
            model_name='doctorprofile',
            index=models.Index(fields=['department', 'account_approved'], name='accounts_doc_departm_590ea9_idx'),
        ),
        migrations.AddIndex(
            model_name='legalauthorityprofile',
            index=models.Index(fields=['department', 'account_approved'], name='accounts_leg_departm_3a1c07_idx'),
        ),
        migrations.AddIndex(
            model_name='adminprofile',
            index=models.Index(fields=['department'], name='accounts_adm_departm_44113e_idx'),
        ),
    ]
