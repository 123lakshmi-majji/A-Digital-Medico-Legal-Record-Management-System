import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Microscope, FileText, Search, Filter, Eye, Plus, Clock,
  CheckCircle, XCircle, AlertTriangle, Package, Calendar,
  User, MapPin, Hash, Download, Shield, Activity,
  TrendingUp, TrendingDown, BarChart3, Users, RefreshCw
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

// ---------- localStorage keys ----------
const STORAGE_LEGAL_EVIDENCE = 'legal_evidence_repo';
const STORAGE_FORENSIC_EVIDENCE = 'forensic_evidence';
const STORAGE_CASES_KEY = 'patient_cases';
const STORAGE_STATUS_KEY = 'forensic_evidence_statuses'; // key: evidenceId -> status

// ---------- Helpers ----------
const getAllLegalEvidence = () => {
  const data = localStorage.getItem(STORAGE_LEGAL_EVIDENCE);
  return data ? JSON.parse(data) : [];
};

const getAllForensicEvidence = () => {
  const data = localStorage.getItem(STORAGE_FORENSIC_EVIDENCE);
  return data ? JSON.parse(data) : [];
};

const getActualCases = () => {
  const cases = localStorage.getItem(STORAGE_CASES_KEY);
  return cases ? JSON.parse(cases) : [];
};

// Status storage helpers
const getAllStatuses = () => {
  const data = localStorage.getItem(STORAGE_STATUS_KEY);
  return data ? JSON.parse(data) : {};
};

const setStatusForEvidence = (id, status) => {
  const all = getAllStatuses();
  all[id] = status;
  localStorage.setItem(STORAGE_STATUS_KEY, JSON.stringify(all));
};

// Map evidence to uniform format
const mapEvidenceToForensic = (evidenceItems, source, cases, statusMap) => {
  const caseMap = cases.reduce((acc, c) => { acc[c.id] = c; return acc; }, {});

  return evidenceItems.map(item => {
    const caseInfo = caseMap[item.caseId] || {};
    const status = statusMap[item.id] || 'Pending';

    // Determine priority
    let priority = 'Medium';
    if (item.relevance >= 90) priority = 'Urgent';
    else if (item.relevance >= 70) priority = 'High';
    else if (item.relevance >= 40) priority = 'Medium';
    else priority = 'Low';

    // Build chain of custody from available fields
    const chain = [];
    if (item.collectedBy) chain.push({ step: `Collected by ${item.collectedBy}`, date: item.collectionDate || item.date, location: caseInfo.location || 'Crime scene' });
    if (item.submittedBy) chain.push({ step: `Submitted by ${item.submittedBy}`, date: item.date, location: 'Police Station' });
    if (source === 'forensic') chain.push({ step: 'Uploaded to Forensic Lab', date: item.uploadedAt || new Date().toISOString(), location: 'Forensic Lab' });
    if (chain.length === 0) chain.push({ step: 'Collected', date: new Date().toISOString(), location: 'Unknown' });

    return {
      id: item.id,
      caseId: item.caseId,
      name: item.fileName || item.name || 'Unnamed',
      type: item.evidenceType || item.type || 'Document',
      source: item.description || item.remarks || 'No description',
      collectedBy: item.collectedBy || item.submittedBy || 'Unknown',
      collectedAt: item.collectionDate || item.date || new Date().toISOString(),
      chainOfCustody: chain,
      status: status,
      priority: priority,
      findings: null,
      analyst: null,
      startedAt: null,
      completedAt: null,
      remarks: item.remarks || 'Awaiting forensic analysis.',
      original: item,
      _source: source
    };
  });
};

// Professional stat card component
const StatCard = ({ title, value, icon: Icon, subtitle, trend, color, bgLight }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3 }}
    className="relative overflow-hidden bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/30 p-5 hover:shadow-xl transition-all duration-300 group"
  >
    <div className={`absolute top-0 left-0 w-1 h-full ${color} group-hover:w-1.5 transition-all rounded-l-2xl`}></div>
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-gray-800">{value}</h3>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        {trend !== undefined && (
          <div className="flex items-center gap-1 mt-2">
            {trend > 0 ? <TrendingUp className="h-3 w-3 text-green-400" /> : <TrendingDown className="h-3 w-3 text-rose-400" />}
            <span className={`text-xs ${trend > 0 ? 'text-green-500' : 'text-rose-500'}`}>{Math.abs(trend)}% from last month</span>
          </div>
        )}
      </div>
      <div className={`p-3 rounded-2xl ${bgLight} bg-opacity-20 group-hover:scale-110 transition duration-300`}>
        <Icon className={`h-6 w-6 ${color}`} />
      </div>
    </div>
  </motion.div>
);

