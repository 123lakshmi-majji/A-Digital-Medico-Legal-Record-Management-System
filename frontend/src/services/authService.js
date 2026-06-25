// src/services/authService.js
import api from './api';
import { normalizeUser } from './realtimeStore';
import { clearNotifications } from './notificationService';

// ---- Helper: get current user ----
const getCurrentUser = () => {
  try {
    const user = localStorage.getItem('currentUser');
    return user ? JSON.parse(user) : null;
  } catch { return null; }
};

// ---- Helper: get all registered users (direct read) ----
const getRegisteredUsers = () => {
  try {
    const raw = localStorage.getItem('medilex_users');
    if (raw) {
      const users = JSON.parse(raw);
      if (Array.isArray(users) && users.length > 0) return users;
    }
  } catch (e) {
    console.error('⚠️ Error reading medilex_users:', e);
  }
  return [];
};

// ---- Hardcoded fallback users (only used if medilex_users is empty) ----
const FALLBACK_USERS = [
  {
    id: 1,
    email: 'admin@example.com',
    password: 'admin123',
    role: 'admin',
    name: 'Admin User',
    full_name: 'Admin User',
    gender: 'Male',
    date_of_birth: '1985-01-15',
    age: 40,
    phone_number: '9876543210',
  },
  {
    id: 2,
    email: 'patient@example.com',
    password: 'patient123',
    role: 'patient',
    name: 'Patient User',
    full_name: 'Patient User',
    patientId: 'P1001',
    gender: 'Male',
    date_of_birth: '1980-01-01',
    age: 45,
    phone_number: '9876543210',
  },
  {
    id: 3,
    email: 'doctor@example.com',
    password: 'doctor123',
    role: 'doctor',
    name: 'Doctor User',
    full_name: 'Doctor User',
    gender: 'Male',
    date_of_birth: '1975-05-10',
    age: 50,
    phone_number: '8765432109',
    specialty: 'Cardiology',
    consultationFee: '$150',
  },
  {
    id: 5,
    email: 'lab@example.com',
    password: 'lab123',
    role: 'lab_specialist',
    name: 'Lab Specialist',
    full_name: 'Lab Specialist',
    gender: 'Male',
    date_of_birth: '1992-07-11',
    age: 34,
    phone_number: '9876543210',
  },
  {
    id: 4,
    email: 'legal@example.com',
    password: 'legal123',
    role: 'legal_authority',
    name: 'Legal User',
    full_name: 'Legal User',
    gender: 'Female',
    date_of_birth: '1988-03-22',
    age: 38,
  },
  {
    id: 6,
    email: 'forensic@example.com',
    password: 'forensic123',
    role: 'forensic',
    name: 'Forensic User',
    full_name: 'Forensic User',
    gender: 'Female',
    date_of_birth: '1987-09-30',
    age: 39,
  },
  {
    id: 7,
    email: 'court@example.com',
    password: 'court123',
    role: 'court',
    name: 'Court User',
    full_name: 'Court User',
    gender: 'Male',
    date_of_birth: '1978-12-05',
    age: 48,
  },
];

// ---- Role mapping ----
const ROLE_MAP = {
  'lab': 'lab_specialist',
  'legal': 'legal_authority',
  'doctor': 'doctor',
  'patient': 'patient',
  'admin': 'admin',
  'forensic': 'forensic',
  'court': 'court',
};

// ---- Get all users (used for seeding only, not for login) ----
const getAllUsers = () => {
  const registered = getRegisteredUsers();
  if (registered.length > 0) {
    console.log('📦 getAllUsers: returning registered users:', registered.length);
    return registered;
  }
  const raw = localStorage.getItem('medilex_users');
  if (!raw || raw === '[]' || raw === 'null') {
    console.warn('⚠️ getAllUsers: medilex_users is empty, seeding fallback');
    localStorage.setItem('medilex_users', JSON.stringify(FALLBACK_USERS));
    return FALLBACK_USERS;
  }
  return [];
};

// ---- Find user by email, password, and role (USES getRegisteredUsers) ----
const findUserStrict = (email, password, role) => {
  const users = getRegisteredUsers();
  const mappedRole = ROLE_MAP[role] || role;
  console.log('🔍 Looking for user:', email, 'role:', mappedRole);
  console.log('📦 Available users:', users.map(u => ({ email: u.email, role: u.role })));
  return users.find(
    (u) =>
      u.email.toLowerCase() === email.toLowerCase() &&
      u.password === password &&
      u.role === mappedRole
  );
};

// ---- Find user by email + role (for face login) ----
const findUserByEmailAndRole = (email, role) => {
  const users = getRegisteredUsers();
  const mappedRole = ROLE_MAP[role] || role;
  return users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.role === mappedRole
  );
};

// ---- Save/update a user (MERGE, never overwrite) ----
const saveRegisteredUser = (user) => {
  if (!user || !user.email) {
    console.warn('⚠️ saveRegisteredUser: invalid user object', user);
    return;
  }

  try {
    let users = getRegisteredUsers();
    const existingIdx = users.findIndex(
      u => u.email.toLowerCase() === user.email.toLowerCase() && u.role === user.role
    );

    if (existingIdx !== -1) {
      const existing = users[existingIdx];
      const merged = {
        ...user,
        ...existing,
        patient_id: existing.patient_id || user.patient_id || '',
        date_of_birth: existing.date_of_birth || user.date_of_birth || '',
        gender: existing.gender || user.gender || '',
        address: existing.address || user.address || '',
        password: existing.password || user.password || '',
        patientId: existing.patientId || user.patientId || existing.patient_id || '',
      };
      users[existingIdx] = merged;
      console.log('✅ saveRegisteredUser: updated existing user', merged.email);
    } else {
      const newUser = {
        ...user,
        patient_id: user.patient_id || '',
        date_of_birth: user.date_of_birth || '',
        gender: user.gender || '',
        address: user.address || '',
      };
      users.push(newUser);
      console.log('✅ saveRegisteredUser: added new user', newUser.email);
    }

    localStorage.setItem('medilex_users', JSON.stringify(users));
    console.log('📦 medilex_users updated, total users:', users.length);
  } catch (e) {
    console.error('❌ saveRegisteredUser error:', e);
  }
};

// ---- Face descriptor helpers ----
const normalizeDescriptor = (desc) => {
  const norm = Math.sqrt(desc.reduce((sum, val) => sum + val * val, 0));
  if (norm === 0) return desc;
  return desc.map(v => v / norm);
};

const getStoredFaceDescriptors = (email) => {
  const normalizedEmail = email.toLowerCase();
  const key = `face_descriptors_${normalizedEmail}`;
  console.log(`🔍 getStoredFaceDescriptors: looking for key "${key}"`);

  let descriptors = [];

  // 1. Try separate key
  try {
    const data = localStorage.getItem(key);
    if (data) {
      descriptors = JSON.parse(data);
      console.log(`📦 Found ${descriptors.length} descriptors in separate key "${key}"`);
    } else {
      console.log(`⚠️ No data found for key "${key}"`);
    }
  } catch (e) {
    console.error('Error reading descriptors:', e);
  }

  // 2. Fallback: medilex_users
  if (descriptors.length === 0) {
    console.log(`🔍 Fallback: checking medilex_users`);
    const users = getRegisteredUsers();
    const user = users.find(u => u.email.toLowerCase() === normalizedEmail);
    if (user && user.face_descriptors && user.face_descriptors.length > 0) {
      console.log(`✅ Found ${user.face_descriptors.length} descriptors in user object`);
      descriptors = user.face_descriptors;
      try {
        localStorage.setItem(key, JSON.stringify(descriptors));
        console.log(`✅ Migrated descriptors to "${key}"`);
      } catch (e) { /* ignore */ }
    } else {
      console.log(`❌ No face descriptors found in user object`);
    }
  }

  // 3. Validate (filter out near-zero norm)
  const validDescriptors = descriptors
    .map(desc => normalizeDescriptor(desc))
    .filter(desc => {
      const norm = Math.sqrt(desc.reduce((sum, val) => sum + val * val, 0));
      const isValid = norm > 0.001;
      if (!isValid) console.warn('⚠️ Invalid descriptor (near‑zero norm) filtered out.');
      return isValid;
    });

  console.log(`📦 Final valid descriptors count: ${validDescriptors.length}`);
  return validDescriptors;
};

