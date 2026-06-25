import { useState, useEffect, useCallback } from 'react';
import { 
  FolderOpen, AlertCircle, CheckCircle, Clock, ChevronRight, Eye, FileText, 
  Download, RefreshCw, Plus, Search, Filter, X, Activity, Bone, Heart, 
  Zap, AlertTriangle, User, Calendar, MapPin, Stethoscope, Upload, Trash2, CalendarPlus, UserPlus
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import FooterMarquee from '../../components/FooterMarquee';
import { useAuth } from '../../hooks/useAuth';
import { getStableUserId, getDisplayName } from '../../services/clinicService';
import { getAppointments } from '../../services/localStorageService';
import { useNavigate } from 'react-router-dom';
import { addNotification } from '../../services/notificationService';

// ---------- PERSISTENCE LAYER ----------
const CASES_STORAGE_KEY = 'patient_cases';
const BACKUP_KEY = 'patient_cases_backup';

const saveCasesToLocalStorage = (cases) => {
  localStorage.setItem(CASES_STORAGE_KEY, JSON.stringify(cases));
  localStorage.setItem(BACKUP_KEY, JSON.stringify(cases));
  window.dispatchEvent(new CustomEvent('caseDataUpdated', { detail: { cases } }));
};

const loadCasesFromLocalStorage = () => {
  const stored = localStorage.getItem(CASES_STORAGE_KEY);
  if (stored) return JSON.parse(stored);
  const backup = localStorage.getItem(BACKUP_KEY);
  if (backup) {
    const restored = JSON.parse(backup);
    saveCasesToLocalStorage(restored);
    return restored;
  }
  return [];
};

// ---------- Helper to get stable patient ID ----------
const getCurrentPatientId = (user) => {
  const idFromAuth = getStableUserId(user);
  if (idFromAuth) return idFromAuth;
  return localStorage.getItem('last_patient_id') || null;
};

const rememberPatientId = (id) => {
  if (id) localStorage.setItem('last_patient_id', id);
};

// ---------- Helper to get unique doctors from patient's appointments ----------
const getDoctorsFromAppointments = (patientId) => {
  const allAppointments = getAppointments();
  const patientAppointments = allAppointments.filter(apt => apt.patientId === patientId);
  const doctorsMap = new Map();
  patientAppointments.forEach(apt => {
    if (apt.doctorId && apt.doctorName) {
      doctorsMap.set(apt.doctorId, {
        id: apt.doctorId,
        name: apt.doctorName,
        specialty: apt.doctorSpecialty || 'General'
      });
    }
  });
  return Array.from(doctorsMap.values());
};

// ---------- Component ----------
const MyCases = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentPatientId = getCurrentPatientId(user);
  const userId = user?.id || currentPatientId;
  const displayName = getDisplayName(user);

  const [cases, setCases] = useState([]);
  const [filteredCases, setFilteredCases] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [assignDoctorCaseId, setAssignDoctorCaseId] = useState(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [availableDoctors, setAvailableDoctors] = useState([]);
  const [validationErrors, setValidationErrors] = useState({});

  const [newCase, setNewCase] = useState({
    patientName: displayName || '',
    patientId: currentPatientId || '',
    accidentType: '',
    injuryType: '',
    injuryDescription: '',
    date: new Date().toISOString().split('T')[0],
    status: 'Active',
    stage: 'Investigation',
    description: '',
  });

  const [stats, setStats] = useState({ total: 0, active: 0, closed: 0 });

  // Refresh doctors list from appointments
  const refreshDoctors = useCallback(() => {
    if (currentPatientId) {
      const doctors = getDoctorsFromAppointments(currentPatientId);
      setAvailableDoctors(doctors);
    }
  }, [currentPatientId]);

  useEffect(() => {
    refreshDoctors();
  }, [refreshDoctors]);

  // Remember patient ID
  useEffect(() => {
    if (currentPatientId) rememberPatientId(currentPatientId);
  }, [currentPatientId]);

  // Update newCase when user or patientId changes
  useEffect(() => {
    setNewCase(prev => ({
      ...prev,
      patientName: displayName || prev.patientName,
      patientId: currentPatientId || prev.patientId,
    }));
  }, [displayName, currentPatientId]);

  const loadCases = useCallback(() => {
    if (!currentPatientId) {
      setCases([]);
      setStats({ total: 0, active: 0, closed: 0 });
      return;
    }
    setIsLoading(true);
    try {
      const allCases = loadCasesFromLocalStorage();
      const myCases = allCases.filter(c => c.patientId === currentPatientId);
      setCases(myCases);
      const activeCount = myCases.filter(c => c.status !== 'Closed').length;
      const closedCount = myCases.filter(c => c.status === 'Closed').length;
      setStats({
        total: myCases.length,
        active: activeCount,
        closed: closedCount
      });
    } catch (error) {
      console.error('Failed to load cases:', error);
    } finally {
      setIsLoading(false);
    }
  }, [currentPatientId]);

  // Apply filters
  useEffect(() => {
    let filtered = [...cases];
    if (statusFilter !== 'all') {
      filtered = filtered.filter(c => 
        statusFilter === 'active' ? c.status !== 'Closed' : c.status === 'Closed'
      );
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(c =>
        c.patientName?.toLowerCase().includes(term) ||
        c.patientId?.toLowerCase().includes(term) ||
        c.accidentType?.toLowerCase().includes(term) ||
        c.injuryType?.toLowerCase().includes(term) ||
        c.id?.toLowerCase().includes(term)
      );
    }
    setFilteredCases(filtered);
  }, [cases, searchTerm, statusFilter]);

  useEffect(() => {
    loadCases();
    const handleFocus = () => loadCases();
    const handleDataUpdate = () => loadCases();
    window.addEventListener('focus', handleFocus);
    window.addEventListener('caseDataUpdated', handleDataUpdate);
    window.addEventListener('appointmentDataUpdated', refreshDoctors);
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('caseDataUpdated', handleDataUpdate);
      window.removeEventListener('appointmentDataUpdated', refreshDoctors);
    };
  }, [loadCases, refreshDoctors]);

  const generateCaseId = () => {
    const prefix = 'MLC';
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}-${random}`;
  };

  const handleAddCase = () => {
    // ---- Clear previous validation errors ----
    setValidationErrors({});
    
    // ---- Validate each field ----
    const errors = {};
    if (!newCase.patientName?.trim()) errors.patientName = 'Patient Name is required.';
    if (!newCase.patientId?.trim()) errors.patientId = 'Patient ID is required.';
    if (!newCase.accidentType) errors.accidentType = 'Accident Type is required.';
    if (!newCase.injuryType) errors.injuryType = 'Injury Type is required.';
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      // Scroll to the first error field
      const firstField = Object.keys(errors)[0];
      const element = document.getElementById(`field-${firstField}`);
      if (element) element.focus();
      return;
    }

    if (newCase.patientId !== currentPatientId) {
      alert('Patient ID must match your logged-in ID.');
      return;
    }

    const caseId = generateCaseId();
    const newCaseObj = {
      id: caseId,
      ...newCase,
      doctorId: null,
      doctorName: null,
      status: 'Active',
      stage: 'Investigation',
      createdAt: new Date().toISOString(),
      lastUpdate: new Date().toISOString(),
      reports: [],
    };
    const allCases = loadCasesFromLocalStorage();
    const updatedCases = [newCaseObj, ...allCases];
    saveCasesToLocalStorage(updatedCases);
    loadCases();
    setShowAddModal(false);
    setNewCase({
      patientName: displayName || '',
      patientId: currentPatientId || '',
      accidentType: '',
      injuryType: '',
      injuryDescription: '',
      date: new Date().toISOString().split('T')[0],
      status: 'Active',
      stage: 'Investigation',
      description: '',
    });
    setValidationErrors({});

    // ---- Notification: Patient created a case ----
    addNotification(userId, {
      title: 'Case Created',
      message: `Your new case ${caseId} has been created successfully.`,
      type: 'success',
      link: `/patient/cases`
    });
  };

  const closeCase = (caseId) => {
    if (window.confirm('Close this case? It will be marked as Closed.')) {
      const allCases = loadCasesFromLocalStorage();
      const updated = allCases.map(c => 
        c.id === caseId ? { ...c, status: 'Closed', lastUpdate: new Date().toISOString() } : c
      );
      saveCasesToLocalStorage(updated);
      loadCases();

      addNotification(userId, {
        title: 'Case Closed',
        message: `Case ${caseId} has been closed.`,
        type: 'info',
        link: `/patient/cases`
      });
    }
  };

  const deleteCase = (caseId) => {
    if (window.confirm('Delete this case permanently? This action cannot be undone.')) {
      const allCases = loadCasesFromLocalStorage();
      const updated = allCases.filter(c => c.id !== caseId);
      saveCasesToLocalStorage(updated);
      loadCases();
      if (selectedCaseId === caseId) setSelectedCaseId(null);

      addNotification(userId, {
        title: 'Case Deleted',
        message: `Case ${caseId} has been permanently deleted.`,
        type: 'warning',
        link: `/patient/cases`
      });
    }
  };

  // Assign doctor to case from existing appointments
  const handleAssignDoctor = () => {
    if (!selectedDoctorId || !assignDoctorCaseId) return;
    const selectedDoctor = availableDoctors.find(d => d.id === selectedDoctorId);
    if (!selectedDoctor) return;
    
    const allCases = loadCasesFromLocalStorage();
    let assignedCase;
    const updated = allCases.map(c => {
      if (c.id === assignDoctorCaseId && c.patientId === currentPatientId) {
        assignedCase = { ...c, doctorId: selectedDoctor.id, doctorName: selectedDoctor.name };
        return {
          ...c,
          doctorId: selectedDoctor.id,
          doctorName: selectedDoctor.name,
          lastUpdate: new Date().toISOString()
        };
      }
      return c;
    });
    saveCasesToLocalStorage(updated);
    loadCases();
    setAssignDoctorCaseId(null);
    setSelectedDoctorId('');
    
    addNotification(userId, {
      title: 'Doctor Assigned',
      message: `Doctor ${selectedDoctor.name} has been assigned to your case ${assignDoctorCaseId}.`,
      type: 'success',
      link: `/patient/cases`
    });

    const doctorUserId = selectedDoctor.id;
    addNotification(doctorUserId, {
      title: 'New Case Assigned',
      message: `You have been assigned to case ${assignDoctorCaseId} for patient ${assignedCase?.patientName || 'Unknown'}.`,
      type: 'info',
      link: `/doctor/cases`
    });

    alert(`Doctor ${selectedDoctor.name} assigned to case successfully!`);
  };

  const handleBookAppointment = (caseId, casePatientName) => {
    sessionStorage.setItem('pendingAppointmentForCase', JSON.stringify({
      caseId,
      patientId: currentPatientId,
      patientName: casePatientName
    }));
    navigate('/patient/appointments?forCase=true');
  };

  const getStatusIcon = (status) => {
    if (status === 'Active') return <Clock className="h-4 w-4 text-teal-600" />;
    if (status === 'Closed') return <CheckCircle className="h-4 w-4 text-emerald-600" />;
    return <AlertCircle className="h-4 w-4 text-gray-500" />;
  };

  const injuryTypes = [
    { value: 'fracture', label: 'Bone Fracture', icon: Bone, color: 'text-orange-500' },
    { value: 'head', label: 'Head Trauma', icon: AlertTriangle, color: 'text-red-500' },
    { value: 'spinal', label: 'Spinal Injury', icon: Activity, color: 'text-purple-500' },
    { value: 'internal', label: 'Internal Bleeding', icon: Heart, color: 'text-red-600' },
    { value: 'burn', label: 'Burns', icon: Zap, color: 'text-amber-500' },
    { value: 'soft', label: 'Soft Tissue', icon: Stethoscope, color: 'text-teal-500' },
  ];

  const getInjuryIcon = (injuryType) => {
    const found = injuryTypes.find(i => i.value === injuryType);
    return found ? <found.icon className="h-4 w-4" /> : <Activity className="h-4 w-4" />;
  };

  const getInjuryColor = (injuryType) => {
    const found = injuryTypes.find(i => i.value === injuryType);
    return found?.color || 'text-gray-500';
  };

  const toggleCaseDetails = (caseId) => {
    setSelectedCaseId(prev => prev === caseId ? null : caseId);
    setAssignDoctorCaseId(null);
    setSelectedDoctorId('');
  };

  const accidentTypes = [
    'Road Traffic Accident', 'Workplace Accident', 'Medical Negligence', 
    'Slip & Fall', 'Sports Injury', 'Assault', 'Natural Disaster', 'Other'
  ];

  return (
    <div className="ml-0 md:ml-64 min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <div className="p-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <FolderOpen className="h-8 w-8 text-teal-600" />
              My Medico-Legal Cases
            </h1>
            <p className="text-sm text-gray-600 mt-1">Manage your accident & injury cases, track legal documentation</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg shadow-md hover:bg-teal-700 transition"
            >
              <Plus className="h-4 w-4" /> New Case
            </button>
            <button
              onClick={loadCases}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm hover:shadow-md transition disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 text-gray-600 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="text-sm text-gray-700">{isLoading ? 'Refreshing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-0 shadow-md bg-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div><p className="text-xs text-gray-500">Total Cases</p><p className="text-2xl font-bold text-gray-800">{stats.total}</p></div>
              <FolderOpen className="h-6 w-6 text-teal-500" />
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md bg-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div><p className="text-xs text-gray-500">Active Cases</p><p className="text-2xl font-bold text-teal-600">{stats.active}</p></div>
              <Clock className="h-6 w-6 text-teal-500" />
            </CardContent>
          </Card>
          <Card className="border-0 shadow-md bg-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div><p className="text-xs text-gray-500">Closed Cases</p><p className="text-2xl font-bold text-emerald-600">{stats.closed}</p></div>
              <CheckCircle className="h-6 w-6 text-emerald-500" />
            </CardContent>
          </Card>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search by patient name, ID, accident type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${statusFilter === 'all' ? 'bg-teal-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
            >All</button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${statusFilter === 'active' ? 'bg-teal-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
            >Active</button>
            <button
              onClick={() => setStatusFilter('closed')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${statusFilter === 'closed' ? 'bg-teal-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
            >Closed</button>
          </div>
        </div>

        {/* Cases List */}
        <div className="space-y-4">
          {isLoading && filteredCases.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center">
              <div className="animate-pulse text-gray-400">Loading your cases...</div>
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center">
              <FolderOpen className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No cases found.</p>
              <p className="text-sm text-gray-400 mt-1">Click "New Case" to create a medico-legal record.</p>
            </div>
          ) : (
            filteredCases.map((caseItem) => {
              const injuryIcon = getInjuryIcon(caseItem.injuryType);
              const injuryColor = getInjuryColor(caseItem.injuryType);
              return (
                <div
                  key={caseItem.id}
                  onClick={() => toggleCaseDetails(caseItem.id)}
                  className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-200 p-5 border-l-4 border-l-teal-500 cursor-pointer"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <FolderOpen className="h-5 w-5 text-teal-600" />
                        <span className="font-mono text-sm font-semibold text-gray-700">{caseItem.id}</span>
                        <span className="text-xs text-gray-400">•</span>
                        <span className="text-sm font-medium text-gray-800">{caseItem.patientName}</span>
                        <span className="text-xs text-gray-400">(ID: {caseItem.patientId})</span>
                      </div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <div className="flex items-center gap-1 text-sm">
                          {injuryIcon}
                          <span className={injuryColor}>{caseItem.injuryType?.replace('_', ' ')}</span>
                        </div>
                        <span className="text-xs text-gray-400">|</span>
                        <span className="text-xs text-gray-500">{caseItem.accidentType}</span>
                        <span className="text-xs text-gray-400">|</span>
                        <span className="text-xs text-gray-500">{new Date(caseItem.date).toLocaleDateString()}</span>
                        {caseItem.doctorName && (
                          <>
                            <span className="text-xs text-gray-400">|</span>
                            <span className="text-xs text-green-600">Assigned to: {caseItem.doctorName}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1 text-sm">
                        {getStatusIcon(caseItem.status)}
                        <span className={`font-medium ${caseItem.status === 'Active' ? 'text-teal-600' : 'text-emerald-600'}`}>
                          {caseItem.status}
                        </span>
                      </div>
                      <ChevronRight className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${selectedCaseId === caseItem.id ? 'rotate-90' : ''}`} />
                    </div>
                  </div>
                  
                  {selectedCaseId === caseItem.id && (
                    <div className="mt-4 pt-4 border-t border-gray-100 animate-fadeIn">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-1"><User className="h-4 w-4" /> Patient Details</h4>
                          <div className="space-y-1 text-sm">
                            <p><span className="font-medium">Name:</span> {caseItem.patientName}</p>
                            <p><span className="font-medium">ID:</span> {caseItem.patientId}</p>
                            <p><span className="font-medium">Injury Description:</span> {caseItem.injuryDescription || 'N/A'}</p>
                            <p><span className="font-medium">Accident Details:</span> {caseItem.description || 'N/A'}</p>
                          </div>
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-1"><Activity className="h-4 w-4" /> Legal & Case Info</h4>
                          <div className="space-y-1 text-sm">
                            <p><span className="font-medium">Stage:</span> {caseItem.stage || 'Investigation'}</p>
                            <p><span className="font-medium">Created:</span> {new Date(caseItem.createdAt).toLocaleString()}</p>
                            <p><span className="font-medium">Last Updated:</span> {new Date(caseItem.lastUpdate).toLocaleString()}</p>
                            <p>
                              <span className="font-medium">Assigned Doctor:</span> {caseItem.doctorName || 'Not assigned yet'}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-3 mt-4 pt-2 flex-wrap">
                        {!caseItem.doctorId && caseItem.status !== 'Closed' && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleBookAppointment(caseItem.id, caseItem.patientName);
                              }}
                              className="text-sm bg-teal-600 text-white px-3 py-1.5 rounded-lg hover:bg-teal-700 flex items-center gap-1"
                            >
                              <CalendarPlus className="h-4 w-4" />
                              Book Appointment
                            </button>
                            
                            {availableDoctors.length > 0 && (
                              <div className="flex gap-2 items-center">
                                <select
                                  value={assignDoctorCaseId === caseItem.id ? selectedDoctorId : ''}
                                  onChange={(e) => {
                                    setAssignDoctorCaseId(caseItem.id);
                                    setSelectedDoctorId(e.target.value);
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-sm border rounded-lg px-2 py-1.5 bg-white"
                                >
                                  <option value="">Select from my appointments</option>
                                  {availableDoctors.map(doc => (
                                    <option key={doc.id} value={doc.id}>{doc.name} - {doc.specialty}</option>
                                  ))}
                                </select>
                                {assignDoctorCaseId === caseItem.id && selectedDoctorId && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleAssignDoctor();
                                    }}
                                    className="text-sm bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 flex items-center gap-1"
                                  >
                                    <UserPlus className="h-4 w-4" />
                                    Assign
                                  </button>
                                )}
                              </div>
                            )}
                          </>
                        )}
                        {caseItem.status !== 'Closed' && (
                          <button
                            onClick={(e) => { e.stopPropagation(); closeCase(caseItem.id); }}
                            className="text-sm text-amber-600 hover:text-amber-800 flex items-center gap-1"
                          >
                            <CheckCircle className="h-4 w-4" /> Close Case
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteCase(caseItem.id); }}
                          className="text-sm text-red-600 hover:text-red-800 flex items-center gap-1"
                        >
                          <Trash2 className="h-4 w-4" /> Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <FooterMarquee />
      </div>

      {/* Modal for Adding New Case */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <Plus className="h-6 w-6 text-teal-600" /> New Medico-Legal Case
              </h2>
              <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Patient Name *</label>
                  <Input 
                    id="field-patientName"
                    value={newCase.patientName} 
                    onChange={(e) => setNewCase({...newCase, patientName: e.target.value})} 
                    placeholder="e.g., John Doe" 
                    className={validationErrors.patientName ? 'border-red-500' : ''}
                  />
                  {validationErrors.patientName && (
                    <p className="text-xs text-red-500 mt-1">{validationErrors.patientName}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Patient ID *</label>
                  <Input 
                    id="field-patientId"
                    value={newCase.patientId} 
                    onChange={(e) => setNewCase({...newCase, patientId: e.target.value})} 
                    placeholder="Your patient ID" 
                    className={validationErrors.patientId ? 'border-red-500' : ''}
                    readOnly
                  />
                  {validationErrors.patientId && (
                    <p className="text-xs text-red-500 mt-1">{validationErrors.patientId}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">Your logged-in patient ID</p>
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Accident Type *</label>
                  <select
                    id="field-accidentType"
                    value={newCase.accidentType}
                    onChange={(e) => setNewCase({...newCase, accidentType: e.target.value})}
                    className={`w-full p-2 border rounded-lg ${validationErrors.accidentType ? 'border-red-500' : ''}`}
                  >
                    <option value="">Select accident type</option>
                    {accidentTypes.map(type => <option key={type} value={type}>{type}</option>)}
                  </select>
                  {validationErrors.accidentType && (
                    <p className="text-xs text-red-500 mt-1">{validationErrors.accidentType}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Injury Type *</label>
                  <select
                    id="field-injuryType"
                    value={newCase.injuryType}
                    onChange={(e) => setNewCase({...newCase, injuryType: e.target.value})}
                    className={`w-full p-2 border rounded-lg ${validationErrors.injuryType ? 'border-red-500' : ''}`}
                  >
                    <option value="">Select injury type</option>
                    {injuryTypes.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                  {validationErrors.injuryType && (
                    <p className="text-xs text-red-500 mt-1">{validationErrors.injuryType}</p>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Injury Description</label>
                <Textarea
                  rows="2"
                  value={newCase.injuryDescription}
                  onChange={(e) => setNewCase({...newCase, injuryDescription: e.target.value})}
                  placeholder="Detailed description of injuries..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Case Description / Incident Details</label>
                <Textarea
                  rows="3"
                  value={newCase.description}
                  onChange={(e) => setNewCase({...newCase, description: e.target.value})}
                  placeholder="Describe the incident, location, witnesses, etc."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date of Incident</label>
                <Input 
                  type="date" 
                  value={newCase.date} 
                  onChange={(e) => setNewCase({...newCase, date: e.target.value})} 
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
                <Button onClick={handleAddCase} className="bg-teal-600 hover:bg-teal-700 text-white">Create Case</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyCases;