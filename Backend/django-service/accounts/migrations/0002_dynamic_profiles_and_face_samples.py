import uuid
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('accounts', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='uuid',
            field=models.UUIDField(db_index=True, default=uuid.uuid4, editable=False, unique=True),
        ),
        migrations.AddField(
            model_name='user',
            name='full_name',
            field=models.CharField(db_index=True, default='', max_length=160),
            preserve_default=False,
        ),
        migrations.AlterField(
            model_name='user',
            name='email',
            field=models.EmailField(db_index=True, max_length=254, unique=True),
        ),
        migrations.CreateModel(
            name='PatientProfile',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('patient_id', models.CharField(db_index=True, max_length=80, unique=True)),
                ('date_of_birth', models.DateField()),
                ('gender', models.CharField(choices=[('female', 'Female'), ('male', 'Male'), ('other', 'Other'), ('prefer_not_to_say', 'Prefer Not To Say')], max_length=24)),
                ('address', models.TextField()),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='patient_profile', to=settings.AUTH_USER_MODEL)),
            ],
        ),
        migrations.CreateModel(
            name='DoctorProfile',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('medical_registration_number', models.CharField(db_index=True, max_length=120, unique=True)),
                ('specialization', models.CharField(max_length=120)),
                ('hospital_name', models.CharField(max_length=160)),
                ('department', models.CharField(db_index=True, max_length=120)),
                ('face_verified', models.BooleanField(default=False)),
                ('account_approved', models.BooleanField(default=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='doctor_profile', to=settings.AUTH_USER_MODEL)),
            ],
        ),
        migrations.CreateModel(
            name='LegalAuthorityProfile',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('authority_id', models.CharField(db_index=True, max_length=120, unique=True)),
                ('department', models.CharField(db_index=True, max_length=120)),
                ('designation', models.CharField(max_length=120)),
                ('office_address', models.TextField()),
                ('identity_card', models.FileField(blank=True, null=True, upload_to='identity_cards/')),
                ('authorization_document', models.FileField(blank=True, null=True, upload_to='authorization_documents/')),
                ('face_verified', models.BooleanField(default=False)),
                ('account_approved', models.BooleanField(default=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='legal_authority_profile', to=settings.AUTH_USER_MODEL)),
            ],
        ),
        migrations.CreateModel(
            name='AdminProfile',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('employee_id', models.CharField(db_index=True, max_length=80, unique=True)),
                ('designation', models.CharField(max_length=120)),
                ('department', models.CharField(db_index=True, max_length=120)),
                ('employee_identity_card', models.FileField(blank=True, null=True, upload_to='employee_identity_cards/')),
                ('face_verified', models.BooleanField(default=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='admin_profile', to=settings.AUTH_USER_MODEL)),
            ],
        ),
        migrations.CreateModel(
            name='FaceSample',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('face_sample_1', models.FileField(blank=True, null=True, upload_to='faces/')),
                ('face_sample_2', models.FileField(blank=True, null=True, upload_to='faces/')),
                ('face_sample_3', models.FileField(blank=True, null=True, upload_to='faces/')),
                ('face_sample_4', models.FileField(blank=True, null=True, upload_to='faces/')),
                ('face_sample_5', models.FileField(blank=True, null=True, upload_to='faces/')),
                ('sample_count', models.PositiveSmallIntegerField(default=0)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='face_samples', to=settings.AUTH_USER_MODEL)),
            ],
        ),
    ]