const saveFaceDescriptors = (email, descriptors) => {
  const normalizedEmail = email.toLowerCase();
  const key = `face_descriptors_${normalizedEmail}`;
  console.log(`💾 saveFaceDescriptors called for ${normalizedEmail} with ${descriptors.length} descriptors`);

  const validDescriptors = descriptors
    .map(desc => normalizeDescriptor(desc))
    .filter(desc => {
      const norm = Math.sqrt(desc.reduce((sum, val) => sum + val * val, 0));
      const isValid = norm > 0.001;
      if (!isValid) console.warn('⚠️ Invalid descriptor (near‑zero norm) filtered out.');
      return isValid;
    });

  if (validDescriptors.length === 0) {
    console.warn('⚠️ No valid face descriptors to save.');
    return;
  }

  try {
    localStorage.setItem(key, JSON.stringify(validDescriptors));
    console.log(`✅ Face descriptors saved to separate key "${key}": ${validDescriptors.length} descriptors`);

    const users = getRegisteredUsers();
    const userIndex = users.findIndex(u => u.email.toLowerCase() === normalizedEmail);
    if (userIndex !== -1) {
      users[userIndex].face_descriptors = validDescriptors;
      localStorage.setItem('medilex_users', JSON.stringify(users));
      console.log(`✅ Face descriptors also saved to medilex_users for ${normalizedEmail}`);
    } else {
      console.warn(`⚠️ User not found in medilex_users, cannot save fallback.`);
    }
  } catch (e) {
    console.error('Error saving face descriptors:', e);
  }
};

const hasFaceDescriptors = (email) => {
  const descriptors = getStoredFaceDescriptors(email);
  return descriptors.length > 0;
};

// ---- Face distance and verification (STRICT threshold = 0.25) ----
const euclideanDistance = (a, b) => {
  if (!a || !b || a.length !== b.length) return Infinity;
  return Math.sqrt(a.reduce((sum, val, i) => sum + (val - b[i]) ** 2, 0));
};

const verifyFaceDescriptor = (descriptor, storedDescriptors, threshold = 0.25) => {
  if (!descriptor || storedDescriptors.length === 0) {
    console.log('❌ No descriptor or stored descriptors to compare');
    return false;
  }

  const inputNorm = Math.sqrt(descriptor.reduce((sum, val) => sum + val * val, 0));
  if (inputNorm < 0.001) {
    console.log('❌ Input descriptor has near‑zero norm, rejecting.');
    return false;
  }

  const normalizedInput = normalizeDescriptor(descriptor);
  let bestDistance = Infinity;
  for (const stored of storedDescriptors) {
    const distance = euclideanDistance(normalizedInput, stored);
    console.log(`🔍 Face distance: ${distance.toFixed(4)} (threshold: ${threshold})`);
    if (distance < bestDistance) bestDistance = distance;
    if (distance < threshold) {
      console.log(`✅ Face matched with distance ${distance.toFixed(4)}`);
      return true;
    }
  }
  console.log(`❌ No match (best distance: ${bestDistance.toFixed(4)} >= ${threshold})`);
  return false;
};

