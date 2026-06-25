// frontend/src/pages/legalAuthority/TotalCases.jsx
import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  FolderKanban, Search, Filter, Eye, FileText, Calendar, User, AlertCircle, 
  Activity, Bone, Heart, Zap, AlertTriangle, Stethoscope, Clock, CheckCircle, X,
  UserPlus, Database, Check, XCircle, File, Download, RefreshCw
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

const loadCasesFromLocalStorage = () => {
  const stored = localStorage.getItem('patient_cases');
  return stored ? JSON.parse(stored) : [];
};

// ---- Load evidence from both forensic and legal sources ----
const loadAllEvidence = () => {
  const all = [];
  const forensicData = localStorage.getItem('forensic_evidence');
  if (forensicData) {
    try {
      const parsed = JSON.parse(forensicData);
      if (Array.isArray(parsed)) all.push(...parsed);
    } catch (e) {}
  }
  const legalData = localStorage.getItem('legal_evidence_repo');
  if (legalData) {
    try {
      const parsed = JSON.parse(legalData);
      if (Array.isArray(parsed)) all.push(...parsed);
    } catch (e) {}
  }
  console.log('🔍 Combined evidence from forensic & legal:', all);
  return all;
};

const injuryTypes = {
  fracture: { label: 'Bone Fracture', icon: Bone, color: 'text-orange-500' },
  head: { label: 'Head Trauma', icon: AlertTriangle, color: 'text-red-500' },
  spinal: { label: 'Spinal Injury', icon: Activity, color: 'text-purple-500' },
  internal: { label: 'Internal Bleeding', icon: Heart, color: 'text-red-600' },
  burn: { label: 'Burns', icon: Zap, color: 'text-amber-500' },
  soft: { label: 'Soft Tissue', icon: Stethoscope, color: 'text-teal-500' },
};

const getInjuryInfo = (injuryType) => {
  return injuryTypes[injuryType] || { label: injuryType || 'Unknown', icon: AlertCircle, color: 'text-gray-500' };
};

