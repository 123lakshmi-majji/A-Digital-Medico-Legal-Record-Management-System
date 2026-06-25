import {
  getAppointments as readAppointments,
  upsertAppointment,
  getAllMedicalRecords,
  getMedicalRecordsByPatient,
  upsertMedicalRecord
} from './realtimeStore';

// Initialize default data if not exists
export const initializeData = () => {
  if (!localStorage.getItem('patientData')) {
    localStorage.setItem('patientData', JSON.stringify({
      id: 'PT1001',
      name: 'Rahul Sharma',
      phone: '+91 9876543210',
      email: 'rahul@example.com',
      admissionDate: '2026-05-28',
      admissionReason: 'Road accident - multiple injuries'
    }));
  }

  if (!localStorage.getItem('doctors')) {
    localStorage.setItem('doctors', JSON.stringify([
      { id: 1, name: 'Rajesh Kumar', specialty: 'Orthopedic Surgeon', experience: 15, consultationFee: '₹800', slots: [
        { date: '2026-06-10', time: '10:00 AM' }, { date: '2026-06-10', time: '11:30 AM' }, { date: '2026-06-11', time: '02:00 PM' }
      ] },
      { id: 2, name: 'Priya Singh', specialty: 'Neurologist', experience: 12, consultationFee: '₹1000', slots: [
        { date: '2026-06-10', time: '09:00 AM' }, { date: '2026-06-11', time: '03:00 PM' }
      ] },
      { id: 3, name: 'Amit Verma', specialty: 'Cardiologist', experience: 20, consultationFee: '₹1200', slots: [
        { date: '2026-06-10', time: '12:00 PM' }, { date: '2026-06-12', time: '10:30 AM' }
      ] }
    ]));
  }

  if (!localStorage.getItem('cases')) {
    localStorage.setItem('cases', JSON.stringify([
      { id: 'ML-1001', title: 'Accident Claim', status: 'Investigation', stage: 'Document Verification', lastUpdate: '2026-06-02', description: 'Road traffic accident claim for insurance settlement', reports: [{ name: 'Accident Report.pdf', date: '2026-06-01' }, { name: 'Medical Assessment.pdf', date: '2026-06-02' }], legalDocs: ['FIR Copy.pdf', 'Insurance Claim Form.pdf'] },
      { id: 'ML-1002', title: 'Medical Negligence', status: 'Under Review', stage: 'Expert Opinion', lastUpdate: '2026-05-30', description: 'Alleged negligence during surgery', reports: [{ name: 'Surgical Report.pdf', date: '2026-05-28' }], legalDocs: ['Complaint Letter.pdf'] },
      { id: 'ML-1003', title: 'Insurance Dispute', status: 'Closed', stage: 'Settled', lastUpdate: '2026-04-28', description: 'Insurance claim settlement dispute - resolved', reports: [{ name: 'Settlement Agreement.pdf', date: '2026-04-25' }], legalDocs: ['Policy Document.pdf'] }
    ]));
  }

  if (!localStorage.getItem('medicalRecords')) {
    localStorage.setItem('medicalRecords', JSON.stringify([
      { id: 1, title: 'Complete Blood Count', type: 'Blood Test', date: '2026-05-20', doctor: 'Dr. Rajesh Kumar', summary: 'All parameters within normal range. Hemoglobin: 14.2 g/dL', caseId: 'ML-1001' },
      { id: 2, title: 'X-Ray Left Leg', type: 'X-Ray', date: '2026-05-21', doctor: 'Dr. Rajesh Kumar', summary: 'Minor fracture detected in tibia. Healing progressing well.', caseId: 'ML-1001' },
      { id: 3, title: 'MRI Brain', type: 'MRI', date: '2026-05-25', doctor: 'Dr. Priya Singh', summary: 'No abnormalities detected. Normal study.', caseId: 'ML-1002' }
    ]));
  }

  if (!localStorage.getItem('uploadHistory')) {
    localStorage.setItem('uploadHistory', JSON.stringify([]));
  }

  if (!localStorage.getItem('appointments')) {
    localStorage.setItem('appointments', JSON.stringify([]));
  }
};

export const getPatientData = () => {
  initializeData();
  return JSON.parse(localStorage.getItem('patientData'));
};

export const getDoctors = () => {
  initializeData();
  return JSON.parse(localStorage.getItem('doctors'));
};

export const getCases = () => {
  initializeData();
  return JSON.parse(localStorage.getItem('cases'));
};

export const getMedicalRecords = () => {
  initializeData();
  return getAllMedicalRecords();
};

export const getPatientMedicalRecords = (patientId) => {
  initializeData();
  return getMedicalRecordsByPatient(patientId);
};

export const saveMedicalRecord = (record) => {
  initializeData();
  return upsertMedicalRecord(record);
};

export const getUploadHistory = () => {
  initializeData();
  return JSON.parse(localStorage.getItem('uploadHistory'));
};

export const saveUploadedDocument = (doc) => {
  const history = getUploadHistory();
  history.unshift(doc);
  localStorage.setItem('uploadHistory', JSON.stringify(history));
};

export const getAppointments = () => {
  initializeData();
  return readAppointments();
};

export const saveAppointment = (appointment) => {
  initializeData();
  return upsertAppointment(appointment);
};

export const getRecentActivities = () => {
  const uploads = getUploadHistory();
  const appointments = getAppointments();
  const cases = getCases();
  
  const activities = [];
  
  uploads.slice(0, 3).forEach(upload => {
    activities.push({
      id: `upload-${upload.id}`,
      action: `Document uploaded: ${upload.name}`,
      time: new Date(upload.uploadDate).toLocaleString(),
      icon: 'upload'
    });
  });
  
  appointments.slice(0, 2).forEach(apt => {
    activities.push({
      id: `apt-${apt.id}`,
      action: `Appointment booked with Dr. ${apt.doctorName} on ${apt.date}`,
      time: new Date(apt.bookedAt).toLocaleString(),
      icon: 'appointment'
    });
  });
  
  cases.forEach(c => {
    activities.push({
      id: `case-${c.id}`,
      action: `Case ${c.id} status updated to ${c.status}`,
      time: new Date(c.lastUpdate).toLocaleString(),
      icon: 'case'
    });
  });
  
  return activities.sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 10);
};
