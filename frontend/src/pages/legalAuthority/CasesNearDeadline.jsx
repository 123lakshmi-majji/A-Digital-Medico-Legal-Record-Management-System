// frontend/src/pages/legalAuthority/CasesNearDeadline.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Clock, AlertCircle, Calendar, User, Flag, Eye, 
  Sparkles, Loader2, Gavel, ShieldAlert, Bell,
  Edit2, Save, X, MapPin, FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

// ---------- Storage keys ----------
const STORAGE_HEARINGS_KEY = 'court_hearings_repo';
const STORAGE_CASES_KEY = 'court_cases_repo';
const STORAGE_PATIENT_CASES_KEY = 'patient_cases';

// Helper to load hearings
const getStoredHearings = () => {
  const data = localStorage.getItem(STORAGE_HEARINGS_KEY);
  return data ? JSON.parse(data) : [];
};

// Save hearings
const saveHearings = (hearings) => {
  localStorage.setItem(STORAGE_HEARINGS_KEY, JSON.stringify(hearings));
  window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_HEARINGS_KEY }));
};

// Load cases from both keys (patient_cases first, then court_cases)
const loadCasesFromStorage = () => {
  let caseData = [];
  const patientCases = localStorage.getItem(STORAGE_PATIENT_CASES_KEY);
  if (patientCases) {
    try { caseData = JSON.parse(patientCases); } catch (e) {}
  }
  if (caseData.length === 0) {
    const courtCases = localStorage.getItem(STORAGE_CASES_KEY);
    if (courtCases) {
      try { caseData = JSON.parse(courtCases); } catch (e) {}
    }
  }
  return caseData;
};

// Save cases to both keys and dispatch events
const saveCases = (cases) => {
  // Save to patient_cases
  localStorage.setItem(STORAGE_PATIENT_CASES_KEY, JSON.stringify(cases));
  // Also save to court_cases_repo (merge with existing)
  const existingCourt = JSON.parse(localStorage.getItem(STORAGE_CASES_KEY) || '[]');
  const mergedCourt = existingCourt.map(c => {
    const matched = cases.find(uc => uc.id === c.id);
    return matched || c;
  });
  // Add any new cases not in court_cases_repo
  cases.forEach(uc => {
    if (!mergedCourt.some(c => c.id === uc.id)) {
      mergedCourt.push(uc);
    }
  });
  localStorage.setItem(STORAGE_CASES_KEY, JSON.stringify(mergedCourt));
  
  // Dispatch events
  window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_PATIENT_CASES_KEY }));
  window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_CASES_KEY }));
  window.dispatchEvent(new CustomEvent('caseDataUpdated'));
};

// Get next hearing for a case
const getNextHearingForCase = (caseId, hearings) => {
  const today = new Date().toISOString().slice(0, 10);
  const caseHearings = hearings.filter(h => h.caseId === caseId && h.date >= today);
  if (caseHearings.length === 0) return null;
  caseHearings.sort((a, b) => a.date.localeCompare(b.date));
  return caseHearings[0];
};

// Calculate days left
const getDaysLeft = (dateStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
  return diff;
};

// Priority based on days left
const getPriority = (days) => {
  if (days <= 3) return 'High';
  if (days <= 7) return 'Medium';
  return 'Low';
};

const CasesNearDeadline = () => {
  const navigate = useNavigate();
  const [casesWithHearings, setCasesWithHearings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedCase, setSelectedCase] = useState(null);
  const [editingHearing, setEditingHearing] = useState(null);
  const [newDate, setNewDate] = useState('');

  // ----- State for Take Action modal -----
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionCase, setActionCase] = useState(null);
  const [actionNote, setActionNote] = useState('');

  // Load data from storage
  const loadData = () => {
    setLoading(true);
    try {
      const cases = loadCasesFromStorage();
      const hearings = getStoredHearings();
      
      // Filter active cases
      const activeCases = cases.filter(c => c.status !== 'Disposed' && c.status !== 'Closed');
      
      // Map each case to its next hearing
      const mapped = activeCases.map(c => {
        const nextHearing = getNextHearingForCase(c.id, hearings);
        if (!nextHearing) return null;
        const daysLeft = getDaysLeft(nextHearing.date);
        return {
          ...c,
          nextHearing,
          daysLeft,
          priority: getPriority(daysLeft),
          action: nextHearing.type || 'Hearing',
          deadline: nextHearing.date,
        };
      }).filter(item => item !== null);
      
      mapped.sort((a, b) => a.daysLeft - b.daysLeft);
      setCasesWithHearings(mapped);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const handleStorage = (e) => {
      if (
        e.key === STORAGE_CASES_KEY ||
        e.key === STORAGE_PATIENT_CASES_KEY ||
        e.key === STORAGE_HEARINGS_KEY
      ) {
        loadData();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const getPriorityColor = (priority) => {
    switch(priority) {
      case 'High': return 'bg-rose-100 text-rose-700';
      case 'Medium': return 'bg-amber-100 text-amber-700';
      default: return 'bg-sky-100 text-sky-700';
    }
  };

  // AI Deadline Analysis
  const handleAIAnalysis = async (caseItem) => {
    setSelectedCase(caseItem.id);
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      const urgencyLevel = caseItem.daysLeft <= 3 ? 'Critical' : caseItem.daysLeft <= 7 ? 'High' : 'Moderate';
      const mockAnalysis = {
        caseId: caseItem.id,
        deadline: caseItem.deadline,
        daysLeft: caseItem.daysLeft,
        urgency: urgencyLevel,
        riskAssessment: `This case has ${caseItem.daysLeft} days remaining until the hearing "${caseItem.action}". ${urgencyLevel === 'Critical' ? 'Immediate intervention required.' : 'Timely action can prevent delays.'}`,
        recommendedActions: [
          `Prioritize ${caseItem.action} within next ${Math.floor(caseItem.daysLeft / 2)} days`,
          'Notify investigating officer via system alert',
          'Schedule reminder for 48 hours before deadline',
          `Prepare extension request in case of delay (if applicable)`
        ],
        estimatedOutcome: caseItem.daysLeft <= 3 ? 'High risk of missing deadline – escalate now' : 'On track if immediate action taken',
        confidenceScore: caseItem.daysLeft <= 3 ? 95 : caseItem.daysLeft <= 7 ? 85 : 75
      };
      setAiResult(mockAnalysis);
      setAiLoading(false);
    }, 1800);
  };

  const closeAIModal = () => {
    setAiResult(null);
    setSelectedCase(null);
  };

  // ----- Edit hearing functions -----
  const openEditModal = (hearing) => {
    setEditingHearing(hearing);
    setNewDate(hearing.date);
  };

  const closeEditModal = () => {
    setEditingHearing(null);
    setNewDate('');
  };

  const saveEditedHearing = () => {
    if (!editingHearing || !newDate) return;
    const allHearings = getStoredHearings();
    const updated = allHearings.map(h => {
      if (h.id === editingHearing.id) {
        return { ...h, date: newDate };
      }
      return h;
    });
    saveHearings(updated);
    closeEditModal();
    loadData();
  };

  // ----- Take Action modal functions -----
  const openActionModal = (caseItem) => {
    setActionCase(caseItem);
    setActionNote('');
    setShowActionModal(true);
  };

  const closeActionModal = () => {
    setShowActionModal(false);
    setActionCase(null);
    setActionNote('');
  };

  // 🔥 FIXED confirmAction – preserves patientId and only updates the corresponding patient's case
  const confirmAction = () => {
    if (!actionCase) return;

    // 1. Extract patientId from the case – must exist
    const patientId = actionCase.patientId || actionCase.patient_id || null;
    console.log('🔍 confirmAction - Patient ID for this case:', patientId);

    if (!patientId) {
      alert('❌ This case does not have a patient assigned. Please assign a patient first.');
      return;
    }

    // 2. Load all cases
    let allCases = [];
    const patientData = localStorage.getItem(STORAGE_PATIENT_CASES_KEY);
    if (patientData) {
      try { allCases = JSON.parse(patientData); } catch (e) {}
    }
    if (allCases.length === 0) {
      const courtData = localStorage.getItem(STORAGE_CASES_KEY);
      if (courtData) {
        try { allCases = JSON.parse(courtData); } catch (e) {}
      }
    }

    // 3. Find and update the case – only update if patientId matches
    let updated = false;
    const updatedCases = allCases.map(c => {
      // Match by ID and ensure patientId matches (to avoid affecting other patients)
      if (c.id.trim() === actionCase.id.trim() && c.patientId === patientId) {
        const legalNotes = c.legalNotes || [];
        legalNotes.push({
          note: actionNote || 'Action taken by legal authority.',
          date: new Date().toISOString(),
          action: 'Legal action taken'
        });
        updated = true;
        return { 
          ...c, 
          legalNotes, 
          lastUpdate: new Date().toISOString(),
          patientId: patientId // explicitly set
        };
      }
      return c;
    });

    if (!updated) {
      // If case not found or patientId doesn't match, we cannot proceed
      alert('❌ Case not found for this patient. Please contact support.');
      return;
    }

    // 4. Save to patient_cases
    localStorage.setItem(STORAGE_PATIENT_CASES_KEY, JSON.stringify(updatedCases));
    console.log('💾 Saved to patient_cases (only for patient ' + patientId + '):', updatedCases);

    // 5. Also update court_cases_repo (merge)
    const existingCourt = JSON.parse(localStorage.getItem(STORAGE_CASES_KEY) || '[]');
    const mergedCourt = existingCourt.map(c => {
      const matched = updatedCases.find(uc => uc.id === c.id);
      return matched || c;
    });
    localStorage.setItem(STORAGE_CASES_KEY, JSON.stringify(mergedCourt));
    console.log('💾 Saved to court_cases_repo (merged):', mergedCourt);

    // 6. Dispatch events
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_PATIENT_CASES_KEY }));
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_CASES_KEY }));
    window.dispatchEvent(new CustomEvent('legalActionTaken', { detail: { caseId: actionCase.id } }));

    alert(`✅ Action confirmed on case ${actionCase.id} for patient ${patientId}`);
    closeActionModal();
    loadData(); // refresh the list
  };

  if (loading) return <div className="p-6 animate-pulse"><div className="h-64 bg-gray-200 rounded"></div></div>;

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Clock className="h-6 w-6 text-orange-500" />
              Cases Near Deadline
            </h1>
            <p className="text-gray-500 mt-1">Urgent cases requiring immediate attention</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-orange-50 to-amber-50 rounded-full border border-orange-100">
            <Bell className="h-4 w-4 text-orange-500" />
            <span className="text-sm text-orange-700 font-medium">AI Deadline Monitor</span>
          </div>
        </motion.div>

        {/* Cases Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {casesWithHearings.map((caseItem) => (
            <motion.div 
              key={caseItem.id} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-white rounded-2xl shadow-md border-l-4 ${caseItem.priority === 'High' ? 'border-rose-500' : 'border-orange-400'} p-5 hover:shadow-lg transition`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-orange-600 font-medium">{caseItem.id}</p>
                  <h3 className="text-lg font-semibold text-gray-800 mt-1">{caseItem.title}</h3>
                </div>
                <div className="flex gap-2">
                  <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(caseItem.priority)}`}>
                    {caseItem.priority} Priority
                  </span>
                  {caseItem.daysLeft <= 3 && (
                    <span className="px-2 py-1 bg-rose-100 text-rose-700 text-xs rounded-full animate-pulse">
                      Critical
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-3 space-y-2">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User className="h-4 w-4" /> Patient: {caseItem.patientName || caseItem.petitioner || 'N/A'}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="h-4 w-4" /> Next Hearing: {caseItem.deadline}
                  <button 
                    onClick={() => openEditModal(caseItem.nextHearing)}
                    className="ml-1 text-gray-400 hover:text-gray-600 transition"
                    title="Edit hearing date"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Flag className="h-4 w-4" /> Required Action: {caseItem.action}
                </div>
                <div className="flex items-center gap-2 text-sm font-medium text-rose-600">
                  <AlertCircle className="h-4 w-4" /> {caseItem.daysLeft} days remaining
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                <button 
                  onClick={() => openActionModal(caseItem)}
                  className="flex-1 py-2 bg-orange-100 text-orange-700 rounded-xl hover:bg-orange-200 transition flex items-center justify-center gap-2 text-sm"
                >
                  <Gavel className="h-4 w-4" /> Take Action
                </button>
                <button 
                  onClick={() => navigate(`/legal/total-cases?case=${caseItem.id}`)}
                  className="flex-1 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 transition text-sm"
                >
                  View Details
                </button>
                <button 
                  onClick={() => handleAIAnalysis(caseItem)}
                  disabled={aiLoading && selectedCase === caseItem.id}
                  className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl hover:from-orange-600 hover:to-amber-600 transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {aiLoading && selectedCase === caseItem.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  AI
                </button>
              </div>
            </motion.div>
          ))}
          {casesWithHearings.length === 0 && (
            <div className="col-span-2 text-center py-16 bg-white/80 backdrop-blur-sm rounded-2xl">
              <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No upcoming hearings for active cases.</p>
              <p className="text-sm text-gray-400 mt-1">Add hearings or activate cases to see them here.</p>
            </div>
          )}
        </div>
      </div>

      {/* AI Analysis Modal */}
      <AnimatePresence>
        {aiResult && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeAIModal}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-orange-500" />
                  <h2 className="text-xl font-bold text-gray-800">AI Deadline Risk Analysis</h2>
                </div>
                <button onClick={closeAIModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="bg-orange-50 rounded-xl p-4">
                  <p className="text-sm text-orange-700 font-medium mb-1">Case ID</p>
                  <p className="text-lg font-semibold text-gray-800">{aiResult.caseId}</p>
                  <div className="flex gap-3 mt-2 text-sm">
                    <span className="text-gray-600">Next Hearing: {aiResult.deadline}</span>
                    <span className="text-rose-600 font-medium">{aiResult.daysLeft} days left</span>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2"><AlertCircle className="h-4 w-4 text-orange-500" /> Urgency Assessment</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{aiResult.riskAssessment}</p>
                  <div className="mt-2 inline-block px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-700">Urgency: {aiResult.urgency}</div>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2"><Flag className="h-4 w-4 text-amber-500" /> Recommended Actions</h3>
                  <ul className="space-y-1">
                    {aiResult.recommendedActions.map((action, idx) => (
                      <li key={idx} className="text-sm text-gray-600 flex items-start gap-2"><span className="text-amber-500">→</span> {action}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2"><Bell className="h-4 w-4 text-rose-500" /> Estimated Outcome</h3>
                  <p className="text-sm text-gray-600">{aiResult.estimatedOutcome}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex justify-between items-center mb-2"><span className="text-sm font-medium text-gray-700">Confidence Score</span><span className="text-sm font-bold text-orange-600">{aiResult.confidenceScore}%</span></div>
                  <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-orange-500 h-2 rounded-full" style={{ width: `${aiResult.confidenceScore}%` }}></div></div>
                </div>
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end gap-3">
                <button onClick={closeAIModal} className="px-5 py-2 bg-orange-100 text-orange-700 rounded-xl hover:bg-orange-200 transition">Close</button>
                <button className="px-5 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl hover:from-orange-600 hover:to-amber-600 transition">Create Alert</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Hearing Modal */}
      <AnimatePresence>
        {editingHearing && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeEditModal}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800">Edit Hearing Date</h3>
                <button onClick={closeEditModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
              </div>
              <div className="space-y-4">
                <div><p className="text-sm text-gray-500">Case: <span className="font-medium">{editingHearing.caseId}</span></p><p className="text-sm text-gray-500">Current date: <span className="font-medium">{new Date(editingHearing.date).toLocaleDateString()}</span></p></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">New Date</label><input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-300" /></div>
                <div className="flex gap-3 pt-2">
                  <button onClick={closeEditModal} className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition">Cancel</button>
                  <button onClick={saveEditedHearing} className="flex-1 py-2 flex items-center justify-center gap-2 text-white rounded-xl transition bg-orange-500 hover:bg-orange-600"><Save className="h-4 w-4" /> Save</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Take Action Modal – uses fixed confirmAction */}
      <AnimatePresence>
        {showActionModal && actionCase && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeActionModal}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Gavel className="h-5 w-5 text-orange-500" />
                  <h2 className="text-xl font-bold text-gray-800">Take Action – Case Details</h2>
                </div>
                <button onClick={closeActionModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
              </div>

              <div className="p-5 space-y-5">
                {/* Case info */}
                <div className="bg-orange-50 rounded-xl p-4">
                  <p className="text-sm text-orange-700 font-medium mb-1">Case ID</p>
                  <p className="text-lg font-semibold text-gray-800">{actionCase.id}</p>
                  <p className="text-sm text-gray-600 mt-1">{actionCase.title}</p>
                  <div className="flex gap-3 mt-2 text-sm">
                    <span className="text-gray-600">Patient: {actionCase.patientName || actionCase.petitioner || 'N/A'}</span>
                    <span className="text-rose-600 font-medium">{actionCase.daysLeft} days left</span>
                  </div>
                </div>

                {/* Hearing details */}
                <div>
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2">
                    <Calendar className="h-4 w-4 text-orange-500" /> Next Hearing
                  </h3>
                  {actionCase.nextHearing ? (
                    <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
                      <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-orange-500" /><span className="font-medium">Date:</span> {new Date(actionCase.nextHearing.date).toLocaleDateString()}</div>
                      <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-orange-500" /><span className="font-medium">Time:</span> {actionCase.nextHearing.time}</div>
                      <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-orange-500" /><span className="font-medium">Court Room:</span> {actionCase.nextHearing.courtRoom}</div>
                      <div className="flex items-center gap-2"><User className="h-4 w-4 text-orange-500" /><span className="font-medium">Judge:</span> {actionCase.nextHearing.judge}</div>
                      <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-orange-500" /><span className="font-medium">Type:</span> {actionCase.nextHearing.type}</div>
                      <p className="text-xs text-gray-400 mt-1">Required Action: {actionCase.action}</p>
                    </div>
                  ) : (
                    <div className="bg-gray-50 rounded-xl p-4 text-center text-gray-500">No upcoming hearing scheduled.</div>
                  )}
                </div>

                {/* Legal Note Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Action Note (visible to patient)</label>
                  <textarea
                    value={actionNote}
                    onChange={(e) => setActionNote(e.target.value)}
                    rows="3"
                    placeholder="Describe the action taken (e.g., 'Reviewed case, sent reminder to patient')"
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-300"
                  />
                </div>

                {/* Action buttons */}
                <div className="border-t border-gray-100 pt-4 flex gap-3">
                  <button
                    onClick={closeActionModal}
                    className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmAction}
                    className="flex-1 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl hover:from-orange-600 hover:to-amber-600 transition"
                  >
                    Confirm Action
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CasesNearDeadline;