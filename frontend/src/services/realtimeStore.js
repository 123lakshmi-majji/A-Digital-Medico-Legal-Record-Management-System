const CURRENT_USER_KEY = 'currentUser';
const REGISTERED_USERS_KEY = 'registeredUsers';
const APPOINTMENTS_KEY = 'appointments';
const MEDICAL_RECORDS_KEY = 'medicalRecords';

export const realtimeEvents = {
  currentUser: 'mlrs:currentUserChanged',
  appointments: 'mlrs:appointmentsChanged',
  medicalRecords: 'mlrs:medicalRecordsChanged'
};

const readJSON = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const writeJSON = (key, value, eventName) => {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent(eventName, { detail: value }));
};

export const getUserId = (user) =>
  String(user?.id || user?.patient_id || user?.doctor_id || user?.email || '').trim();

export const normalizeUser = (user = {}) => ({
  ...user,
  id: user.id || user.patient_id || user.doctor_id || user.email || `USER-${Date.now()}`,
  name: user.name || user.full_name || '',
  full_name: user.full_name || user.name || '',
  email: user.email || '',
  role: user.role || ''
});

export const getCurrentUser = () => normalizeUser(readJSON(CURRENT_USER_KEY, null) || {});

export const setCurrentUser = (user) => {
  const nextUser = normalizeUser(user);
  writeJSON(CURRENT_USER_KEY, nextUser, realtimeEvents.currentUser);
  return nextUser;
};

export const saveRegisteredUser = (user, password, previousEmail) => {
  const nextUser = normalizeUser(user);
  const users = readJSON(REGISTERED_USERS_KEY, []);
  const storedUser = users.find((item) =>
    item.email === previousEmail || item.email === nextUser.email || item.id === nextUser.id
  );
  const mergedUser = {
    ...(storedUser || {}),
    ...nextUser,
    ...(password ? { password } : {})
  };

  writeJSON(
    REGISTERED_USERS_KEY,
    [
      ...users.filter((item) =>
        item.email !== previousEmail &&
        item.email !== nextUser.email &&
        item.id !== nextUser.id
      ),
      mergedUser
    ],
    realtimeEvents.currentUser
  );

  if (nextUser.role === 'patient') {
    localStorage.setItem('patientData', JSON.stringify({
      id: nextUser.patient_id || nextUser.id,
      name: nextUser.name,
      phone: nextUser.phone || nextUser.phone_number || '',
      email: nextUser.email,
      age: nextUser.age,
      gender: nextUser.gender || '',
      address: nextUser.address || ''
    }));
  }

  return mergedUser;
};

export const getAppointments = () => readJSON(APPOINTMENTS_KEY, []);

export const upsertAppointment = (appointment) => {
  const appointments = getAppointments();
  const nextAppointment = {
    ...appointment,
    id: appointment.id || `APT-${Date.now()}`,
    updatedAt: new Date().toISOString()
  };
  const nextAppointments = [
    ...appointments.filter((item) => String(item.id) !== String(nextAppointment.id)),
    nextAppointment
  ];
  writeJSON(APPOINTMENTS_KEY, nextAppointments, realtimeEvents.appointments);
  return nextAppointment;
};

const recordsAsObject = () => {
  const stored = readJSON(MEDICAL_RECORDS_KEY, {});
  if (!Array.isArray(stored)) return stored || {};

  return stored.reduce((recordsByPatient, record) => {
    const patientId = String(record.patientId || record.patient_id || 'PT1001');
    recordsByPatient[patientId] = [...(recordsByPatient[patientId] || []), record];
    return recordsByPatient;
  }, {});
};

export const getMedicalRecordsByPatient = (patientId) => {
  const recordsByPatient = recordsAsObject();
  return recordsByPatient[String(patientId)] || [];
};

export const getAllMedicalRecords = () => Object.values(recordsAsObject()).flat();

export const upsertMedicalRecord = (record) => {
  const patientId = String(record.patientId || record.patient_id || '').trim();
  if (!patientId) return null;

  const recordsByPatient = recordsAsObject();
  const nextRecord = {
    ...record,
    patientId,
    id: record.id || `MR${Date.now()}`,
    updatedAt: new Date().toISOString(),
    createdAt: record.createdAt || new Date().toISOString()
  };

  recordsByPatient[patientId] = [
    ...(recordsByPatient[patientId] || []).filter((item) => String(item.id) !== String(nextRecord.id)),
    nextRecord
  ];

  writeJSON(MEDICAL_RECORDS_KEY, recordsByPatient, realtimeEvents.medicalRecords);
  return nextRecord;
};

export const subscribeToRealtime = (keys, callback) => {
  const eventNames = keys.map((key) => realtimeEvents[key]).filter(Boolean);
  const handleEvent = () => callback();
  const handleStorage = (event) => {
    if (
      (keys.includes('currentUser') && [CURRENT_USER_KEY, REGISTERED_USERS_KEY].includes(event.key)) ||
      (keys.includes('appointments') && event.key === APPOINTMENTS_KEY) ||
      (keys.includes('medicalRecords') && event.key === MEDICAL_RECORDS_KEY)
    ) {
      callback();
    }
  };

  eventNames.forEach((eventName) => window.addEventListener(eventName, handleEvent));
  window.addEventListener('storage', handleStorage);

  return () => {
    eventNames.forEach((eventName) => window.removeEventListener(eventName, handleEvent));
    window.removeEventListener('storage', handleStorage);
  };
};
