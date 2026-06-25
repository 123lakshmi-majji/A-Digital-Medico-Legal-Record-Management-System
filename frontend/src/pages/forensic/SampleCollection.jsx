// frontend/src/pages/forensic/SampleCollection.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Syringe, TestTube, Package, Calendar, User, MapPin, AlertCircle,
  Search, Filter, Eye, Plus, Clock, CheckCircle, XCircle, Activity,
  Droplet, Microscope, FileText, Phone, Mail, Hash, Truck,
  Sparkles, Loader2, Shield, TrendingUp, Trash2, Save, X,
  FolderKanban, ArrowUpDown
} from 'lucide-react';

// ---------- localStorage keys ----------
const STORAGE_SAMPLES_KEY = 'forensic_samples';
const STORAGE_CASES_KEY = 'patient_cases';

// ---------- Helpers ----------
const loadSamplesFromStorage = () => {
  const data = localStorage.getItem(STORAGE_SAMPLES_KEY);
  return data ? JSON.parse(data) : [];
};
const saveSamplesToStorage = (samples) => {
  localStorage.setItem(STORAGE_SAMPLES_KEY, JSON.stringify(samples));
};

const loadCasesFromStorage = () => {
  const data = localStorage.getItem(STORAGE_CASES_KEY);
  return data ? JSON.parse(data) : [];
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const getStatusBadge = (status) => {
  switch(status) {
    case 'Collected': return { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: CheckCircle };
    case 'Pending': return { bg: 'bg-amber-100', text: 'text-amber-700', icon: Clock };
    case 'In Transit': return { bg: 'bg-indigo-100', text: 'text-indigo-700', icon: Truck };
    case 'Rejected': return { bg: 'bg-rose-100', text: 'text-rose-700', icon: XCircle };
    default: return { bg: 'bg-gray-100', text: 'text-gray-700', icon: Clock };
  }
};

// StatCard
const StatCard = ({ title, value, icon: Icon, subtitle, trend, color, bgLight }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3 }}
    className="relative overflow-hidden bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/30 p-5 hover:shadow-xl transition-all group"
  >
    <div className={`absolute top-0 left-0 w-1 h-full ${color} group-hover:w-1.5 transition-all rounded-l-2xl`}></div>
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-gray-800">{value}</h3>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        {trend !== undefined && (
          <div className="flex items-center gap-1 mt-2">
            {trend > 0 ? <TrendingUp className="h-3 w-3 text-green-400" /> : <AlertCircle className="h-3 w-3 text-rose-400" />}
            <span className={`text-xs ${trend > 0 ? 'text-green-500' : 'text-rose-500'}`}>{Math.abs(trend)}% from last month</span>
          </div>
        )}
      </div>
      <div className={`p-3 rounded-2xl ${bgLight} bg-opacity-20 group-hover:scale-110 transition`}>
        <Icon className={`h-6 w-6 ${color}`} />
      </div>
    </div>
  </motion.div>
);

