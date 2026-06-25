import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Eye, Download, Search, ChevronLeft, ChevronRight, X, FileText, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';
import { getLocalData, onDataChange, offDataChange } from '../../services/eventDispatcher';

const LabResults = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.email || 'lab';

  const [tests, setTests] = useState([]);
  const [search, setSearch] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTest, setSelectedTest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const itemsPerPage = 8;

  const NOTIFIED_KEY = 'labResults_notifiedIds';
  const isFirstLoad = useRef(true);

  const getNotifiedIds = () => {
    try {
      const stored = localStorage.getItem(NOTIFIED_KEY);
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  };

  const saveNotifiedIds = (ids) => {
    try {
      localStorage.setItem(NOTIFIED_KEY, JSON.stringify([...ids]));
    } catch {}
  };

  // ---- Helper: find user by ID (same as TestRequests) ----
  const findUserById = (users, id, possibleIdFields = ['id', 'patient_id', 'patientId', 'userId', 'uid', 'doctor_id', 'doctorId', 'email']) => {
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

  // ---- Helper: check if a value is "unknown" ----
  const isUnknown = (value) => {
    if (!value) return true;
    const normalized = String(value).trim().toLowerCase();
    return normalized === '' || normalized === 'n/a' || normalized === 'unknown' || normalized === 'unknown patient' || normalized === 'unknown doctor';
  };

  // ---- Helper: process a single test (enrich + validate) ----
  const processTest = (test) => {
    const enhanced = { ...test };
    const users = getLocalData('medilex_users') || [];

    // Patient name
    if (isUnknown(enhanced.patientName)) {
      if (enhanced.patientId) {
        const patient = findUserById(users, enhanced.patientId, ['id', 'patient_id', 'patientId', 'userId', 'uid', 'email']);
        if (patient) {
          enhanced.patientName = patient.full_name || patient.name || null;
        }
      }
    }

    // Doctor name
    if (isUnknown(enhanced.doctorName)) {
      if (enhanced.doctorId) {
        const doctor = findUserById(users, enhanced.doctorId, ['id', 'doctor_id', 'doctorId', 'email']);
        if (doctor) {
          enhanced.doctorName = doctor.full_name || doctor.name || null;
        }
      }
    }

    // Ensure status
    if (!enhanced.status) {
      enhanced.status = 'Pending';
    }

    // Validate required fields
    if (!enhanced.patientId || isUnknown(enhanced.patientId)) return null;
    if (!enhanced.patientName || isUnknown(enhanced.patientName)) return null;
    if (!enhanced.doctorName || isUnknown(enhanced.doctorName)) return null;

    return enhanced;
  };

  // ---- Load completed tests (only valid ones) ----
  const loadCompletedTests = useCallback(() => {
    setLoading(true);
    const allTests = getLocalData('medilex_lab_tests') || [];
    // Process and filter: only valid tests with status 'Completed'
    const validCompleted = allTests
      .filter(t => t && t.status === 'Completed')
      .map(t => processTest(t))
      .filter(t => t !== null);
    console.log('📋 Valid completed tests:', validCompleted);
    setTests(validCompleted);

    const notifiedIds = getNotifiedIds();

    // First load: seed notified IDs with all existing valid completed tests
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      if (validCompleted.length > 0) {
        const initialIds = new Set(validCompleted.map(t => t.id));
        saveNotifiedIds(initialIds);
        console.log('📌 Initialized notified IDs with existing valid completed tests.');
      }
      setLoading(false);
      return;
    }

    // Subsequent loads: detect new valid completed tests
    const newTestIds = validCompleted
      .map(t => t.id)
      .filter(id => !notifiedIds.has(id));

    if (newTestIds.length > 0) {
      console.log(`🔔 Sending notifications for ${newTestIds.length} new valid completed tests:`, newTestIds);
      validCompleted
        .filter(t => newTestIds.includes(t.id))
        .forEach(test => {
          addNotification(userId, {
            title: 'New Lab Result Available',
            message: `Test "${test.testName}" for patient ${test.patientName} (ID: ${test.patientId}) is now completed.`,
            type: 'success',
            link: '/lab/results'
          });
        });
      newTestIds.forEach(id => notifiedIds.add(id));
      saveNotifiedIds(notifiedIds);
    }
    setLoading(false);
  }, [userId]);

  // ---- Event listeners ----
  useEffect(() => {
    loadCompletedTests();

    const handleLabTestsUpdate = () => {
      console.log('📡 labTestsUpdated event – refreshing completed tests');
      loadCompletedTests();
    };
    onDataChange('labTestsUpdated', handleLabTestsUpdate);

    const handleStorageChange = (e) => {
      if (e.key === 'medilex_lab_tests' || e.key === 'lab_tests') {
        console.log('📡 Storage event – refreshing completed tests');
        loadCompletedTests();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      offDataChange('labTestsUpdated', handleLabTestsUpdate);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [loadCompletedTests]);

  // ---- Filter and pagination ----
  const filteredTests = tests.filter(t => {
    const query = search.toLowerCase();
    const matchesSearch = 
      (t.patientId || '').toLowerCase().includes(query) ||
      (t.patientName || '').toLowerCase().includes(query) ||
      (t.testName || '').toLowerCase().includes(query) ||
      (t.doctorName || '').toLowerCase().includes(query);
    const matchesUrgency = filterUrgency === 'all' || t.urgency === filterUrgency;
    return matchesSearch && matchesUrgency;
  });

  const totalPages = Math.ceil(filteredTests.length / itemsPerPage);
  const paginatedTests = filteredTests.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // ---- UI helpers ----
  const getUrgencyBadge = (urgency) => {
    switch (urgency) {
      case 'Critical': return 'bg-red-100 text-red-700';
      case 'Urgent': return 'bg-orange-100 text-orange-700';
      default: return 'bg-green-100 text-green-700';
    }
  };

  const handleViewDetails = (test) => {
    setSelectedTest(test);
    setShowModal(true);

    addNotification(userId, {
      title: 'Lab Result Viewed',
      message: `You viewed the result for test "${test.testName}" (patient: ${test.patientName}).`,
      type: 'info',
      link: '/lab/results'
    });
  };

  const handleDownload = (test) => {
    if (test.resultFileData) {
      const link = document.createElement('a');
      link.href = test.resultFileData;
      link.download = test.resultFileName || 'lab-result.pdf';
      link.click();

      addNotification(userId, {
        title: 'Lab Result Downloaded',
        message: `You downloaded the result file for test "${test.testName}" (patient: ${test.patientName}).`,
        type: 'info',
        link: '/lab/results'
      });
    } else {
      alert('No PDF file attached to this result.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Laboratory Workspace</p>
        <h1 className="text-2xl font-bold text-gray-800">Lab Results</h1>
        <p className="text-sm text-gray-500 mt-1">View completed laboratory test results</p>
        <p className="text-xs text-gray-400 mt-1">Total completed tests: {tests.length}</p>
      </div>

      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by patient ID, name, test or doctor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={filterUrgency}
            onChange={(e) => setFilterUrgency(e.target.value)}
            className="px-3 py-2 border rounded-lg bg-white text-sm"
          >
            <option value="all">All Urgency</option>
            <option value="Normal">Normal</option>
            <option value="Urgent">Urgent</option>
            <option value="Critical">Critical</option>
          </select>
          <Button
            variant="outline"
            onClick={() => { setSearch(''); setFilterUrgency('all'); }}
            className="border-gray-300"
          >
            Clear
          </Button>
        </div>
        <Button
          onClick={loadCompletedTests}
          disabled={loading}
          className="bg-[#077cae] text-white hover:bg-[#066699]"
        >
          <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <Card className="border-0 shadow-md bg-white">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Patient ID</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Patient Name</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Test Name</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Urgency</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Doctor</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Completed Date</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedTests.map((test) => (
                <tr key={test.id} className="border-b hover:bg-gray-50 transition">
                  <td className="py-3 px-4 font-mono text-xs text-gray-600">{test.patientId}</td>
                  <td className="py-3 px-4 font-medium text-gray-800">{test.patientName}</td>
                  <td className="py-3 px-4 text-gray-600">{test.testName}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getUrgencyBadge(test.urgency)}`}>
                      {test.urgency || 'Normal'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-600">{test.doctorName}</td>
                  <td className="py-3 px-4 text-gray-500">
                    {test.updatedAt ? new Date(test.updatedAt).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleViewDetails(test)}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {test.resultFileData && (
                        <button
                          onClick={() => handleDownload(test)}
                          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                          title="Download Report"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && paginatedTests.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-gray-500">No valid completed test results found</td>
                </tr>
              )}
              {loading && paginatedTests.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-gray-500">Loading...</td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => setCurrentPage(p => Math.max(1, p-1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <span className="px-4 py-2 text-sm text-gray-700">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))}
            disabled={currentPage === totalPages}
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {showModal && selectedTest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-5 border-b">
              <h3 className="text-xl font-bold text-gray-800">Test Result Details</h3>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><p className="text-xs text-gray-500">Patient ID</p><p className="font-medium">{selectedTest.patientId}</p></div>
                <div><p className="text-xs text-gray-500">Patient Name</p><p className="font-medium">{selectedTest.patientName}</p></div>
                <div><p className="text-xs text-gray-500">Test Name</p><p className="font-medium">{selectedTest.testName}</p></div>
                <div><p className="text-xs text-gray-500">Urgency</p><span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getUrgencyBadge(selectedTest.urgency)}`}>{selectedTest.urgency || 'Normal'}</span></div>
                <div><p className="text-xs text-gray-500">Doctor</p><p className="font-medium">{selectedTest.doctorName}</p></div>
                <div><p className="text-xs text-gray-500">Completed Date</p><p className="font-medium">{selectedTest.updatedAt ? new Date(selectedTest.updatedAt).toLocaleString() : 'N/A'}</p></div>
              </div>
              {selectedTest.resultText && (
                <div><p className="text-xs text-gray-500 mb-1">Result Summary</p><div className="bg-gray-50 p-3 rounded-lg text-sm whitespace-pre-wrap">{selectedTest.resultText}</div></div>
              )}
              {selectedTest.resultFileName && (
                <div><p className="text-xs text-gray-500 mb-1">Attached File</p><a href={selectedTest.resultFileData} download={selectedTest.resultFileName} className="text-sm text-[#077cae] hover:underline flex items-center gap-1"><FileText className="h-4 w-4" /> {selectedTest.resultFileName}</a></div>
              )}
            </div>
            <div className="p-5 border-t flex justify-end">
              <Button onClick={() => setShowModal(false)} className="bg-[#077cae] hover:bg-[#066699]">Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LabResults;