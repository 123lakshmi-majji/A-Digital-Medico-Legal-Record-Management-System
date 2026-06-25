import { getAllMedicalRecords, upsertMedicalRecord } from './realtimeStore';
import { clinicService, getStableUserId } from './clinicService';

// ---- In-memory fallback stores (for demo) ----
let examinations = [];
let prescriptions = [];
let labResults = [
  { id: 'LAB001', patientName: 'John Doe', testName: 'Blood Test', testDate: '2024-03-15', status: 'Completed', results: { hemoglobin: 14.2, wbc: 7500 }, technician: 'Dr. Smith' },
];
let evidence = [];

// ---- Patients ----
// Get patients for a given doctor: derived from appointments.
export const getPatients = async (doctorId) => {
  try {
    // Use clinicService to get all appointments for this doctor
    const appointments = await clinicService.getAppointments({ doctorId });
    // Build unique patient list from appointments
    const patientMap = new Map();
    appointments.forEach(apt => {
      if (apt.patientId && !patientMap.has(apt.patientId)) {
        patientMap.set(apt.patientId, {
          id: apt.patientId,
          name: apt.patientName || 'Unknown Patient',
          // Add more fields if you store them in the appointment, else placeholders
          age: apt.age || 'N/A',
          gender: apt.gender || 'N/A',
          contact: apt.contact || 'N/A',
          email: apt.email || '',
          caseStatus: apt.status || 'Active',
          // You can also include appointment history later
        });
      }
    });
    return Array.from(patientMap.values());
  } catch (error) {
    console.error('Failed to load patients from appointments:', error);
    return [];
  }
};

// ---- Fallback CRUD for patients (not persisted to backend) ----
export const addPatient = (patient) => {
  console.warn('addPatient not synced to backend; use clinicService.bookAppointment to create association.');
};
export const updatePatient = (updated) => {
  console.warn('updatePatient not synced to backend.');
};
export const deletePatient = (id) => {
  console.warn('deletePatient not synced to backend.');
};

// ---- Examinations ----
export const getExaminations = () => [...examinations];
export const addExamination = (exam) => {
  examinations.push({ ...exam, id: `EX${examinations.length + 1}` });
};

// ---- Prescriptions ----
export const getPrescriptions = () => [...prescriptions];
export const addPrescription = (pres) => {
  prescriptions.push({ ...pres, id: `RX${prescriptions.length + 1}` });
};

// ---- Medical Reports (using realtimeStore) ----
export const getMedicalReports = () => getAllMedicalRecords();
export const addMedicalReport = (report) => upsertMedicalRecord(report);

// ---- Lab Results ----
export const getLabResults = () => [...labResults];
export const addLabResult = (result) => {
  labResults.push({ ...result, id: `LAB${labResults.length + 1}` });
};

// ---- Evidence ----
export const getEvidence = () => [...evidence];
export const addEvidence = (ev) => {
  evidence.push({ ...ev, id: `EVID${evidence.length + 1}` });
};
export const deleteEvidence = (id) => {
  evidence = evidence.filter(e => e.id !== id);
};

// ---- Get single patient by ID ----
export const getPatientById = async (id) => {
  // Option 1: if we have a patients store, use it; but since we derive from appointments, fetch all and filter
  const allPatients = await getPatients(); // but this requires a doctorId – we don't have it.
  // Better: search appointments directly for this patientId
  try {
    const allAppointments = await clinicService.getAppointments({ patientId: id });
    if (allAppointments.length === 0) return null;
    // Return a patient object from the first appointment
    const apt = allAppointments[0];
    return {
      id: apt.patientId,
      name: apt.patientName || 'Unknown',
      age: apt.age || 'N/A',
      gender: apt.gender || 'N/A',
      contact: apt.contact || 'N/A',
      email: apt.email || '',
      caseStatus: apt.status || 'Active',
    };
  } catch (error) {
    console.error('Failed to fetch patient by ID:', error);
    return null;
  }
};