// -------- Main Component --------
const SampleCollection = () => {
  const [samples, setSamples] = useState([]);
  const [filteredSamples, setFilteredSamples] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('caseId');
  const [selectedSample, setSelectedSample] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedForAi, setSelectedForAi] = useState(null);

  const [availableCases, setAvailableCases] = useState([]);

  // ----- New Collection Form State -----
  const [newCollection, setNewCollection] = useState({
    selectedCaseId: '',
    patient: {
      name: '',
      age: '',
      gender: 'Male',
      phone: '',
      email: '',
      address: ''
    },
    accident: {
      date: '',
      location: '',
      type: '',
      policeStation: '',
      firNumber: '',
      description: ''
    },
    samples: [
      { type: '', container: '', quantity: '', collectedBy: '', collectedAt: '', status: 'Pending' }
    ],
    notes: '',
    overallStatus: 'Pending'
  });

  // ----- Load data from localStorage (no static removal) -----
  const loadData = () => {
    setLoading(true);
    const storedSamples = loadSamplesFromStorage();
    const cases = loadCasesFromStorage();
    setAvailableCases(cases);

    // ✅ No filtering – all samples persist across logins
    setSamples(storedSamples);
    setFilteredSamples(storedSamples);
    setLoading(false);
  };

  useEffect(() => {
    loadData();

    const handleStorage = (e) => {
      if (e.key === STORAGE_SAMPLES_KEY || e.key === STORAGE_CASES_KEY) {
        loadData();
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('caseDataUpdated', loadData);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('caseDataUpdated', loadData);
    };
  }, []);

  // Filter and Sort effect
  useEffect(() => {
    let filtered = samples;
    if (searchTerm) {
      filtered = filtered.filter(s =>
        s.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.caseId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.patient.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== 'all') filtered = filtered.filter(s => s.overallStatus === statusFilter);

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'caseId') {
        return a.caseId.localeCompare(b.caseId);
      } else if (sortBy === 'patientId') {
        return a.patient.id.localeCompare(b.patient.id);
      } else if (sortBy === 'patientName') {
        return a.patient.name.localeCompare(b.patient.name);
      }
      return 0;
    });
    setFilteredSamples(sorted);
  }, [searchTerm, statusFilter, samples, sortBy]);

  // ----- When a case is selected from dropdown – auto‑fill but keep fields editable -----
  const handleCaseSelect = (caseId) => {
    if (!caseId) {
      setNewCollection(prev => ({
        ...prev,
        selectedCaseId: '',
        patient: { name: '', age: '', gender: 'Male', phone: '', email: '', address: '' },
        accident: { date: '', location: '', type: '', policeStation: '', firNumber: '', description: '' }
      }));
      return;
    }
    const selected = availableCases.find(c => c.id === caseId);
    if (!selected) return;
    setNewCollection(prev => ({
      ...prev,
      selectedCaseId: caseId,
      patient: {
        name: selected.patientName || '',
        age: selected.patientAge || '',
        gender: selected.patientGender || 'Male',
        phone: selected.patientPhone || '',
        email: selected.patientEmail || '',
        address: selected.patientAddress || ''
      },
      accident: {
        date: selected.date || '',
        location: selected.accidentLocation || '',
        type: selected.accidentType || '',
        policeStation: selected.policeStation || '',
        firNumber: selected.firNumber || '',
        description: selected.accidentDescription || selected.description || ''
      }
    }));
  };

  // ----- Add / Remove sample rows -----
  const handleAddSampleRow = () => {
    setNewCollection(prev => ({
      ...prev,
      samples: [...prev.samples, { type: '', container: '', quantity: '', collectedBy: '', collectedAt: '', status: 'Pending' }]
    }));
  };

  const handleRemoveSampleRow = (index) => {
    if (newCollection.samples.length === 1) return;
    setNewCollection(prev => ({
      ...prev,
      samples: prev.samples.filter((_, i) => i !== index)
    }));
  };

  const handleSampleChange = (index, field, value) => {
    setNewCollection(prev => {
      const updatedSamples = [...prev.samples];
      updatedSamples[index] = { ...updatedSamples[index], [field]: value };
      return { ...prev, samples: updatedSamples };
    });
  };

  // ----- Submit new collection -----
  const handleSubmitCollection = () => {
    if (!newCollection.selectedCaseId) {
      if (!newCollection.patient.name.trim() || !newCollection.accident.location.trim()) {
        alert('Please either select a case or manually enter Patient Name and Accident Location.');
        return;
      }
    }
    const hasValidSample = newCollection.samples.some(s => s.type.trim() !== '');
    if (!hasValidSample) {
      alert('Please add at least one sample with a type.');
      return;
    }

    const nextId = samples.length > 0 
      ? 'SMP-' + String(Number(samples[samples.length-1].id.split('-')[1]) + 1).padStart(3, '0')
      : 'SMP-001';

    const statuses = newCollection.samples.map(s => s.status);
    let overall = 'Collected';
    if (statuses.includes('Pending')) overall = 'Pending';
    else if (statuses.includes('In Transit')) overall = 'In Transit';

    const caseId = newCollection.selectedCaseId || 'CASE-MANUAL';

    const newSample = {
      id: nextId,
      requestId: 'FR-' + nextId.split('-')[1],
      caseId: caseId,
      patient: {
        id: 'PT-' + String(Math.floor(Math.random() * 9000) + 1000),
        name: newCollection.patient.name,
        age: newCollection.patient.age,
        gender: newCollection.patient.gender,
        phone: newCollection.patient.phone,
        email: newCollection.patient.email,
        address: newCollection.patient.address
      },
      accident: { ...newCollection.accident },
      samples: newCollection.samples.map(s => ({
        ...s,
        collectedAt: s.collectedAt || null,
        collectedBy: s.collectedBy || null
      })),
      overallStatus: overall,
      collectedAt: newCollection.accident.date || new Date().toISOString().slice(0,10),
      notes: newCollection.notes || ''
    };

    const updated = [...samples, newSample];
    saveSamplesToStorage(updated);
    setSamples(updated);
    setShowAddModal(false);
    setNewCollection({
      selectedCaseId: '',
      patient: { name: '', age: '', gender: 'Male', phone: '', email: '', address: '' },
      accident: { date: '', location: '', type: '', policeStation: '', firNumber: '', description: '' },
      samples: [{ type: '', container: '', quantity: '', collectedBy: '', collectedAt: '', status: 'Pending' }],
      notes: '',
      overallStatus: 'Pending'
    });
  };

  // ----- View Details -----
  const handleViewDetails = (sample) => {
    setSelectedSample(sample);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedSample(null);
  };

  // ----- AI Analysis (mock) -----
  const handleAIAnalysis = async (sample) => {
    setSelectedForAi(sample.id);
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      const mockAnalysis = {
        sampleId: sample.id,
        caseId: sample.caseId,
        summary: `AI analysis suggests the collected samples have a contamination risk of ${Math.floor(Math.random() * 30) + 10}%. Collection protocol adherence score: ${Math.floor(Math.random() * 30) + 70}%.`,
        riskFactors: [
          'Chain of custody documentation complete',
          'Sample temperature logs show minor deviation',
          'Collection timestamp matches accident timeline'
        ],
        recommendations: [
          'Prioritize DNA extraction within 24 hours',
          'Request additional blood sample for confirmatory testing',
          'Notify forensic team for immediate analysis'
        ],
        confidenceScore: Math.floor(Math.random() * 30) + 65
      };
      setAiResult(mockAnalysis);
      setAiLoading(false);
    }, 1800);
  };

  const closeAiModal = () => {
    setAiResult(null);
    setSelectedForAi(null);
  };

  // ----- Clear all samples -----
  const clearAllSamples = () => {
    if (window.confirm('⚠️ This will permanently delete ALL sample collections. Are you sure?')) {
      localStorage.removeItem(STORAGE_SAMPLES_KEY);
      setSamples([]);
      setFilteredSamples([]);
    }
  };

  if (loading) {
    return (
      <div className="p-6 min-h-screen" style={{ backgroundColor: '#d2b7f3' }}>
        <div className="max-w-7xl mx-auto animate-pulse space-y-6">
          <div className="h-10 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded-2xl"></div>
          <div className="h-64 bg-gray-200 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#d2b7f3' }}>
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
                <Syringe className="h-8 w-8 text-purple-600" />
                Sample Collection
              </h1>
              <p className="text-gray-600 mt-1">Manage forensic sample collection linked to medico‑legal cases</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:shadow-lg transition flex items-center gap-2"
              >
                <Plus className="h-4 w-4" /> New Collection
              </button>
              <button
                onClick={clearAllSamples}
                className="px-4 py-2 bg-rose-100 text-rose-700 rounded-xl hover:bg-rose-200 transition flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" /> Clear All
              </button>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard title="Total Samples" value={samples.length} icon={TestTube} subtitle="All records" trend={12} color="text-purple-600" bgLight="bg-purple-100" />
          <StatCard title="Collected" value={samples.filter(s => s.overallStatus === 'Collected').length} icon={CheckCircle} subtitle="Ready" trend={8} color="text-emerald-600" bgLight="bg-emerald-100" />
          <StatCard title="In Transit" value={samples.filter(s => s.overallStatus === 'In Transit').length} icon={Truck} subtitle="On the way" trend={5} color="text-indigo-600" bgLight="bg-indigo-100" />
          <StatCard title="Pending" value={samples.filter(s => s.overallStatus === 'Pending').length} icon={Clock} subtitle="Awaiting collection" trend={-2} color="text-amber-600" bgLight="bg-amber-100" />
        </div>

        {/* Search, Filter, and Sort */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by patient name, case ID, or sample ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-300 bg-white/80 backdrop-blur-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 border border-gray-200 rounded-xl bg-white/80 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
          >
            <option value="all">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Collected">Collected</option>
            <option value="In Transit">In Transit</option>
            <option value="Rejected">Rejected</option>
          </select>
          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-5 w-5 text-gray-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2.5 border border-gray-200 rounded-xl bg-white/80 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
            >
              <option value="caseId">Sort by Case ID</option>
              <option value="patientId">Sort by Patient ID</option>
              <option value="patientName">Sort by Patient Name</option>
            </select>
          </div>
        </div>

        {/* Cards Grid */}
        {filteredSamples.length === 0 ? (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-12 text-center">
            <Syringe className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No sample collection records yet.</p>
            <p className="text-sm text-gray-400 mt-1">Click <span className="font-semibold">"New Collection"</span> to add your first sample linked to a medico‑legal case.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredSamples.map((sample) => {
              const StatusIcon = getStatusBadge(sample.overallStatus).icon;
              const statusStyle = getStatusBadge(sample.overallStatus);
              return (
                <motion.div
                  key={sample.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ y: -6 }}
                  className="group bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 hover:shadow-xl hover:border-purple-200 transition-all overflow-hidden"
                >
                  <div className="p-5">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-xs text-gray-500 font-mono">{sample.id}</p>
                        <h3 className="font-bold text-gray-800 text-lg mt-1">{sample.patient.name}</h3>
                        <p className="text-sm text-gray-600">Case: {sample.caseId}</p>
                      </div>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                        <StatusIcon className="h-3 w-3" />
                        {sample.overallStatus}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-1 text-gray-500"><User className="h-3.5 w-3.5" /> {sample.patient.gender}, {sample.patient.age}</div>
                      <div className="flex items-center gap-1 text-gray-500"><Calendar className="h-3.5 w-3.5" /> Accident: {formatDate(sample.accident.date)}</div>
                      <div className="flex items-center gap-1 text-gray-500"><MapPin className="h-3.5 w-3.5" /> {sample.accident.location.split(',')[0]}</div>
                      <div className="flex items-center gap-1 text-gray-500"><TestTube className="h-3.5 w-3.5" /> {sample.samples.length} sample(s)</div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {sample.samples.slice(0, 2).map((s, idx) => (
                        <span key={idx} className="px-2 py-0.5 bg-gray-100 rounded-full text-xs">{s.type}</span>
                      ))}
                      {sample.samples.length > 2 && <span className="text-xs text-gray-400">+{sample.samples.length - 2} more</span>}
                    </div>
                    <div className="mt-4 flex gap-3">
                      <button
                        onClick={() => handleViewDetails(sample)}
                        className="flex-1 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition flex items-center justify-center gap-2 text-sm font-semibold shadow-sm"
                      >
                        <Eye className="h-4 w-4" /> View Details
                      </button>
                      <button
                        onClick={() => handleAIAnalysis(sample)}
                        disabled={aiLoading && selectedForAi === sample.id}
                        className="px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:from-indigo-600 hover:to-purple-600 transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                      >
                        {aiLoading && selectedForAi === sample.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Sparkles className="h-4 w-4" />
                        )}
                        AI
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* ----- Details Modal ----- */}
      {showModal && selectedSample && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeModal}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <Syringe className="h-5 w-5 text-purple-600" />
                Sample Collection Details
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
            </div>
            <div className="p-5 space-y-5">
              {/* Patient */}
              <div className="bg-purple-50 rounded-xl p-4">
                <h3 className="font-semibold text-purple-800 flex items-center gap-2 mb-3"><User className="h-4 w-4" /> Patient Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div><span className="text-gray-500">Name:</span> {selectedSample.patient.name}</div>
                  <div><span className="text-gray-500">Patient ID:</span> {selectedSample.patient.id}</div>
                  <div><span className="text-gray-500">Age / Gender:</span> {selectedSample.patient.age} / {selectedSample.patient.gender}</div>
                  <div><span className="text-gray-500">Phone:</span> {selectedSample.patient.phone}</div>
                  <div className="col-span-2"><span className="text-gray-500">Email:</span> {selectedSample.patient.email}</div>
                  <div className="col-span-2"><span className="text-gray-500">Address:</span> {selectedSample.patient.address}</div>
                </div>
              </div>
              {/* Accident */}
              <div className="bg-amber-50 rounded-xl p-4">
                <h3 className="font-semibold text-amber-800 flex items-center gap-2 mb-3"><AlertCircle className="h-4 w-4" /> Accident Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div><span className="text-gray-500">Date:</span> {formatDate(selectedSample.accident.date)}</div>
                  <div><span className="text-gray-500">Location:</span> {selectedSample.accident.location}</div>
                  <div><span className="text-gray-500">Type:</span> {selectedSample.accident.type}</div>
                  <div><span className="text-gray-500">Police Station:</span> {selectedSample.accident.policeStation}</div>
                  <div><span className="text-gray-500">FIR Number:</span> {selectedSample.accident.firNumber}</div>
                  <div className="col-span-2"><span className="text-gray-500">Description:</span> {selectedSample.accident.description}</div>
                </div>
              </div>
              {/* Samples */}
              <div className="bg-indigo-50 rounded-xl p-4">
                <h3 className="font-semibold text-indigo-800 flex items-center gap-2 mb-3"><TestTube className="h-4 w-4" /> Sample Collection</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-indigo-100/50">
                      <tr><th className="px-3 py-2 text-left">Type</th><th className="px-3 py-2 text-left">Container</th><th className="px-3 py-2 text-left">Quantity</th><th className="px-3 py-2 text-left">Collected By</th><th className="px-3 py-2 text-left">Date/Time</th><th className="px-3 py-2 text-left">Status</th></tr>
                    </thead>
                    <tbody>
                      {selectedSample.samples.map((s, idx) => {
                        const sampleStatus = getStatusBadge(s.status);
                        const SampleIcon = sampleStatus.icon;
                        return (
                          <tr key={idx} className="border-b border-gray-100">
                            <td className="px-3 py-2">{s.type}</td>
                            <td className="px-3 py-2">{s.container}</td>
                            <td className="px-3 py-2">{s.quantity}</td>
                            <td className="px-3 py-2">{s.collectedBy || '—'}</td>
                            <td className="px-3 py-2">{s.collectedAt ? formatDateTime(s.collectedAt) : '—'}</td>
                            <td className="px-3 py-2"><span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${sampleStatus.bg} ${sampleStatus.text}`}><SampleIcon className="h-3 w-3" />{s.status}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {selectedSample.notes && <div className="mt-3 text-sm"><span className="text-gray-500">Notes:</span> {selectedSample.notes}</div>}
              </div>
            </div>
            <div className="border-t border-gray-100 p-5 flex justify-end">
              <button onClick={closeModal} className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50">Close</button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ----- AI Analysis Modal ----- */}
      <AnimatePresence>
        {aiResult && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeAiModal}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
                <div className="flex items-center gap-2"><Shield className="h-5 w-5 text-purple-500" /><h2 className="text-xl font-bold">AI Sample Analysis</h2></div>
                <button onClick={closeAiModal} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="bg-purple-50 rounded-xl p-4"><p className="text-sm font-medium">Sample ID: {aiResult.sampleId}</p><p className="text-sm">Case: {aiResult.caseId}</p></div>
                <div><h3 className="font-semibold mb-2">Analysis Summary</h3><p className="text-gray-600 text-sm">{aiResult.summary}</p></div>
                <div><h3 className="font-semibold mb-2">Risk Factors</h3><ul className="space-y-1">{aiResult.riskFactors.map((f, idx) => (<li key={idx} className="text-sm text-gray-600">• {f}</li>))}</ul></div>
                <div><h3 className="font-semibold mb-2">Recommendations</h3><ul className="space-y-1">{aiResult.recommendations.map((r, idx) => (<li key={idx} className="text-sm text-gray-600">→ {r}</li>))}</ul></div>
                <div className="bg-gray-50 rounded-xl p-4"><div className="flex justify-between items-center mb-2"><span className="text-sm font-medium">Confidence Score</span><span className="text-sm font-bold text-purple-600">{aiResult.confidenceScore}%</span></div><div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-purple-500 h-2 rounded-full" style={{ width: `${aiResult.confidenceScore}%` }}></div></div></div>
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end"><button onClick={closeAiModal} className="px-4 py-2 bg-purple-100 text-purple-700 rounded-xl hover:bg-purple-200">Close</button></div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ----- NEW COLLECTION MODAL – with fixed datetime-local input ----- */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <Syringe className="h-5 w-5 text-purple-600" />
                  New Sample Collection
                </h2>
                <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
              </div>

              <div className="p-6 space-y-6">
                {/* Case Selection */}
                <div className="bg-indigo-50 rounded-xl p-4">
                  <h3 className="font-semibold text-indigo-800 flex items-center gap-2 mb-3">
                    <FolderKanban className="h-4 w-4" /> Select Medico‑Legal Case (optional)
                  </h3>
                  <div>
                    <select
                      value={newCollection.selectedCaseId}
                      onChange={(e) => handleCaseSelect(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    >
                      <option value="">-- No case – manual entry --</option>
                      {availableCases.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.id} – {c.patientName} ({c.accidentType})
                        </option>
                      ))}
                    </select>
                    {availableCases.length === 0 && (
                      <p className="text-sm text-amber-600 mt-2">No cases found – you can enter everything manually.</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      {newCollection.selectedCaseId ? '📋 Fields pre‑filled – you can still edit them.' : '✏️ All fields are editable.'}
                    </p>
                  </div>
                </div>

                {/* Patient Information */}
                <div className="bg-purple-50 rounded-xl p-4">
                  <h3 className="font-semibold text-purple-800 flex items-center gap-2 mb-3"><User className="h-4 w-4" /> Patient Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Full Name *"
                      value={newCollection.patient.name}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, patient: { ...prev.patient, name: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    />
                    <input
                      type="number"
                      placeholder="Age"
                      value={newCollection.patient.age}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, patient: { ...prev.patient, age: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    />
                    <select
                      value={newCollection.patient.gender}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, patient: { ...prev.patient, gender: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Phone"
                      value={newCollection.patient.phone}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, patient: { ...prev.patient, phone: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    />
                    <input
                      type="email"
                      placeholder="Email"
                      value={newCollection.patient.email}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, patient: { ...prev.patient, email: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl col-span-2 bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Address"
                      value={newCollection.patient.address}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, patient: { ...prev.patient, address: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl col-span-2 bg-white"
                    />
                  </div>
                </div>

                {/* Accident Details */}
                <div className="bg-amber-50 rounded-xl p-4">
                  <h3 className="font-semibold text-amber-800 flex items-center gap-2 mb-3"><AlertCircle className="h-4 w-4" /> Accident Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="date"
                      value={newCollection.accident.date}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, accident: { ...prev.accident, date: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Location *"
                      value={newCollection.accident.location}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, accident: { ...prev.accident, location: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Type (e.g. Road Traffic, Assault, etc.)"
                      value={newCollection.accident.type}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, accident: { ...prev.accident, type: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl col-span-2 bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Police Station"
                      value={newCollection.accident.policeStation}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, accident: { ...prev.accident, policeStation: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    />
                    <input
                      type="text"
                      placeholder="FIR Number"
                      value={newCollection.accident.firNumber}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, accident: { ...prev.accident, firNumber: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl bg-white"
                    />
                    <textarea
                      placeholder="Description"
                      value={newCollection.accident.description}
                      onChange={(e) => setNewCollection(prev => ({ ...prev, accident: { ...prev.accident, description: e.target.value } }))}
                      className="px-3 py-2 border border-gray-200 rounded-xl col-span-2 bg-white"
                      rows="2"
                    />
                  </div>
                </div>

                {/* Samples List – using a single datetime-local input */}
                <div className="bg-indigo-50 rounded-xl p-4">
                  <h3 className="font-semibold text-indigo-800 flex items-center gap-2 mb-3"><TestTube className="h-4 w-4" /> Samples</h3>
                  {newCollection.samples.map((sample, idx) => (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-7 gap-2 mb-2 items-end bg-white p-2 rounded-lg">
                      <input
                        type="text"
                        placeholder="Type *"
                        value={sample.type}
                        onChange={(e) => handleSampleChange(idx, 'type', e.target.value)}
                        className="px-2 py-1 border border-gray-200 rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Container"
                        value={sample.container}
                        onChange={(e) => handleSampleChange(idx, 'container', e.target.value)}
                        className="px-2 py-1 border border-gray-200 rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Quantity"
                        value={sample.quantity}
                        onChange={(e) => handleSampleChange(idx, 'quantity', e.target.value)}
                        className="px-2 py-1 border border-gray-200 rounded-lg text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Collected By"
                        value={sample.collectedBy}
                        onChange={(e) => handleSampleChange(idx, 'collectedBy', e.target.value)}
                        className="px-2 py-1 border border-gray-200 rounded-lg text-sm"
                      />
                      <input
                        type="datetime-local"
                        value={sample.collectedAt || ''}
                        onChange={(e) => handleSampleChange(idx, 'collectedAt', e.target.value)}
                        className="px-2 py-1 border border-gray-200 rounded-lg text-sm col-span-2"
                      />
                      <select
                        value={sample.status}
                        onChange={(e) => handleSampleChange(idx, 'status', e.target.value)}
                        className="px-2 py-1 border border-gray-200 rounded-lg text-sm"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Collected">Collected</option>
                        <option value="In Transit">In Transit</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                      <button onClick={() => handleRemoveSampleRow(idx)} className="text-rose-500 hover:text-rose-700">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={handleAddSampleRow}
                    className="mt-2 text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                  >
                    <Plus className="h-4 w-4" /> Add Sample
                  </button>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea
                    value={newCollection.notes}
                    onChange={(e) => setNewCollection({...newCollection, notes: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl"
                    rows="2"
                    placeholder="Any additional remarks..."
                  />
                </div>
              </div>

              <div className="border-t border-gray-100 p-5 flex justify-end gap-3">
                <button onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50">Cancel</button>
                <button onClick={handleSubmitCollection} className="px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 flex items-center gap-2">
                  <Save className="h-4 w-4" /> Save Collection
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SampleCollection;