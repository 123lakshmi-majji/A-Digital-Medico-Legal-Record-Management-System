// src/services/clinicService.js
import axios from 'axios';
import { getUsers } from './adminStorageService';
import { emitDataChange, getLocalData, setLocalData } from './eventDispatcher';

// ---- Configuration ----
const gatewayBase =
  process.env.REACT_APP_GATEWAY_API_URL ||
  process.env.REACT_APP_CLINIC_API_URL ||
  'http://127.0.0.1:5000/api';

const clinicApi = axios.create({
  baseURL: `${gatewayBase.replace(/\/$/, '')}/clinic`,
});

const unwrap = (request) => request.then((response) => response.data);

// ---- LocalStorage keys ----
const LS_APPOINTMENTS = 'medilex_appointments';
const LS_RECORDS = 'medilex_records';
const LS_LAB_TESTS = 'medilex_lab_tests';
const LS_DOCTORS = 'medilex_doctors';

// ---- Generate slots dynamically ----
const generateSlotsForDoctor = (doctorId) => {
  const slots = [];
  const now = new Date();
  for (let day = 0; day < 3; day++) {
    const date = new Date(now);
    date.setDate(date.getDate() + day);
    const dateStr = date.toISOString().slice(0, 10);
    slots.push({ date: dateStr, time: '09:00 AM' });
    slots.push({ date: dateStr, time: '11:00 AM' });
    slots.push({ date: dateStr, time: '02:00 PM' });
  }
  return slots;
};

// ---- Normalise lab tests ----
const normalizeLabTest = (test) => {
  if (!test) return test;
  const result = { ...test };
  if (!result.resultFiles) result.resultFiles = [];
  if (!Array.isArray(result.resultFiles)) result.resultFiles = [result.resultFiles];
  if (!result.resultFileNames) result.resultFileNames = [];
  if (!Array.isArray(result.resultFileNames)) result.resultFileNames = [result.resultFileNames];
  return result;
};

const normalizeLabTests = (tests) => (tests || []).map(normalizeLabTest);

// ---- Helper: try backend, fallback to localStorage with events ----
const withFallback = async (fn, localKey, fallbackFn, eventName) => {
  try {
    const result = await fn();
    if (localKey && result !== undefined) {
      setLocalData(localKey, result);
      if (eventName) emitDataChange(eventName, { data: result });
    }
    return result;
  } catch (error) {
    console.warn(`⚠️ Backend failed for ${localKey}, using localStorage fallback:`, error.message);
    const data = await fallbackFn();
    if (data && data.length > 0) {
      setLocalData(localKey, data);
      if (eventName) emitDataChange(eventName, { data });
    } else {
      const existing = getLocalData(localKey);
      if (existing && existing.length > 0) {
        if (eventName) emitDataChange(eventName, { data: existing });
        return existing;
      }
    }
    if (eventName) emitDataChange(eventName, { data });
    return data;
  }
};