const TotalCases = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.email || 'legal';

  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCase, setSelectedCase] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [evidenceMap, setEvidenceMap] = useState(new Map());
  const [rawEvidence, setRawEvidence] = useState([]);

  // Track previously seen case IDs to detect new cases
  const previousCaseIds = useRef(new Set());
  const isFirstLoad = useRef(true);

  const loadCases = useCallback(() => {
    setLoading(true);
    try {
      const allCases = loadCasesFromLocalStorage();
      setCases(allCases);
      
      // ---- On first load, initialize the set with all existing IDs ----
      if (isFirstLoad.current) {
        const allIds = new Set(allCases.map(c => c.id));
        previousCaseIds.current = allIds;
        isFirstLoad.current = false;
        console.log('📌 Initialized previousCaseIds with all existing cases (no notifications sent).');
      } else {
        // ---- Detect new cases (only after first load) ----
        const currentIds = new Set(allCases.map(c => c.id));
        const newIds = [...currentIds].filter(id => !previousCaseIds.current.has(id));
        if (newIds.length > 0) {
          const newCases = allCases.filter(c => newIds.includes(c.id));
          newCases.forEach(c => {
            addNotification(userId, {
              title: 'New Case Registered',
              message: `Case ${c.id} for patient ${c.patientName} (${c.accidentType}) has been created.`,
              type: 'info',
              link: '/legal/total-cases'
            });
          });
          newIds.forEach(id => previousCaseIds.current.add(id));
        }
      }
    } catch (error) {
      console.error('Failed to load cases:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const loadEvidence = useCallback(() => {
    try {
      const evidenceItems = loadAllEvidence();
      setRawEvidence(evidenceItems);
      console.log('📦 Evidence items:', evidenceItems);
      const map = new Map();
      evidenceItems.forEach(item => {
        if (item.caseId) {
          if (!map.has(item.caseId)) map.set(item.caseId, []);
          map.get(item.caseId).push(item);
        }
      });
      console.log('📊 Evidence map:', map);
      setEvidenceMap(map);
    } catch (error) {
      console.error('Failed to load evidence:', error);
    }
  }, []);

  const forceRefresh = () => {
    loadEvidence();
    loadCases();
  };

  useEffect(() => {
    loadCases();
    loadEvidence();
    const handleUpdate = () => {
      console.log('🔄 Evidence updated event received');
      loadEvidence();
      loadCases();
    };
    window.addEventListener('caseDataUpdated', handleUpdate);
    window.addEventListener('forensicEvidenceUpdated', handleUpdate);
    window.addEventListener('legalEvidenceUpdated', handleUpdate);
    window.addEventListener('focus', handleUpdate);
    return () => {
      window.removeEventListener('caseDataUpdated', handleUpdate);
      window.removeEventListener('forensicEvidenceUpdated', handleUpdate);
      window.removeEventListener('legalEvidenceUpdated', handleUpdate);
      window.removeEventListener('focus', handleUpdate);
    };
  }, [loadCases, loadEvidence]);

  const filteredCases = cases.filter(c => {
    const matchesSearch = 
      c.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.patientId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.accidentType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.injuryType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.doctorName && c.doctorName.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'all' 
      ? true 
      : statusFilter === 'active' 
        ? c.status !== 'Closed' 
        : c.status === 'Closed';
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status) => {
    if (status === 'Active') return 'bg-teal-100 text-teal-700';
    if (status === 'Closed') return 'bg-gray-100 text-gray-700';
    return 'bg-amber-100 text-amber-700';
  };

  const handleViewDetails = (caseItem) => {
    setSelectedCase(caseItem);
    setShowModal(true);

    // ---- Notification: Case viewed ----
    addNotification(userId, {
      title: 'Case Viewed',
      message: `You viewed case ${caseItem.id} (${caseItem.patientName}).`,
      type: 'info',
      link: '/legal/total-cases'
    });
  };

  const handleDownload = (evidenceItem) => {
    if (!evidenceItem.dataUrl) {
      alert('File content not stored locally. Please download from the server.');
      return;
    }
    const link = document.createElement('a');
    link.href = evidenceItem.dataUrl;
    link.download = evidenceItem.fileName || 'download';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // ---- Notification: Evidence downloaded ----
    addNotification(userId, {
      title: 'Evidence Downloaded',
      message: `You downloaded "${evidenceItem.fileName}" from case ${evidenceItem.caseId}.`,
      type: 'info',
      link: '/legal/total-cases'
    });
  };

  if (loading && cases.length === 0) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with Refresh button */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <FolderKanban className="h-6 w-6 text-indigo-500" />
              Total Cases
            </h1>
            <p className="text-gray-500 mt-1">Manage and track all medico‑legal cases</p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button
              onClick={forceRefresh}
              className="px-3 py-2 bg-indigo-100 text-indigo-700 rounded-lg text-sm hover:bg-indigo-200 flex items-center gap-1"
            >
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search cases..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 bg-white"
              />
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition ${statusFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
              >
                All
              </button>
              <button
                onClick={() => setStatusFilter('active')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition ${statusFilter === 'active' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
              >
                Active
              </button>
              <button
                onClick={() => setStatusFilter('closed')}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition ${statusFilter === 'closed' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
              >
                Closed
              </button>
            </div>
          </div>
        </motion.div>

        {/* Cases Table */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Case ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Accident Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Injury</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned Doctor</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Forensic Evidence</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filteredCases.map((caseItem) => {
                  const injuryInfo = getInjuryInfo(caseItem.injuryType);
                  const InjuryIcon = injuryInfo.icon;
                  const evidenceList = evidenceMap.get(caseItem.id) || [];
                  const evidenceCount = evidenceList.length;
                  const tooltipTypes = evidenceList.map(e => e.evidenceType || e.type).filter(Boolean).slice(0, 3);
                  const tooltipText = tooltipTypes.length > 0 
                    ? tooltipTypes.join(', ') + (evidenceList.length > 3 ? ` +${evidenceList.length - 3} more` : '')
                    : 'No evidence';
                  return (
                    <tr key={caseItem.id} className="hover:bg-gray-50 transition group">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">{caseItem.id}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-gray-800">{caseItem.patientName || 'Unknown'}</span>
                          <span className="text-xs text-gray-400">ID: {caseItem.patientId}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{caseItem.accidentType || 'N/A'}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <InjuryIcon className={`h-4 w-4 ${injuryInfo.color}`} />
                          <span className="text-sm text-gray-600">{injuryInfo.label}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {caseItem.doctorName ? (
                          <div className="flex items-center gap-1">
                            <UserPlus className="h-3 w-3 text-green-600" />
                            <span className="text-sm text-gray-700">{caseItem.doctorName}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 italic">Not assigned</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {evidenceCount > 0 ? (
                          <div className="group relative inline-block">
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full cursor-help">
                              <File className="h-3 w-3" />
                              {evidenceCount} file{evidenceCount > 1 ? 's' : ''}
                            </span>
                            <div className="absolute z-10 invisible group-hover:visible bg-gray-800 text-white text-xs rounded py-1 px-2 w-48 bottom-full left-1/2 transform -translate-x-1/2 mb-1 whitespace-normal break-words">
                              {tooltipText}
                              <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-800"></div>
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-500 text-xs rounded-full">
                            <XCircle className="h-3 w-3" /> No
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadge(caseItem.status)}`}>
                          {caseItem.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {new Date(caseItem.date || caseItem.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button 
                          onClick={() => handleViewDetails(caseItem)}
                          className="text-indigo-600 hover:text-indigo-800"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredCases.length === 0 && (
            <div className="text-center py-12">
              <AlertCircle className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500">No cases found</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Case Details Modal */}
      {showModal && selectedCase && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <FolderKanban className="h-6 w-6 text-indigo-500" />
                Case Details
              </h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="text-sm text-gray-500">Case ID</label><p className="font-mono">{selectedCase.id}</p></div>
                <div><label className="text-sm text-gray-500">Status</label><p><span className={`px-2 py-1 text-xs rounded-full ${getStatusBadge(selectedCase.status)}`}>{selectedCase.status}</span></p></div>
                <div><label className="text-sm text-gray-500">Patient Name</label><p className="font-medium">{selectedCase.patientName}</p></div>
                <div><label className="text-sm text-gray-500">Patient ID</label><p>{selectedCase.patientId}</p></div>
                <div><label className="text-sm text-gray-500">Accident Type</label><p>{selectedCase.accidentType}</p></div>
                <div><label className="text-sm text-gray-500">Injury Type</label><p>{getInjuryInfo(selectedCase.injuryType).label}</p></div>
                <div><label className="text-sm text-gray-500">Date of Incident</label><p>{new Date(selectedCase.date).toLocaleDateString()}</p></div>
                <div><label className="text-sm text-gray-500">Assigned Doctor</label>
                  <p className="flex items-center gap-1">
                    {selectedCase.doctorName ? (
                      <>
                        <UserPlus className="h-4 w-4 text-green-600" />
                        <span className="font-medium">{selectedCase.doctorName}</span>
                        {selectedCase.doctorId && <span className="text-xs text-gray-400">(ID: {selectedCase.doctorId})</span>}
                      </>
                    ) : (
                      <span className="text-gray-400 italic">Not assigned yet</span>
                    )}
                  </p>
                </div>
              </div>
              <div><label className="text-sm text-gray-500">Injury Description</label><p className="mt-1 text-gray-700">{selectedCase.injuryDescription || 'N/A'}</p></div>
              <div><label className="text-sm text-gray-500">Case Description</label><p className="mt-1 text-gray-700">{selectedCase.description || 'N/A'}</p></div>

              <div className="border-t border-gray-200 pt-4 mt-2">
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-3">
                  <Database className="h-5 w-5 text-indigo-500" />
                  Forensic Evidence
                </h3>
                {evidenceMap.has(selectedCase.id) && evidenceMap.get(selectedCase.id).length > 0 ? (
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                    {evidenceMap.get(selectedCase.id).map((item, idx) => (
                      <div key={idx} className="bg-gray-50 rounded-lg p-3 border border-gray-200 flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                            <span className="font-medium text-indigo-700">{item.evidenceType || item.type || 'Unspecified'}</span>
                            <span className="text-gray-600">{item.fileName}</span>
                            <span className="text-gray-500 text-xs">
                              {item.collectionDate ? new Date(item.collectionDate).toLocaleDateString() : 'No date'}
                            </span>
                            {item.collectedBy && <span className="text-gray-500 text-xs">Collected by: {item.collectedBy}</span>}
                          </div>
                          {item.remarks && <p className="text-xs text-gray-500 mt-1">{item.remarks}</p>}
                          {!item.dataUrl && (
                            <p className="text-xs text-amber-600 mt-1">⚠️ File content not stored locally</p>
                          )}
                        </div>
                        <button
                          onClick={() => handleDownload(item)}
                          className={`ml-2 p-1.5 rounded-lg transition ${
                            item.dataUrl
                              ? 'text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50'
                              : 'text-gray-400 cursor-not-allowed'
                          }`}
                          title={item.dataUrl ? 'Download file' : 'File not available'}
                          disabled={!item.dataUrl}
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 italic">No forensic evidence uploaded for this case.</p>
                )}
              </div>

              <div><label className="text-sm text-gray-500">Created At</label><p>{new Date(selectedCase.createdAt).toLocaleString()}</p></div>
              <div><label className="text-sm text-gray-500">Last Updated</label><p>{new Date(selectedCase.lastUpdate).toLocaleString()}</p></div>
            </div>
            <div className="mt-6 flex justify-end">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TotalCases;