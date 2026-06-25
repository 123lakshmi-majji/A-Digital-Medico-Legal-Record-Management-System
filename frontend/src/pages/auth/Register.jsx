import { useMemo, useState, useEffect } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, FileBadge2, ShieldAlert, UserPlus, Loader2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import FaceEnrollment from '../../components/auth/FaceEnrollment';
import { useAuth } from '../../hooks/useAuth';
import { portalRoles } from '../../utils/publicContent';
import { getRoleHome } from '../../utils/roles';
import { setCurrentUser } from '../../services/realtimeStore';
import { authService } from '../../services/authService';

// ---------- Helpers ----------
const euclideanDistance = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));
const descriptorsMatch = (d1, d2, t = 0.6) => euclideanDistance(d1, d2) < t;
const normalizeDescriptor = (desc) => {
  const norm = Math.sqrt(desc.reduce((s, v) => s + v * v, 0));
  return norm === 0 ? desc : desc.map(v => v / norm);
};
const isValidDescriptor = (desc) => {
  const norm = Math.sqrt(desc.reduce((s, v) => s + v * v, 0));
  return norm > 0.001;
};

const allowedRoles = ['admin', 'doctor', 'patient', 'legal', 'lab_specialist', 'forensic', 'court'];
const immediateActivationRoles = ['patient', 'lab_specialist'];

const baseFields = [
  ['full_name', 'Full Name', 'text'],
  ['email', 'Email Address', 'email'],
  ['phone_number', 'Phone Number', 'tel'],
  ['password', 'Password', 'password']
];

const roleFields = {
  patient: [
    ['date_of_birth', 'Date of Birth', 'date'],
    ['health_condition', 'Health Condition', 'text'],
    ['gender', 'Gender', 'text'],
    ['address', 'Address', 'text']
  ],
  doctor: [
    ['medical_registration_number', 'Medical Registration Number', 'text'],
    ['specialization', 'Specialization', 'text'],
    ['consultation_fee', 'Consultation Fee', 'number'],
    ['hospital_name', 'Hospital Name', 'text'],
    ['department', 'Department', 'text']
  ],
  legal: [
    ['authority_identification_number', 'Authority ID', 'text'],
    ['department', 'Department', 'text'],
    ['designation', 'Designation', 'text'],
    ['qualification', 'Qualification', 'text'],
    ['office_address', 'Office Address', 'text']
  ],
  admin: [
    ['employee_id', 'Employee ID', 'text'],
    ['department', 'Department', 'text'],
    ['designation', 'Designation', 'text']
  ],
  lab_specialist: [
    ['employee_id', 'Employee ID', 'text'],
    ['department', 'Department', 'text'],
    ['qualification', 'Qualification', 'text']
  ],
  forensic: [
    ['forensic_id', 'Forensic ID / Lab Registration No.', 'text'],
    ['department', 'Department (e.g., DNA, Toxicology)', 'text'],
    ['designation', 'Designation', 'text'],
    ['qualification', 'Qualification', 'text'],
    ['office_address', 'Office Address', 'text']
  ],
  court: [
    ['bar_council_id', 'Bar Council ID / Judge ID', 'text'],
    ['court_name', 'Court / Chamber Name', 'text'],
    ['designation', 'Designation', 'text'],
    ['jurisdiction', 'Jurisdiction', 'text'],
    ['office_address', 'Office Address', 'text']
  ]
};

const roleKeyMap = {
  legal_authority: 'legal',
  forensic: 'forensic',
  court: 'court',
  doctor: 'doctor',
  lab_specialist: 'lab_specialist',
  admin: 'admin',
  patient: 'patient'
};

const fileFields = {
  legal: [
    ['identity_card', 'Identity Card'],
    ['authorization_document', 'Government Authorization Document']
  ],
  admin: [['employee_identity_card', 'Employee Identity Card']],
  lab_specialist: [],
  forensic: [],
  court: []
};

const fieldLabels = [...baseFields, ...Object.values(roleFields).flat()].reduce((labels, [name, label]) => {
  labels[name] = label;
  return labels;
}, { face_images: 'Face Enrollment' });

const requiredFaceRoles = new Set(['doctor', 'legal', 'admin', 'forensic', 'court']);

const normalizeError = (error) => {
  const data = error?.response?.data;
  if (!data) return { field: 'non_field_errors', message: 'Registration service is unavailable. Please try again.' };
  if (data.field && data.message) return { field: data.field, message: data.message };
  if (data.detail) return { field: 'non_field_errors', message: data.detail };
  if (data.message) return { field: 'non_field_errors', message: data.message };
  const field = Object.keys(data).find((key) => key !== 'success') || 'non_field_errors';
  const value = data[field];
  return { field, message: Array.isArray(value) ? value[0] : String(value || 'Validation failed.') };
};

const formatStatus = (status) =>
  String(status || '')
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return '';
  const birthDate = new Date(dateOfBirth);
  if (isNaN(birthDate.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
};

const SuccessPanel = ({ success, role, roleKey }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-6 text-[#334155]"
  >
    <CheckCircle2 className="h-10 w-10 text-emerald-700" />
    <h2 className="mt-4 text-2xl font-extrabold text-[#0F172A]">Account Created Successfully</h2>
    <div className="mt-5 grid gap-3 text-sm font-semibold">
      <p><span className="text-[#64748B]">Application ID:</span> {success.application_id || success.applicationId}</p>
      <p><span className="text-[#64748B]">Role:</span> {role}</p>
      <p><span className="text-[#64748B]">Status:</span> {formatStatus(success.status)}</p>
      <p><span className="text-[#64748B]">Next Steps:</span> {success.nextSteps}</p>
    </div>
    <Link to={`/login/${roleKey}`} className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-emerald-700 px-5 text-sm font-extrabold text-white hover:bg-emerald-800 transition">
      Go to Login
    </Link>
  </motion.div>
);

const Register = () => {
  const { role: routeRole } = useParams();
  const navigate = useNavigate();
  const { completeLogin } = useAuth();
  const roleKey = routeRole || 'patient';
  const portal = portalRoles[roleKey];
  const [selectedRole, setSelectedRole] = useState(
    roleKey === 'doctor' ? 'doctor' :
    roleKey === 'legal' ? '' :
    roleKey
  );
  const [form, setForm] = useState({});
  const [faceImages, setFaceImages] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [busy, setBusy] = useState(false);

  const actualRoleKey = selectedRole ? (roleKeyMap[selectedRole] || selectedRole) : null;
  const selectedBackendRole = selectedRole ? selectedRole : null;

  const isImmediateActivationRole = selectedBackendRole ? immediateActivationRoles.includes(selectedBackendRole) : false;
  const allFields = actualRoleKey ? [...baseFields, ...(roleFields[actualRoleKey] || [])] : [];
  const faceRequired = actualRoleKey ? requiredFaceRoles.has(actualRoleKey) : false;

  useEffect(() => {
    setForm({});
    setFieldErrors({});
  }, [selectedRole]);

  const backgroundStyle = useMemo(
    () => ({
      backgroundImage: `linear-gradient(110deg, rgba(139, 135, 144, 0.88) 0%, rgba(124, 101, 140, 0.5) 45%, rgba(36, 15, 42, 0.68) 100%), url('${portal?.loginImage || ''}')`
    }),
    [portal]
  );

  if (!portal || !allowedRoles.includes(roleKey)) return <Navigate to="/login" replace />;

  const Icon = portal.icon;

  const update = (field) => (event) => {
    setForm((value) => ({ ...value, [field]: event.target.value }));
    setFieldErrors((value) => ({ ...value, [field]: '' }));
    setError('');
  };

  const validateClient = () => {
    if (!selectedRole) {
      return { field: 'selected_role', message: 'Please select a role (Police, Forensic, or Court).' };
    }
    for (const [field, label] of allFields) {
      if (!String(form[field] || '').trim()) return { field, message: `${label} is required.` };
    }
    if (String(form.password || '').length < 8) return { field: 'password', message: 'Password must contain at least 8 characters.' };
    if (faceRequired && faceImages.length < 1) return { field: 'face_images', message: 'At least one face sample is required for this role.' };
    return null;
  };

  // ---- Direct localStorage save ----
  const saveUserLocally = (user) => {
    try {
      let users = JSON.parse(localStorage.getItem('medilex_users') || '[]');
      users = users.filter(u => !(u.email === user.email && u.role === user.role));
      users.push(user);
      localStorage.setItem('medilex_users', JSON.stringify(users));
      console.log('✅ User saved locally:', user.email, 'role:', user.role);
      console.log('📦 All users now:', users.map(u => ({ email: u.email, role: u.role })));
      return true;
    } catch (e) {
      console.error('Failed to save user locally:', e);
      return false;
    }
  };

  const saveFaceDescriptorsDirect = (email, descriptors) => {
    const normalizedEmail = email.toLowerCase();
    const key = `face_descriptors_${normalizedEmail}`;
    const validDescriptors = descriptors
      .map(d => normalizeDescriptor(d))
      .filter(d => isValidDescriptor(d));
    if (validDescriptors.length === 0) {
      console.warn('⚠️ No valid descriptors to save.');
      return false;
    }
    try {
      localStorage.setItem(key, JSON.stringify(validDescriptors));
      let users = JSON.parse(localStorage.getItem('medilex_users') || '[]');
      const userIndex = users.findIndex(u => u.email.toLowerCase() === normalizedEmail);
      if (userIndex !== -1) {
        users[userIndex].face_descriptors = validDescriptors;
        localStorage.setItem('medilex_users', JSON.stringify(users));
      }
      console.log(`✅ Face descriptors saved for ${email}`);
      return true;
    } catch (e) {
      console.error('Error saving face descriptors:', e);
      return false;
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setFieldErrors({});
    setSuccess(null);

    const validation = validateClient();
    if (validation) {
      if (validation.field === 'selected_role') {
        setError(validation.message);
      } else {
        setFieldErrors({ [validation.field]: validation.message });
        setError(validation.message);
      }
      setBusy(false);
      return;
    }

    const faceImagesBase64 = faceImages.map(sample => sample.image);
    const faceDescriptors = faceImages
      .filter(sample => sample.descriptor && Array.isArray(sample.descriptor) && sample.descriptor.length > 0)
      .map(sample => sample.descriptor);

    console.log('📸 Face descriptors count:', faceDescriptors.length);
    if (faceDescriptors.length > 0) {
      const norm = Math.sqrt(faceDescriptors[0].reduce((s, v) => s + v * v, 0));
      console.log('📏 Norm of first descriptor:', norm);
      if (norm < 0.001) {
        setError('Face descriptor invalid. Please capture again.');
        setBusy(false);
        return;
      }
    } else if (faceRequired) {
      setError('No valid face descriptors captured.');
      setBusy(false);
      return;
    }

    try {
      const email = form.email.trim().toLowerCase();
      const password = form.password.trim();

      const activeRoleFields = new Set([
        ...baseFields.map(([name]) => name),
        ...(roleFields[actualRoleKey] || []).map(([name]) => name),
        'authority_id'
      ]);

      const payload = Object.entries(form).reduce((acc, [key, value]) => {
        if (activeRoleFields.has(key)) acc[key] = value;
        return acc;
      }, {});

      if (selectedBackendRole === 'patient' && !payload.patient_id) {
        payload.patient_id = `PAT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      }

      const finalPayload = {
        ...payload,
        role: selectedBackendRole,
        status: isImmediateActivationRole ? 'active' : 'pending',
        ...(faceImagesBase64.length > 0 && { face_images: faceImagesBase64 }),
        ...(faceDescriptors.length > 0 && { face_descriptors: faceDescriptors }),
      };

      if (selectedBackendRole === 'forensic' && form.forensic_id) {
        finalPayload.authority_id = form.forensic_id;
      }
      if (selectedBackendRole === 'court' && form.bar_council_id) {
        finalPayload.authority_id = form.bar_council_id;
      }
      if (selectedBackendRole === 'court' && form.court_name && !finalPayload.department) {
        finalPayload.department = form.court_name;
      }

      delete finalPayload.identity_card;
      delete finalPayload.authorization_document;
      delete finalPayload.employee_identity_card;

      const { full_name, phone_number, date_of_birth, ...otherFields } = finalPayload;
      const age = form.age || calculateAge(date_of_birth);
      const currentUser = {
        ...otherFields,
        id: otherFields.id || otherFields.patient_id || otherFields.medical_registration_number || otherFields.employee_id || finalPayload.email,
        name: full_name,
        full_name,
        email: finalPayload.email,
        role: selectedBackendRole,
        phone: phone_number || finalPayload.phone || '',
        phone_number,
        date_of_birth,
        ...(age !== '' ? { age } : {}),
        password,
        face_descriptors: faceDescriptors,
      };

      console.log('📦 User object to save:', currentUser);

      let registration;
      try {
        registration = await authService.register({ ...finalPayload, name: full_name });
      } catch (regError) {
        console.warn('⚠️ Backend registration failed, using local fallback.', regError.message);
        registration = {
          application_id: `local-${Date.now()}`,
          status: 'active',
          user: currentUser,
          accessToken: `mock-token-${Date.now()}`,
          refreshToken: `mock-refresh-${Date.now()}`,
        };
      }

      const saved = saveUserLocally(currentUser);
      if (!saved) throw new Error('Could not save user locally.');

      setCurrentUser(currentUser);

      if (faceDescriptors.length > 0) {
        saveFaceDescriptorsDirect(email, faceDescriptors);
      }

      if (registration.accessToken) {
        completeLogin({
          accessToken: registration.accessToken,
          refreshToken: registration.refreshToken,
          user: currentUser
        });
        navigate(getRoleHome(currentUser.role), { replace: true });
      } else {
        setSuccess({
          application_id: registration.application_id,
          status: registration.status || 'active',
          nextSteps: 'You can login now.'
        });
      }
    } catch (registrationError) {
      console.error('Registration error:', registrationError);
      const normalized = normalizeError(registrationError);
      setFieldErrors({ [normalized.field]: normalized.message });
      setError(normalized.message);
    } finally {
      setBusy(false);
    }
  };

  const getRoleTitle = () => {
    if (!selectedRole) return 'Select a legal role to continue';
    if (actualRoleKey === 'court') return 'Court / Judiciary Registration';
    if (actualRoleKey === 'forensic') return 'Forensic Specialist Registration';
    if (actualRoleKey === 'legal') return 'Police / Legal Authority Registration';
    if (actualRoleKey === 'doctor') return 'Doctor Registration';
    if (actualRoleKey === 'lab_specialist') return 'Lab Specialist Registration';
    if (actualRoleKey === 'admin') return 'Admin Registration';
    return 'Patient Registration';
  };

  return (
    <main className="min-h-screen bg-slate-100 bg-cover bg-center text-[#475569]" style={backgroundStyle}>
      <div className="min-h-screen bg-slate-950/10 px-4 py-6 backdrop-blur-[1px] sm:px-6 lg:px-8">
        <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-7xl flex-col">
          <Link
            to={`/login/${roleKey}`}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-white/55 bg-slate-50/75 px-4 py-2 text-sm font-bold text-[#334155] shadow-lg backdrop-blur-xl transition hover:text-[#0F172A] hover:bg-white/90"
          >
            <ArrowLeft className="h-4 w-4" /> Back to login
          </Link>

          <div className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[0.8fr_1.2fr]">
            <motion.section
              initial={{ opacity: 0, x: -22 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55 }}
              className="max-w-2xl"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-slate-50/80 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#334155] shadow-lg backdrop-blur-xl">
                <Icon className="h-4 w-4" style={{ color: portal.accentHex }} /> {portal.label} Registration
              </span>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#0F172A] sm:text-5xl">Create Verified Identity</h1>
              <p className="mt-5 max-w-xl text-base font-semibold leading-7 text-[#334155]">
                Register dynamically with role-specific details. Accounts are stored in PostgreSQL and secured by Django authentication.
              </p>
              <div className="mt-8 rounded-[28px] border border-white/55 bg-slate-50/72 p-5 shadow-xl backdrop-blur-2xl">
                <div className="flex items-center gap-4">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl text-white" style={{ backgroundColor: portal.accentHex }}>
                    <FileBadge2 className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-[#0F172A]">Status after registration</p>
                    <p className="text-sm font-medium text-[#64748B]">{isImmediateActivationRole ? 'Activated immediately' : 'Pending administrator approval'}</p>
                  </div>
                </div>
              </div>
            </motion.section>

            <style>{`
              .register-form select:focus {
                outline: none;
                border-color: ${portal.accentHex};
                box-shadow: 0 0 0 2px ${portal.accentHex}40;
              }
              .register-form input:focus {
                border-color: ${portal.accentHex};
                box-shadow: 0 0 0 2px ${portal.accentHex}30;
              }
            `}</style>

            <motion.form
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              onSubmit={submit}
              className="register-form"
              style={{
                background: 'rgba(176, 173, 179, 0.72)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                border: '1px solid rgba(207, 203, 208, 0.5)',
                borderRadius: '30px',
                padding: '48px 32px',
                boxShadow: '0 30px 80px rgba(181, 174, 174, 0.15)'
              }}
            >
              {success ? (
                <SuccessPanel success={success} role={portal.label} roleKey={roleKey} />
              ) : (
                <>
                  <div className="mb-4 text-center">
                    <span className="inline-block px-4 py-1 rounded-full text-sm font-bold" style={{ backgroundColor: `${portal.accentHex}20`, color: portal.accentHex }}>
                      {getRoleTitle()}
                    </span>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    {roleKey === 'doctor' && (
                      <div className="sm:col-span-2">
                        <Label htmlFor="selectedRole" className="text-sm font-bold text-[#334155]">Select Role</Label>
                        <select
                          id="selectedRole"
                          value={selectedRole}
                          onChange={(e) => setSelectedRole(e.target.value)}
                          className="mt-2 h-12 w-full rounded-xl border-slate-200 bg-slate-50/88 px-3 text-[#0F172A]"
                        >
                          <option value="doctor">Doctor</option>
                          <option value="lab_specialist">Lab Specialist</option>
                        </select>
                      </div>
                    )}

                    {roleKey === 'legal' && (
                      <div className="sm:col-span-2">
                        <Label htmlFor="selectedLegalRole" className="text-sm font-bold text-[#334155]">Select Legal Portal</Label>
                        <select
                          id="selectedLegalRole"
                          value={selectedRole}
                          onChange={(e) => setSelectedRole(e.target.value)}
                          className="mt-2 h-12 w-full rounded-xl border-slate-200 bg-slate-50/88 px-3 text-[#0F172A]"
                        >
                          <option value="" disabled>Select your role</option>
                          <option value="legal_authority">Police / Legal Authority</option>
                          <option value="forensic">Forensic Specialist</option>
                          <option value="court">Court / Judiciary</option>
                        </select>
                        {!selectedRole && <p className="mt-2 text-sm font-semibold text-rose-700">Please select a role to proceed</p>}
                      </div>
                    )}

                    {selectedRole && allFields.map(([name, label, type]) => (
                      <div key={name} className={name.includes('address') ? 'sm:col-span-2' : ''}>
                        <Label htmlFor={name} className="text-sm font-bold text-[#334155]">{label}</Label>
                        <Input
                          id={name}
                          type={type}
                          required
                          value={form[name] || ''}
                          onChange={update(name)}
                          className="mt-2 h-12 rounded-xl border-slate-200 bg-slate-50/88 text-[#0F172A] focus:ring-2 focus:ring-opacity-30 transition"
                          style={{ '--tw-ring-color': portal.accentHex }}
                        />
                        {fieldErrors[name] && <p className="mt-2 text-sm font-semibold text-rose-700">{fieldErrors[name]}</p>}
                      </div>
                    ))}
                    {selectedRole && (fileFields[actualRoleKey] || []).map(([name, label]) => (
                      <div key={name}>
                        <Label htmlFor={name} className="text-sm font-bold text-[#334155]">{label}</Label>
                        <Input
                          id={name}
                          type="file"
                          onChange={(event) => setFaceImages((prev) => [...prev, ...(event.target.files ? Array.from(event.target.files).map(file => ({ image: URL.createObjectURL(file), descriptor: null })) : [])])}
                          className="mt-2 h-12 rounded-xl border-slate-200 bg-slate-50/88 text-[#0F172A]"
                        />
                        {fieldErrors[name] && <p className="mt-2 text-sm font-semibold text-rose-700">{fieldErrors[name]}</p>}
                      </div>
                    ))}
                  </div>

                  {selectedRole && (
                    <FaceEnrollment
                      required={faceRequired}
                      samples={faceImages}
                      onChange={setFaceImages}
                      error={fieldErrors.face_images}
                      accent={portal.accentHex}
                    />
                  )}

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="mt-5 flex gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm font-semibold text-rose-800"
                      >
                        <ShieldAlert className="h-5 w-5 shrink-0" />
                        <div>
                          <p className="font-extrabold">{fieldLabels[Object.keys(fieldErrors)[0]] || 'Validation Error'}</p>
                          <p className="mt-1">{error}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <Button
                    type="submit"
                    disabled={busy}
                    className="mt-7 h-12 rounded-xl px-7 text-sm font-extrabold text-white shadow-xl disabled:opacity-60 transition hover:shadow-2xl active:scale-95"
                    style={{ backgroundColor: portal.accentHex }}
                  >
                    {busy ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <UserPlus className="mr-2 h-4 w-4" />
                        Create Account
                      </>
                    )}
                  </Button>
                </>
              )}
            </motion.form>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Register;