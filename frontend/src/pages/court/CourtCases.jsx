// frontend/src/pages/court/CourtCases.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FolderKanban, Search, Eye, Calendar, User, Scale,
  Clock, CheckCircle, AlertCircle, Gavel, FileText, Sparkles, Loader2,
  Download, Image, Film, X, Shield, TrendingUp, Database, UserRound, RefreshCw, File, Music
} from 'lucide-react';
import { caseService } from '../../services/caseService';
import { getAllPatients } from '../../services/patientService';

// ---------- Storage keys ----------
const STORAGE_EVIDENCE_KEY = 'legal_evidence_repo';
const STORAGE_CASES_KEY = 'court_cases_repo';
const STORAGE_PATIENT_CASES_KEY = 'patient_cases';
const STORAGE_HEARINGS_KEY = 'court_hearings_repo';
const STORAGE_FORENSIC_EVIDENCE_KEY = 'forensic_evidence'; // 👈 added

// ---------- Helpers ----------
const getAllEvidence = () => {
  const data = localStorage.getItem(STORAGE_EVIDENCE_KEY);
  return data ? JSON.parse(data) : [];
};

const getAllForensicEvidence = () => {
  const data = localStorage.getItem(STORAGE_FORENSIC_EVIDENCE_KEY);
  return data ? JSON.parse(data) : [];
};

const getEvidenceByCaseId = (caseId) => {
  const target = String(caseId).trim();
  // 1. Court evidence
  const courtEvidence = getAllEvidence().filter(ev => String(ev.caseId).trim() === target);
  
  // 2. Forensic evidence (from police module)
  const forensicEvidence = getAllForensicEvidence().filter(ev => String(ev.caseId).trim() === target);
  
  // 3. Map forensic to court evidence structure
  const mappedForensic = forensicEvidence.map(ev => ({
    id: ev.id || `forensic-${Date.now()}-${Math.random()}`,
    fileName: ev.fileName || 'Unnamed',
    fileData: ev.dataUrl || null,
    fileMime: ev.fileType || 'application/octet-stream',
    description: ev.evidenceType || ev.remarks || 'Forensic evidence',
    submittedBy: ev.collectedBy || 'Forensic Team',
    date: ev.collectionDate || ev.uploadedAt ? new Date(ev.uploadedAt).toLocaleDateString() : '—',
    size: ev.fileSize ? (ev.fileSize / 1024).toFixed(1) + ' KB' : '—',
    relevance: 85, // default relevance for forensic evidence
    source: 'forensic' // optional – you could use this to style differently
  }));
  
  // 4. Combine both
  return [...courtEvidence, ...mappedForensic];
};

const getAllHearings = () => {
  const data = localStorage.getItem(STORAGE_HEARINGS_KEY);
  return data ? JSON.parse(data) : [];
};

// Get the next upcoming hearing for a given case (today or future)
const getNextHearingForCase = (caseId) => {
  const hearings = getAllHearings();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const caseHearings = hearings
    .filter(h => String(h.caseId).trim() === String(caseId).trim())
    .filter(h => new Date(h.date) >= today)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  return caseHearings[0] || null;
};

// Normalise status strings for consistent filtering
const normalizeStatus = (status) => {
  if (!status) return 'Pending';
  const s = status.toLowerCase();
  if (s === 'pending') return 'Pending';
  if (s === 'under trial' || s === 'under_review' || s === 'active') return 'Under Trial';
  if (s === 'disposed' || s === 'closed') return 'Disposed';
  if (s === 'appealed') return 'Appealed';
  return 'Pending';
};

// AI‑powered case type predictor
const predictCaseType = (caseData) => {
  const text = `${caseData.injuryType || ''} ${caseData.accidentType || ''} ${caseData.treatmentDetails || ''} ${caseData.title || ''}`.toLowerCase();
  if (text.includes('fracture') || text.includes('bone') || text.includes('orthopedic')) return 'Orthopedic Injury';
  if (text.includes('head') || text.includes('brain') || text.includes('concussion')) return 'Head Trauma / Neurological';
  if (text.includes('domestic') || text.includes('assault') || text.includes('violence')) return 'Domestic Violence';
  if (text.includes('road') || text.includes('traffic') || text.includes('accident') || text.includes('crash')) return 'Road Traffic Accident';
  if (text.includes('medical') || text.includes('negligence') || text.includes('malpractice')) return 'Medical Negligence';
  if (text.includes('workplace') || text.includes('industrial')) return 'Workplace Injury';
  if (text.includes('fire') || text.includes('burn')) return 'Burn Injury';
  if (text.includes('poison') || text.includes('toxic')) return 'Toxic Exposure';
  if (caseData.type) return caseData.type;
  return 'General Medico‑Legal';
};

// Helper to create demo cases from patients (if no cases exist)
const createDemoCasesFromPatients = () => {
  const patients = getAllPatients();
  if (patients.length === 0) return [];
  const existingCases = localStorage.getItem(STORAGE_CASES_KEY);
  if (existingCases && JSON.parse(existingCases).length > 0) return JSON.parse(existingCases);
  const demoCases = patients.map((patient, index) => ({
    id: `CASE-${String(index + 1).padStart(3, '0')}`,
    title: `State vs ${patient.name}`,
    petitioner: patient.name,
    respondent: 'State / Accused',
    type: index % 2 === 0 ? 'Criminal' : 'Civil',
    status: index % 3 === 0 ? 'Pending' : (index % 3 === 1 ? 'Under Trial' : 'Disposed'),
    filingDate: new Date().toISOString().slice(0,10),
    nextHearing: null,
    judge: 'Hon. Justice Desai',
    category: index % 2 === 0 ? 'Assault' : 'Dispute',
    patientName: patient.name,
    patientId: patient.id,
    doctorName: patient.doctorName,
    treatmentDetails: patient.treatment,
    accidentType: patient.accidentType || 'Not specified',
    injuryType: patient.injuryType || 'General'
  }));
  localStorage.setItem(STORAGE_CASES_KEY, JSON.stringify(demoCases));
  return demoCases;
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const getStatusBadge = (status) => {
  const norm = normalizeStatus(status);
  switch(norm) {
    case 'Pending': return { bg: 'bg-amber-100', text: 'text-amber-700', icon: Clock };
    case 'Under Trial': return { bg: 'bg-indigo-100', text: 'text-indigo-700', icon: Scale };
    case 'Disposed': return { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: CheckCircle };
    case 'Appealed': return { bg: 'bg-pink-100', text: 'text-pink-700', icon: AlertCircle };
    default: return { bg: 'bg-gray-100', text: 'text-gray-700', icon: FileText };
  }
};

const getFileIconByType = (mimeType, fileName) => {
  if (mimeType?.startsWith('image/')) return <Image className="h-4 w-4 text-indigo-500" />;
  if (mimeType === 'application/pdf') return <FileText className="h-4 w-4 text-rose-500" />;
  if (mimeType?.startsWith('video/')) return <Film className="h-4 w-4 text-purple-500" />;
  if (mimeType?.startsWith('audio/')) return <Music className="h-4 w-4 text-amber-500" />;
  const ext = fileName?.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return <FileText className="h-4 w-4 text-rose-500" />;
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return <Image className="h-4 w-4 text-indigo-500" />;
  if (['mp4', 'webm', 'avi', 'mov'].includes(ext)) return <Film className="h-4 w-4 text-purple-500" />;
  if (['mp3', 'wav', 'ogg'].includes(ext)) return <Music className="h-4 w-4 text-amber-500" />;
  return <File className="h-4 w-4 text-gray-500" />;
};

const getRelevanceColor = (score) => {
  if (score >= 90) return 'text-emerald-600 bg-emerald-100';
  if (score >= 70) return 'text-amber-600 bg-amber-100';
  return 'text-gray-600 bg-gray-100';
};

// File handlers
const handleViewFile = (evidence) => {
  if (!evidence.fileData) { alert('No file data available.'); return; }
  try {
    const byteCharacters = atob(evidence.fileData.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: evidence.fileMime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    if (evidence.fileMime?.startsWith('image/') || evidence.fileMime === 'application/pdf') {
      window.open(url, '_blank');
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.download = evidence.fileName;
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 100);
  } catch (err) {
    console.error('View error:', err);
    alert('Could not open file.');
  }
};

const handleDownloadFile = (evidence) => {
  if (!evidence.fileData) { alert('No file data available.'); return; }
  try {
    const byteCharacters = atob(evidence.fileData.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: evidence.fileMime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = evidence.fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
  } catch (err) {
    console.error('Download error:', err);
    alert('Could not download file.');
  }
};

// ---------- Main Component ----------
const CourtCases = () => {
  const [cases, setCases] = useState([]);
  const [filteredCases, setFilteredCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedCase, setSelectedCase] = useState(null);
  const [caseEvidence, setCaseEvidence] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState(null);

  const loadCases = async () => {
    setLoading(true);
    let caseData = [];
    try {
      const response = await caseService.getAll();
      if (response.data && response.data.length > 0) caseData = response.data;
    } catch (apiError) { console.log('API failed, falling back to localStorage'); }
    if (caseData.length === 0) {
      const patientCases = localStorage.getItem(STORAGE_PATIENT_CASES_KEY);
      if (patientCases) caseData = JSON.parse(patientCases);
    }
    if (caseData.length === 0) {
      const courtCases = localStorage.getItem(STORAGE_CASES_KEY);
      if (courtCases) caseData = JSON.parse(courtCases);
    }
    if (caseData.length === 0) caseData = createDemoCasesFromPatients();

    // Add next hearing info
    const hearings = getAllHearings();
    const enrichedCases = caseData.map(c => {
      const nextHearing = getNextHearingForCase(c.id);
      return {
        ...c,
        nextHearing: nextHearing ? nextHearing.date : null,
        nextHearingTime: nextHearing ? nextHearing.time : null,
        hearingType: nextHearing ? nextHearing.type : null,
      };
    });

    setCases(enrichedCases);
    setFilteredCases(enrichedCases);
    setLoading(false);
  };

  const loadEvidenceForCase = (caseId) => {
    const evidence = getEvidenceByCaseId(caseId);
    setCaseEvidence(evidence);
  };

  const refreshEvidence = () => { if (selectedCase) loadEvidenceForCase(selectedCase.id); };

  useEffect(() => { loadCases(); }, []);

  useEffect(() => {
    const handleStorage = (e) => {
      // Reload evidence if the relevant storage keys change
      if (e.key === STORAGE_EVIDENCE_KEY || e.key === STORAGE_FORENSIC_EVIDENCE_KEY) {
        if (selectedCase) loadEvidenceForCase(selectedCase.id);
      }
      if (e.key === STORAGE_PATIENT_CASES_KEY || e.key === STORAGE_CASES_KEY || e.key === STORAGE_HEARINGS_KEY) {
        loadCases();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [selectedCase]);

  // Filter cases
  useEffect(() => {
    let filtered = [...cases];
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(c =>
        c.id.toLowerCase().includes(term) ||
        (c.petitioner && c.petitioner.toLowerCase().includes(term)) ||
        (c.patientName && c.patientName.toLowerCase().includes(term)) ||
        (c.title && c.title.toLowerCase().includes(term)) ||
        (c.respondent && c.respondent.toLowerCase().includes(term))
      );
    }
    if (statusFilter !== 'all') {
      filtered = filtered.filter(c => normalizeStatus(c.status) === statusFilter);
    }
    if (typeFilter !== 'all') {
      filtered = filtered.filter(c => predictCaseType(c) === typeFilter);
    }
    setFilteredCases(filtered);
  }, [searchTerm, statusFilter, typeFilter, cases]);

  const openCaseModal = (caseItem) => {
    setSelectedCase(caseItem);
    loadEvidenceForCase(caseItem.id);
  };
  const closeModal = () => {
    setSelectedCase(null);
    setCaseEvidence([]);
  };

  const handleAIAnalysis = (evidence) => {
    setSelectedEvidenceId(evidence.id);
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      const mockAnalysis = {
        evidenceId: evidence.id,
        fileName: evidence.fileName,
        caseId: evidence.caseId,
        relevanceScore: evidence.relevance || 85,
        keyFindings: [
          'High correlation with witness statements',
          'Timestamp matches incident window',
          'Metadata integrity verified'
        ],
        evidentiaryValue: (evidence.relevance || 85) >= 90 ? 'Strong' : (evidence.relevance || 85) >= 70 ? 'Moderate' : 'Supporting',
        recommendations: [
          'Prioritize for court submission',
          'Cross-reference with lab reports',
          'Enhance contrast for better clarity'
        ],
        confidenceScore: evidence.relevance || 85,
        similarCases: ['CASE-008 (2023)', 'CASE-012 (2024)']
      };
      setAiResult(mockAnalysis);
      setAiLoading(false);
    }, 1800);
  };
  const closeAIModal = () => {
    setAiResult(null);
    setSelectedEvidenceId(null);
  };

  if (loading) return <div className="p-6 animate-pulse bg-gray-100 rounded-2xl">Loading court cases...</div>;

  const pinkAccent = '#e61c95';
  const uniqueCaseTypes = [...new Set(cases.map(c => predictCaseType(c)))];

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#f4eaff' }}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-pink-200 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <FolderKanban className="h-6 w-6" style={{ color: pinkAccent }} />
              Court Cases – Judge Dashboard
            </h1>
            <p className="text-gray-500">Review case details, evidence, and medical records</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="px-3 py-1 bg-pink-100 text-pink-800 rounded-full text-sm">
              {filteredCases.length} case{filteredCases.length !== 1 ? 's' : ''} shown
            </div>
            <div className="text-xs text-gray-400">
              (from {cases.length} total case{cases.length !== 1 ? 's' : ''})
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by case ID, petitioner name, title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pink-300 bg-white"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-xl bg-white">
            <option value="all">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Under Trial">Under Trial</option>
            <option value="Disposed">Disposed</option>
            <option value="Appealed">Appealed</option>
          </select>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-xl bg-white">
            <option value="all">All Case Types</option>
            {uniqueCaseTypes.map(type => <option key={type} value={type}>{type}</option>)}
          </select>
        </div>

        {/* Cases Table */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Case ID</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Petitioner Name</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Case Type (AI‑Predicted)</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Next Hearing</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Presiding Judge</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredCases.map(c => {
                  const Status = getStatusBadge(c.status);
                  const predictedType = predictCaseType(c);
                  const petitionerName = c.petitioner || c.patientName || 'Unknown';
                  let nextHearingDisplay = '—';
                  if (c.nextHearing) {
                    nextHearingDisplay = formatDate(c.nextHearing);
                    if (c.nextHearingTime) {
                      nextHearingDisplay += ` at ${c.nextHearingTime}`;
                    }
                  }
                  return (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 font-medium text-gray-900">{c.id}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <UserRound className="h-4 w-4 text-gray-400" />
                          <span className="font-medium text-gray-800">{petitionerName}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-indigo-100 text-indigo-700">
                          <Sparkles className="h-3 w-3" />
                          {predictedType}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${Status.bg} ${Status.text}`}>
                          <Status.icon className="h-3 w-3" />{normalizeStatus(c.status)}
                        </span>
                      </td>
                      <td className="px-5 py-3">{nextHearingDisplay}</td>
                      <td className="px-5 py-3">{c.judge || 'TBA'}</td>
                      <td className="px-5 py-3">
                        <button onClick={() => openCaseModal(c)} className="text-pink-600 hover:text-pink-800 transition">
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredCases.length === 0 && (
              <div className="p-12 text-center">
                <FolderKanban className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No cases match your criteria.</p>
                <p className="text-sm text-gray-400 mt-1">Try adjusting search or filters.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Case Details Modal */}
      <AnimatePresence>
        {selectedCase && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeModal}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <Gavel className="h-5 w-5 text-pink-500" /> {selectedCase.id} – {selectedCase.title || selectedCase.petitioner || selectedCase.patientName}
                </h2>
                <div className="flex gap-2">
                  <button onClick={refreshEvidence} className="p-1 text-gray-500 hover:text-pink-600" title="Refresh evidence">
                    <RefreshCw className="h-5 w-5" />
                  </button>
                  <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
                </div>
              </div>
              <div className="p-5 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><p className="text-sm text-gray-500">Petitioner</p><p className="font-medium">{selectedCase.petitioner || selectedCase.patientName}</p></div>
                  <div><p className="text-sm text-gray-500">Respondent</p><p className="font-medium">{selectedCase.respondent || 'State / Accused'}</p></div>
                  <div><p className="text-sm text-gray-500">Presiding Judge</p><p className="font-medium">{selectedCase.judge || 'TBA'}</p></div>
                  <div><p className="text-sm text-gray-500">Next Hearing</p><p className="font-medium">
                    {selectedCase.nextHearing ? formatDate(selectedCase.nextHearing) : '—'}
                    {selectedCase.nextHearingTime && ` at ${selectedCase.nextHearingTime}`}
                    {selectedCase.hearingType && ` (${selectedCase.hearingType})`}
                  </p></div>
                  <div><p className="text-sm text-gray-500">AI‑Predicted Case Type</p><p className="font-medium text-indigo-600">{predictCaseType(selectedCase)}</p></div>
                  <div><p className="text-sm text-gray-500">Filing Date</p><p className="font-medium">{formatDate(selectedCase.filingDate)}</p></div>
                </div>

                {(selectedCase.patientName || selectedCase.doctorName || selectedCase.treatmentDetails) && (
                  <div className="bg-pink-50 rounded-xl p-4 border border-pink-100">
                    <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2"><UserRound className="h-4 w-4 text-pink-600" /> Medical & Patient Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {selectedCase.patientName && <div><p className="text-xs text-gray-500">Patient Name</p><p className="text-sm font-medium">{selectedCase.patientName}</p></div>}
                      {selectedCase.patientId && <div><p className="text-xs text-gray-500">Patient ID</p><p className="text-sm font-mono">{selectedCase.patientId}</p></div>}
                      {selectedCase.doctorName && <div><p className="text-xs text-gray-500">Treating Doctor</p><p className="text-sm font-medium">{selectedCase.doctorName}</p></div>}
                      {selectedCase.treatmentDetails && <div className="md:col-span-2"><p className="text-xs text-gray-500">Treatment Notes</p><p className="text-sm">{selectedCase.treatmentDetails}</p></div>}
                      {(selectedCase.accidentType || selectedCase.injuryType) && (
                        <div className="md:col-span-2"><p className="text-xs text-gray-500">Accident / Injury Info</p><p className="text-sm">{selectedCase.accidentType} • {selectedCase.injuryType}</p></div>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Database className="h-4 w-4 text-indigo-500" /> Evidence Submitted ({caseEvidence.length})</h3>
                    <span className="text-xs text-gray-400">
                      {caseEvidence.some(ev => ev.source === 'forensic') && 'Includes forensic evidence from police'}
                    </span>
                  </div>
                  {caseEvidence.length === 0 ? (
                    <div className="bg-gray-50 rounded-xl p-6 text-center text-gray-500 text-sm">No evidence has been submitted for this case yet.</div>
                  ) : (
                    <div className="space-y-3">
                      {caseEvidence.map(ev => (
                        <div key={ev.id} className={`bg-gray-50 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 ${ev.source === 'forensic' ? 'border-l-4 border-l-amber-400' : ''}`}>
                          <div className="flex items-center gap-3">
                            {getFileIconByType(ev.fileMime, ev.fileName)}
                            <div>
                              <p className="font-medium text-gray-800">{ev.fileName}</p>
                              <p className="text-xs text-gray-500">
                                {ev.description && `${ev.description} • `}
                                {ev.source === 'forensic' ? '🔍 Forensic evidence • ' : ''}
                                Submitted by: {ev.submittedBy} • {ev.date} • {ev.size}
                              </p>
                              <span className={`inline-block mt-1 px-2 py-0.5 text-xs rounded-full ${getRelevanceColor(ev.relevance)}`}>Relevance {ev.relevance}%</span>
                              {ev.source === 'forensic' && !ev.fileData && (
                                <span className="ml-2 inline-block text-xs text-amber-600">(content not stored locally)</span>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => handleViewFile(ev)} disabled={!ev.fileData} className={`p-1.5 rounded-lg ${ev.fileData ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`} title="View file"><Eye className="h-3 w-3" /></button>
                            <button onClick={() => handleDownloadFile(ev)} disabled={!ev.fileData} className={`p-1.5 rounded-lg ${ev.fileData ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`} title="Download file"><Download className="h-3 w-3" /></button>
                            <button onClick={() => handleAIAnalysis(ev)} disabled={aiLoading && selectedEvidenceId === ev.id}
                              className="px-2 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-lg text-xs flex items-center gap-1 disabled:opacity-50">
                              {aiLoading && selectedEvidenceId === ev.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} AI
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end"><button onClick={closeModal} className="px-5 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200">Close</button></div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
                <div className="flex items-center gap-2"><Shield className="h-5 w-5 text-emerald-500" /><h2 className="text-xl font-bold text-gray-800">AI Evidence Analysis</h2></div>
                <button onClick={closeAIModal}><X className="h-5 w-5 text-gray-400" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="bg-emerald-50 rounded-xl p-4"><p className="text-sm text-emerald-700 font-medium">Evidence ID</p><p className="text-lg font-semibold text-gray-800">{aiResult.evidenceId}</p><p className="text-sm text-gray-600">{aiResult.fileName} • Case {aiResult.caseId}</p></div>
                <div><h3 className="font-semibold text-gray-800 flex items-center gap-2"><CheckCircle className="h-4 w-4 text-emerald-500" />Evidentiary Value</h3><p className="text-sm text-gray-600">Classification: <span className="font-medium">{aiResult.evidentiaryValue}</span></p><div className="mt-2 flex items-center gap-2"><span className="text-sm text-gray-600">Relevance Score:</span><div className="flex-1 bg-gray-200 rounded-full h-2"><div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${aiResult.relevanceScore}%` }}></div></div><span className="text-sm font-bold text-emerald-600">{aiResult.relevanceScore}%</span></div></div>
                <div><h3 className="font-semibold text-gray-800 flex items-center gap-2"><TrendingUp className="h-4 w-4 text-amber-500" />Key Findings</h3><ul>{aiResult.keyFindings.map((f,i)=><li key={i} className="text-sm text-gray-600">✓ {f}</li>)}</ul></div>
                <div><h3 className="font-semibold text-gray-800"><FileText className="h-4 w-4 text-purple-500 inline mr-2" />Recommendations</h3><ul>{aiResult.recommendations.map((r,i)=><li key={i} className="text-sm text-gray-600">→ {r}</li>)}</ul></div>
                {aiResult.similarCases && <div><h3 className="font-semibold text-gray-800"><Database className="h-4 w-4 text-indigo-500 inline mr-2" />Similar Cases</h3><div className="flex flex-wrap gap-2">{aiResult.similarCases.map((c,i)=><span key={i} className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs rounded-full">{c}</span>)}</div></div>}
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end"><button onClick={closeAIModal} className="px-5 py-2 bg-emerald-100 text-emerald-700 rounded-xl">Close</button></div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CourtCases;