const EvidenceExamination = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.email || 'forensic';

  const [evidence, setEvidence] = useState([]);
  const [filteredEvidence, setFilteredEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEvidence, setSelectedEvidence] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, completed: 0 });

  // Load evidence from both sources
  const loadEvidenceFromStorage = () => {
    setLoading(true);
    const legal = getAllLegalEvidence();
    const forensic = getAllForensicEvidence();
    const cases = getActualCases();
    const statusMap = getAllStatuses();

    // Map both sources
    const legalMapped = mapEvidenceToForensic(legal, 'legal', cases, statusMap);
    const forensicMapped = mapEvidenceToForensic(forensic, 'forensic', cases, statusMap);

    const combined = [...legalMapped, ...forensicMapped];
    setEvidence(combined);
    setFilteredEvidence(combined);
    calculateStats(combined);
    setLoading(false);
  };

  const calculateStats = (data) => {
    setStats({
      total: data.length,
      pending: data.filter(e => e.status === 'Pending').length,
      inProgress: data.filter(e => e.status === 'In Progress').length,
      completed: data.filter(e => e.status === 'Completed').length,
    });
  };

  // Update status for a specific evidence item
  const updateStatus = (id, newStatus) => {
    const item = evidence.find(e => e.id === id);
    if (!item) return;

    // Save status to localStorage
    setStatusForEvidence(id, newStatus);

    // ---- Send notification to the forensic user ----
    addNotification(userId, {
      title: 'Evidence Status Updated',
      message: `Evidence "${item.name}" (${item.id}) status changed to ${newStatus}.`,
      type: newStatus === 'Completed' ? 'success' : 'info',
      link: '/forensic/examination'
    });

    // Refresh the list
    loadEvidenceFromStorage();
    // Update selected evidence if modal is open
    if (selectedEvidence && selectedEvidence.id === id) {
      setSelectedEvidence(prev => prev ? { ...prev, status: newStatus } : null);
    }
  };

  useEffect(() => {
    loadEvidenceFromStorage();

    const handleStorage = (e) => {
      if (e.key === STORAGE_LEGAL_EVIDENCE || e.key === STORAGE_FORENSIC_EVIDENCE ||
          e.key === STORAGE_CASES_KEY || e.key === STORAGE_STATUS_KEY) {
        loadEvidenceFromStorage();
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('forensicEvidenceUpdated', loadEvidenceFromStorage);
    window.addEventListener('legalEvidenceUpdated', loadEvidenceFromStorage);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('forensicEvidenceUpdated', loadEvidenceFromStorage);
      window.removeEventListener('legalEvidenceUpdated', loadEvidenceFromStorage);
    };
  }, []);

  // Filter effect
  useEffect(() => {
    let filtered = evidence;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(e => 
        e.id.toLowerCase().includes(term) ||
        e.caseId.toLowerCase().includes(term) ||
        e.name.toLowerCase().includes(term) ||
        e.type.toLowerCase().includes(term)
      );
    }
    if (statusFilter !== 'all') filtered = filtered.filter(e => e.status === statusFilter);
    setFilteredEvidence(filtered);
  }, [searchTerm, statusFilter, evidence]);

  const handleViewDetails = (item) => { setSelectedEvidence(item); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setSelectedEvidence(null); };

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // Status badge mapping
  const getStatusBadge = (status) => {
    switch(status) {
      case 'Pending': return { bg: 'bg-amber-100', text: 'text-amber-700', icon: Clock };
      case 'In Progress': return { bg: 'bg-indigo-100', text: 'text-indigo-700', icon: Activity };
      case 'Completed': return { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: CheckCircle };
      case 'Rejected': return { bg: 'bg-rose-100', text: 'text-rose-700', icon: XCircle };
      default: return { bg: 'bg-gray-100', text: 'text-gray-700', icon: Clock };
    }
  };

  if (loading) {
    return (
      <div className="p-6 min-h-screen" style={{ backgroundColor: '#d2b7f3' }}>
        <div className="max-w-7xl mx-auto animate-pulse space-y-6">
          <div className="h-10 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-gray-200 rounded-2xl"></div>)}
          </div>
          <div className="h-64 bg-gray-200 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#d2b7f3' }}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with glass effect */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-white/30 backdrop-blur-sm border border-white/40 p-6 shadow-xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"></div>
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Microscope className="h-8 w-8 text-purple-600" />
                Evidence Examination
              </h1>
              <p className="text-gray-600 mt-1">Manage forensic evidence examination, tracking, and findings</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={loadEvidenceFromStorage}
                className="px-4 py-2 bg-white/80 text-purple-700 rounded-xl hover:bg-purple-100 transition flex items-center gap-2 text-sm font-medium border border-purple-200"
              >
                <RefreshCw className="h-4 w-4" /> Refresh
              </button>
              <div className="flex items-center gap-2 px-4 py-2 bg-purple-100/70 rounded-full border border-purple-200 shadow-sm">
                <Shield className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium text-purple-800">Chain of Custody Active</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard title="Total Evidence" value={stats.total} icon={Package} subtitle="All items" trend={12} color="text-purple-600" bgLight="bg-purple-100" />
          <StatCard title="Pending" value={stats.pending} icon={Clock} subtitle="Awaiting analysis" trend={-5} color="text-amber-600" bgLight="bg-amber-100" />
          <StatCard title="In Progress" value={stats.inProgress} icon={Activity} subtitle="Under examination" trend={8} color="text-indigo-600" bgLight="bg-indigo-100" />
          <StatCard title="Completed" value={stats.completed} icon={CheckCircle} subtitle="Finished" trend={22} color="text-emerald-600" bgLight="bg-emerald-100" />
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by ID, case, evidence name, or type..."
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
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {/* Evidence Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredEvidence.map((item) => {
            const StatusIcon = getStatusBadge(item.status).icon;
            const statusStyle = getStatusBadge(item.status);
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.2 }}
                className="group bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 hover:shadow-xl hover:border-purple-200 transition-all overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs text-gray-500 font-mono">{item.id}</p>
                      <h3 className="font-bold text-gray-800 text-lg mt-1">{item.name}</h3>
                      <p className="text-sm text-gray-600">Case: {item.caseId}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                      <StatusIcon className="h-3 w-3" />
                      {item.status}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center gap-1 text-gray-500"><Package className="h-3.5 w-3.5" /> Type: {item.type}</div>
                    <div className="flex items-center gap-1 text-gray-500"><User className="h-3.5 w-3.5" /> Collected by: {item.collectedBy}</div>
                    <div className="flex items-center gap-1 text-gray-500"><Calendar className="h-3.5 w-3.5" /> Collected: {formatDate(item.collectedAt)}</div>
                    <div className="flex items-center gap-1 text-gray-500"><AlertTriangle className="h-3.5 w-3.5" /> Priority: <span className={`${item.priority === 'Urgent' ? 'text-rose-600 font-semibold' : 'text-gray-600'}`}>{item.priority}</span></div>
                  </div>
                  {item.findings && (
                    <div className="mt-3 p-2 bg-emerald-50 rounded-xl text-xs text-emerald-700 border-l-2 border-emerald-400">
                      <span className="font-semibold">Finding:</span> {item.findings.substring(0, 80)}...
                    </div>
                  )}
                  <button
                    onClick={() => handleViewDetails(item)}
                    className="mt-4 w-full py-2.5 bg-purple-50 text-purple-700 rounded-xl hover:bg-purple-100 transition flex items-center justify-center gap-2 text-sm font-semibold group-hover:shadow-sm"
                  >
                    <Eye className="h-4 w-4" /> View Full Details
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
        {filteredEvidence.length === 0 && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-12 text-center">
            <Microscope className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No evidence records found. Submit evidence from the Police portal or Forensic upload.</p>
          </div>
        )}
      </div>

      {/* Modal with status update */}
      <AnimatePresence>
        {showModal && selectedEvidence && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeModal}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-purple-600" />
                  Evidence Examination Report
                </h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 transition">
                  <XCircle className="h-5 w-5" />
                </button>
              </div>
              <div className="p-6 space-y-6">
                {/* Evidence details */}
                <div className="grid grid-cols-2 gap-4 text-sm bg-gray-50 p-4 rounded-xl">
                  <div><span className="text-gray-500">Evidence ID:</span> <span className="font-medium">{selectedEvidence.id}</span></div>
                  <div><span className="text-gray-500">Case ID:</span> <span className="font-medium">{selectedEvidence.caseId}</span></div>
                  <div className="col-span-2"><span className="text-gray-500">Name:</span> <span className="font-medium">{selectedEvidence.name}</span></div>
                  <div><span className="text-gray-500">Type:</span> {selectedEvidence.type}</div>
                  <div><span className="text-gray-500">Source:</span> {selectedEvidence.source}</div>
                </div>

                {/* Collection Details */}
                <div className="bg-indigo-50 rounded-xl p-4">
                  <h3 className="font-semibold text-indigo-800 mb-2 flex items-center gap-2"><User className="h-4 w-4" /> Collection Details</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-gray-500">Collected by:</span> {selectedEvidence.collectedBy}</div>
                    <div><span className="text-gray-500">Date:</span> {formatDate(selectedEvidence.collectedAt)}</div>
                    <div><span className="text-gray-500">Priority:</span> {selectedEvidence.priority}</div>
                  </div>
                </div>

                {/* Chain of Custody */}
                <div className="bg-purple-50 rounded-xl p-4">
                  <h3 className="font-semibold text-purple-800 mb-3 flex items-center gap-2"><Shield className="h-4 w-4" /> Chain of Custody</h3>
                  <div className="space-y-2">
                    {selectedEvidence.chainOfCustody.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm border-l-2 border-purple-300 pl-3 py-1">
                        <div className="min-w-[100px] text-gray-500">{formatDate(step.date)}</div>
                        <div><span className="font-medium">{step.step}</span> – {step.location}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Examination Details + Status Update */}
                <div className="bg-amber-50 rounded-xl p-4">
                  <h3 className="font-semibold text-amber-800 mb-3">Examination Details</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm mb-4">
                    <div><span className="text-gray-500">Status:</span> 
                      <span className={`ml-1 font-medium ${getStatusBadge(selectedEvidence.status).text}`}>
                        {selectedEvidence.status}
                      </span>
                    </div>
                    <div><span className="text-gray-500">Analyst:</span> {selectedEvidence.analyst || 'Not assigned'}</div>
                    <div><span className="text-gray-500">Started:</span> {formatDate(selectedEvidence.startedAt)}</div>
                    <div><span className="text-gray-500">Completed:</span> {formatDate(selectedEvidence.completedAt)}</div>
                  </div>

                  {/* Status Update Dropdown */}
                  <div className="mt-4 p-3 bg-white rounded-lg border border-amber-200">
                    <label className="text-sm font-semibold text-gray-700 block mb-2">Update Status</label>
                    <div className="flex gap-3 items-center">
                      <select
                        value={selectedEvidence.status}
                        onChange={(e) => {
                          const newStatus = e.target.value;
                          updateStatus(selectedEvidence.id, newStatus);
                        }}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-300 bg-white"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                      <span className="text-xs text-gray-400">Changes saved automatically</span>
                    </div>
                  </div>

                  {selectedEvidence.findings && (
                    <div className="mt-3 p-3 bg-white rounded-lg">
                      <p className="text-sm font-semibold text-gray-700">Findings / Result</p>
                      <p className="text-sm text-gray-600">{selectedEvidence.findings}</p>
                    </div>
                  )}
                  {selectedEvidence.remarks && (
                    <div className="mt-3">
                      <p className="text-sm font-semibold text-gray-700">Remarks</p>
                      <p className="text-sm text-gray-600">{selectedEvidence.remarks}</p>
                    </div>
                  )}
                </div>
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end gap-3">
                <button onClick={closeModal} className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 transition">Close</button>
                <button className="px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition">Update Status (Dropdown above)</button>
                <button className="px-4 py-2 border border-purple-200 text-purple-700 rounded-xl hover:bg-purple-50 transition flex items-center gap-2"><Download className="h-4 w-4" /> Export Report</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EvidenceExamination;