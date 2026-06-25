const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'clinic-db.json');

const initialData = {
  users: [],
  appointments: [],
  medicalRecords: [],
  labTests: []
};

const ensureDb = () => {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2));
  }
};

const readDb = () => {
  ensureDb();
  try {
    return { ...initialData, ...JSON.parse(fs.readFileSync(DB_PATH, 'utf8')) };
  } catch {
    fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2));
    return { ...initialData };
  }
};

const writeDb = (data) => {
  ensureDb();
  fs.writeFileSync(DB_PATH, JSON.stringify({ ...initialData, ...data }, null, 2));
};

const publicUser = (user) => {
  const { passwordHash, password, ...safeUser } = user || {};
  return safeUser;
};

const userId = (role) => `${String(role || 'user').toUpperCase()}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

const normalizeRole = (role) => (role === 'lab' ? 'lab_specialist' : role);

const registerUser = async (payload) => {
  const db = readDb();
  const email = String(payload.email || '').trim().toLowerCase();
  if (!email || !payload.password || !payload.full_name) {
    const error = new Error('Full name, email, and password are required.');
    error.status = 400;
    throw error;
  }
  if (db.users.some((user) => user.email === email)) {
    const error = new Error('Email is already registered.');
    error.status = 409;
    throw error;
  }

  const role = normalizeRole(payload.role || 'patient');
  const now = new Date().toISOString();
  const user = {
    id: payload.id || payload.patient_id || payload.medical_registration_number || payload.employee_id || userId(role),
    full_name: payload.full_name,
    name: payload.full_name,
    email,
    role,
    phone_number: payload.phone_number || payload.phone || '',
    date_of_birth: payload.date_of_birth || '',
    health_condition: payload.health_condition || payload.condition || '',
    specialization: payload.specialization || payload.specialisation || '',
    consultation_fee: payload.consultation_fee || payload.consultationFee || '',
    department: payload.department || '',
    status: 'active',
    createdAt: now,
    updatedAt: now,
    passwordHash: await bcrypt.hash(payload.password, 10)
  };

  db.users.push(user);
  writeDb(db);
  return publicUser(user);
};

const loginUser = async ({ email, password, role }) => {
  const db = readDb();
  const requestedRole = normalizeRole(role);
  const user = db.users.find((item) =>
    item.email === String(email || '').trim().toLowerCase() &&
    (!requestedRole || item.role === requestedRole)
  );
  if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) {
    const error = new Error('Invalid credentials.');
    error.status = 401;
    throw error;
  }
  return publicUser(user);
};

module.exports = {
  readDb,
  writeDb,
  publicUser,
  registerUser,
  loginUser,
  normalizeRole
};
