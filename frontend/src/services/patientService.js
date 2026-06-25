// frontend/src/services/patientService.js
const STORAGE_PATIENTS_KEY = 'patient_records';

// Initial realistic patient data (only if empty)
const getInitialPatients = () => [
  {
    id: 'PAT-001',
    name: 'Rajesh Sharma',
    age: 34,
    gender: 'Male',
    contact: '+91 98765 43210',
    doctorName: 'Dr. Sunita Mehta',
    treatment: 'Gunshot wound – surgery performed on 2024-01-12',
    lastVisit: '2024-01-12',
    status: 'Discharged'
  },
  {
    id: 'PAT-002',
    name: 'Sunita Mehta',
    age: 42,
    gender: 'Female',
    contact: '+91 87654 32109',
    doctorName: 'Dr. Rajan',
    treatment: 'Medical evaluation for domestic injury – bruises and fracture',
    lastVisit: '2024-02-18',
    status: 'Under observation'
  },
  {
    id: 'PAT-003',
    name: 'Irfan Khan',
    age: 28,
    gender: 'Male',
    contact: '+91 76543 21098',
    doctorName: 'Dr. Ahmed',
    treatment: 'Minor head injury treated at district hospital',
    lastVisit: '2023-12-05',
    status: 'Discharged'
  }
];

export const initPatientStorage = () => {
  if (!localStorage.getItem(STORAGE_PATIENTS_KEY)) {
    localStorage.setItem(STORAGE_PATIENTS_KEY, JSON.stringify(getInitialPatients()));
  }
};

export const getAllPatients = () => JSON.parse(localStorage.getItem(STORAGE_PATIENTS_KEY)) || [];

export const getPatientById = (id) => getAllPatients().find(p => p.id === id);