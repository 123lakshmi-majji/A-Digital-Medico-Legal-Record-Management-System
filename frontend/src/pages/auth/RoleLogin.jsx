import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, ShieldCheck, Clock, Lock, Users, Loader2, Camera } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { authService } from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { getRoleHome } from '../../utils/roles';
import { portalRoles } from '../../utils/publicContent';
import { getPermissions } from '../../services/adminStorageService';
import { extractFaceDescriptor, preloadFaceModels } from '../../utils/faceUtils';

const allowedRoles = ['admin', 'doctor', 'patient', 'legal', 'lab_specialist', 'forensic', 'court'];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---- Helper to get local user ----
const getLocalUser = (email, role) => {
  try {
    const users = JSON.parse(localStorage.getItem('medilex_users') || '[]');
    return users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.role === role);
  } catch { return null; }
};

// ---- Local face verification (BALANCED threshold = 0.35) ----
const normalizeDescriptor = (desc) => {
  const norm = Math.sqrt(desc.reduce((s, v) => s + v * v, 0));
  return norm === 0 ? desc : desc.map(v => v / norm);
};
const euclideanDistance = (a, b) => {
  if (!a || !b || a.length !== b.length) return Infinity;
  return Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));
};
const verifyFaceLocal = (descriptor, storedDescriptors, threshold = 0.35) => {
  if (!descriptor || storedDescriptors.length === 0) return false;
  const inputNorm = Math.sqrt(descriptor.reduce((s, v) => s + v * v, 0));
  if (inputNorm < 0.001) return false;
  const normalizedInput = normalizeDescriptor(descriptor);
  for (const stored of storedDescriptors) {
    const dist = euclideanDistance(normalizedInput, stored);
    if (dist < threshold) return true;
  }
  return false;
};

const RoleLogin = () => {
  const { role: roleKey } = useParams();
  const portal = portalRoles[roleKey];
  const navigate = useNavigate();
  const { completeLogin } = useAuth();
  const { t } = useTranslation();
  const [selectedRole, setSelectedRole] = useState(roleKey === 'doctor' ? 'doctor' : roleKey);
  const [subRole, setSubRole] = useState('legal_authority');
  const [email, setEmail] = useState(() => {
    if (roleKey === 'admin') return 'admin@medilex.com';
    return portal?.demoEmail || '';
  });
  const [password, setPassword] = useState('');
  const [authorityId, setAuthorityId] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [faceMode, setFaceMode] = useState(false);
  const [faceSessionId, setFaceSessionId] = useState(null);
  const [faceImage, setFaceImage] = useState(null);
  const [faceLoading, setFaceLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loginMethod, setLoginMethod] = useState('password');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const loginBackendRole =
    roleKey === 'doctor' ? selectedRole :
    roleKey === 'legal' ? subRole :
    (roleKey || 'admin');

  const idRequiredRoles = new Set(['legal', 'forensic', 'court']);

  const getIdLabel = () => {
    if (roleKey === 'legal') {
      switch (subRole) {
        case 'legal_authority': return 'Authority ID';
        case 'forensic': return 'Forensic ID / Lab Registration No.';
        case 'court': return 'Bar Council ID / Judge ID';
        default: return 'ID Number';
      }
    }
    if (roleKey === 'forensic') return 'Forensic ID / Lab Registration No.';
    if (roleKey === 'court') return 'Bar Council ID / Judge ID';
    return 'Authority ID';
  };

  const backgroundStyle = useMemo(
    () => ({
      backgroundImage: `url('${portal?.loginImage || ''}')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundAttachment: 'fixed'
    }),
    [portal]
  );

  if (!portal || !allowedRoles.includes(roleKey)) return <Navigate to="/login" replace />;

  // ---------- Password Login ----------
  const handlePasswordLogin = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    if (!trimmedEmail) { setError(t('email_required')); setBusy(false); return; }
    if (!emailPattern.test(trimmedEmail)) { setError(t('invalid_email')); setBusy(false); return; }
    if (!trimmedPassword) { setError(t('password_required')); setBusy(false); return; }
    if (idRequiredRoles.has(roleKey) && !authorityId.trim()) {
      setError(`${getIdLabel()} is required...`);
      setBusy(false);
      return;
    }

    try {
      const data = await authService.login(
        trimmedEmail,
        trimmedPassword,
        loginBackendRole,
        idRequiredRoles.has(roleKey) ? authorityId.trim() : null,
        'password'
      );

      if (data?.nextStep === 'complete') {
        completeLogin(data);
        await storePermissions(data.user.role);
        navigate(getRoleHome(data.user.role), { replace: true });
        return;
      } else if (data?.nextStep === 'pending_approval') {
        setError(data.message || t('account_pending_approval'));
      } else {
        setError(data?.message || data?.detail || 'Invalid credentials');
      }
    } catch (err) {
      console.error('❌ Password login error:', err);
      const localUser = getLocalUser(trimmedEmail, loginBackendRole);
      if (localUser && localUser.password === trimmedPassword) {
        console.warn('⚠️ Backend failed, logging in with local user.');
        const { password: _, ...userWithoutPassword } = localUser;
        localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword));
        completeLogin({
          accessToken: `mock-token-${Date.now()}`,
          refreshToken: `mock-refresh-${Date.now()}`,
          user: userWithoutPassword
        });
        await storePermissions(localUser.role);
        navigate(getRoleHome(localUser.role), { replace: true });
        setBusy(false);
        return;
      }
      setError(err?.response?.data?.message || err?.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  // ---------- Face Login ----------
  const startFaceLogin = async () => {
    setError('');
    setCameraError('');

    if (!email.trim()) { setError(t('email_required')); return; }
    if (!emailPattern.test(email.trim())) { setError(t('invalid_email')); return; }
    if (idRequiredRoles.has(roleKey) && !authorityId.trim()) {
      setError(`${getIdLabel()} is required...`);
      return;
    }

    setFaceLoading(true);
    try {
      await preloadFaceModels();
      console.log('✅ Face models preloaded successfully');
    } catch (modelErr) {
      console.error('Failed to preload face models:', modelErr);
      setError('Failed to load face recognition models. Please check your internet connection.');
      setFaceLoading(false);
      return;
    }

    setLoginMethod('face');
    try {
      const data = await authService.startFaceLogin(
        email.trim(),
        loginBackendRole,
        idRequiredRoles.has(roleKey) ? authorityId.trim() : null
      );
      if (!data?.session_id && !data?.sessionId) {
        throw new Error('Face login session could not be initialized.');
      }
      setFaceSessionId(data.session_id || data.sessionId);
      setFaceMode(true);
      await startCamera();
    } catch (err) {
      console.error('Face login start failed:', err);
      setError(err?.response?.data?.message || err?.message || 'Face login failed to start. Please try again.');
      setFaceMode(false);
      setFaceSessionId(null);
      setLoginMethod('password');
    } finally {
      setFaceLoading(false);
    }
  };

  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) {
      setCameraError('Unable to capture image.');
      return;
    }
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = Math.min(width, 960);
    canvas.height = Math.min(height, 720);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL('image/jpeg', 0.95);
    setFaceImage(image);
  };

  const confirmAndVerify = async () => {
    if (!faceSessionId || !faceImage) {
      setError('Please capture a face image before verification.');
      return;
    }

    setFaceLoading(true);
    setError('');

    try {
      // 1. Extract descriptor
      let descriptor = null;
      try {
        descriptor = await extractFaceDescriptor(faceImage);
      } catch (extractErr) {
        console.warn('Descriptor extraction failed:', extractErr.message);
        setError('Could not extract face features. Ensure your face is clearly visible and well-lit.');
        setFaceLoading(false);
        return;
      }

      if (!descriptor) {
        setError('No face detected in the image. Please try again.');
        setFaceLoading(false);
        return;
      }

      // 2. Verify with backend (if available)
      let data;
      try {
        data = await authService.faceVerify(
          faceSessionId,
          null,
          { blink_detected: true, head_movement_detected: true },
          descriptor
        );
      } catch (verifyErr) {
        console.error('Face verification error (backend):', verifyErr);
        // Backend failed – use local verification
        const storedDescriptors = JSON.parse(localStorage.getItem(`face_descriptors_${email.trim().toLowerCase()}`) || '[]');
        if (storedDescriptors.length === 0) {
          setError('No face enrolled for this user. Please register with face first.');
          setFaceLoading(false);
          return;
        }
        const matched = verifyFaceLocal(descriptor, storedDescriptors, 0.35);
        if (!matched) {
          setError('Face does not match. Please try again.');
          setFaceLoading(false);
          return;
        }
        // Local match – get user
        const localUser = getLocalUser(email.trim(), loginBackendRole);
        if (!localUser) {
          setError('User not found locally.');
          setFaceLoading(false);
          return;
        }
        const { password: _, ...userWithoutPassword } = localUser;
        localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword));
        completeLogin({
          accessToken: `mock-token-${Date.now()}`,
          refreshToken: `mock-refresh-${Date.now()}`,
          user: userWithoutPassword
        });
        await storePermissions(localUser.role);
        navigate(getRoleHome(localUser.role), { replace: true });
        setFaceLoading(false);
        return;
      }

      if (!data?.user) {
        throw new Error(data?.message || 'Face verification failed.');
      }

      completeLogin(data);
      await storePermissions(data.user.role);
      navigate(getRoleHome(data.user.role), { replace: true });
    } catch (err) {
      console.error('Face verification error:', err);
      setError(err.message || 'Face verification failed.');
      setLoginMethod('password');
      stopCamera();
      setFaceMode(false);
      setFaceSessionId(null);
      setFaceImage(null);
    } finally {
      setFaceLoading(false);
    }
  };

  const cancelFaceLogin = () => {
    stopCamera();
    setFaceMode(false);
    setFaceSessionId(null);
    setFaceImage(null);
    setFaceLoading(false);
    setLoginMethod('password');
  };

  const storePermissions = async (role) => {
    try {
      const permsData = await getPermissions();
      const rolePerms = permsData[role] || [];
      localStorage.setItem('userPermissions', JSON.stringify(rolePerms));
    } catch {
      localStorage.setItem('userPermissions', JSON.stringify([]));
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraError('');
  };

  const startCamera = async () => {
    try {
      setCameraError('');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (cameraErr) {
      console.error('Camera access failed:', cameraErr);
      setCameraError('Camera access denied. Please allow camera permissions.');
      setFaceLoading(false);
      setFaceMode(false);
      setLoginMethod('password');
    }
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // ---------- Render ----------
  return (
    <main className="min-h-screen relative" style={backgroundStyle}>
      <div className="absolute inset-0" style={{ background: 'rgba(182, 177, 198, 0.48)' }} />
      <button
        onClick={() => navigate('/login')}
        className="fixed top-6 left-6 z-50 flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 shadow-lg backdrop-blur-md transition hover:bg-white hover:shadow-xl"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('back')}
      </button>
      <div className="relative min-h-screen flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {/* Left panel */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div>
              <h2 className="text-4xl font-bold text-slate-900 mb-4">
                {portal.label} {t('portal_label_suffix')}
              </h2>
              <p className="text-lg text-slate-800 leading-relaxed">
                {portal.description || t('default_portal_description', { role: portal.label.toLowerCase() })}
              </p>
            </div>
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5" style={{ color: portal.accentHex }} />
                <div>
                  <h3 className="font-semibold text-slate-900">Role-based Access</h3>
                  <p className="text-sm text-slate-700">Strict permissions based on your professional role.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Lock className="h-5 w-5 shrink-0 mt-0.5" style={{ color: portal.accentHex }} />
                <div>
                  <h3 className="font-semibold text-slate-900">End-to-End Encryption</h3>
                  <p className="text-sm text-slate-700">All data is encrypted in transit and at rest.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 shrink-0 mt-0.5" style={{ color: portal.accentHex }} />
                <div>
                  <h3 className="font-semibold text-slate-900">Audit Trail</h3>
                  <p className="text-sm text-slate-700">Every action is logged for compliance and security.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="h-5 w-5 shrink-0 mt-0.5" style={{ color: portal.accentHex }} />
                <div>
                  <h3 className="font-semibold text-slate-900">Multi-tenant Support</h3>
                  <p className="text-sm text-slate-700">Seamless collaboration across teams.</p>
                </div>
              </div>
            </div>
            <div className="pt-4 border-t border-slate-300">
              <p className="text-sm text-slate-800">
                Need help?{' '}
                <Link to="/contact" className="font-semibold text-slate-900 underline hover:no-underline">
                  Contact Support
                </Link>
              </p>
            </div>
          </motion.div>

          {/* Right panel */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="w-full max-w-md mx-auto lg:mx-0 lg:ml-auto"
            style={{
              background: 'rgba(173, 168, 175, 0.72)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid rgba(181, 175, 185, 0.5)',
              borderRadius: '30px',
              padding: '32px 32px',
              boxShadow: '0 30px 80px rgba(0, 0, 0, 0.15)'
            }}
          >
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#64748B]">{portal.label}</p>
                  <h1 className="text-3xl font-bold text-[#0F172A] mt-2">{t('secure_login')}</h1>
                </div>
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${portal.accentHex}20` }}
                >
                  <portal.icon className="h-6 w-6" style={{ color: portal.accentHex }} />
                </div>
              </div>
              <p className="text-sm text-[#475569]">{portal.shortDescription}</p>
            </div>

            {loginMethod === 'password' && (
              <form onSubmit={handlePasswordLogin} className="space-y-5">
                <div>
                  <Label htmlFor="email" className="text-sm font-semibold text-[#0F172A] block mb-2">
                    {t('email')}
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('email_placeholder')}
                    className="w-full h-11 rounded-lg text-[#0F172A] placeholder-[#94A3B8]"
                    style={{
                      background: 'rgba(224, 227, 239, 0.9)',
                      border: '1px solid rgba(203,213,225,0.6)',
                      backdropFilter: 'blur(10px)',
                      WebkitBackdropFilter: 'blur(10px)'
                    }}
                  />
                </div>

                {roleKey === 'legal' && (
                  <div>
                    <Label htmlFor="subRole" className="text-sm font-semibold text-[#0F172A] block mb-2">
                      Select Legal Portal
                    </Label>
                    <select
                      id="subRole"
                      value={subRole}
                      onChange={(e) => setSubRole(e.target.value)}
                      className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3 text-[#0F172A]"
                      style={{
                        background: 'rgba(224, 227, 239, 0.9)',
                        border: '1px solid rgba(203,213,225,0.6)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)'
                      }}
                    >
                      <option value="legal_authority">Police / Legal Authority</option>
                      <option value="forensic">Forensic Specialist</option>
                      <option value="court">Court / Judiciary</option>
                    </select>
                  </div>
                )}

                {roleKey === 'doctor' && (
                  <div>
                    <Label htmlFor="selectedRole" className="text-sm font-semibold text-[#0F172A] block mb-2">
                      Select Role
                    </Label>
                    <select
                      id="selectedRole"
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="w-full h-11 rounded-lg border border-slate-300 bg-white px-3 text-[#0F172A]"
                      style={{
                        background: 'rgba(224, 227, 239, 0.9)',
                        border: '1px solid rgba(203,213,225,0.6)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)'
                      }}
                    >
                      <option value="doctor">Doctor</option>
                      <option value="lab_specialist">Lab Specialist</option>
                    </select>
                  </div>
                )}

                <div>
                  <Label htmlFor="password" className="text-sm font-semibold text-[#0F172A] block mb-2">
                    {t('password')}
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t('password_placeholder')}
                      className="w-full h-11 rounded-lg text-[#0F172A] placeholder-[#94A3B8] pr-12"
                      style={{
                        background: 'rgba(201, 202, 216, 0.9)',
                        border: '1px solid rgba(176, 155, 155, 0.6)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-2.5 text-[#64748B] hover:text-[#0F172A]"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                {idRequiredRoles.has(roleKey) && (
                  <div>
                    <Label htmlFor="authorityId" className="text-sm font-semibold text-[#0F172A] block mb-2">
                      {getIdLabel()}
                    </Label>
                    <Input
                      id="authorityId"
                      type="text"
                      value={authorityId}
                      onChange={(e) => setAuthorityId(e.target.value)}
                      placeholder={`Enter ${getIdLabel().toLowerCase()}`}
                      className="w-full h-11 rounded-lg text-[#0F172A] placeholder-[#94A3B8]"
                      style={{
                        background: 'rgba(224, 227, 239, 0.9)',
                        border: '1px solid rgba(203,213,225,0.6)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)'
                      }}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <label className="flex items-center gap-2 text-[#475569]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={() => setRememberMe((v) => !v)}
                      className="h-4 w-4 rounded"
                      style={{ accentColor: portal.accentHex }}
                    />
                    {t('remember_me')}
                  </label>
                  <Link to="/contact" className="font-semibold text-[#2563EB] hover:text-[#1D4ED8]">
                    {t('forgot_password')}
                  </Link>
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="rounded-lg p-3 text-sm font-semibold"
                      style={{
                        background: 'rgba(244,63,94,0.12)',
                        border: '1px solid rgba(244,63,94,0.25)',
                        color: '#DC2626'
                      }}
                    >
                      {error}
                      {error.includes('register') && (
                        <Link to={`/register/${roleKey}`} className="ml-2 font-bold text-blue-600 underline">
                          Register now
                        </Link>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                <Button
                  type="submit"
                  disabled={busy}
                  className="w-full h-12 rounded-lg font-semibold text-white text-base transition-all duration-300 hover:shadow-lg active:scale-95"
                  style={{
                    background: `linear-gradient(135deg, ${portal.accentHex}, ${portal.accentHex}dd)`,
                    boxShadow: `0 15px 35px ${portal.accentHex}40`
                  }}
                >
                  {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : t('sign_in_securely')}
                </Button>

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/20"></div>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-transparent px-2 text-[#64748B]">Or</span>
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={startFaceLogin}
                  disabled={faceLoading}
                  className="w-full h-12 rounded-lg font-semibold text-white text-base transition-all duration-300 hover:shadow-lg active:scale-95"
                  style={{
                    background: `linear-gradient(135deg, ${portal.accentHex}dd, ${portal.accentHex}aa)`,
                    boxShadow: `0 15px 35px ${portal.accentHex}30`
                  }}
                >
                  {faceLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5 mr-2" />}
                  Login with Face
                </Button>
              </form>
            )}

            {loginMethod === 'face' && (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
                  <video ref={videoRef} autoPlay playsInline muted className="aspect-video w-full object-cover bg-black" />
                </div>
                <canvas ref={canvasRef} className="hidden" />
                <div className="grid gap-3 sm:grid-cols-3">
                  <Button
                    type="button"
                    onClick={captureImage}
                    disabled={faceLoading}
                    className="w-full h-11 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition"
                  >
                    Capture
                  </Button>
                  <Button
                    type="button"
                    onClick={confirmAndVerify}
                    disabled={faceLoading || !faceImage}
                    className="w-full h-11 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 transition disabled:opacity-50"
                  >
                    {faceLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cancelFaceLogin}
                    className="w-full h-11 rounded-xl border-slate-300 hover:bg-slate-100 transition"
                  >
                    Cancel
                  </Button>
                </div>
                {cameraError && <p className="text-sm font-semibold text-rose-700">{cameraError}</p>}
                {faceImage && (
                  <div className="mt-3">
                    <p className="text-sm text-slate-600 mb-2">Captured image:</p>
                    <img src={faceImage} alt="Captured selfie" className="w-full rounded-2xl object-cover" />
                  </div>
                )}
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="rounded-lg p-3 text-sm font-semibold"
                      style={{
                        background: 'rgba(244,63,94,0.12)',
                        border: '1px solid rgba(244,63,94,0.25)',
                        color: '#DC2626'
                      }}
                    >
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>
                <Button
                  type="button"
                  onClick={cancelFaceLogin}
                  variant="outline"
                  className="w-full h-11 rounded-xl border-slate-300 hover:bg-slate-100 transition"
                >
                  Back to Password Login
                </Button>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-white/20 text-center text-sm text-[#475569]">
              {t('new_to_portal')}{' '}
              <Link to={`/register/${roleKey}`} className="font-semibold text-[#0F172A] hover:text-[#2563EB] transition-colors">
                {t('create_account')}
              </Link>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#64748B]">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              {t('secured_encryption')}
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  );
};

export default RoleLogin;