import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Database, Search, Eye, UserPlus, RefreshCw, Archive, RotateCcw,
  FileSpreadsheet, ChevronDown, ChevronUp, History, Shield, Users,
  Edit2, FolderKanban, Link, X, PlusCircle, File, AlertCircle,
  CheckCircle, XCircle, Clock, Calendar, User, FileText, Download
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { addAuditLog, getUsers } from '../../services/adminStorageService';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

// ---- Constants ----
const EVIDENCE_KEYS = {
  ADMIN: 'admin_evidence',
  FORENSIC: 'forensic_evidence',
  LEGAL: 'legal_evidence_repo',
};

const STATUS_OPTIONS = [
  'Collected',
  'Under Analysis',
  'Analysis Completed',
  'Submitted to Court',
  'Archived'
];

const STATUS_COLORS = {
  'Collected': 'bg-blue-100 text-blue-700',
  'Under Analysis': 'bg-amber-100 text-amber-700',
  'Analysis Completed': 'bg-green-100 text-green-700',
  'Submitted to Court': 'bg-purple-100 text-purple-700',
  'Archived': 'bg-gray-100 text-gray-700'
};

// ---- Helper: load evidence from all sources with source label ----
const loadAllEvidence = () => {
  const all = [];
  const sources = [
    { key: EVIDENCE_KEYS.ADMIN, source: 'admin' },
    { key: EVIDENCE_KEYS.FORENSIC, source: 'forensic' },
    { key: EVIDENCE_KEYS.LEGAL, source: 'legal' }
  ];
  sources.forEach(({ key, source }) => {
    const data = localStorage.getItem(key);
    if (data) {
      try {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          parsed.forEach(item => {
            if (!item.id) item.id = `ev-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
            all.push({ ...item, _source: source });
          });
          console.log(`✅ Loaded ${parsed.length} items from ${key} (source: ${source})`);
        }
      } catch (e) {
        console.warn(`Failed to parse ${key}:`, e);
      }
    } else {
      console.log(`⚠️ No data found for ${key}`);
    }
  });
  console.log(`📦 Total evidence loaded: ${all.length}`);
  return all;
};

const loadCases = () => {
  const stored = localStorage.getItem('patient_cases');
  return stored ? JSON.parse(stored) : [];
};

const generateId = () => `ev-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

const EvidenceManagement = () => {
  const { user } = useAuth();
  const adminId = user?.id || 'admin';

  // ---- State ----
  const [allEvidence, setAllEvidence] = useState([]);
  const [filteredEvidence, setFilteredEvidence] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [selectedEvidence, setSelectedEvidence] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [forensicExperts, setForensicExperts] = useState([]);
  const [assignForm, setAssignForm] = useState({ expertId: '' });
  const [statusForm, setStatusForm] = useState({ status: '' });
  const [newEvidenceForm, setNewEvidenceForm] = useState({
    caseId: '',
    evidenceType: '',
    fileName: '',
    description: '',
    status: 'Collected',
    collectedBy: '',
    collectionDate: new Date().toISOString().slice(0, 10),
  });
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });
  const [expandedAudit, setExpandedAudit] = useState(null);
  const [stats, setStats] = useState({ total: 0, byStatus: {}, bySource: {}, byType: {} });
  const [refreshInterval, setRefreshInterval] = useState(null);

  // ---- Data loading ----
  const loadData = useCallback(() => {
    setLoading(true);
    try {
      const evidence = loadAllEvidence();
      setAllEvidence(evidence);
      const caseData = loadCases();
      setCases(caseData);
      let experts = [];
      try {
        const users = getUsers();
        experts = Array.isArray(users) ? users.filter(u => u.role === 'forensic' || u.role === 'lab_specialist') : [];
      } catch (e) { console.warn('Failed to load experts:', e); }
      setForensicExperts(experts);

      // Update stats
      const total = evidence.length;
      const byStatus = {}, bySource = {}, byType = {};
      evidence.forEach(e => {
        byStatus[e.status || 'Unknown'] = (byStatus[e.status || 'Unknown'] || 0) + 1;
        bySource[e._source || 'unknown'] = (bySource[e._source || 'unknown'] || 0) + 1;
        const type = e.evidenceType || e.type || 'other';
        byType[type] = (byType[type] || 0) + 1;
      });
      setStats({ total, byStatus, bySource, byType });
    } catch (error) {
      console.error('Failed to load data:', error);
      showToast('Failed to load evidence data', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  // ---- Initial load and event listeners ----
  useEffect(() => {
    loadData();

    // Listen for evidence updates from other sources
    const handleUpdate = () => {
      console.log('🔄 Received update event, reloading data...');
      loadData();
    };
    window.addEventListener('forensicEvidenceUpdated', handleUpdate);
    window.addEventListener('legalEvidenceUpdated', handleUpdate);
    window.addEventListener('adminEvidenceUpdated', handleUpdate);
    window.addEventListener('caseDataUpdated', handleUpdate);

    // Also reload when the tab gets focus (user returns to admin panel)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log('👁️ Tab became visible, reloading evidence...');
        loadData();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // ---- Set up periodic refresh (every 30 seconds) ----
    const interval = setInterval(() => {
      console.log('🔄 Periodic refresh: reloading evidence...');
      loadData();
    }, 30000);
    setRefreshInterval(interval);

    // Cleanup
    return () => {
      window.removeEventListener('forensicEvidenceUpdated', handleUpdate);
      window.removeEventListener('legalEvidenceUpdated', handleUpdate);
      window.removeEventListener('adminEvidenceUpdated', handleUpdate);
      window.removeEventListener('caseDataUpdated', handleUpdate);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (interval) clearInterval(interval);
    };
  }, [loadData]);

  // ---- Filters ----
  useEffect(() => {
    let filtered = [...allEvidence];
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(e =>
        e.caseId?.toLowerCase().includes(term) ||
        e.fileName?.toLowerCase().includes(term) ||
        e.evidenceType?.toLowerCase().includes(term) ||
        e.id?.toLowerCase().includes(term) ||
        (e.description && e.description.toLowerCase().includes(term))
      );
    }
    if (statusFilter) filtered = filtered.filter(e => e.status === statusFilter);
    if (typeFilter) filtered = filtered.filter(e => (e.evidenceType || e.type) === typeFilter);
    if (sourceFilter) filtered = filtered.filter(e => e._source === sourceFilter);
    setFilteredEvidence(filtered);
  }, [allEvidence, searchTerm, statusFilter, typeFilter, sourceFilter]);

  // ---- Helpers ----
  const showToast = (msg, type = 'success') => {
    setToast({ visible: true, message: msg, type });
    setTimeout(() => setToast({ visible: false, message: '', type: 'success' }), 3000);
  };

  const getStatusBadge = (status) => (
    <span className={`px-2 py-1 text-xs rounded-full ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-700'}`}>
      {status || 'Unknown'}
    </span>
  );

  const formatDate = (date) => date ? new Date(date).toLocaleString() : 'N/A';

  const getCaseDetails = (caseId) => cases.find(c => String(c.id) === String(caseId));

  const getEvidenceForCase = (caseId) => allEvidence.filter(e => String(e.caseId) === String(caseId));

  // ---- Actions with notifications ----
  const updateStorageItem = (item) => {
    if (!item._source) item._source = 'admin';
    let key;
    if (item._source === 'forensic') key = EVIDENCE_KEYS.FORENSIC;
    else if (item._source === 'legal') key = EVIDENCE_KEYS.LEGAL;
    else key = EVIDENCE_KEYS.ADMIN;

    const data = localStorage.getItem(key);
    if (data) {
      try {
        const parsed = JSON.parse(data);
        const index = parsed.findIndex(e => e.id === item.id);
        if (index !== -1) parsed[index] = { ...item };
        else parsed.push(item);
        localStorage.setItem(key, JSON.stringify(parsed));
      } catch (e) { console.error('Failed to update storage:', e); }
    } else {
      localStorage.setItem(key, JSON.stringify([item]));
    }
    // Dispatch events to notify other tabs/pages
    if (key === EVIDENCE_KEYS.FORENSIC) window.dispatchEvent(new CustomEvent('forensicEvidenceUpdated'));
    else if (key === EVIDENCE_KEYS.LEGAL) window.dispatchEvent(new CustomEvent('legalEvidenceUpdated'));
    else window.dispatchEvent(new CustomEvent('adminEvidenceUpdated'));
    // Also trigger a local reload
    loadData();
  };

  const handleStatusChange = (evidenceId, newStatus) => {
    try {
      const updated = allEvidence.map(e => {
        if (e.id === evidenceId) {
          const oldStatus = e.status;
          const updatedItem = { ...e, status: newStatus, lastUpdated: new Date().toISOString() };
          try {
            addAuditLog({
              action: 'EVIDENCE_STATUS_CHANGE',
              details: `Evidence ${e.fileName} status changed from ${oldStatus} to ${newStatus}`,
              evidenceId: e.id
            });
          } catch (logError) { console.warn('Audit log failed:', logError); }
          updateStorageItem(updatedItem);
          return updatedItem;
        }
        return e;
      });
      setAllEvidence(updated);
      showToast(`Status updated to ${newStatus}`, 'success');
      setShowStatusModal(false);

      // ---- Notify admin ----
      addNotification(adminId, {
        title: 'Evidence Status Changed',
        message: `Evidence "${updated.find(e => e.id === evidenceId)?.fileName}" status changed to ${newStatus}.`,
        type: 'info',
        link: '/admin/evidence'
      });
    } catch (error) {
      console.error('Status change error:', error);
      showToast('Failed to update status', 'error');
    }
  };

  const handleAssignExpert = (evidenceId, expertId) => {
    try {
      const expert = forensicExperts.find(e => e.id === expertId);
      const updated = allEvidence.map(e => {
        if (e.id === evidenceId) {
          const oldExpert = e.assignedExpertName || 'Unassigned';
          const updatedItem = {
            ...e,
            assignedExpertId: expertId,
            assignedExpertName: expert?.full_name || expert?.name || 'Unknown',
            lastUpdated: new Date().toISOString()
          };
          addAuditLog({
            action: 'EVIDENCE_ASSIGNED',
            details: `Evidence ${e.fileName} assigned to ${updatedItem.assignedExpertName} (was ${oldExpert})`,
            evidenceId: e.id
          });
          updateStorageItem(updatedItem);
          return updatedItem;
        }
        return e;
      });
      setAllEvidence(updated);
      showToast('Expert assigned successfully', 'success');
      setShowAssignModal(false);

      // ---- Notify admin ----
      addNotification(adminId, {
        title: 'Expert Assigned to Evidence',
        message: `Evidence "${updated.find(e => e.id === evidenceId)?.fileName}" assigned to ${expert?.full_name || 'Unknown'}.`,
        type: 'success',
        link: '/admin/evidence'
      });

      // ---- Notify the expert ----
      if (expert?.id) {
        addNotification(expert.id, {
          title: 'New Evidence Assignment',
          message: `You have been assigned to evidence "${updated.find(e => e.id === evidenceId)?.fileName}".`,
          type: 'info',
          link: '/forensic/examination'
        });
      }
    } catch (error) {
      console.error('Assign error:', error);
      showToast('Failed to assign expert', 'error');
    }
  };

  const handleArchive = (evidenceId) => {
    if (!window.confirm('Archive this evidence?')) return;
    handleStatusChange(evidenceId, 'Archived');

    // Additional notification for archive
    const evidence = allEvidence.find(e => e.id === evidenceId);
    addNotification(adminId, {
      title: 'Evidence Archived',
      message: `Evidence "${evidence?.fileName}" has been archived.`,
      type: 'warning',
      link: '/admin/evidence'
    });
  };

  const handleRestore = (evidenceId) => {
    if (!window.confirm('Restore this evidence from archive?')) return;
    const updated = allEvidence.map(e => {
      if (e.id === evidenceId) {
        const updatedItem = { ...e, status: 'Collected', lastUpdated: new Date().toISOString() };
        addAuditLog({
          action: 'EVIDENCE_RESTORED',
          details: `Evidence ${e.fileName} restored from archive`,
          evidenceId: e.id
        });
        updateStorageItem(updatedItem);
        return updatedItem;
      }
      return e;
    });
    setAllEvidence(updated);
    showToast('Evidence restored', 'success');

    // ---- Notify admin ----
    const evidence = updated.find(e => e.id === evidenceId);
    addNotification(adminId, {
      title: 'Evidence Restored',
      message: `Evidence "${evidence?.fileName}" has been restored from archive.`,
      type: 'success',
      link: '/admin/evidence'
    });
  };

  const handleAddEvidence = () => {
    try {
      const newItem = {
        id: generateId(),
        ...newEvidenceForm,
        uploadDate: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        _source: 'admin',
        auditLogs: [{ action: 'CREATED', details: 'Evidence created via admin panel', timestamp: new Date().toISOString() }]
      };
      const existing = JSON.parse(localStorage.getItem(EVIDENCE_KEYS.ADMIN) || '[]');
      existing.push(newItem);
      localStorage.setItem(EVIDENCE_KEYS.ADMIN, JSON.stringify(existing));
      // Update local state
      setAllEvidence(prev => [...prev, newItem]);
      showToast('Evidence added successfully', 'success');
      setShowAddModal(false);
      setNewEvidenceForm({
        caseId: '',
        evidenceType: '',
        fileName: '',
        description: '',
        status: 'Collected',
        collectedBy: '',
        collectionDate: new Date().toISOString().slice(0, 10),
      });
      // Dispatch event to notify other tabs
      window.dispatchEvent(new CustomEvent('adminEvidenceUpdated'));
      // Force reload
      loadData();

      // ---- Notify admin ----
      addNotification(adminId, {
        title: 'New Evidence Added',
        message: `Evidence "${newItem.fileName}" has been added to the system.`,
        type: 'success',
        link: '/admin/evidence'
      });
    } catch (error) {
      console.error('Add evidence error:', error);
      showToast('Failed to add evidence', 'error');
    }
  };

  const generateReport = (evidenceItem) => {
    const caseDetails = getCaseDetails(evidenceItem.caseId);
    const report = `
      EVIDENCE REPORT
      ===============
      Evidence ID: ${evidenceItem.id}
      Case ID: ${evidenceItem.caseId}
      Case Details: ${caseDetails ? `Patient: ${caseDetails.patientName}, Accident: ${caseDetails.accidentType}` : 'N/A'}
      File Name: ${evidenceItem.fileName}
      Type: ${evidenceItem.evidenceType || evidenceItem.type || 'N/A'}
      Status: ${evidenceItem.status}
      Collected By: ${evidenceItem.collectedBy || 'N/A'}
      Assigned Expert: ${evidenceItem.assignedExpertName || 'Unassigned'}
      Uploaded: ${formatDate(evidenceItem.uploadDate)}
      Last Updated: ${formatDate(evidenceItem.lastUpdated)}
      Description: ${evidenceItem.description || 'N/A'}
      Source: ${evidenceItem._source || 'Unknown'}
    `;
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evidence_report_${evidenceItem.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ---- Render ----
  if (loading && allEvidence.length === 0 && cases.length === 0) {
    return (
      <div className="p-6 animate-pulse">
        <div className="h-10 bg-gray-200 rounded w-1/4 mb-4"></div>
        <div className="h-64 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <div className="bg-blue-50 min-h-screen p-6 space-y-6">
      {/* Toast */}
      {toast.visible && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2 rounded-lg shadow-lg text-white ${
          toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'
        }`}>
          <CheckCircle className="h-5 w-5" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Administration</p>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Database className="h-6 w-6 text-blue-500" />
            Evidence Supervision
          </h1>
          <p className="text-sm text-gray-500 mt-1">Unified view of all forensic, legal, and admin evidence</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
          >
            <UserPlus className="h-4 w-4" /> Add Evidence
          </button>
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
        <Card className="border-0 shadow-sm bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Total Evidence</p><p className="text-2xl font-bold text-gray-800">{stats.total}</p></div>
            <Database className="h-6 w-6 text-blue-500" />
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-white">
          <CardContent className="p-4"><p className="text-xs text-gray-500">Admin</p><p className="text-2xl font-bold text-gray-800">{stats.bySource?.admin || 0}</p></CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-white">
          <CardContent className="p-4"><p className="text-xs text-gray-500">Forensic</p><p className="text-2xl font-bold text-gray-800">{stats.bySource?.forensic || 0}</p></CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-white">
          <CardContent className="p-4"><p className="text-xs text-gray-500">Legal/Police</p><p className="text-2xl font-bold text-gray-800">{stats.bySource?.legal || 0}</p></CardContent>
        </Card>
        <Card className="border-0 shadow-sm bg-white">
          <CardContent className="p-4"><p className="text-xs text-gray-500">Cases</p><p className="text-2xl font-bold text-gray-800">{cases.length}</p></CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-md bg-white">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search evidence..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2 border rounded-lg bg-white">
              <option value="">All Status</option>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-4 py-2 border rounded-lg bg-white">
              <option value="">All Types</option>
              {['image','video','audio','document','DNA Sample','Fingerprint','Blood Sample','Other'].map(t =>
                <option key={t} value={t}>{t}</option>
              )}
            </select>
            <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="px-4 py-2 border rounded-lg bg-white">
              <option value="">All Sources</option>
              <option value="admin">Admin</option>
              <option value="forensic">Forensic</option>
              <option value="legal">Legal/Police</option>
            </select>
            <button onClick={() => { setSearchTerm(''); setStatusFilter(''); setTypeFilter(''); setSourceFilter(''); }} className="text-sm text-blue-600 hover:underline">
              Clear Filters
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Evidence Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Case</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">File Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Assigned Expert</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Source</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {filteredEvidence.map((item) => {
                const caseDetails = getCaseDetails(item.caseId);
                return (
                  <tr key={item.id} className="hover:bg-gray-50 transition group">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">{item.id}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {caseDetails ? (
                        <div className="flex items-center gap-1 group relative">
                          <span className="text-sm text-indigo-600 cursor-pointer hover:underline" onClick={() => { setSelectedEvidence(item); setShowDetailModal(true); }}>
                            {item.caseId || 'N/A'}
                          </span>
                          <Link className="h-3 w-3 text-gray-400 cursor-help" onClick={() => { setSelectedEvidence(item); setShowDetailModal(true); }} />
                          <div className="hidden group-hover:block absolute z-10 bg-gray-800 text-white text-xs rounded p-1 w-48 bottom-full left-0 mb-1">
                            {caseDetails.patientName} - {caseDetails.accidentType}
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">{item.caseId || 'N/A'}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">{item.fileName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.evidenceType || item.type}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(item.status)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{item.assignedExpertName || 'Unassigned'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs">
                      <span className={`px-2 py-1 rounded-full ${
                        item._source === 'forensic' ? 'bg-purple-100 text-purple-700' :
                        item._source === 'legal' ? 'bg-amber-100 text-amber-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {item._source || 'unknown'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex gap-2">
                        <button onClick={() => { setSelectedEvidence(item); setShowDetailModal(true); }} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="View Details">
                          <Eye className="h-4 w-4" />
                        </button>
                        {item.status !== 'Archived' && (
                          <>
                            <button onClick={() => { setSelectedEvidence(item); setShowStatusModal(true); setStatusForm({ status: item.status }); }} className="p-1 text-amber-600 hover:bg-amber-50 rounded" title="Change Status">
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button onClick={() => { setSelectedEvidence(item); setShowAssignModal(true); setAssignForm({ expertId: item.assignedExpertId || '' }); }} className="p-1 text-purple-600 hover:bg-purple-50 rounded" title="Assign Expert">
                              <UserPlus className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleArchive(item.id)} className="p-1 text-red-600 hover:bg-red-50 rounded" title="Archive">
                              <Archive className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {item.status === 'Archived' && (
                          <button onClick={() => handleRestore(item.id)} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded" title="Restore">
                            <RotateCcw className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredEvidence.length === 0 && (
          <div className="text-center py-12">
            <AlertCircle className="h-10 w-10 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500">No evidence found</p>
          </div>
        )}
      </motion.div>

      {/* ---------- MODALS ---------- */}

      {/* Detail Modal */}
      {showDetailModal && selectedEvidence && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <Database className="h-6 w-6 text-blue-500" />
                Evidence Details
              </h2>
              <button onClick={() => setShowDetailModal(false)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div><label className="text-sm text-gray-500">Evidence ID</label><p className="font-mono">{selectedEvidence.id}</p></div>
              <div><label className="text-sm text-gray-500">Case ID</label><p>{selectedEvidence.caseId || 'N/A'} {getCaseDetails(selectedEvidence.caseId) && <span className="text-xs text-indigo-600">({getCaseDetails(selectedEvidence.caseId).patientName})</span>}</p></div>
              <div><label className="text-sm text-gray-500">File Name</label><p className="font-medium">{selectedEvidence.fileName}</p></div>
              <div><label className="text-sm text-gray-500">Type</label><p>{selectedEvidence.evidenceType || selectedEvidence.type}</p></div>
              <div><label className="text-sm text-gray-500">Status</label><p>{getStatusBadge(selectedEvidence.status)}</p></div>
              <div><label className="text-sm text-gray-500">Assigned Expert</label><p>{selectedEvidence.assignedExpertName || 'Unassigned'}</p></div>
              <div><label className="text-sm text-gray-500">Source</label><p>{selectedEvidence._source || 'Unknown'}</p></div>
              <div><label className="text-sm text-gray-500">Last Updated</label><p>{formatDate(selectedEvidence.lastUpdated)}</p></div>
              <div className="col-span-2"><label className="text-sm text-gray-500">Description</label><p className="mt-1">{selectedEvidence.description || 'N/A'}</p></div>
              {selectedEvidence.collectedBy && <div><label className="text-sm text-gray-500">Collected By</label><p>{selectedEvidence.collectedBy}</p></div>}
              {selectedEvidence.collectionDate && <div><label className="text-sm text-gray-500">Collection Date</label><p>{formatDate(selectedEvidence.collectionDate)}</p></div>}
            </div>

            {/* Chain of Custody */}
            <div className="mt-6 border-t pt-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Shield className="h-5 w-5 text-blue-500" /> Chain of Custody</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2 text-sm">
                <div><span className="text-gray-500">Collected:</span> {selectedEvidence.collectedBy || 'N/A'} <span className="text-xs text-gray-400">{formatDate(selectedEvidence.collectionDate)}</span></div>
                <div><span className="text-gray-500">Transferred:</span> {selectedEvidence.transferredBy || 'N/A'} <span className="text-xs text-gray-400">{formatDate(selectedEvidence.transferDate)}</span></div>
                <div><span className="text-gray-500">Analyzed:</span> {selectedEvidence.analyzedBy || 'N/A'} <span className="text-xs text-gray-400">{formatDate(selectedEvidence.analysisDate)}</span></div>
                <div><span className="text-gray-500">Court Submission:</span> {formatDate(selectedEvidence.courtSubmissionDate)}</div>
              </div>
            </div>

            {/* Audit Logs */}
            <div className="mt-6 border-t pt-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2 cursor-pointer" onClick={() => setExpandedAudit(expandedAudit === selectedEvidence.id ? null : selectedEvidence.id)}>
                <History className="h-5 w-5 text-blue-500" /> Audit Logs
                {expandedAudit === selectedEvidence.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </h3>
              {expandedAudit === selectedEvidence.id && (
                <div className="mt-2 max-h-40 overflow-y-auto bg-gray-50 rounded-lg p-3 text-xs space-y-1">
                  {(selectedEvidence.auditLogs || []).map((log, idx) => (
                    <div key={idx} className="flex justify-between border-b border-gray-200 py-1">
                      <span className="text-gray-700">{log.action}</span>
                      <span className="text-gray-500">{log.details}</span>
                      <span className="text-gray-400">{formatDate(log.timestamp)}</span>
                    </div>
                  ))}
                  {(!selectedEvidence.auditLogs || selectedEvidence.auditLogs.length === 0) && <p className="text-gray-400">No audit logs</p>}
                </div>
              )}
            </div>

            <div className="mt-6 flex gap-3">
              <button onClick={() => generateReport(selectedEvidence)} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4" /> Generate Report
              </button>
              <button onClick={() => setShowDetailModal(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Status Change Modal */}
      {showStatusModal && selectedEvidence && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Change Status</h3>
            <div className="space-y-3">
              <select value={statusForm.status} onChange={(e) => setStatusForm({ status: e.target.value })} className="w-full p-2 border rounded-lg">
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <div className="flex gap-3">
                <button onClick={() => handleStatusChange(selectedEvidence.id, statusForm.status)} className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Update</button>
                <button onClick={() => setShowStatusModal(false)} className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign Expert Modal */}
      {showAssignModal && selectedEvidence && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Assign Forensic Expert</h3>
            <div className="space-y-3">
              <select value={assignForm.expertId} onChange={(e) => setAssignForm({ expertId: e.target.value })} className="w-full p-2 border rounded-lg">
                <option value="">Select expert</option>
                {forensicExperts.map(expert => (
                  <option key={expert.id} value={expert.id}>{expert.full_name || expert.name} ({expert.email})</option>
                ))}
              </select>
              <div className="flex gap-3">
                <button onClick={() => handleAssignExpert(selectedEvidence.id, assignForm.expertId)} className="flex-1 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700" disabled={!assignForm.expertId}>Assign</button>
                <button onClick={() => setShowAssignModal(false)} className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Evidence Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Add New Evidence</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Case ID (optional)</label>
                <input type="text" value={newEvidenceForm.caseId} onChange={(e) => setNewEvidenceForm({ ...newEvidenceForm, caseId: e.target.value })} className="w-full p-2 border rounded-lg" list="caseIds" />
                <datalist id="caseIds">
                  {cases.map(c => <option key={c.id} value={c.id}>{c.id} - {c.patientName}</option>)}
                </datalist>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">File Name</label>
                <input type="text" value={newEvidenceForm.fileName} onChange={(e) => setNewEvidenceForm({ ...newEvidenceForm, fileName: e.target.value })} className="w-full p-2 border rounded-lg" required />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Evidence Type</label>
                <select value={newEvidenceForm.evidenceType} onChange={(e) => setNewEvidenceForm({ ...newEvidenceForm, evidenceType: e.target.value })} className="w-full p-2 border rounded-lg">
                  <option value="">Select type</option>
                  {['Blood Sample','Fiber','DNA','Fingerprint','Document','Image','Video','Audio','Other'].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Status</label>
                <select value={newEvidenceForm.status} onChange={(e) => setNewEvidenceForm({ ...newEvidenceForm, status: e.target.value })} className="w-full p-2 border rounded-lg">
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Collected By</label>
                <input type="text" value={newEvidenceForm.collectedBy} onChange={(e) => setNewEvidenceForm({ ...newEvidenceForm, collectedBy: e.target.value })} className="w-full p-2 border rounded-lg" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Collection Date</label>
                <input type="date" value={newEvidenceForm.collectionDate} onChange={(e) => setNewEvidenceForm({ ...newEvidenceForm, collectionDate: e.target.value })} className="w-full p-2 border rounded-lg" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Description</label>
                <textarea value={newEvidenceForm.description} onChange={(e) => setNewEvidenceForm({ ...newEvidenceForm, description: e.target.value })} rows="3" className="w-full p-2 border rounded-lg" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={handleAddEvidence} className="flex-1 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700" disabled={!newEvidenceForm.fileName}>Add Evidence</button>
                <button onClick={() => setShowAddModal(false)} className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EvidenceManagement;