// ---- Build a complete lab test object ----
const buildLabTest = (payload) => {
  return {
    id: payload.id || `lab-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    patientId: payload.patientId || '',   // ✅ Always include patientId
    patientName: payload.patientName || 'Unknown Patient',
    testName: payload.testName || 'Unnamed Test',
    urgency: payload.urgency || 'Normal',
    doctorId: payload.doctorId || '',
    doctorName: payload.doctorName || 'Unknown Doctor',
    status: payload.status || 'Pending',
    requestedDate: payload.requestedDate || new Date().toISOString().split('T')[0],
    recordId: payload.recordId || '',
    appointmentId: payload.appointmentId || '',
    createdAt: payload.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    resultText: payload.resultText || '',
    resultFileData: payload.resultFileData || '',
    resultFileName: payload.resultFileName || '',
  };
};

// ---- Main service ----
export const clinicService = {
  register: (payload) => unwrap(clinicApi.post('/auth/register', payload)),
  login: (payload) => unwrap(clinicApi.post('/auth/login', payload)),

  // ---- Doctors ----
  getDoctors: async () => {
    const buildDoctorList = async () => {
      const users = await getUsers();
      return users
        .filter(user => user.role === 'doctor')
        .map(user => ({
          id: user.id,
          name: user.name || user.full_name || 'Dr. Unknown',
          specialty: user.specialty || 'General Medicine',
          consultationFee: user.consultationFee || '$150',
          slots: generateSlotsForDoctor(user.id),
        }));
    };
    const userDoctors = await buildDoctorList();
    if (userDoctors.length > 0) {
      setLocalData(LS_DOCTORS, userDoctors);
      emitDataChange('doctorsUpdated', { data: userDoctors });
      return userDoctors;
    }
    try {
      const backendDoctors = await unwrap(clinicApi.get('/doctors'));
      if (Array.isArray(backendDoctors) && backendDoctors.length > 0) {
        setLocalData(LS_DOCTORS, backendDoctors);
        emitDataChange('doctorsUpdated', { data: backendDoctors });
        return backendDoctors;
      }
    } catch (error) {
      const cached = getLocalData(LS_DOCTORS, []);
      if (cached.length > 0) {
        emitDataChange('doctorsUpdated', { data: cached });
        return cached;
      }
    }
    return [];
  },

  // ---- Appointments ----
  getAppointments: async (params = {}) => {
    const fallback = () => {
      let all = getLocalData(LS_APPOINTMENTS) || [];
      if (params.patientId) all = all.filter(apt => String(apt.patientId) === String(params.patientId));
      if (params.doctorId) all = all.filter(apt => String(apt.doctorId) === String(params.doctorId));
      all.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      return all;
    };
    return withFallback(
      () => unwrap(clinicApi.get('/appointments', { params })),
      LS_APPOINTMENTS,
      fallback,
      'appointmentsUpdated'
    );
  },

  bookAppointment: async (payload) => {
    const newApt = {
      id: `apt-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      ...payload,
      status: payload.status || 'Pending',
      createdAt: new Date().toISOString(),
    };
    try {
      const doctors = await clinicService.getDoctors();
      const doctor = doctors.find(d => String(d.id) === String(payload.doctorId));
      if (doctor) newApt.doctorName = doctor.name;
    } catch (e) {}
    let all = getLocalData(LS_APPOINTMENTS) || [];
    all.push(newApt);
    setLocalData(LS_APPOINTMENTS, all);
    emitDataChange('appointmentsUpdated', { data: all });
    try {
      const data = await unwrap(clinicApi.post('/appointments', payload));
      const updatedAll = getLocalData(LS_APPOINTMENTS) || [];
      const idx = updatedAll.findIndex(apt => apt.id === newApt.id);
      if (idx !== -1) {
        updatedAll[idx] = { ...updatedAll[idx], ...data };
        setLocalData(LS_APPOINTMENTS, updatedAll);
        emitDataChange('appointmentsUpdated', { data: updatedAll });
      }
      return data;
    } catch (error) {
      return newApt;
    }
  },

  updateAppointment: async (id, payload) => {
    try {
      const data = await unwrap(clinicApi.patch(`/appointments/${id}`, payload));
      const all = getLocalData(LS_APPOINTMENTS) || [];
      const idx = all.findIndex(apt => apt.id === id);
      if (idx !== -1) { all[idx] = { ...all[idx], ...payload }; setLocalData(LS_APPOINTMENTS, all); }
      emitDataChange('appointmentsUpdated', { data: all });
      return data;
    } catch (error) {
      const all = getLocalData(LS_APPOINTMENTS) || [];
      const idx = all.findIndex(apt => apt.id === id);
      if (idx === -1) throw new Error('Appointment not found');
      all[idx] = { ...all[idx], ...payload };
      setLocalData(LS_APPOINTMENTS, all);
      emitDataChange('appointmentsUpdated', { data: all });
      return all[idx];
    }
  },

  // ---- Medical Records ----
  getRecords: async (params = {}) => {
    const fallback = () => {
      let records = getLocalData(LS_RECORDS) || [];
      if (params.patientId) records = records.filter(r => String(r.patientId) === String(params.patientId));
      if (params.doctorId) records = records.filter(r => String(r.doctorId) === String(params.doctorId));
      return records;
    };
    return withFallback(
      () => unwrap(clinicApi.get('/records', { params })),
      LS_RECORDS,
      fallback,
      'recordsUpdated'
    );
  },

  saveRecord: async (payload) => {
    const newRecord = {
      ...payload,
      id: payload.id || `rec-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      createdAt: payload.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    let all = getLocalData(LS_RECORDS) || [];
    const existingIdx = all.findIndex(r => r.id === newRecord.id);
    if (existingIdx !== -1) {
      all[existingIdx] = newRecord;
    } else {
      all.push(newRecord);
    }
    setLocalData(LS_RECORDS, all);
    emitDataChange('recordsUpdated', { data: all });

    try {
      const data = await unwrap(clinicApi.post('/records', payload));
      const updated = getLocalData(LS_RECORDS) || [];
      const idx = updated.findIndex(r => r.id === newRecord.id);
      if (idx !== -1) {
        updated[idx] = { ...updated[idx], ...data };
        setLocalData(LS_RECORDS, updated);
        emitDataChange('recordsUpdated', { data: updated });
      }
      return data;
    } catch (error) {
      console.warn('⚠️ Backend saveRecord failed – using localStorage fallback:', error.message);
      return newRecord;
    }
  },

  // ---- Lab Tests (optimistic save with file support) ----
  getLabTests: async (params = {}) => {
    const fallback = () => {
      let tests = getLocalData(LS_LAB_TESTS) || [];
      if (params.patientId) tests = tests.filter(t => String(t.patientId) === String(params.patientId));
      return normalizeLabTests(tests);
    };
    return withFallback(
      () => unwrap(clinicApi.get('/lab-tests', { params })).then(normalizeLabTests),
      LS_LAB_TESTS,
      fallback,
      'labTestsUpdated'
    );
  },

  createLabTest: async (payload) => {
    // 🔍 Log payload to verify patientId
    console.log('📦 createLabTest payload:', payload);
    const newTest = buildLabTest(payload);
    console.log('📦 Created lab test object:', newTest);

    let all = getLocalData(LS_LAB_TESTS) || [];
    const existingIdx = all.findIndex(t => t.id === newTest.id);
    if (existingIdx !== -1) {
      all[existingIdx] = newTest;
    } else {
      all.push(newTest);
    }
    setLocalData(LS_LAB_TESTS, all);
    emitDataChange('labTestsUpdated', { data: all });

    try {
      const created = await unwrap(clinicApi.post('/lab-tests', payload));
      const normalized = normalizeLabTest(created);
      const updated = getLocalData(LS_LAB_TESTS) || [];
      const idx = updated.findIndex(t => t.id === newTest.id);
      if (idx !== -1) {
        updated[idx] = { ...updated[idx], ...normalized };
        setLocalData(LS_LAB_TESTS, updated);
        emitDataChange('labTestsUpdated', { data: updated });
      }
      return normalized;
    } catch (error) {
      console.warn('⚠️ Backend createLabTest failed – using localStorage fallback:', error.message);
      return normalizeLabTest(newTest);
    }
  },

  // ---- updateLabTest: supports plain object or FormData ----
  updateLabTest: async (id, payload) => {
    const isFormData = payload instanceof FormData;
    let updateData = {};

    if (isFormData) {
      for (let [key, value] of payload.entries()) {
        if (key === 'resultPdf') continue;
        updateData[key] = value;
      }
    } else {
      updateData = payload;
    }

    let all = getLocalData(LS_LAB_TESTS) || [];
    const idx = all.findIndex(t => t.id === id);
    if (idx === -1) throw new Error('Lab test not found');

    const test = all[idx];
    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        test[key] = updateData[key];
      }
    });

    if (isFormData && payload.has('resultPdf')) {
      const file = payload.get('resultPdf');
      if (file && file instanceof File) {
        const reader = new FileReader();
        const base64Data = await new Promise((resolve) => {
          reader.onload = (e) => resolve(e.target.result);
          reader.readAsDataURL(file);
        });
        test.resultFileData = base64Data;
        test.resultFileName = file.name;
        if (!test.resultFiles) test.resultFiles = [];
        test.resultFiles.push(base64Data);
        if (!test.resultFileNames) test.resultFileNames = [];
        test.resultFileNames.push(file.name);
      }
    }

    all[idx] = test;
    setLocalData(LS_LAB_TESTS, all);
    emitDataChange('labTestsUpdated', { data: all });

    try {
      const response = await clinicApi.patch(`/lab-tests/${id}`, payload, {
        headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
      });
      const data = normalizeLabTest(response.data);
      const updated = getLocalData(LS_LAB_TESTS) || [];
      const updatedIdx = updated.findIndex(t => t.id === id);
      if (updatedIdx !== -1) {
        updated[updatedIdx] = { ...updated[updatedIdx], ...data };
        setLocalData(LS_LAB_TESTS, updated);
        emitDataChange('labTestsUpdated', { data: updated });
      }
      return data;
    } catch (error) {
      console.warn('⚠️ Backend updateLabTest failed – using localStorage fallback:', error.message);
      return normalizeLabTest(test);
    }
  },

  updateLabTestResult: async (testId, { resultFiles, resultFileNames, resultNotes, status = 'Completed' }) => {
    return clinicService.updateLabTest(testId, { status, resultNotes, resultFiles, resultFileNames });
  },

  getFullReport: (patientId) => unwrap(clinicApi.get(`/report/${patientId}`)),
};

// ---- Export helpers ----
export const getDisplayName = (user) =>
  user?.full_name || user?.name || user?.email || '';

export const getStableUserId = (user) =>
  String(user?.id || user?.patient_id || user?.doctor_id || user?.email || '').trim();