// ---- EXPORT ----
export const authService = {
  login: async (email, password, role, authorityId = null, method = 'password') => {
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();
    const mappedRole = ROLE_MAP[role] || role;
    const payload = { email: trimmedEmail, password: trimmedPassword, role: mappedRole, method };
    if (authorityId) payload.authority_id = authorityId;

    try {
      const response = await api.post('/auth/login/start', payload);
      if (response.data?.user) {
        saveRegisteredUser(response.data.user);
        localStorage.setItem('currentUser', JSON.stringify(response.data.user));
      }
      return response.data;
    } catch (error) {
      console.warn('⚠️ Backend login failed, checking registered users...', error.message);
      const mockUser = findUserStrict(trimmedEmail, trimmedPassword, role);
      if (mockUser) {
        const { password: _, ...userWithoutPassword } = mockUser;
        saveRegisteredUser(userWithoutPassword);
        localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword));
        return {
          accessToken: `mock-token-${Date.now()}`,
          refreshToken: `mock-refresh-${Date.now()}`,
          user: normalizeUser(userWithoutPassword),
          nextStep: 'complete'
        };
      }
      console.error('❌ No user found for email:', trimmedEmail, 'role:', role);
      throw new Error('Invalid credentials or role mismatch.');
    }
  },

  startFaceLogin: async (email, role, authorityId = null) => {
    const trimmedEmail = email.trim();
    console.log('🔄 Starting face login for:', trimmedEmail, 'role:', role);

    const user = findUserByEmailAndRole(trimmedEmail, role);
    if (!user) {
      throw new Error('User not found. Please register first.');
    }

    const descriptors = getStoredFaceDescriptors(trimmedEmail);
    console.log(`📦 Descriptors found: ${descriptors.length}`);
    if (descriptors.length === 0) {
      console.warn('⚠️ No face descriptors found. Face verification will fail.');
    }

    const sessionId = `mock-session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem(`face_session_${sessionId}`, JSON.stringify({ email: trimmedEmail, role }));
    console.log(`✅ Created mock session: ${sessionId}`);
    return { session_id: sessionId };
  },

  faceVerify: async (sessionId, faceImage, livenessMetadata = {}, descriptor = null) => {
    console.log(`🔍 faceVerify called with sessionId: ${sessionId}, descriptor provided: ${!!descriptor}`);

    const sessionData = localStorage.getItem(`face_session_${sessionId}`);
    if (!sessionData) {
      throw new Error('Invalid face session. Please restart face login.');
    }

    try {
      const { email, role } = JSON.parse(sessionData);
      console.log('✅ Found mock session for user:', email, 'role:', role);

      const normalizedEmail = email.toLowerCase();
      const storedDescriptors = getStoredFaceDescriptors(normalizedEmail);
      console.log(`📦 Stored descriptors for ${normalizedEmail}:`, storedDescriptors.length);

      if (storedDescriptors.length === 0) {
        localStorage.removeItem(`face_session_${sessionId}`);
        throw new Error('No face registered for this user. Please use password login or register with face.');
      }

      if (!descriptor) {
        throw new Error('Descriptor required for face verification. Please try again.');
      }

      // ---- Strict verification with threshold 0.25 ----
      const matched = verifyFaceDescriptor(descriptor, storedDescriptors, 0.25);
      if (!matched) {
        localStorage.removeItem(`face_session_${sessionId}`);
        throw new Error('Face does not match. Please try again or use password login.');
      }

      let user = findUserByEmailAndRole(email, role);
      if (!user) {
        localStorage.removeItem(`face_session_${sessionId}`);
        throw new Error('User not found. Please register first.');
      }

      const { password: _, ...userWithoutPassword } = user;
      localStorage.removeItem(`face_session_${sessionId}`);
      const normalizedUser = normalizeUser(userWithoutPassword);
      localStorage.setItem('currentUser', JSON.stringify(normalizedUser));
      return {
        accessToken: `mock-token-${Date.now()}`,
        refreshToken: `mock-refresh-${Date.now()}`,
        user: normalizedUser,
        nextStep: 'complete'
      };
    } catch (error) {
      console.error('Face verification error:', error);
      localStorage.removeItem(`face_session_${sessionId}`);
      throw error;
    }
  },

  otpVerify: async (sessionId, otp) => {
    const response = await api.post('/auth/otp/verify', { session_id: sessionId, otp });
    return response.data;
  },

  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  getProfile: async () => {
    const currentUser = localStorage.getItem('currentUser');
    if (currentUser) return JSON.parse(currentUser);
    const response = await api.get('/users/profile');
    return response.data;
  },

  refreshToken: async (refreshToken) => {
    const response = await api.post('/auth/refresh', { refreshToken });
    return response.data;
  },

  logout: async () => {
    const user = getCurrentUser();
    console.log('🔐 Logging out. Current user:', user);

    const userId = user?.id;
    if (userId) {
      clearNotifications(userId);
      const key = `medilex_notifications_${userId}`;
      if (localStorage.getItem(key)) localStorage.removeItem(key);
    }

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('medilex_notifications_')) localStorage.removeItem(key);
    }

    window.dispatchEvent(new CustomEvent('notificationUpdated', {
      detail: { userId: userId || 'all', notifications: [] }
    }));

    localStorage.removeItem('currentUser');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    console.log('🗑️ All user data cleared from localStorage.');

    try {
      const response = await api.post('/auth/logout');
      console.log('✅ Backend logout successful.');
      return response.data;
    } catch (error) {
      console.warn('⚠️ Backend logout failed, but frontend state cleared.', error.message);
      return { success: true, message: 'Logged out locally' };
    }
  },
};

export const faceHelpers = {
  saveFaceDescriptors,
  getStoredFaceDescriptors,
  hasFaceDescriptors,
};

// ---- (Optional) Manual seed function for testing ----
export const seedTestUser = () => {
  const testUser = {
    id: 'test-001',
    email: 'rose@medilex.com',
    password: 'test1234',
    role: 'patient',
    name: 'Rose User',
    full_name: 'Rose User',
    gender: 'Female',
    date_of_birth: '1990-01-01',
    age: 34,
    phone_number: '1234567890',
    face_descriptors: [],
  };
  let users = JSON.parse(localStorage.getItem('medilex_users') || '[]');
  users = users.filter(u => !(u.email === testUser.email && u.role === testUser.role));
  users.push(testUser);
  localStorage.setItem('medilex_users', JSON.stringify(users));
  console.log('✅ Test user seeded:', testUser.email);
};