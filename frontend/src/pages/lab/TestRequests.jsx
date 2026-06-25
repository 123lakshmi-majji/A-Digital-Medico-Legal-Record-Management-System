import { useCallback, useEffect, useState, useRef } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Search, Eye, ChevronLeft, ChevronRight, X, RefreshCw } from 'lucide-react';
import { clinicService } from '../../services/clinicService';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';
import { getLocalData, onDataChange, offDataChange } from '../../services/eventDispatcher';

const TestRequests = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.email || 'lab';

  const [tests, setTests] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterUrgency, setFilterUrgency] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTest, setSelectedTest] = useState(null);
  const [form, setForm] = useState({ status: 'Pending', resultText: '', resultPdf: null });
  const [isLoading, setIsLoading] = useState(true);
  const itemsPerPage = 8;

  const notifiedTestIds = useRef(new Set());

  // ---- Helper: find user by ID ----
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

  // ---- Helper: enrich test with patient/doctor names and filter ----
  const processTest = (test) => {
    const enhanced = { ...test };
    const users = getLocalData('medilex_users') || [];

    // ---- Patient name ----
    if (isUnknown(enhanced.patientName)) {
      if (enhanced.patientId) {
        const patient = findUserById(users, enhanced.patientId, ['id', 'patient_id', 'patientId', 'userId', 'uid', 'email']);
        if (patient) {
          enhanced.patientName = patient.full_name || patient.name || null;
        }
      }
    }

    // ---- Doctor name ----
    if (isUnknown(enhanced.doctorName)) {
      if (enhanced.doctorId) {
        const doctor = findUserById(users, enhanced.doctorId, ['id', 'doctor_id', 'doctorId', 'email']);
        if (doctor) {
          enhanced.doctorName = doctor.full_name || doctor.name || null;
        }
      }
    }

    // ---- Ensure status ----
    if (!enhanced.status) {
      enhanced.status = 'Pending';
    }

    // ---- Return only if patientId, patientName, and doctorName are valid ----
    if (!enhanced.patientId || isUnknown(enhanced.patientId)) return null;
    if (!enhanced.patientName || isUnknown(enhanced.patientName)) return null;
    if (!enhanced.doctorName || isUnknown(enhanced.doctorName)) return null;

    return enhanced;
  };

  // ---- Load tests from localStorage ----
  const loadTestsFromStorage = useCallback(() => {
    const allTests = getLocalData('medilex_lab_tests') || [];
    console.log('📋 Raw lab tests:', allTests);
    const validTests = allTests
      .filter(t => t && t.id && t.testName)
      .map(t => processTest(t))
      .filter(t => t !== null); // Remove null entries
    console.log('📋 Valid tests (with patient & doctor info):', validTests);
    return validTests;
  }, []);

  // ---- Load tests and notify new ones ----
  const loadTests = useCallback(() => {
    setIsLoading(true);
    const allTests = loadTestsFromStorage();
    setTests(allTests);

    const pendingTests = allTests.filter(t => t.status === 'Pending');
    const newTestIds = pendingTests
      .map(t => t.id)
      .filter(id => !notifiedTestIds.current.has(id));

    if (newTestIds.length > 0) {
      pendingTests
        .filter(t => newTestIds.includes(t.id))
        .forEach(test => {
          addNotification(userId, {
            title: 'New Lab Test Request',
            message: `Test "${test.testName}" requested for patient ${test.patientName} (ID: ${test.patientId}) by Dr. ${test.doctorName}.`,
            type: 'info',
            link: '/lab/test-requests'
          });
        });
      newTestIds.forEach(id => notifiedTestIds.current.add(id));
    }
    setIsLoading(false);
  }, [userId, loadTestsFromStorage]);

  const refreshData = useCallback(() => loadTests(), [loadTests]);

  useEffect(() => {
    loadTests();

    const handleLabTestsUpdate = () => {
      console.log('📡 labTestsUpdated event – refreshing');
      loadTests();
    };
    onDataChange('labTestsUpdated', handleLabTestsUpdate);

    const handleStorageChange = (e) => {
      if (e.key === 'medilex_lab_tests' || e.key === 'lab_tests') {
        console.log('📡 Storage event – refreshing');
        loadTests();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      offDataChange('labTestsUpdated', handleLabTestsUpdate);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [loadTests]);

  // ---- Filters ----
  const filteredTests = tests.filter(t => {
    const query = search.toLowerCase();
    const matchesSearch = 
      (t.patientId || '').toLowerCase().includes(query) ||
      (t.patientName || '').toLowerCase().includes(query) ||
      (t.testName || '').toLowerCase().includes(query) ||
      (t.doctorName || '').toLowerCase().includes(query);
    const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    const matchesUrgency = filterUrgency === 'all' || t.urgency === filterUrgency;
    return matchesSearch && matchesStatus && matchesUrgency;
  });

  const totalPages = Math.ceil(filteredTests.length / itemsPerPage);
  const paginatedTests = filteredTests.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getStatusBadge = (status) => {
    const styles = {
      Completed: 'bg-green-100 text-green-700',
      Pending: 'bg-amber-100 text-amber-700',
      'In Progress': 'bg-blue-100 text-blue-700',
    };
    return styles[status] || 'bg-gray-100 text-gray-700';
  };

  const getUrgencyBadge = (urgency) => {
    switch (urgency) {
      case 'Critical': return 'bg-red-100 text-red-700';
      case 'Urgent': return 'bg-orange-100 text-orange-700';
      default: return 'bg-green-100 text-green-700';
    }
  };

  // ---- Open modal ----
  const openTest = (test) => {
    setSelectedTest(test);
    setForm({ status: test.status, resultText: test.resultText || '', resultPdf: null });
  };

  // ---- Submit update ----
  const handleSubmit = async () => {
    if (!selectedTest) return;

    const formData = new FormData();
    formData.append('status', form.status);
    formData.append('resultText', form.resultText);
    if (form.resultPdf) {
      formData.append('resultPdf', form.resultPdf);
    }

    await clinicService.updateLabTest(selectedTest.id, formData);

    addNotification(userId, {
      title: 'Lab Test Updated',
      message: `Test "${selectedTest.testName}" for patient ${selectedTest.patientName} (ID: ${selectedTest.patientId}) updated to ${form.status}.`,
      type: form.status === 'Completed' ? 'success' : 'info',
      link: '/lab/test-requests'
    });

    if (selectedTest.doctorId) {
      addNotification(selectedTest.doctorId, {
        title: 'Lab Test Status Update',
        message: `Test "${selectedTest.testName}" for patient ${selectedTest.patientName} (ID: ${selectedTest.patientId}) is now ${form.status}.`,
        type: form.status === 'Completed' ? 'success' : 'info',
        link: '/doctor/records'
      });
    }

    setSelectedTest(null);
    await loadTests();
  };

  // ---- Render ----
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Laboratory Workspace</p>
          <h1 className="text-2xl font-bold text-gray-800">Test Requests</h1>
          <p className="text-sm text-gray-500 mt-1">Manage doctor-created laboratory test requests</p>
        </div>
        <button
          onClick={refreshData}
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow hover:shadow-md transition disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span className="text-sm">Refresh</span>
        </button>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex flex-wrap gap-3 flex-1">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input 
              placeholder="Search by patient ID, name, test or doctor..." 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              className="pl-10" 
            />
          </div>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-3 py-2 border rounded-lg bg-white text-sm">
            <option value="all">All Status</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
          <select value={filterUrgency} onChange={(e) => setFilterUrgency(e.target.value)} className="px-3 py-2 border rounded-lg bg-white text-sm">
            <option value="all">All Urgency</option>
            <option value="Normal">Normal</option>
            <option value="Urgent">Urgent</option>
            <option value="Critical">Critical</option>
          </select>
          <Button variant="outline" onClick={() => { setSearch(''); setFilterStatus('all'); setFilterUrgency('all'); }} className="border-gray-300">Clear</Button>
        </div>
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
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Requested Date</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Doctor</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan="8" className="text-center py-8 text-gray-500">Loading...</td></tr>
              ) : paginatedTests.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-8 text-gray-500">No test requests found</td></tr>
              ) : (
                paginatedTests.map((test) => (
                  <tr key={test.id} className="border-b hover:bg-gray-50 transition">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-gray-800">
                      {test.patientId}
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-800">{test.patientName}</td>
                    <td className="py-3 px-4 text-gray-600">{test.testName}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getUrgencyBadge(test.urgency)}`}>
                        {test.urgency || 'Normal'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500">{test.requestedDate || 'N/A'}</td>
                    <td className="py-3 px-4 text-gray-600">{test.doctorName}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(test.status)}`}>
                        {test.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button onClick={() => openTest(test)} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="View">
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage === 1}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <span className="px-4 py-2 text-sm text-gray-700">Page {currentPage} of {totalPages}</span>
          <Button variant="outline" onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {selectedTest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full">
            <div className="flex justify-between items-center p-5 border-b">
              <h3 className="text-xl font-bold text-gray-800">Update Test Request</h3>
              <button onClick={() => setSelectedTest(null)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="bg-gray-50 rounded-lg p-3 text-sm">
                <p className="font-medium">{selectedTest.testName}</p>
                <p className="text-gray-500">
                  <span className="font-mono text-xs font-semibold text-gray-800">{selectedTest.patientId}</span> – {selectedTest.patientName} | Dr. {selectedTest.doctorName}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Urgency: <span className={`inline-block px-1.5 py-0.5 rounded-full text-xs font-medium ${getUrgencyBadge(selectedTest.urgency)}`}>
                    {selectedTest.urgency || 'Normal'}
                  </span>
                </p>
              </div>
              <select value={form.status} onChange={(e) => setForm({...form, status: e.target.value})} className="w-full p-2 border rounded-lg bg-white">
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
              <textarea rows="4" placeholder="Result summary" value={form.resultText} onChange={(e) => setForm({...form, resultText: e.target.value})} className="w-full p-2 border rounded-lg" />
              <Input
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.png"
                onChange={(e) => setForm({...form, resultPdf: e.target.files?.[0] || null})}
                className="w-full"
              />
              {selectedTest.resultFileData && (
                <a className="text-sm text-[#077cae] hover:underline block" href={selectedTest.resultFileData} download={selectedTest.resultFileName || 'lab-result.pdf'}>
                  📄 Download existing result file ({selectedTest.resultFileName || 'file'})
                </a>
              )}
            </div>
            <div className="p-5 border-t flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSelectedTest(null)}>Cancel</Button>
              <Button onClick={handleSubmit} className="bg-[#077cae] hover:bg-[#066699]">Save Result</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TestRequests;