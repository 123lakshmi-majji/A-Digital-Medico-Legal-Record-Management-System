const express = require('express');
const multer = require('multer');
const {
  readDb,
  writeDb,
  publicUser,
  registerUser,
  loginUser,
  normalizeRole
} = require('../services/clinicStore');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const slotTimes = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];

const nextWeekdays = () => {
  const days = [];
  const cursor = new Date();
  while (days.length < 5) {
    cursor.setDate(cursor.getDate() + 1);
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) days.push(cursor.toISOString().slice(0, 10));
  }
  return days;
};

const makeSlots = (doctorId, appointments) => {
  const booked = new Set(
    appointments
      .filter((appointment) => String(appointment.doctorId) === String(doctorId))
      .map((appointment) => `${appointment.date}|${appointment.time}`)
  );
  return nextWeekdays().flatMap((date) =>
    slotTimes.map((time) => ({
      date,
      time,
      available: !booked.has(`${date}|${time}`)
    }))
  );
};

const enrichAppointment = (appointment, db) => {
  const patient = db.users.find((user) => String(user.id) === String(appointment.patientId));
  const doctor = db.users.find((user) => String(user.id) === String(appointment.doctorId));
  return {
    ...appointment,
    patientName: appointment.patientName || patient?.full_name || patient?.name || '',
    patientEmail: appointment.patientEmail || patient?.email || '',
    patientPhone: appointment.patientPhone || patient?.phone_number || '',
    healthCondition: appointment.healthCondition || patient?.health_condition || '',
    doctorName: appointment.doctorName || doctor?.full_name || doctor?.name || '',
    doctorSpecialty: appointment.doctorSpecialty || doctor?.specialization || ''
  };
};

router.post('/auth/register', async (req, res, next) => {
  try {
    const user = await registerUser(req.body);
    res.status(201).json({
      accessToken: `clinic-token-${Date.now()}`,
      refreshToken: `clinic-refresh-${Date.now()}`,
      user
    });
  } catch (error) {
    next(error);
  }
});

router.post('/auth/login', async (req, res, next) => {
  try {
    const user = await loginUser(req.body);
    res.json({
      accessToken: `clinic-token-${Date.now()}`,
      refreshToken: `clinic-refresh-${Date.now()}`,
      user
    });
  } catch (error) {
    next(error);
  }
});

