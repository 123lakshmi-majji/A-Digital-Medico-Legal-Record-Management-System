import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Eye, FileText, ChevronLeft, ChevronRight, FolderOpen, X, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { useAuth } from '../../hooks/useAuth';
import { getStableUserId, getDisplayName } from '../../services/clinicService';
import { addNotification } from '../../services/notificationService';
import { getLocalData, onDataChange, offDataChange } from '../../services/eventDispatcher';
import { getUsers } from '../../services/adminStorageService';

const MyPatients = () => {
  const { user } = useAuth();
  const doctorId = getStableUserId(user);
  const doctorName = getDisplayName(user);
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const refreshTimeout = useRef(null);
  const itemsPerPage = 5;

  const calculateAge = (dob) => {
    if (!dob) return 'N/A';
    const birthDate = new Date(dob);
    if (isNaN(birthDate.getTime())) return 'N/A';
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  // ---- Find best matching user (now returns the closest match) ----
  const findBestUser = (users, patientId, patientName) => {
    if (!users || users.length === 0) return null;
    const patientIdStr = String(patientId).trim();
    const patientIdNum = parseInt(patientIdStr, 10);
    const patientIdNumStr = isNaN(patientIdNum) ? null : String(patientIdNum);
    const patientNameLower = patientName ? patientName.toLowerCase().trim() : '';

    let bestMatch = null;
    let bestScore = -1;

    for (const u of users) {
      let score = 0;
      const idFields = ['id', 'patient_id', 'patientId', 'userId', 'uid', '_id', 'email', 'username', 'uuid'];
      let matched = false;

      for (const field of idFields) {
        const val = u[field];
        if (val !== undefined && val !== null) {
          const valStr = String(val).trim();
          // Exact match on string
          if (valStr === patientIdStr) {
            score += 10; // highest priority
            matched = true;
          }
          // Exact match on numeric
          if (patientIdNumStr && valStr === patientIdNumStr) {
            score += 9;
            matched = true;
          }
          // If valStr contains the numeric ID
          if (patientIdNumStr && valStr.includes(patientIdNumStr)) {
            score += 4;
            matched = true;
          }
          // If patientId contains the numeric part of val
          const valNumMatch = valStr.match(/\d+/);
          if (valNumMatch && patientIdStr.includes(valNumMatch[0])) {
            score += 3;
            matched = true;
          }
          // Email match
          if (patientIdStr.includes('@') && u.email && u.email.toLowerCase() === patientIdStr.toLowerCase()) {
            score += 5;
            matched = true;
          }
        }
      }

      // If no field matched, skip this user
      if (!matched) continue;

      // ---- Bonus: if user name matches appointment patient name ----
      if (patientNameLower) {
        const userName = (u.full_name || u.name || '').toLowerCase().trim();
        if (userName === patientNameLower) {
          score += 10; // high bonus for exact name match
        } else if (userName.includes(patientNameLower) || patientNameLower.includes(userName)) {
          score += 5;
        }
      }

      // ---- Prefer users with role 'patient' ----
      if (u.role === 'patient') score += 2;

      if (score > bestScore) {
        bestScore = score;
        bestMatch = u;
      }
    }

    // If no match, try fallback by name only (if patientName provided)
    if (!bestMatch && patientNameLower) {
      for (const u of users) {
        const userName = (u.full_name || u.name || '').toLowerCase().trim();
        if (userName === patientNameLower) {
          return u;
        }
        if (userName.includes(patientNameLower) || patientNameLower.includes(userName)) {
          return u;
        }
      }
    }

    return bestMatch;
  };

  // ---- Load patients ----
  const loadPatients = useCallback(async () => {
    if (!doctorId) return;
    setIsLoading(true);
    try {
      const allAppointments = getLocalData('medilex_appointments') || [];
      const doctorAppointments = allAppointments.filter(
        apt => String(apt.doctorId) === String(doctorId)
      );

      const patientIds = [...new Set(doctorAppointments.map(apt => apt.patientId))];
      console.log('📋 Patient IDs from appointments:', patientIds);
      if (patientIds.length === 0) {
        setPatients([]);
        setIsLoading(false);
        return;
      }

      // Get users from multiple sources
      let allUsers = [];
      try {
        allUsers = await getUsers();
        console.log('📋 getUsers() returned:', allUsers);
      } catch (e) { console.warn('getUsers() failed'); }

      let rawUsers = [];
      try {
        const raw = localStorage.getItem('medilex_users');
        if (raw) rawUsers = JSON.parse(raw);
      } catch (e) {}

      let otherUsers = [];
      try {
        const raw = localStorage.getItem('users');
        if (raw) otherUsers = JSON.parse(raw);
      } catch (e) {}

      // Combine and deduplicate
      const combinedMap = new Map();
      [...allUsers, ...rawUsers, ...otherUsers].forEach(u => {
        const key = `${u.email || u.id || ''}|${u.role || ''}`;
        if (!combinedMap.has(key) || (u.id && !combinedMap.get(key)?.id)) {
          combinedMap.set(key, u);
        }
      });
      const combinedUsers = Array.from(combinedMap.values());
      console.log('📋 Combined users for matching:', combinedUsers);

      // Build patient list
      const patientList = patientIds.map(id => {
        // Find the best user for this patient ID and name from the appointment
        const latestAppointment = doctorAppointments
          .filter(apt => String(apt.patientId) === String(id))
          .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
          .pop();

        const patientNameFromAppt = latestAppointment?.patientName || '';
        const userData = findBestUser(combinedUsers, id, patientNameFromAppt);
        console.log(`🔍 Patient ID ${id} -> matched user:`, userData);

        // ---- Extract fields ----
        const fullName = userData?.full_name || userData?.name || patientNameFromAppt || 'Unknown';
        const dob = userData?.date_of_birth || userData?.dob || userData?.birth_date || '';
        let age = userData?.age || userData?.Age || null;
        if (!age && dob) age = calculateAge(dob);
        if (!age) age = 'N/A';
        const gender = userData?.gender || userData?.sex || 'Not specified';
        const contact = userData?.phone_number || userData?.phone || latestAppointment?.patientPhone || '';
        const email = userData?.email || '';
        const address = userData?.address || '';
        const medicalHistory = userData?.health_condition || userData?.medical_history || '';
        const allergies = userData?.allergies || '';

        return {
          id: id,
          name: fullName,
          dateOfBirth: dob,
          age: age,
          gender: gender,
          contact: contact,
          email: email,
          address: address,
          caseStatus: latestAppointment?.status || 'Active',
          medicalHistory: medicalHistory,
          allergies: allergies,
          lastVisit: latestAppointment?.date || 'N/A',
        };
      });

      setPatients(patientList);
    } catch (error) {
      console.error('Failed to load patients:', error);
    } finally {
      setIsLoading(false);
    }
  }, [doctorId]);

  // ---- Debounced refresh ----
  const debouncedRefresh = useCallback(() => {
    if (refreshTimeout.current) clearTimeout(refreshTimeout.current);
    refreshTimeout.current = setTimeout(() => {
      loadPatients();
      refreshTimeout.current = null;
    }, 300);
  }, [loadPatients]);

  // ---- Effects ----
  useEffect(() => {
    loadPatients();
    const handleAppointmentChange = () => debouncedRefresh();
    onDataChange('appointmentsUpdated', handleAppointmentChange);
    const handleStorageChange = (e) => {
      if (e.key === 'medilex_appointments') debouncedRefresh();
    };
    window.addEventListener('storage', handleStorageChange);
    return () => {
      offDataChange('appointmentsUpdated', handleAppointmentChange);
      window.removeEventListener('storage', handleStorageChange);
      if (refreshTimeout.current) clearTimeout(refreshTimeout.current);
    };
  }, [loadPatients, debouncedRefresh]);

  useEffect(() => {
    if (user) loadPatients();
  }, [user, loadPatients]);

  // ---- Search & pagination ----
  const filteredPatients = patients.filter(patient =>
    patient.name?.toLowerCase().includes(search.toLowerCase()) ||
    patient.id?.toLowerCase().includes(search.toLowerCase()) ||
    (patient.contact && patient.contact.includes(search))
  );
  const totalPages = Math.ceil(filteredPatients.length / itemsPerPage);
  const paginatedPatients = filteredPatients.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // ---- Handlers ----
  const handleViewDetails = (patient) => {
    setSelectedPatient(patient);
    setShowModal(true);
    addNotification(doctorId, {
      title: 'Patient Details Viewed',
      message: `You viewed details of patient ${patient.name} (${patient.id}).`,
      type: 'info',
      link: '/doctor/patients'
    });
  };

  const handleViewRecords = (patientId) => {
    const patient = patients.find(p => p.id === patientId);
    const patientName = patient?.name || 'Unknown';
    addNotification(doctorId, {
      title: 'Medical Records Viewed',
      message: `You viewed medical records for ${patientName} (${patientId}).`,
      type: 'info',
      link: '/doctor/records'
    });
    window.location.href = `/doctor/records?patientId=${patientId}`;
  };

  const handleViewDocuments = (patientId) => {
    const patient = patients.find(p => p.id === patientId);
    const patientName = patient?.name || 'Unknown';
    addNotification(doctorId, {
      title: 'Uploaded Documents Viewed',
      message: `You viewed uploaded documents for ${patientName} (${patientId}).`,
      type: 'info',
      link: '/doctor/upload'
    });
    window.location.href = `/doctor/upload?patientId=${patientId}`;
  };

  // ---- Render ----
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">My Patients</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Patients who have booked appointments with you
          </p>
        </div>
        <button
          onClick={loadPatients}
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow hover:shadow-md transition disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span className="text-sm">Refresh</span>
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          type="text"
          placeholder="Search by name, ID, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      <Card className="border-0 shadow-md bg-white dark:bg-gray-800">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-100 dark:border-gray-600">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Patient ID</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Name</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Age</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Gender</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Contact</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Case Status</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedPatients.map((patient) => (
                <tr key={patient.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition">
                  <td className="py-3 px-4 font-medium text-gray-800 dark:text-white">{patient.id}</td>
                  <td className="py-3 px-4 text-gray-700 dark:text-gray-200">{patient.name}</td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{patient.age}</td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{patient.gender}</td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{patient.contact}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      patient.caseStatus === 'Critical' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                      patient.caseStatus === 'Confirmed' || patient.caseStatus === 'Active' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                      'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                    }`}>
                      {patient.caseStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2">
                      <button onClick={() => handleViewDetails(patient)} className="p-1 text-blue-600 hover:bg-blue-50 rounded transition" title="View Details">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleViewRecords(patient.id)} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition" title="Medical Records">
                        <FileText className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleViewDocuments(patient.id)} className="p-1 text-amber-600 hover:bg-amber-50 rounded transition" title="Uploaded Documents">
                        <FolderOpen className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginatedPatients.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-gray-500 dark:text-gray-400">
                    {isLoading ? 'Loading...' : 'No patients found'}
                  </td>
                </tr>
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
          <span className="px-4 py-2 text-sm">Page {currentPage} of {totalPages}</span>
          <Button variant="outline" onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {showModal && selectedPatient && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h2 className="text-2xl font-bold text-gray-800">Patient Details</h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm text-gray-500">Patient ID</label><p className="font-medium">{selectedPatient.id}</p></div>
                <div><label className="text-sm text-gray-500">Name</label><p className="font-medium">{selectedPatient.name}</p></div>
                <div><label className="text-sm text-gray-500">Age</label><p className="font-medium">{selectedPatient.age}</p></div>
                <div><label className="text-sm text-gray-500">Date of Birth</label><p className="font-medium">{selectedPatient.dateOfBirth || 'Not provided'}</p></div>
                <div><label className="text-sm text-gray-500">Gender</label><p className="font-medium">{selectedPatient.gender}</p></div>
                <div><label className="text-sm text-gray-500">Contact</label><p className="font-medium">{selectedPatient.contact}</p></div>
                <div><label className="text-sm text-gray-500">Email</label><p className="font-medium">{selectedPatient.email || 'Not provided'}</p></div>
                <div><label className="text-sm text-gray-500">Address</label><p className="font-medium">{selectedPatient.address || 'Not provided'}</p></div>
                <div><label className="text-sm text-gray-500">Case Status</label><p className="font-medium">{selectedPatient.caseStatus}</p></div>
                <div><label className="text-sm text-gray-500">Last Visit</label><p className="font-medium">{selectedPatient.lastVisit}</p></div>
              </div>
              {selectedPatient.medicalHistory && (
                <div>
                  <label className="text-sm text-gray-500">Medical History</label>
                  <p className="mt-1 text-gray-700">{selectedPatient.medicalHistory}</p>
                </div>
              )}
              {selectedPatient.allergies && (
                <div>
                  <label className="text-sm text-gray-500">Allergies</label>
                  <p className="mt-1 text-gray-700">{selectedPatient.allergies}</p>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={() => setShowModal(false)} className="bg-[#077cae] hover:bg-[#066699] text-white">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyPatients;