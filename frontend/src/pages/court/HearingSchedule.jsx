// frontend/src/pages/court/HearingSchedule.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calendar as CalendarIcon, Clock, MapPin, User, FileText, 
  ChevronLeft, ChevronRight, RefreshCw, Edit2, X, Save 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

// ---------- Storage keys ----------
const STORAGE_HEARINGS_KEY = 'court_hearings_repo';
const STORAGE_CASES_KEY = 'court_cases_repo';
const STORAGE_PATIENT_CASES_KEY = 'patient_cases';
const STORAGE_CASES_HASH_KEY = 'court_cases_hash';

// Helper to load hearings
const getStoredHearings = () => {
  const data = localStorage.getItem(STORAGE_HEARINGS_KEY);
  return data ? JSON.parse(data) : [];
};

// Save hearings
const saveHearings = (hearings) => {
  localStorage.setItem(STORAGE_HEARINGS_KEY, JSON.stringify(hearings));
  window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_HEARINGS_KEY }));
  window.dispatchEvent(new CustomEvent('courtHearingsUpdated'));
};

// Load cases from storage (same as CourtCases)
const loadCasesFromStorage = () => {
  let caseData = [];
  const patientCases = localStorage.getItem(STORAGE_PATIENT_CASES_KEY);
  if (patientCases) caseData = JSON.parse(patientCases);
  if (caseData.length === 0) {
    const courtCases = localStorage.getItem(STORAGE_CASES_KEY);
    if (courtCases) caseData = JSON.parse(courtCases);
  }
  return caseData;
};

// Compute a robust hash based on active case IDs and statuses
const getCasesHash = () => {
  const cases = loadCasesFromStorage();
  const active = cases.filter(c => c.status !== 'Disposed' && c.status !== 'Closed');
  const sorted = active.sort((a, b) => a.id.localeCompare(b.id));
  const ids = sorted.map(c => `${c.id}:${c.status}`).join('|');
  let hash = 0;
  for (let i = 0; i < ids.length; i++) {
    hash = ((hash << 5) - hash) + ids.charCodeAt(i);
    hash = hash & hash;
  }
  return hash;
};

// Get next weekday (Mon-Fri)
const getNextWeekday = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  if (day === 0) d.setDate(d.getDate() + 1);
  if (day === 6) d.setDate(d.getDate() + 2);
  return d;
};

// Generate hearings with no overlaps
const generateAllHearings = (numMonths = 6) => {
  const cases = loadCasesFromStorage();
  if (!cases.length) return [];

  const activeCases = cases.filter(c => c.status !== 'Disposed' && c.status !== 'Closed');
  if (!activeCases.length) return [];

  const times = ['10:00 AM', '11:30 AM', '2:00 PM', '4:00 PM'];
  const courtRooms = ['Court No. 1', 'Court No. 2', 'Court No. 3', 'Court No. 4'];
  const hearingTypes = ['Preliminary', 'Evidence Hearing', 'Final Arguments', 'Status Conference', 'Judgment Reserved'];

  const allHearings = [];
  const usedSlotsPerDate = {};

  const now = new Date();
  let baseDate = getNextWeekday(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14));

  const sortedCases = [...activeCases].sort((a, b) => a.id.localeCompare(b.id));

  sortedCases.forEach((c, idx) => {
    const startOffset = (idx * 2) % 7;
    const startDate = new Date(baseDate);
    startDate.setDate(startDate.getDate() + startOffset);
    for (let i = 0; i < numMonths; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i * 30);
      const weekday = getNextWeekday(d);
      const dateStr = weekday.toISOString().slice(0, 10);

      if (!usedSlotsPerDate[dateStr]) usedSlotsPerDate[dateStr] = [];

      let slotFound = false;
      const timeIdx = (idx + parseInt(c.id.slice(-2), 16)) % times.length;
      const roomIdx = (idx + parseInt(c.id.slice(-3, -1), 16)) % courtRooms.length;
      for (let tOffset = 0; tOffset < times.length; tOffset++) {
        const t = times[(timeIdx + tOffset) % times.length];
        for (let rOffset = 0; rOffset < courtRooms.length; rOffset++) {
          const r = courtRooms[(roomIdx + rOffset) % courtRooms.length];
          const slotKey = `${t}|${r}`;
          if (!usedSlotsPerDate[dateStr].includes(slotKey)) {
            usedSlotsPerDate[dateStr].push(slotKey);
            const typeIdx = (i + idx + parseInt(c.id.slice(-1), 16)) % hearingTypes.length;
            const hearing = {
              id: `H-${c.id}-${dateStr}-${i}`,
              caseId: c.id,
              title: c.title || `State vs ${c.patientName}`,
              date: dateStr,
              time: t,
              courtRoom: r,
              judge: c.judge || 'TBA',
              type: hearingTypes[typeIdx],
              patientName: c.patientName || c.petitioner,
              caseStatus: c.status,
            };
            allHearings.push(hearing);
            slotFound = true;
            break;
          }
        }
        if (slotFound) break;
      }
      if (!slotFound) {
        console.warn(`No available slot for case ${c.id} on ${dateStr}`);
      }
    }
  });

  allHearings.sort((a, b) => new Date(a.date) - new Date(b.date));
  saveHearings(allHearings);
  return allHearings;
};

// Get hearings and regenerate if cases changed
const getOrGenerateHearings = () => {
  const hearings = getStoredHearings();
  const currentHash = getCasesHash();
  const storedHash = localStorage.getItem(STORAGE_CASES_HASH_KEY);
  if (String(currentHash) !== String(storedHash) || hearings.length === 0) {
    const newHearings = generateAllHearings();
    localStorage.setItem(STORAGE_CASES_HASH_KEY, String(currentHash));
    return newHearings;
  }
  return hearings;
};

// --- React Component ---
const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const HearingSchedule = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.email || 'court';
  const navigate = useNavigate();

  const [hearings, setHearings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [error, setError] = useState(null);
  const [editingHearing, setEditingHearing] = useState(null);
  const [newDate, setNewDate] = useState('');

  const loadData = () => {
    setLoading(true);
    try {
      const h = getOrGenerateHearings();
      setHearings(h);
    } catch (err) {
      console.error(err);
      setError('Failed to load hearings.');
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
    const handleCustomEvent = () => loadData();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('courtHearingsUpdated', handleCustomEvent);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('courtHearingsUpdated', handleCustomEvent);
    };
  }, []);

  const filtered = hearings.filter(h => {
    const d = new Date(h.date);
    return d.getMonth() === currentMonth.getMonth() && d.getFullYear() === currentMonth.getFullYear();
  });

  const changeMonth = (offset) => {
    const newDate = new Date(currentMonth);
    newDate.setMonth(currentMonth.getMonth() + offset);
    setCurrentMonth(newDate);
  };

  const handleRegenerate = () => {
    if (window.confirm('Regenerate all hearings based on current cases?')) {
      localStorage.removeItem(STORAGE_CASES_HASH_KEY);
      loadData();

      // ---- Notification: hearings regenerated ----
      addNotification(userId, {
        title: 'Hearings Regenerated',
        message: 'The hearing schedule has been regenerated based on active cases.',
        type: 'info',
        link: '/court/hearings'
      });
    }
  };

  const handleViewCase = (caseId) => {
    navigate(`/court/cases?case=${caseId}`);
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
    // Update the hearing in localStorage
    const allHearings = getStoredHearings();
    const updated = allHearings.map(h => {
      if (h.id === editingHearing.id) {
        return { ...h, date: newDate };
      }
      return h;
    });
    saveHearings(updated);
    closeEditModal();
    loadData(); // refresh the list

    // ---- Notification: hearing date updated ----
    addNotification(userId, {
      title: 'Hearing Date Updated',
      message: `Hearing for case ${editingHearing.caseId} rescheduled to ${formatDate(newDate)}.`,
      type: 'success',
      link: '/court/hearings'
    });
  };

  if (loading) return <div className="p-6 animate-pulse">Loading hearings...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  const pinkAccent = '#e61c95';

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#f4eaff' }}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-white/30 backdrop-blur-sm border border-white/40 p-6 shadow-xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"></div>
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <CalendarIcon className="h-8 w-8" style={{ color: pinkAccent }} />
                Hearing Schedule
              </h1>
              <p className="text-gray-600 mt-1">Upcoming court hearings and proceedings</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-4 py-2 bg-white/60 rounded-full border" style={{ borderColor: `${pinkAccent}30` }}>
                <Clock className="h-4 w-4" style={{ color: pinkAccent }} />
                <span className="text-sm font-medium" style={{ color: '#b0156e' }}>{filtered.length} hearings this month</span>
              </div>
              <button
                onClick={handleRegenerate}
                className="p-2 bg-white/60 rounded-full hover:bg-white/90 transition"
                title="Regenerate hearings"
              >
                <RefreshCw className="h-5 w-5 text-gray-600" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Month Navigation */}
        <div className="flex justify-between items-center bg-white/80 backdrop-blur-sm rounded-2xl p-3 shadow-sm border border-gray-100">
          <button onClick={() => changeMonth(-1)} className="p-2 rounded-full hover:bg-gray-100 transition">
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          </button>
          <span className="text-lg font-semibold text-gray-800">
            {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </span>
          <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-gray-100 transition">
            <ChevronRight className="h-5 w-5 text-gray-600" />
          </button>
        </div>

        {/* Hearing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((h, idx) => (
            <motion.div
              key={h.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              whileHover={{ y: -4 }}
              className="group bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 hover:shadow-xl transition-all overflow-hidden"
            >
              <div className="border-l-4 p-5" style={{ borderLeftColor: pinkAccent }}>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium" style={{ color: pinkAccent }}>{h.caseId}</p>
                    <h3 className="font-bold text-gray-800 text-lg mt-1">{h.title}</h3>
                    <p className="text-sm text-gray-600">{h.type}</p>
                    {h.patientName && <p className="text-xs text-gray-400 mt-1">Patient: {h.patientName}</p>}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-800">{formatDate(h.date)}</p>
                    <p className="text-xs text-gray-500">{h.time}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" style={{ color: pinkAccent }} />
                    {h.courtRoom}
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="h-4 w-4" style={{ color: pinkAccent }} />
                    {h.judge}
                  </span>
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => handleViewCase(h.caseId)}
                    className="flex-1 py-2.5 rounded-xl transition flex items-center justify-center gap-2 text-sm font-semibold"
                    style={{ backgroundColor: `${pinkAccent}10`, color: pinkAccent }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = `${pinkAccent}20`}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = `${pinkAccent}10`}
                  >
                    <FileText className="h-4 w-4" />
                    View Case Details
                  </button>
                  <button
                    onClick={() => openEditModal(h)}
                    className="px-4 py-2 rounded-xl transition flex items-center justify-center gap-1 text-sm font-medium"
                    style={{ backgroundColor: 'rgba(0,0,0,0.05)', color: '#555' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.1)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.05)'}
                    title="Edit hearing date"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-2 text-center py-16 bg-white/80 backdrop-blur-sm rounded-2xl">
              <CalendarIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No hearings scheduled for this month.</p>
              <p className="text-sm text-gray-400 mt-1">Regenerate hearings if you have active cases.</p>
            </div>
          )}
        </div>
      </div>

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
                <button onClick={closeEditModal} className="text-gray-400 hover:text-gray-600">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Case: <span className="font-medium">{editingHearing.caseId}</span></p>
                  <p className="text-sm text-gray-500">Current date: <span className="font-medium">{formatDate(editingHearing.date)}</span></p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">New Date</label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-pink-300"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={closeEditModal}
                    className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveEditedHearing}
                    className="flex-1 py-2 flex items-center justify-center gap-2 text-white rounded-xl transition"
                    style={{ backgroundColor: pinkAccent }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = darkenColor(pinkAccent, 15)}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = pinkAccent}
                  >
                    <Save className="h-4 w-4" />
                    Save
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

// Helper to darken color (same as used in sidebar)
const darkenColor = (hex, percent = 20) => {
  const R = parseInt(hex.slice(1, 3), 16);
  const G = parseInt(hex.slice(3, 5), 16);
  const B = parseInt(hex.slice(5, 7), 16);
  const darken = (c) => Math.max(0, c - (c * percent / 100));
  const newR = Math.floor(darken(R)).toString(16).padStart(2, '0');
  const newG = Math.floor(darken(G)).toString(16).padStart(2, '0');
  const newB = Math.floor(darken(B)).toString(16).padStart(2, '0');
  return `#${newR}${newG}${newB}`;
};

export default HearingSchedule;