// ========== UPDATED ROUTE: Get patients associated with a doctor ==========
router.get('/patients', (req, res) => {
  const db = readDb();
  const { doctorId } = req.query;

  // Helper to compute age from date_of_birth (returns number or null)
  const computeAge = (dob) => {
    if (!dob) return null;
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  // If no doctorId provided, return all patients (fallback for admin)
  if (!doctorId) {
    const allPatients = db.users
      .filter(user => user.role === 'patient')
      .map(patient => ({
        id: patient.id,
        name: patient.full_name || patient.name,
        age: computeAge(patient.date_of_birth),
        gender: patient.gender || 'Not specified',
        contact: patient.phone_number || '',
        caseStatus: 'Active'
      }));
    return res.json(allPatients);
  }

  // Collect patient IDs from appointments and medical records for this doctor
  const doctorAppointments = db.appointments.filter(apt => String(apt.doctorId) === String(doctorId));
  const doctorRecords = db.medicalRecords.filter(rec => String(rec.doctorId) === String(doctorId));

  const patientIdsFromAppointments = new Set(doctorAppointments.map(apt => apt.patientId));
  const patientIdsFromRecords = new Set(doctorRecords.map(rec => rec.patientId));
  const allRelatedPatientIds = new Set([...patientIdsFromAppointments, ...patientIdsFromRecords]);

  // Filter patients whose ID is in the set
  const relatedPatients = db.users
    .filter(user => user.role === 'patient' && allRelatedPatientIds.has(user.id))
    .map(patient => ({
      id: patient.id,
      name: patient.full_name || patient.name,
      age: computeAge(patient.date_of_birth),
      gender: patient.gender || 'Not specified',
      contact: patient.phone_number || '',
      caseStatus: 'Active'
    }));

  res.json(relatedPatients);
});
// ========== END UPDATED ROUTE ==========

router.get('/users/me', (req, res) => {
  const db = readDb();
  const user = db.users.find((item) => String(item.id) === String(req.query.userId));
  res.json(user ? publicUser(user) : null);
});

router.get('/doctors', (req, res) => {
  const db = readDb();
  const doctors = db.users
    .filter((user) => user.role === 'doctor')
    .map((doctor) => ({
      ...publicUser(doctor),
      specialty: doctor.specialization || doctor.speciality || '',
      consultationFee: doctor.consultation_fee || '',
      slots: makeSlots(doctor.id, db.appointments).filter((slot) => slot.available)
    }));
  res.json(doctors);
});

router.get('/appointments', (req, res) => {
  const db = readDb();
  const { doctorId, patientId } = req.query;
  const appointments = db.appointments
    .filter((appointment) => !doctorId || String(appointment.doctorId) === String(doctorId))
    .filter((appointment) => !patientId || String(appointment.patientId) === String(patientId))
    .map((appointment) => enrichAppointment(appointment, db))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  res.json(appointments);
});

router.post('/appointments', (req, res) => {
  const db = readDb();
  const conflict = db.appointments.some((appointment) =>
    String(appointment.doctorId) === String(req.body.doctorId) &&
    appointment.date === req.body.date &&
    appointment.time === req.body.time
  );
  if (conflict) return res.status(409).json({ message: 'This slot is already booked.' });

  const now = new Date().toISOString();
  const appointment = {
    id: `APT-${Date.now()}`,
    doctorId: req.body.doctorId,
    patientId: req.body.patientId,
    date: req.body.date,
    time: req.body.time,
    healthCondition: req.body.healthCondition || '',
    majorIssue: req.body.majorIssue || req.body.healthCondition || '',
    status: 'Pending',
    bookedAt: now,
    createdAt: now,
    updatedAt: now
  };
  db.appointments.push(appointment);
  writeDb(db);
  res.status(201).json(enrichAppointment(appointment, db));
});

router.patch('/appointments/:id', (req, res) => {
  const db = readDb();
  const index = db.appointments.findIndex((appointment) => String(appointment.id) === String(req.params.id));
  if (index === -1) return res.status(404).json({ message: 'Appointment not found.' });
  db.appointments[index] = { ...db.appointments[index], ...req.body, updatedAt: new Date().toISOString() };
  writeDb(db);
  res.json(enrichAppointment(db.appointments[index], db));
});

router.get('/records', (req, res) => {
  const db = readDb();
  const { patientId, doctorId } = req.query;
  const records = db.medicalRecords
    .filter((record) => !patientId || String(record.patientId) === String(patientId))
    .filter((record) => !doctorId || String(record.doctorId) === String(doctorId))
    .map((record) => ({
      ...record,
      labResults: db.labTests.filter((test) => String(test.recordId) === String(record.id))
    }))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  res.json(records);
});

router.post('/records', (req, res) => {
  const db = readDb();
  const now = new Date().toISOString();
  const existingIndex = db.medicalRecords.findIndex((record) => String(record.id) === String(req.body.id));
  const record = {
    id: req.body.id || `MR-${Date.now()}`,
    appointmentId: req.body.appointmentId || '',
    patientId: req.body.patientId,
    patientName: req.body.patientName || '',
    doctorId: req.body.doctorId,
    doctorName: req.body.doctorName || '',
    title: req.body.title || 'Medical Record',
    notes: req.body.notes || req.body.findings || '',
    findings: req.body.findings || req.body.notes || '',
    diagnosis: req.body.diagnosis || '',
    prescription: req.body.prescription || '',
    status: req.body.status || 'Draft',
    createdAt: req.body.createdAt || now,
    updatedAt: now
  };
  if (existingIndex >= 0) db.medicalRecords[existingIndex] = { ...db.medicalRecords[existingIndex], ...record };
  else db.medicalRecords.push(record);
  writeDb(db);
  res.status(existingIndex >= 0 ? 200 : 201).json(record);
});

router.get('/lab-tests', (req, res) => {
  const db = readDb();
  const { patientId } = req.query;
  const tests = db.labTests
    .filter((test) => !patientId || String(test.patientId) === String(patientId))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  res.json(tests);
});

router.post('/lab-tests', (req, res) => {
  const db = readDb();
  const now = new Date().toISOString();
  const test = {
    id: `LAB-${Date.now()}`,
    recordId: req.body.recordId || '',
    appointmentId: req.body.appointmentId || '',
    patientId: req.body.patientId,
    patientName: req.body.patientName || '',
    doctorId: req.body.doctorId,
    doctorName: req.body.doctorName || '',
    testName: req.body.testName,
    status: 'Pending',
    urgency: req.body.urgency || 'Normal',
    requestedDate: now.slice(0, 10),
    resultText: '',
    resultFileName: '',
    resultFileData: '',
    createdAt: now,
    updatedAt: now
  };
  db.labTests.push(test);
  writeDb(db);
  res.status(201).json(test);
});

router.patch('/lab-tests/:id', upload.single('resultPdf'), (req, res) => {
  const db = readDb();
  const index = db.labTests.findIndex((test) => String(test.id) === String(req.params.id));
  if (index === -1) return res.status(404).json({ message: 'Lab test not found.' });
  const update = {
    status: req.body.status || db.labTests[index].status,
    resultText: req.body.resultText || db.labTests[index].resultText || '',
    updatedAt: new Date().toISOString()
  };
  if (req.file) {
    update.resultFileName = req.file.originalname;
    update.resultFileData = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
  }
  db.labTests[index] = { ...db.labTests[index], ...update };
  writeDb(db);
  res.json(db.labTests[index]);
});

router.get('/report/:patientId', (req, res) => {
  const db = readDb();
  const patient = db.users.find((user) => String(user.id) === String(req.params.patientId));
  const appointments = db.appointments
    .filter((appointment) => String(appointment.patientId) === String(req.params.patientId))
    .map((appointment) => enrichAppointment(appointment, db));
  const records = db.medicalRecords.filter((record) => String(record.patientId) === String(req.params.patientId));
  const labTests = db.labTests.filter((test) => String(test.patientId) === String(req.params.patientId));
  res.json({ patient: patient ? publicUser(patient) : null, appointments, records, labTests });
});

module.exports = router;