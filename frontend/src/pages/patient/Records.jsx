import { useState, useEffect, useCallback } from 'react';
import { FileText, Search, Calendar, Stethoscope, X, Download, Eye, TestTube2, Clock, Pill, FileCheck, RefreshCw } from 'lucide-react';
import FooterMarquee from '../../components/FooterMarquee';
import { clinicService, getStableUserId } from '../../services/clinicService';
import { useAuth } from '../../hooks/useAuth';
import { getLocalData, onDataChange, offDataChange } from '../../services/eventDispatcher';

const Records = () => {
  const { user } = useAuth();
  const patientId = getStableUserId(user);
  const [searchTerm, setSearchTerm] = useState('');
  const [records, setRecords] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [medicalReports, setMedicalReports] = useState([]);
  const [uploadedDocuments, setUploadedDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [selectedMedicalReport, setSelectedMedicalReport] = useState(null);

  // ---- Helper: check if a record is a court document ----
  const isCourtDocument = (record) => {
    const isDoc = (record.type === 'document' || record.status === 'Document');
    if (!isDoc) return false;
    const courtNames = ['Court Authority', 'Judge', 'Court', 'Judicial', 'Legal Authority'];
    return (
      record.source === 'court' ||
      courtNames.some(name => 
        record.doctorName?.toLowerCase().includes(name.toLowerCase())
      )
    );
  };

  // ---- Load data from all sources ----
  const loadData = useCallback(async () => {
    if (!patientId) return;
    setIsLoading(true);
    try {
      // 1. Fetch medical records from backend
      const recordData = await clinicService.getRecords({ patientId });
      
      // 2. Also read directly from localStorage (for documents uploaded via "Other Documents")
      const localRecords = getLocalData('medilex_records') || [];
      const localPatientRecords = localRecords.filter(r => String(r.patientId) === String(patientId));
      
      // 3. Merge: local records take precedence (they contain file data)
      const mergedRecords = [...recordData];
      localPatientRecords.forEach(localRec => {
        const existingIndex = mergedRecords.findIndex(r => r.id === localRec.id);
        if (existingIndex >= 0) {
          mergedRecords[existingIndex] = localRec;
        } else {
          mergedRecords.push(localRec);
        }
      });
      
      // 4. 🔥 Filter out court documents completely
      const nonCourtRecords = mergedRecords.filter(r => !isCourtDocument(r));
      
      // 5. Separate documents from regular records (non‑court)
      const documents = nonCourtRecords.filter(r => (r.type === 'document' || r.status === 'Document'));
      const regularRecords = nonCourtRecords.filter(r => (r.type !== 'document' && r.status !== 'Document'));
      
      setRecords(regularRecords);
      setUploadedDocuments(documents);

      // 6. Load lab tests
      const backendTests = await clinicService.getLabTests({ patientId });
      const localKey = `labTests_${patientId}`;
      let localTests = JSON.parse(localStorage.getItem(localKey) || '[]');
      const mergedTests = [...backendTests];
      localTests.forEach(localTest => {
        const existingIndex = mergedTests.findIndex(t => t.id === localTest.id);
        if (existingIndex >= 0) {
          mergedTests[existingIndex] = localTest;
        } else {
          mergedTests.push(localTest);
        }
      });
      setLabTests(mergedTests);

      // 7. Load prescriptions and medical reports from localStorage
      const prescriptionsKey = `prescriptions_${patientId}`;
      const storedPrescriptions = JSON.parse(localStorage.getItem(prescriptionsKey) || '[]');
      setPrescriptions(storedPrescriptions);

      const reportsKey = `medicalReports_${patientId}`;
      const storedReports = JSON.parse(localStorage.getItem(reportsKey) || '[]');
      setMedicalReports(storedReports);
      
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  // ---- Manual refresh ----
  const refresh = () => loadData();

  // ---- Refresh on window focus ----
  useEffect(() => {
    const onFocus = () => loadData();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadData]);

  // ---- Event listeners (real‑time updates) ----
  useEffect(() => {
    const handleRecordsUpdated = () => {
      console.log('📡 recordsUpdated event – refreshing patient records');
      loadData();
    };
    onDataChange('recordsUpdated', handleRecordsUpdated);

    const handleStorageChange = (e) => {
      if (e.key === 'medilex_records' ||
          e.key === `labTests_${patientId}` ||
          e.key === `prescriptions_${patientId}` ||
          e.key === `medicalReports_${patientId}`) {
        console.log('📡 Storage change – refreshing patient records');
        loadData();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    const handleCustomEvent = (event) => {
      if (event.type === 'labTestUploaded' && event.detail?.patientId === patientId) {
        loadData();
      }
      if (event.detail?.key === `prescriptions_${patientId}` ||
          event.detail?.key === `medicalReports_${patientId}` ||
          event.detail?.key === `labTests_${patientId}`) {
        loadData();
      }
    };
    window.addEventListener('labTestUploaded', handleCustomEvent);
    window.addEventListener('patientDataUpdated', handleCustomEvent);

    return () => {
      offDataChange('recordsUpdated', handleRecordsUpdated);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('labTestUploaded', handleCustomEvent);
      window.removeEventListener('patientDataUpdated', handleCustomEvent);
    };
  }, [patientId, loadData]);

  // ---- Auto‑refresh every 5 seconds (fallback) ----
  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 5000);
    return () => clearInterval(timer);
  }, [loadData]);

  // ---- Search filter ----
  const filteredRecords = records.filter(rec =>
    rec.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rec.doctorName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rec.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredDocuments = uploadedDocuments.filter(doc =>
    doc.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.doctorName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const safeArray = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    return [val];
  };

  return (
    <div className="ml-0 md:ml-64 min-h-screen bg-green-100">
      <div className="p-6 space-y-8">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-teal-600 bg-teal-50 inline-block px-3 py-1 rounded-full">Patient Access</p>
            <h1 className="text-3xl font-bold text-gray-800 mt-2">Medical Records</h1>
            <p className="text-sm text-gray-600 mt-1">View records, lab results, prescriptions & medical reports</p>
          </div>
          <button onClick={refresh} disabled={isLoading} className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm hover:shadow-md transition disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 text-gray-600 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="text-sm text-gray-700">Refresh</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search records..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="space-y-4">
          {/* ---- Regular Medical Records ---- */}
          {filteredRecords.length === 0 && filteredDocuments.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center text-gray-500">
              <FileText className="h-10 w-10 mx-auto mb-2 text-gray-300" />
              <p>No medical records available</p>
            </div>
          ) : (
            <>
              {/* Documents (from "Other Documents" upload – excluding court uploads) */}
              {filteredDocuments.length > 0 && (
                <div className="bg-white rounded-xl shadow-md p-5 border border-slate-100">
                  <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-3">
                    <FileText className="h-5 w-5 text-teal-600" />
                    Uploaded Documents
                  </h2>
                  <div className="space-y-3">
                    {filteredDocuments.map(doc => (
                      <div key={doc.id} className="border rounded-lg p-4 hover:bg-gray-50 transition">
                        <div className="flex flex-wrap justify-between items-start gap-2">
                          <div>
                            <p className="font-semibold text-gray-800">{doc.title}</p>
                            <p className="text-xs text-gray-500">
                              Uploaded: {new Date(doc.createdAt).toLocaleDateString()} | Dr. {doc.doctorName}
                            </p>
                            {doc.description && <p className="text-sm text-gray-600 mt-1">{doc.description}</p>}
                          </div>
                          <div className="flex gap-2">
                            {doc.fileData && (
                              <a
                                href={doc.fileData}
                                download={doc.fileName || 'document.pdf'}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#077cae] text-white rounded-lg text-xs hover:bg-[#066699] transition"
                              >
                                <Download className="h-3 w-3" /> Download
                              </a>
                            )}
                            <button
                              onClick={() => setSelectedRecord(doc)}
                              className="text-teal-600 text-xs hover:underline flex items-center gap-1"
                            >
                              <Eye className="h-3 w-3" /> View
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Regular Records */}
              {filteredRecords.map(record => (
                <div key={record.id} className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all p-5 border border-slate-100">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-gray-50 rounded-xl">
                      <Stethoscope className="h-5 w-5 text-indigo-500" />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap justify-between items-start gap-2">
                        <div>
                          <h3 className="font-bold text-gray-800">{record.title}</h3>
                          <p className="text-sm text-gray-500">
                            {new Date(record.updatedAt || record.createdAt).toLocaleDateString()} | Dr. {record.doctorName}
                          </p>
                        </div>
                        <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs rounded-full">{record.status}</span>
                      </div>
                      <p className="text-sm text-gray-600 mt-3"><strong>Diagnosis:</strong> {record.diagnosis || 'Not entered'}</p>
                      <p className="text-sm text-gray-600 mt-1"><strong>Prescription:</strong> {record.prescription || 'Not entered'}</p>

                      {/* Lab Tests inside record */}
                      {labTests.length > 0 && (
                        <div className="mt-3 rounded-lg bg-blue-50 p-3">
                          <p className="text-sm font-semibold text-blue-800 flex items-center gap-2">
                            <TestTube2 className="h-4 w-4" /> Lab Tests & Results
                          </p>
                          {labTests.map(test => {
                            const files = safeArray(test.resultFiles);
                            const fileNames = safeArray(test.resultFileNames);
                            const isCompleted = test.status === 'Completed';
                            return (
                              <div key={test.id} className="mt-2 text-sm border-t border-blue-100 pt-2 first:border-t-0 first:pt-0">
                                <div className="flex flex-wrap justify-between items-center">
                                  <span className="font-medium text-blue-900">{test.testName}</span>
                                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                                    isCompleted ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                                  }`}>
                                    {test.status}
                                  </span>
                                </div>
                                {isCompleted && (
                                  <>
                                    {test.resultNotes && <p className="text-blue-700 text-xs mt-1">{test.resultNotes}</p>}
                                    {files.length > 0 ? (
                                      <div className="flex flex-wrap gap-2 mt-2">
                                        {files.map((file, idx) => (
                                          <a
                                            key={idx}
                                            href={file}
                                            download={fileNames[idx] || `lab-result-${idx}.pdf`}
                                            className="inline-flex items-center gap-1 text-xs bg-white px-2 py-1 rounded border border-blue-200 text-blue-700 hover:bg-blue-100 transition"
                                          >
                                            <Download className="h-3 w-3" /> {fileNames[idx] || `Result ${idx + 1}`}
                                          </a>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-gray-500 text-xs mt-1">No file attached</p>
                                    )}
                                  </>
                                )}
                                {!isCompleted && (
                                  <div className="flex items-center gap-1 text-amber-600 text-xs mt-1">
                                    <Clock className="h-3 w-3" /> Awaiting results from lab
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-4 mt-3 text-sm">
                        <button onClick={() => setSelectedRecord(record)} className="text-teal-600 font-medium hover:underline flex items-center gap-1">
                          <Eye className="h-3 w-3" /> View Details
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Prescriptions Section */}
          {prescriptions.length > 0 && (
            <div className="bg-white rounded-xl shadow-md p-5 border border-slate-100">
              <div className="flex items-center gap-2 mb-3"><Pill className="h-5 w-5 text-teal-600" /><h2 className="text-lg font-bold text-gray-800">Active Prescriptions</h2></div>
              <div className="space-y-3">
                {prescriptions.map((pres, idx) => (
                  <div key={idx} className="border rounded-lg p-3 hover:bg-gray-50 transition">
                    <div className="flex justify-between items-start">
                      <div><p className="font-semibold text-gray-800">Prescribed on {new Date(pres.date).toLocaleDateString()}</p><p className="text-xs text-gray-500">Doctor: {pres.doctor || 'Medical Officer'}</p></div>
                      <button onClick={() => setSelectedPrescription(pres)} className="text-teal-600 text-xs hover:underline">View All Medicines</button>
                    </div>
                    <div className="mt-2 text-sm">
                      {pres.medicines.slice(0,2).map((med,i) => <p key={i} className="text-gray-600">• {med.name} – {med.dosage}, {med.frequency}, {med.duration}</p>)}
                      {pres.medicines.length > 2 && <p className="text-gray-500 text-xs">+{pres.medicines.length - 2} more</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Medical Reports Section */}
          {medicalReports.length > 0 && (
            <div className="bg-white rounded-xl shadow-md p-5 border border-slate-100">
              <div className="flex items-center gap-2 mb-3"><FileCheck className="h-5 w-5 text-teal-600" /><h2 className="text-lg font-bold">Medical Reports</h2></div>
              <div className="space-y-3">
                {medicalReports.map((report, idx) => (
                  <div key={idx} className="border rounded-lg p-3 hover:bg-gray-50 transition">
                    <div className="flex justify-between items-start">
                      <div><p className="font-semibold text-gray-800">Report from {new Date(report.createdAt).toLocaleDateString()}</p><p className="text-xs text-gray-500">Status: {report.status}</p></div>
                      <button onClick={() => setSelectedMedicalReport(report)} className="text-teal-600 text-xs hover:underline">View Details</button>
                    </div>
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">{report.findings?.substring(0,100)}...</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <FooterMarquee />
      </div>

      {/* ---- Modals ---- */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Record Details</h2>
              <button onClick={() => setSelectedRecord(null)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm text-gray-500">Title</label><p className="font-medium">{selectedRecord.title}</p></div>
                <div><label className="text-sm text-gray-500">Doctor</label><p className="font-medium">{selectedRecord.doctorName}</p></div>
                <div><label className="text-sm text-gray-500">Date</label><p className="font-medium flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(selectedRecord.updatedAt || selectedRecord.createdAt).toLocaleDateString()}</p></div>
                <div><label className="text-sm text-gray-500">Status</label><p className="font-medium">{selectedRecord.status}</p></div>
              </div>
              {selectedRecord.type === 'document' && selectedRecord.fileData && (
                <div>
                  <label className="text-sm text-gray-500">Attached File</label><br />
                  <a href={selectedRecord.fileData} download={selectedRecord.fileName || 'document.pdf'} className="inline-flex items-center gap-2 mt-1 px-4 py-2 bg-[#077cae] text-white rounded-lg hover:bg-[#066699] transition">
                    <Download className="h-4 w-4" /> Download {selectedRecord.fileName || 'document'}
                  </a>
                </div>
              )}
              <div><label className="text-sm text-gray-500">Notes</label><p className="mt-1 text-gray-700">{selectedRecord.notes || selectedRecord.description || 'Not entered'}</p></div>
              <div><label className="text-sm text-gray-500">Diagnosis</label><p className="mt-1 text-gray-700">{selectedRecord.diagnosis || 'Not entered'}</p></div>
              <div><label className="text-sm text-gray-500">Prescription</label><p className="mt-1 text-gray-700">{selectedRecord.prescription || 'Not entered'}</p></div>
            </div>
          </div>
        </div>
      )}

      {selectedPrescription && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2"><Pill className="h-5 w-5 text-teal-600" /> Prescription Details</h2>
              <button onClick={() => setSelectedPrescription(null)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <p><label className="text-sm text-gray-500">Date</label><br /><span className="font-medium">{new Date(selectedPrescription.date).toLocaleString()}</span></p>
              <p><label className="text-sm text-gray-500">Doctor</label><br /><span className="font-medium">{selectedPrescription.doctor || 'Medical Officer'}</span></p>
              <div><label className="text-sm text-gray-500">Medicines</label>
                <div className="mt-2 space-y-2">
                  {selectedPrescription.medicines.map((med, i) => (
                    <div key={i} className="border rounded p-2 bg-gray-50">
                      <p><strong>{med.name}</strong> – {med.dosage}</p>
                      <p className="text-sm text-gray-600">Frequency: {med.frequency} | Duration: {med.duration}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedMedicalReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2"><FileCheck className="h-5 w-5 text-teal-600" /> Medical Report</h2>
              <button onClick={() => setSelectedMedicalReport(null)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <p><label className="text-sm text-gray-500">Date</label><br /><span className="font-medium">{new Date(selectedMedicalReport.createdAt).toLocaleString()}</span></p>
              <p><label className="text-sm text-gray-500">Status</label><br /><span className="font-medium">{selectedMedicalReport.status || 'Draft'}</span></p>
              <div><label className="text-sm text-gray-500">Findings / Clinical Notes</label><p className="mt-1 text-gray-700">{selectedMedicalReport.findings}</p></div>
              {selectedMedicalReport.diagnosis && <div><label className="text-sm text-gray-500">Diagnosis</label><p className="mt-1 text-gray-700">{selectedMedicalReport.diagnosis}</p></div>}
              {selectedMedicalReport.conclusion && <div><label className="text-sm text-gray-500">Conclusion / Recommendations</label><p className="mt-1 text-gray-700">{selectedMedicalReport.conclusion}</p></div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Records;