import { useState, useEffect } from 'react';
import { Search, User, FileText, Activity, ChevronRight, Calendar, Stethoscope, Clock, Eye, FlaskConical, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getLocalData, onDataChange, offDataChange } from '../../services/eventDispatcher';
import { getStableUserId, getDisplayName } from '../../services/clinicService';
import LabRequestModal from '../../components/doctor/LabRequestModal';

const View = () => {
  const { user: authUser } = useAuth();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [loadingLabTests, setLoadingLabTests] = useState(false);
  const [showLabModal, setShowLabModal] = useState(false);
  const [doctorId, setDoctorId] = useState(null);
  const [doctorName, setDoctorName] = useState('');

  // ---- State for Record Details Modal ----
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [showRecordModal, setShowRecordModal] = useState(false);

  // ---- Helper: find user by ID ----
  const findUserById = (users, id, possibleIdFields = ['id', 'patient_id', 'patientId', 'userId', 'uid', 'email']) => {
    if (!users || !id) return null;
    const idStr = String(id).trim();
    for (const u of users) {
      for (const field of possibleIdFields) {
        const val = u[field];
        if (val !== undefined && val !== null) {
          const valStr = String(val).trim();
          if (valStr === idStr) return u;
          if (idStr.match(/\d+/) && valStr.includes(idStr.match(/\d+/)[0])) return u;
          if (idStr.includes('@') && u.email && u.email.toLowerCase() === idStr.toLowerCase()) return u;
        }
      }
    }
    return null;
  };

  // ---- Load patient list from appointments + users ----
  const loadPatientsList = () => {
    setLoading(true);
    setError('');
    try {
      const docId = getStableUserId(authUser);
      if (!docId) {
        setPatients([]);
        setLoading(false);
        return;
      }
      setDoctorId(docId);
      setDoctorName(getDisplayName(authUser));

      const allAppointments = getLocalData('medilex_appointments') || [];
      const doctorAppointments = allAppointments.filter(apt => String(apt.doctorId) === String(docId));

      const patientIds = [...new Set(doctorAppointments.map(apt => apt.patientId))];
      if (patientIds.length === 0) {
        setPatients([]);
        setLoading(false);
        return;
      }

      const users = getLocalData('medilex_users') || [];

      const patientList = patientIds.map(id => {
        const userData = findUserById(users, id);
        const latestAppointment = doctorAppointments
          .filter(apt => String(apt.patientId) === String(id))
          .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
          .pop();

        return {
          id: id,
          name: userData?.full_name || userData?.name || latestAppointment?.patientName || 'Unknown',
          age: userData?.age || 'N/A',
          gender: userData?.gender || 'Not specified',
          contact: userData?.phone_number || userData?.phone || latestAppointment?.patientPhone || '',
          email: userData?.email || '',
          caseStatus: latestAppointment?.status || 'Active',
          regDate: userData?.createdAt?.split('T')[0] || 'N/A',
          bloodGroup: userData?.blood_group || 'N/A',
        };
      });
      setPatients(patientList);
    } catch (err) {
      console.error('Failed to load patients:', err);
      setError('Could not load patient list.');
      setPatients([]);
    } finally {
      setLoading(false);
    }
  };

  // ---- Load appointments, records, lab tests for selected patient ----
  const loadPatientData = (patientId) => {
    if (!patientId) {
      setAppointments([]);
      setMedicalRecords([]);
      setLabTests([]);
      return;
    }

    setLoadingAppointments(true);
    const allAppointments = getLocalData('medilex_appointments') || [];
    const patientAppointments = allAppointments.filter(apt => String(apt.patientId) === String(patientId));
    setAppointments(patientAppointments);
    setLoadingAppointments(false);

    setLoadingRecords(true);
    const allRecords = getLocalData('medilex_records') || [];
    const patientRecords = allRecords.filter(rec => String(rec.patientId) === String(patientId));
    setMedicalRecords(patientRecords);
    setLoadingRecords(false);

    setLoadingLabTests(true);
    const allLabTests = getLocalData('medilex_lab_tests') || [];
    const patientLabTests = allLabTests.filter(test => String(test.patientId) === String(patientId));
    setLabTests(patientLabTests);
    setLoadingLabTests(false);
  };

  // ---- Initial load ----
  useEffect(() => {
    loadPatientsList();
  }, [authUser]);

  // ---- Load data when selected patient changes ----
  useEffect(() => {
    if (selectedPatient) {
      loadPatientData(selectedPatient.id);
    } else {
      setAppointments([]);
      setMedicalRecords([]);
      setLabTests([]);
    }
  }, [selectedPatient]);

  // ---- Listen for real‑time updates ----
  useEffect(() => {
    const handleDataChange = () => {
      loadPatientsList();
      if (selectedPatient) {
        loadPatientData(selectedPatient.id);
      }
    };
    onDataChange('appointmentsUpdated', handleDataChange);
    onDataChange('recordsUpdated', handleDataChange);
    onDataChange('labTestsUpdated', handleDataChange);
    window.addEventListener('storage', (e) => {
      if (e.key === 'medilex_appointments' || e.key === 'medilex_records' || e.key === 'medilex_lab_tests') {
        handleDataChange();
      }
    });
    return () => {
      offDataChange('appointmentsUpdated', handleDataChange);
      offDataChange('recordsUpdated', handleDataChange);
      offDataChange('labTestsUpdated', handleDataChange);
    };
  }, [selectedPatient]);

  const filteredPatients = patients.filter(p =>
    p.name?.toLowerCase().includes(search.toLowerCase()) ||
    p.id?.toLowerCase().includes(search.toLowerCase())
  );

  const handleLabRequestSuccess = () => {
    if (selectedPatient) {
      loadPatientData(selectedPatient.id);
    }
  };

  // ---- Open record details modal ----
  const openRecordDetails = (record) => {
    setSelectedRecord(record);
    setShowRecordModal(true);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Doctor Workspace</p>
          <h1 className="text-2xl font-bold text-gray-800">Patient View</h1>
          <p className="text-sm text-gray-500 mt-1">Loading patients...</p>
        </div>
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#077cae]"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Doctor Workspace</p>
          <h1 className="text-2xl font-bold text-gray-800">Patient View</h1>
          <p className="text-sm text-gray-500 mt-1">Error loading data</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">{error}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Doctor Workspace</p>
        <h1 className="text-2xl font-bold text-gray-800">Patient View</h1>
        <p className="text-sm text-gray-500 mt-1">Search and view detailed patient information</p>
      </div>

      {/* Search Bar */}
      <div className="flex gap-4 flex-wrap">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by patient name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#077cae]"
          />
        </div>
        <button
          onClick={() => { setSearch(''); setSelectedPatient(null); }}
          className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition text-gray-600"
        >
          Clear
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Patient List */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden lg:col-span-1">
          <div className="p-4 border-b border-gray-100 bg-gray-50">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2">
              <User className="h-5 w-5 text-[#077cae]" />
              Patients ({filteredPatients.length})
            </h3>
          </div>
          <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto">
            {filteredPatients.map(patient => (
              <button
                key={patient.id}
                onClick={() => setSelectedPatient(patient)}
                className={`w-full text-left p-4 hover:bg-gray-50 transition flex justify-between items-center ${
                  selectedPatient?.id === patient.id ? 'bg-blue-50 border-l-4 border-l-[#077cae]' : ''
                }`}
              >
                <div>
                  <p className="font-medium text-gray-800">{patient.name}</p>
                  <p className="text-xs text-gray-500">ID: {patient.id} • Age: {patient.age}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </button>
            ))}
            {filteredPatients.length === 0 && (
              <div className="p-8 text-center text-gray-500">
                <User className="h-10 w-10 mx-auto text-gray-300 mb-2" />
                <p>No patients found</p>
              </div>
            )}
          </div>
        </div>

        {/* Patient Details */}
        <div className="bg-white rounded-xl shadow-md lg:col-span-2">
          {selectedPatient ? (
            <>
              <div className="p-5 border-b border-gray-100 flex flex-wrap justify-between items-start gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">{selectedPatient.name}</h2>
                  <p className="text-sm text-gray-500">Patient ID: {selectedPatient.id}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => window.location.href = `/doctor/records?patient=${selectedPatient.id}`}
                    className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 transition flex items-center gap-1"
                  >
                    <FileText className="h-4 w-4" /> Records
                  </button>
                  <button
                    onClick={() => window.location.href = `/doctor/upload?patient=${selectedPatient.id}`}
                    className="px-3 py-1.5 text-sm bg-[#077cae] text-white rounded-lg hover:bg-[#066699] transition flex items-center gap-1"
                  >
                    <Activity className="h-4 w-4" /> New Report
                  </button>
                  <button
                    onClick={() => setShowLabModal(true)}
                    className="px-3 py-1.5 text-sm bg-[#066699] text-white rounded-lg hover:bg-[#055580] transition flex items-center gap-1"
                  >
                    <FlaskConical className="h-4 w-4" /> Request Lab Test
                  </button>
                </div>
              </div>

              <div className="flex gap-6 px-5 pt-4 border-b">
                {['overview', 'medical records', 'cases', 'appointments', 'lab tests'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`pb-2 text-sm font-medium transition capitalize ${
                      activeTab === tab ? 'text-[#077cae] border-b-2 border-[#077cae]' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="p-5">
                {/* Overview Tab */}
                {activeTab === 'overview' && (
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-3">
                      <h4 className="font-semibold text-gray-700 flex items-center gap-2">
                        <User className="h-4 w-4 text-[#077cae]" /> Personal Information
                      </h4>
                      <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                        <p><span className="font-medium">Age:</span> {selectedPatient.age}</p>
                        <p><span className="font-medium">Gender:</span> {selectedPatient.gender || 'Not specified'}</p>
                        <p><span className="font-medium">Blood Group:</span> {selectedPatient.bloodGroup || 'N/A'}</p>
                        <p><span className="font-medium">Contact:</span> {selectedPatient.contact}</p>
                        <p><span className="font-medium">Email:</span> {selectedPatient.email || 'N/A'}</p>
                        <p><span className="font-medium">Registration Date:</span> {selectedPatient.regDate || 'N/A'}</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h4 className="font-semibold text-gray-700 flex items-center gap-2">
                        <Stethoscope className="h-4 w-4 text-[#077cae]" /> Medical Summary
                      </h4>
                      <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                        <p><span className="font-medium">Case Status:</span> 
                          <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                            selectedPatient.caseStatus === 'Critical' ? 'bg-red-100 text-red-700' :
                            selectedPatient.caseStatus === 'Active' ? 'bg-green-100 text-green-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {selectedPatient.caseStatus}
                          </span>
                        </p>
                        <p><span className="font-medium">Total Appointments:</span> {appointments.length}</p>
                        <p><span className="font-medium">Total Medical Records:</span> {medicalRecords.length}</p>
                        <p><span className="font-medium">Total Lab Tests:</span> {labTests.length}</p>
                        <p><span className="font-medium">Last Visit:</span> {
                          appointments.length > 0 
                            ? new Date(appointments[0]?.date).toLocaleDateString() 
                            : 'N/A'
                        }</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Medical Records Tab */}
                {activeTab === 'medical records' && (
                  <div>
                    {loadingRecords ? (
                      <div className="flex justify-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#077cae]"></div>
                      </div>
                    ) : medicalRecords.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <FileText className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                        <p>No medical records found</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {medicalRecords.map(record => (
                          <div key={record.id} className="border border-gray-100 rounded-lg p-4 hover:bg-gray-50 transition">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-semibold text-gray-800">{record.title}</h4>
                                <p className="text-xs text-gray-500 mt-1">Date: {new Date(record.createdAt).toLocaleDateString()}</p>
                              </div>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                record.status === 'Approved' || record.status === 'Finalized' ? 'bg-green-100 text-green-700' :
                                record.status === 'Draft' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-gray-100 text-gray-700'
                              }`}>
                                {record.status}
                              </span>
                            </div>
                            {record.diagnosis && <p className="text-sm text-gray-600 mt-2"><span className="font-medium">Diagnosis:</span> {record.diagnosis}</p>}
                            {record.prescription && <p className="text-sm text-gray-600 mt-1"><span className="font-medium">Prescription:</span> {record.prescription}</p>}
                            <button
                              onClick={() => openRecordDetails(record)}
                              className="mt-3 text-xs text-[#077cae] hover:underline flex items-center gap-1"
                            >
                              <Eye className="h-3 w-3" /> View Details
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Cases Tab */}
                {activeTab === 'cases' && (
                  <div>
                    {loadingRecords ? (
                      <div className="flex justify-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#077cae]"></div>
                      </div>
                    ) : medicalRecords.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <Activity className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                        <p>No active cases</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {medicalRecords.map(caseItem => (
                          <div key={caseItem.id} className="border border-gray-100 rounded-lg p-4">
                            <div className="flex justify-between items-center">
                              <h4 className="font-semibold text-gray-800">{caseItem.title}</h4>
                              <span className={`px-2 py-1 rounded-full text-xs ${
                                caseItem.status === 'Approved' || caseItem.status === 'Finalized' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                              }`}>
                                {caseItem.status === 'Approved' || caseItem.status === 'Finalized' ? 'Closed' : 'Open'}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mt-2">{caseItem.diagnosis || caseItem.notes}</p>
                            <p className="text-xs text-gray-400 mt-2">Opened: {new Date(caseItem.createdAt).toLocaleDateString()}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Appointments Tab */}
                {activeTab === 'appointments' && (
                  <div>
                    {loadingAppointments ? (
                      <div className="flex justify-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#077cae]"></div>
                      </div>
                    ) : appointments.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <Calendar className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                        <p>No appointments found</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {appointments.map(apt => (
                          <div key={apt.id} className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0">
                            <div className="flex items-center gap-3">
                              <Clock className="h-5 w-5 text-[#077cae]" />
                              <div>
                                <p className="font-medium text-gray-800">{apt.date} at {apt.time}</p>
                                <p className="text-xs text-gray-500">Doctor: {apt.doctorName}</p>
                                <p className="text-xs text-gray-500">Status: <span className={`font-medium ${apt.status === 'Confirmed' ? 'text-green-600' : apt.status === 'Completed' ? 'text-blue-600' : 'text-yellow-600'}`}>{apt.status}</span></p>
                              </div>
                            </div>
                            {apt.majorIssue && <span className="text-xs bg-gray-100 px-2 py-1 rounded-full">{apt.majorIssue}</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Lab Tests Tab */}
                {activeTab === 'lab tests' && (
                  <div>
                    {loadingLabTests ? (
                      <div className="flex justify-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#077cae]"></div>
                      </div>
                    ) : labTests.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <FlaskConical className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                        <p>No lab test requests found</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {labTests.map(test => (
                          <div key={test.id} className="border border-gray-100 rounded-lg p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-semibold text-gray-800">{test.testName}</p>
                                <p className="text-xs text-gray-500">Requested: {new Date(test.createdAt).toLocaleString()}</p>
                              </div>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                test.status === 'Completed' ? 'bg-green-100 text-green-700' :
                                test.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-blue-100 text-blue-700'
                              }`}>
                                {test.status}
                              </span>
                            </div>
                            <p className="text-sm mt-2"><span className="font-medium">Urgency:</span> {test.urgency}</p>
                            {test.resultText && <p className="text-sm mt-1"><span className="font-medium">Result:</span> {test.resultText}</p>}
                            {test.resultFileData && (
                              <a href={test.resultFileData} download={test.resultFileName || 'lab-result.pdf'} className="text-sm text-blue-600 underline mt-2 inline-block">
                                Download Result File
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-gray-500">
              <User className="h-16 w-16 mx-auto text-gray-300 mb-4" />
              <p className="text-lg font-medium">Select a patient</p>
              <p className="text-sm">Choose a patient from the left panel to view their details</p>
            </div>
          )}
        </div>
      </div>

      {/* Lab Request Modal */}
      {showLabModal && doctorId && selectedPatient && (
        <LabRequestModal
          patient={selectedPatient}
          doctorId={doctorId}
          doctorName={doctorName}
          onClose={() => setShowLabModal(false)}
          onSuccess={handleLabRequestSuccess}
        />
      )}

      {/* ---- Record Details Modal ---- */}
      {showRecordModal && selectedRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-5 border-b">
              <h3 className="text-xl font-bold text-gray-800">Medical Record Details</h3>
              <button
                onClick={() => setShowRecordModal(false)}
                className="p-1 hover:bg-gray-100 rounded-full"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-gray-500">Title</p>
                  <p className="font-medium text-gray-800">{selectedRecord.title}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Status</p>
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                    selectedRecord.status === 'Approved' || selectedRecord.status === 'Finalized' ? 'bg-green-100 text-green-700' :
                    selectedRecord.status === 'Draft' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {selectedRecord.status}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Patient</p>
                  <p className="font-medium text-gray-800">{selectedRecord.patientName || selectedRecord.patientId}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Doctor</p>
                  <p className="font-medium text-gray-800">{selectedRecord.doctorName || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Created Date</p>
                  <p className="font-medium text-gray-800">{new Date(selectedRecord.createdAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Last Updated</p>
                  <p className="font-medium text-gray-800">{new Date(selectedRecord.updatedAt).toLocaleDateString()}</p>
                </div>
              </div>
              {selectedRecord.diagnosis && (
                <div>
                  <p className="text-xs text-gray-500">Diagnosis</p>
                  <p className="text-sm text-gray-700 bg-gray-50 p-2 rounded">{selectedRecord.diagnosis}</p>
                </div>
              )}
              {selectedRecord.prescription && (
                <div>
                  <p className="text-xs text-gray-500">Prescription / Treatment</p>
                  <p className="text-sm text-gray-700 bg-gray-50 p-2 rounded">{selectedRecord.prescription}</p>
                </div>
              )}
              {selectedRecord.notes && (
                <div>
                  <p className="text-xs text-gray-500">Notes</p>
                  <p className="text-sm text-gray-700 bg-gray-50 p-2 rounded">{selectedRecord.notes}</p>
                </div>
              )}
            </div>
            <div className="p-5 border-t flex justify-end">
              <button
                onClick={() => setShowRecordModal(false)}
                className="px-4 py-2 bg-[#077cae] text-white rounded-lg hover:bg-[#066699] transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default View;