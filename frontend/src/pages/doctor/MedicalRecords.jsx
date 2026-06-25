import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Plus, Edit, FileText, Clock, CheckCircle, X, TestTube2, Download, File, AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { clinicService, getDisplayName, getStableUserId } from '../../services/clinicService';
import { useAuth } from '../../hooks/useAuth';
import { useReports } from '../../context/ReportContext';
import { addNotification } from '../../services/notificationService';
import { getLocalData, setLocalData, onDataChange, offDataChange } from '../../services/eventDispatcher';

const blankRecord = {
  appointmentId: '',
  patientId: '',
  patientName: '',
  title: '',
  notes: '',
  diagnosis: '',
  prescription: '',
  status: 'Draft'
};

const MedicalRecords = () => {
  const { user } = useAuth();
  const doctorId = getStableUserId(user);
  const { getReportsByPatient } = useReports();

  const [records, setRecords] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [formData, setFormData] = useState(blankRecord);
  const [labTestName, setLabTestName] = useState('');
  const [labTestUrgency, setLabTestUrgency] = useState('');
  const [existingLabTestId, setExistingLabTestId] = useState(null);
  const [showLabResultsModal, setShowLabResultsModal] = useState(false);
  const [selectedPatientReports, setSelectedPatientReports] = useState([]);
  const [selectedPatientName, setSelectedPatientName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // ---- Directly read records from localStorage ----
  const loadRecordsFromLocalStorage = useCallback(() => {
    if (!doctorId) return [];
    const allRecords = getLocalData('medilex_records') || [];
    const filtered = allRecords.filter(r => String(r.doctorId) === String(doctorId));
    console.log('📋 Loaded records from localStorage:', filtered);
    return filtered;
  }, [doctorId]);

  // ---- Load appointments from localStorage ----
  const loadAppointmentsFromLocalStorage = useCallback(() => {
    if (!doctorId) return [];
    const allAppointments = getLocalData('medilex_appointments') || [];
    const filtered = allAppointments.filter(apt => String(apt.doctorId) === String(doctorId));
    return filtered;
  }, [doctorId]);

  // ---- Load lab tests from localStorage ----
  const loadLabTestsFromLocalStorage = useCallback(() => {
    const allTests = getLocalData('medilex_lab_tests') || [];
    return allTests;
  }, []);

  // ---- Full data refresh (reads from localStorage only) ----
  const refreshData = useCallback(() => {
    setIsLoading(true);
    const localRecords = loadRecordsFromLocalStorage();
    const localAppointments = loadAppointmentsFromLocalStorage();
    const localLabTests = loadLabTestsFromLocalStorage();
    setRecords(localRecords);
    setAppointments(localAppointments);
    setLabTests(localLabTests);
    console.log('📋 Records set to:', localRecords);
    setIsLoading(false);
  }, [loadRecordsFromLocalStorage, loadAppointmentsFromLocalStorage, loadLabTestsFromLocalStorage]);

  // ---- Listen for changes ----
  useEffect(() => {
    refreshData();

    const handleRecordUpdate = () => {
      console.log('📡 recordsUpdated event received – refreshing records');
      refreshData();
    };
    onDataChange('recordsUpdated', handleRecordUpdate);

    const handleStorageChange = (e) => {
      if (e.key === 'medilex_records' || e.key === 'medilex_appointments' || e.key.startsWith('labTests_')) {
        console.log('📡 Storage event – refreshing data');
        refreshData();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      offDataChange('recordsUpdated', handleRecordUpdate);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [refreshData]);

  // ---- Build patient list from appointments ----
  const patients = useMemo(() => {
    const allAppointments = getLocalData('medilex_appointments') || [];
    const doctorAppointments = allAppointments.filter(
      apt => String(apt.doctorId) === String(doctorId)
    );
    const byPatient = new Map();
    doctorAppointments.forEach((apt) => {
      if (!byPatient.has(apt.patientId)) {
        byPatient.set(apt.patientId, {
          id: apt.patientId,
          name: apt.patientName || `Patient ${apt.patientId}`,
          appointmentId: apt.id
        });
      }
    });
    // Include patients from existing records
    records.forEach((record) => {
      if (record.patientId && !byPatient.has(record.patientId)) {
        byPatient.set(record.patientId, {
          id: record.patientId,
          name: record.patientName || `Patient ${record.patientId}`,
          appointmentId: null
        });
      }
    });
    return Array.from(byPatient.values());
  }, [doctorId, records]);

  const filteredRecords = records.filter(record =>
    record.title?.toLowerCase().includes(search.toLowerCase()) ||
    record.patientName?.toLowerCase().includes(search.toLowerCase()) ||
    record.patientId?.toLowerCase().includes(search.toLowerCase())
  );

  const openRecord = (record = null) => {
    setEditingRecord(record);
    setFormData(record || blankRecord);
    if (record?.id) {
      const pending = labTests.find(t => t.recordId === record.id && t.status === 'Pending');
      if (pending) {
        setLabTestName(pending.testName || '');
        setLabTestUrgency(pending.urgency || '');
        setExistingLabTestId(pending.id);
      } else {
        setLabTestName('');
        setLabTestUrgency('');
        setExistingLabTestId(null);
      }
    } else {
      setLabTestName('');
      setLabTestUrgency('');
      setExistingLabTestId(null);
    }
    setShowModal(true);
  };

  const updatePatient = (patientId) => {
    const patient = patients.find((item) => String(item.id) === String(patientId));
    setFormData((prev) => ({
      ...prev,
      patientId,
      patientName: patient?.name || patientId || '',
      appointmentId: patient?.appointmentId || ''
    }));
  };

  const handleSubmit = async () => {
    if (!formData.patientId) {
      alert('Please select a patient first.');
      return;
    }
    if (!formData.patientName) {
      alert('Patient name is missing. Please select a valid patient.');
      return;
    }

    const recordData = {
      ...formData,
      id: editingRecord?.id,
      doctorId,
      doctorName: getDisplayName(user),
      title: formData.title || 'Medical Record'
    };

    // ---- Optimistic update ----
    const optimisticRecord = {
      ...recordData,
      id: recordData.id || `temp-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setRecords(prev => {
      const updated = editingRecord
        ? prev.map(r => r.id === optimisticRecord.id ? optimisticRecord : r)
        : [optimisticRecord, ...prev];
      const allRecords = getLocalData('medilex_records') || [];
      const filtered = allRecords.filter(r => r.id !== optimisticRecord.id);
      filtered.push(optimisticRecord);
      setLocalData('medilex_records', filtered);
      return updated;
    });

    // ---- Save to backend ----
    const saved = await clinicService.saveRecord(recordData);
    const action = editingRecord ? 'updated' : 'created';

    addNotification(doctorId, {
      title: editingRecord ? 'Medical Record Updated' : 'New Medical Record',
      message: `${editingRecord ? 'Updated' : 'Created'} record for ${saved.patientName} (${saved.patientId})`,
      type: 'success',
      link: '/doctor/records'
    });

    if (saved.patientId && saved.patientId !== doctorId) {
      addNotification(saved.patientId, {
        title: 'New Medical Record',
        message: `Dr. ${getDisplayName(user)} ${action} a medical record for you.`,
        type: 'info',
        link: '/patient/records'
      });
    }

    // ---- Lab test (use formData for patient ID/name) ----
    const recordId = saved.id;
    if (labTestName.trim()) {
      if (!formData.patientName) {
        alert('Please select a patient before requesting a lab test.');
        return;
      }
      if (!labTestUrgency) {
        alert('Please select an urgency level for the lab test.');
        return;
      }

      const labPayload = {
        recordId,
        appointmentId: saved.appointmentId,
        patientId: formData.patientId,        // ✅ Use formData
        patientName: formData.patientName,    // ✅ Use formData
        doctorId,
        doctorName: getDisplayName(user),
        testName: labTestName.trim(),
        urgency: labTestUrgency,
        status: 'Pending',
        requestedDate: new Date().toISOString().split('T')[0]
      };

      if (existingLabTestId) {
        await clinicService.updateLabTest(existingLabTestId, {
          testName: labTestName.trim(),
          urgency: labTestUrgency,
          patientName: formData.patientName,
          doctorName: getDisplayName(user),
          patientId: formData.patientId,
          status: 'Pending'
        });
      } else {
        await clinicService.createLabTest(labPayload);
      }

      addNotification(doctorId, {
        title: 'Lab Test Requested',
        message: `Lab test "${labTestName}" requested for ${formData.patientName} (ID: ${formData.patientId})`,
        type: 'info',
        link: '/doctor/records'
      });

      if (formData.patientId && formData.patientId !== doctorId) {
        addNotification(formData.patientId, {
          title: 'Lab Test Requested',
          message: `Dr. ${getDisplayName(user)} requested a lab test (${labTestName}) for you.`,
          type: 'info',
          link: '/patient/lab-tests'
        });
      }
    }

    setShowModal(false);
    setFormData(blankRecord);
    setLabTestName('');
    setLabTestUrgency('');
    setExistingLabTestId(null);

    // ---- Refresh ----
    refreshData();
  };

  const getStatusBadge = (status) => {
    const colors = {
      Draft: 'bg-gray-100 text-gray-700',
      Approved: 'bg-green-100 text-green-700',
      Finalized: 'bg-emerald-100 text-emerald-700'
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getUrgencyBadge = (urgency) => {
    switch (urgency) {
      case 'Critical': return 'bg-red-100 text-red-700';
      case 'Urgent': return 'bg-orange-100 text-orange-700';
      default: return 'bg-green-100 text-green-700';
    }
  };

  const safeArray = (val) => {
    if (!val) return [];
    return Array.isArray(val) ? val : [val];
  };

  const viewLabResults = (patientId, patientName) => {
    const contextReports = getReportsByPatient(patientId);
    const backendTests = labTests.filter(t => t.patientId === patientId && t.status === 'Completed');
    const localKey = `labTests_${patientId}`;
    let localTests = [];
    try {
      localTests = JSON.parse(localStorage.getItem(localKey) || '[]');
    } catch(e) { console.error(e); }
    const merged = [...backendTests];
    localTests.forEach(local => {
      if (!merged.some(t => t.id === local.id)) merged.push(local);
    });
    const formatted = merged.map(test => ({
      id: test.id,
      reportTitle: test.reportTitle || test.testName,
      testType: test.testType || test.testName,
      description: test.resultNotes || test.description,
      uploadedAt: test.uploadedAt || test.resultDate || test.requestedDate || new Date().toISOString(),
      files: safeArray(test.resultFiles),
      fileNames: safeArray(test.resultFileNames),
      caseId: test.caseId,
      urgency: test.urgency
    }));
    const allResults = [...contextReports, ...formatted];
    setSelectedPatientReports(allResults);
    setSelectedPatientName(patientName);
    setShowLabResultsModal(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Medical workspace</p>
        <h1 className="text-2xl font-bold text-gray-800">Medical Records</h1>
        <p className="text-sm text-gray-500 mt-1">Create, review, and update patient medical records</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-0 shadow-md bg-white"><CardContent className="p-4 flex items-center justify-between"><div><p className="text-xs text-gray-500">Total Records</p><p className="text-2xl font-bold text-gray-800">{records.length}</p></div><FileText className="h-5 w-5 text-[#077cae]" /></CardContent></Card>
        <Card className="border-0 shadow-md bg-white"><CardContent className="p-4 flex items-center justify-between"><div><p className="text-xs text-gray-500">Completed</p><p className="text-2xl font-bold text-emerald-600">{records.filter(r => r.status === 'Approved' || r.status === 'Finalized').length}</p></div><CheckCircle className="h-5 w-5 text-emerald-600" /></CardContent></Card>
        <Card className="border-0 shadow-md bg-white"><CardContent className="p-4 flex items-center justify-between"><div><p className="text-xs text-gray-500">Patients</p><p className="text-2xl font-bold text-amber-600">{patients.length}</p></div><Clock className="h-5 w-5 text-amber-600" /></CardContent></Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Search by patient name, ID or record title..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>
        <Button onClick={() => openRecord()} className="bg-[#077cae] hover:bg-[#066699]">
          <Plus className="h-4 w-4 mr-1" /> New Record
        </Button>
      </div>

      <Card className="border-0 shadow-md bg-white">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Patient</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Patient ID</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Record Title</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Diagnosis</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Date</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Lab Results</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan="8" className="text-center py-8 text-gray-500">Loading...</td></tr>
              ) : filteredRecords.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-8 text-gray-500">No records available</td></tr>
              ) : (
                filteredRecords.map((record) => (
                  <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                    <td className="py-3 px-4 font-medium text-gray-800">{record.patientName || record.patientId}</td>
                    <td className="py-3 px-4 text-gray-500 text-sm">{record.patientId}</td>
                    <td className="py-3 px-4 text-gray-700">{record.title}</td>
                    <td className="py-3 px-4 text-gray-600">{record.diagnosis || 'Not entered'}</td>
                    <td className="py-3 px-4 text-gray-500">{new Date(record.updatedAt || record.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 px-4"><span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(record.status)}`}>{record.status}</span></td>
                    <td className="py-3 px-4">
                      <button onClick={() => viewLabResults(record.patientId, record.patientName)} className="p-1 text-[#077cae] hover:bg-blue-50 rounded" title="View Lab Results">
                        <File className="h-4 w-4" />
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <button onClick={() => openRecord(record)} className="p-1 text-amber-600 hover:bg-amber-50 rounded" title="Edit">
                        <Edit className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">{editingRecord ? 'Edit Record' : 'New Medical Record'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-3">
              <select
                value={formData.patientId}
                onChange={(e) => updatePatient(e.target.value)}
                className="w-full p-2 border rounded-lg"
              >
                <option value="">Select Patient</option>
                {patients.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Record Title"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                className="w-full p-2 border rounded-lg"
              />
              <textarea
                placeholder="Medical notes"
                rows="3"
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                className="w-full p-2 border rounded-lg"
              />
              <textarea
                placeholder="Diagnosis"
                rows="2"
                value={formData.diagnosis}
                onChange={(e) => setFormData({...formData, diagnosis: e.target.value})}
                className="w-full p-2 border rounded-lg"
              />
              <textarea
                placeholder="Prescription / Treatment"
                rows="2"
                value={formData.prescription}
                onChange={(e) => setFormData({...formData, prescription: e.target.value})}
                className="w-full p-2 border rounded-lg"
              />
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                className="w-full p-2 border rounded-lg"
              >
                <option value="Draft">Draft</option>
                <option value="Approved">Approved</option>
                <option value="Finalized">Finalized</option>
              </select>

              <div className="border rounded-lg p-3 bg-gray-50">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-2 mb-2">
                  <TestTube2 className="h-4 w-4" /> Request Lab Test
                </label>
                <input
                  type="text"
                  placeholder="Test name (e.g., CBC, X-Ray Chest)"
                  value={labTestName}
                  onChange={(e) => setLabTestName(e.target.value)}
                  className="w-full p-2 border rounded-lg bg-white"
                />
                <div className="mt-2">
                  <label className="text-xs font-medium text-gray-600 flex items-center gap-1 mb-1">
                    <AlertTriangle className="h-3 w-3" /> Urgency
                  </label>
                  <select
                    value={labTestUrgency}
                    onChange={(e) => setLabTestUrgency(e.target.value)}
                    className="w-full p-2 border rounded-lg bg-white text-sm"
                  >
                    <option value="" disabled>-- Select urgency --</option>
                    <option value="Normal">🟢 Normal – routine processing</option>
                    <option value="Urgent">🟠 Urgent – priority within 24h</option>
                    <option value="Critical">🔴 Critical – immediate attention</option>
                  </select>
                </div>
                {existingLabTestId && (
                  <p className="text-xs text-blue-600 mt-2">✏️ Updating existing pending test</p>
                )}
              </div>

              <button
                onClick={handleSubmit}
                disabled={!formData.patientId || !formData.patientName}
                className="w-full py-2 bg-[#077cae] text-white rounded-lg hover:bg-[#066699] disabled:opacity-50"
              >
                Save Record
              </button>
            </div>
          </div>
        </div>
      )}

      {showLabResultsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <File className="h-5 w-5 text-[#077cae]" />
                Lab Results for {selectedPatientName}
              </h3>
              <button onClick={() => setShowLabResultsModal(false)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            {selectedPatientReports.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <File className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No lab reports uploaded for this patient.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {selectedPatientReports.map((report, idx) => (
                  <div key={report.id || idx} className="border rounded-lg p-4 bg-gray-50 hover:shadow-md transition">
                    <div className="flex justify-between items-start">
                      <div className="font-semibold text-gray-800">{report.reportTitle}</div>
                      {report.urgency && (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${getUrgencyBadge(report.urgency)}`}>
                          {report.urgency}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {report.testType && <span>Test: {report.testType} | </span>}
                      Uploaded: {new Date(report.uploadedAt).toLocaleString()}
                      {report.caseId && <span> | Case ID: {report.caseId}</span>}
                    </div>
                    {report.description && (
                      <div className="text-sm text-gray-600 mt-2 border-t pt-2">{report.description}</div>
                    )}
                    <div className="flex gap-2 mt-3 flex-wrap">
                      {report.files && report.files.map((file, fileIdx) => (
                        <a
                          key={fileIdx}
                          href={file}
                          download={report.fileNames?.[fileIdx] || `lab-result-${fileIdx}.pdf`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#077cae] text-white rounded-lg text-xs hover:bg-[#066699] transition"
                        >
                          <Download className="h-3 w-3" /> {report.fileNames?.[fileIdx] || `Result ${fileIdx+1}`}
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalRecords;