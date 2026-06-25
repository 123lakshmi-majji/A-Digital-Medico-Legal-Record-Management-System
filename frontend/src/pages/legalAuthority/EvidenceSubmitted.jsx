// frontend/src/pages/legalAuthority/EvidenceSubmitted.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Database, File, Image, FileText, Calendar, User, Download, Eye, 
  Search, Filter, Sparkles, Loader2, X, Shield, TrendingUp,
  Film, Music, HardDrive, CheckCircle, PlusCircle, Upload, Trash2, RotateCw
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

// ---------- localStorage keys ----------
const STORAGE_EVIDENCE_KEY = 'legal_evidence_repo';
const STORAGE_CASES_KEY = 'patient_cases';

// ---------- Helpers ----------
const getAllEvidence = () => JSON.parse(localStorage.getItem(STORAGE_EVIDENCE_KEY)) || [];
const setAllEvidence = (data) => localStorage.setItem(STORAGE_EVIDENCE_KEY, JSON.stringify(data));
const getActualCases = () => {
  const cases = localStorage.getItem(STORAGE_CASES_KEY);
  return cases ? JSON.parse(cases) : [];
};

const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getFileIconByType = (mimeType, fileName) => {
  if (mimeType?.startsWith('image/')) return <Image className="h-5 w-5 text-indigo-500" />;
  if (mimeType === 'application/pdf') return <FileText className="h-5 w-5 text-rose-500" />;
  if (mimeType?.startsWith('video/')) return <Film className="h-5 w-5 text-purple-500" />;
  if (mimeType?.startsWith('audio/')) return <Music className="h-5 w-5 text-amber-500" />;
  const ext = fileName?.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return <FileText className="h-5 w-5 text-rose-500" />;
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return <Image className="h-5 w-5 text-indigo-500" />;
  if (['mp4', 'webm', 'avi', 'mov'].includes(ext)) return <Film className="h-5 w-5 text-purple-500" />;
  if (['mp3', 'wav', 'ogg'].includes(ext)) return <Music className="h-5 w-5 text-amber-500" />;
  return <File className="h-5 w-5 text-gray-500" />;
};

const getRelevanceColor = (score) => {
  if (score >= 90) return 'text-emerald-600 bg-emerald-100';
  if (score >= 70) return 'text-amber-600 bg-amber-100';
  return 'text-gray-600 bg-gray-100';
};

// ---------- Main Component ----------
const EvidenceSubmitted = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.email || 'police';

  const [evidence, setEvidence] = useState([]);
  const [filteredEvidence, setFilteredEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [caseFilter, setCaseFilter] = useState('all');
  const [uniqueCases, setUniqueCases] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [casesList, setCasesList] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);

  const [newEvidence, setNewEvidence] = useState({
    caseId: '',
    type: 'image',
    fileName: '',
    description: '',
    submittedBy: 'Police Officer',
    relevance: 75,
    date: new Date().toISOString().slice(0,10),
    size: '',
    fileData: null,
    fileMime: '',
  });

  // ---------- FORCE CLEANUP: remove orphaned evidence ----------
  const cleanEvidenceStorage = () => {
    const allEv = getAllEvidence();
    const actualCases = getActualCases();
    const validCaseIds = new Set(actualCases.map(c => c.id));

    const cleaned = allEv.filter(item => 
      item.caseId && validCaseIds.has(item.caseId)
    );

    const removed = allEv.length - cleaned.length;
    if (removed > 0) {
      console.log(`🧹 Evidence cleanup: removed ${removed} orphaned item(s).`);
      setAllEvidence(cleaned);
    } else {
      console.log('✅ No orphaned evidence found.');
    }
    return cleaned;
  };

  // ---------- Load evidence with cleanup ----------
  const loadEvidence = () => {
    setLoading(true);
    const cleaned = cleanEvidenceStorage();
    const allEv = getAllEvidence();
    const actualCases = getActualCases();

    setEvidence(allEv);
    setFilteredEvidence(allEv);
    const casesFromEvidence = [...new Set(allEv.map(item => item.caseId))];
    setUniqueCases(casesFromEvidence);
    setCasesList(actualCases);
    setLoading(false);
  };

  // ---------- Effects ----------
  useEffect(() => {
    loadEvidence();

    const handleStorage = (e) => {
      if (e.key === STORAGE_EVIDENCE_KEY || e.key === STORAGE_CASES_KEY) {
        loadEvidence();
      }
    };
    const handleCustomEvent = () => loadEvidence();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('legalEvidenceUpdated', handleCustomEvent);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('legalEvidenceUpdated', handleCustomEvent);
    };
  }, []);

  // Filter effect
  useEffect(() => {
    let filtered = evidence;
    if (searchTerm) {
      filtered = filtered.filter(item => 
        item.fileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.caseId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    if (typeFilter !== 'all') filtered = filtered.filter(item => item.type === typeFilter);
    if (caseFilter !== 'all') filtered = filtered.filter(item => item.caseId === caseFilter);
    setFilteredEvidence(filtered);
  }, [searchTerm, typeFilter, caseFilter, evidence]);

  // ---------- File handling ----------
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setSelectedFile(file);
    setNewEvidence(prev => ({
      ...prev,
      fileName: file.name,
      size: formatFileSize(file.size),
      fileMime: file.type,
    }));
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => setFilePreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
    let type = 'file';
    if (file.type.startsWith('image/')) type = 'image';
    else if (file.type === 'application/pdf') type = 'pdf';
    else if (file.type.startsWith('video/')) type = 'video';
    else if (file.type.startsWith('audio/')) type = 'audio';
    setNewEvidence(prev => ({ ...prev, type }));
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    setNewEvidence(prev => ({
      ...prev,
      fileName: '',
      size: '',
      fileMime: '',
      type: 'image',
      fileData: null,
    }));
  };

  // ---------- Submit ----------
  const handleSubmitEvidence = () => {
    if (!newEvidence.caseId || !newEvidence.fileName || !selectedFile) {
      alert('Please select a case and a file.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Data = reader.result;
      const newId = `EVD-${Math.floor(Math.random() * 10000)}`;
      const evidenceToAdd = {
        ...newEvidence,
        id: newId,
        date: new Date().toISOString().slice(0,10),
        fileData: base64Data,
      };
      const current = getAllEvidence();
      const updated = [...current, evidenceToAdd];
      setAllEvidence(updated);
      loadEvidence();
      setShowSubmitModal(false);
      setNewEvidence({
        caseId: '',
        type: 'image',
        fileName: '',
        description: '',
        submittedBy: 'Police Officer',
        relevance: 75,
        date: new Date().toISOString().slice(0,10),
        size: '',
        fileData: null,
        fileMime: '',
      });
      setSelectedFile(null);
      setFilePreview(null);

      // ---- Notify the police/legal user ----
      addNotification(userId, {
        title: 'Evidence Submitted',
        message: `You submitted evidence "${evidenceToAdd.fileName}" for case ${evidenceToAdd.caseId}.`,
        type: 'success',
        link: '/legal/evidence-submitted'
      });

      // ---- Dispatch event for other pages ----
      window.dispatchEvent(new CustomEvent('legalEvidenceUpdated'));
    };
    reader.readAsDataURL(selectedFile);
  };

  // ---------- View / Download ----------
  const handleViewFile = (evidenceItem) => {
    if (!evidenceItem.fileData) {
      alert('No file data available.');
      return;
    }
    const byteCharacters = atob(evidenceItem.fileData.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: evidenceItem.fileMime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    
    if (evidenceItem.fileMime?.startsWith('image/') || evidenceItem.fileMime === 'application/pdf') {
      window.open(url, '_blank');
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.download = evidenceItem.fileName;
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 100);

    // ---- Notification: evidence viewed ----
    addNotification(userId, {
      title: 'Evidence Viewed',
      message: `You viewed evidence "${evidenceItem.fileName}" (case ${evidenceItem.caseId}).`,
      type: 'info',
      link: '/legal/evidence-submitted'
    });
  };

  const handleDownloadFile = (evidenceItem) => {
    if (!evidenceItem.fileData) {
      alert('No file data available.');
      return;
    }
    const byteCharacters = atob(evidenceItem.fileData.split(',')[1]);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: evidenceItem.fileMime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = evidenceItem.fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);

    // ---- Notification: evidence downloaded ----
    addNotification(userId, {
      title: 'Evidence Downloaded',
      message: `You downloaded evidence "${evidenceItem.fileName}" (case ${evidenceItem.caseId}).`,
      type: 'info',
      link: '/legal/evidence-submitted'
    });
  };

  // ---------- AI Analysis ----------
  const handleAIAnalysis = async (item) => {
    setSelectedItem(item.id);
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      const mockAnalysis = {
        evidenceId: item.id,
        fileName: item.fileName,
        caseId: item.caseId,
        relevanceScore: item.relevance,
        keyFindings: [
          'High correlation with witness statements',
          'Timestamp matches incident window',
          'Metadata integrity verified'
        ],
        evidentiaryValue: item.relevance >= 90 ? 'Strong' : item.relevance >= 70 ? 'Moderate' : 'Supporting',
        recommendations: [
          'Prioritize for court submission',
          'Cross-reference with lab reports',
          'Enhance contrast for better clarity'
        ],
        confidenceScore: item.relevance,
        similarCases: ['CASE-008 (2023)', 'CASE-012 (2024)']
      };
      setAiResult(mockAnalysis);
      setAiLoading(false);

      // ---- Notification: AI analysis complete ----
      addNotification(userId, {
        title: 'AI Analysis Complete',
        message: `AI analysis for "${item.fileName}" (case ${item.caseId}) complete. Relevance: ${item.relevance}%.`,
        type: 'success',
        link: '/legal/evidence-submitted'
      });
    }, 1800);
  };

  const closeAIModal = () => {
    setAiResult(null);
    setSelectedItem(null);
  };

  // ---------- Clear all ----------
  const clearAllEvidence = () => {
    if (window.confirm('⚠️ WARNING: This will permanently delete ALL submitted evidence. Are you sure?')) {
      setAllEvidence([]);
      loadEvidence();
      // Notify user about clear action
      addNotification(userId, {
        title: 'All Evidence Cleared',
        message: 'All submitted evidence has been permanently deleted.',
        type: 'warning',
        link: '/legal/evidence-submitted'
      });
    }
  };

  if (loading) return <div className="p-6 animate-pulse"><div className="h-64 bg-gray-200 rounded"></div></div>;

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Database className="h-6 w-6 text-emerald-500" />
              Evidence Repository
            </h1>
            <p className="text-gray-500 mt-1">All submitted evidence files across medico-legal cases</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={loadEvidence}
              className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-xl hover:bg-blue-200 transition">
              <RotateCw className="h-4 w-4" /> Refresh & Clean
            </button>
            <button onClick={() => setShowSubmitModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition shadow-sm">
              <PlusCircle className="h-4 w-4" /> Submit Evidence
            </button>
            <button onClick={clearAllEvidence}
              className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-xl hover:bg-red-200 transition">
              <Trash2 className="h-4 w-4" /> Clear All
            </button>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-full border border-emerald-100">
              <Sparkles className="h-4 w-4 text-emerald-500" />
              <span className="text-sm text-emerald-700 font-medium">AI Evidence Analysis</span>
            </div>
          </div>
        </motion.div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input type="text" placeholder="Search by filename, case ID, or description..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-200 bg-white" />
            {searchTerm && <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2"><X className="h-4 w-4 text-gray-400"/></button>}
          </div>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl bg-white">
            <option value="all">All Types</option><option value="image">Images</option><option value="pdf">PDFs</option><option value="video">Videos</option><option value="audio">Audio</option>
          </select>
          <select value={caseFilter} onChange={(e) => setCaseFilter(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl bg-white">
            <option value="all">All Cases</option>
            {uniqueCases.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Evidence Grid */}
        {filteredEvidence.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-md p-12 text-center">
            <Database className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No evidence submitted yet.</p>
            <p className="text-sm text-gray-400 mt-1">Click "Submit Evidence" to upload files linked to medico-legal cases.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredEvidence.map((item) => (
              <motion.div key={item.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                whileHover={{ y: -4 }} className="bg-white rounded-2xl shadow-md border border-gray-100 hover:shadow-lg transition-all">
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-gray-50 rounded-xl">
                      {getFileIconByType(item.fileMime, item.fileName)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 truncate">{item.fileName}</p>
                      <p className="text-xs text-gray-500">Case: {item.caseId}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1"><User className="h-3 w-3" /> {item.submittedBy}</span>
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {item.date}</span>
                        <span className="flex items-center gap-1"><HardDrive className="h-3 w-3" /> {item.size}</span>
                      </div>
                      {item.description && <p className="text-xs text-gray-400 mt-1 line-clamp-1">{item.description}</p>}
                      <div className="mt-2 flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-xs rounded-full ${getRelevanceColor(item.relevance)}`}>
                          AI Score: {item.relevance}%
                        </span>
                        {item.relevance >= 90 && <TrendingUp className="h-3 w-3 text-emerald-500" />}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button 
                      onClick={() => handleViewFile(item)}
                      className="flex-1 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition flex items-center justify-center gap-1"
                    >
                      <Eye className="h-3 w-3" /> View
                    </button>
                    <button 
                      onClick={() => handleDownloadFile(item)}
                      className="flex-1 py-1.5 bg-indigo-100 text-indigo-700 rounded-lg text-sm hover:bg-indigo-200 transition flex items-center justify-center gap-1"
                    >
                      <Download className="h-3 w-3" /> Download
                    </button>
                    <button 
                      onClick={() => handleAIAnalysis(item)} 
                      disabled={aiLoading && selectedItem === item.id}
                      className="px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-lg text-sm hover:from-emerald-600 hover:to-teal-600 transition flex items-center justify-center gap-1 disabled:opacity-50"
                    >
                      {aiLoading && selectedItem === item.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                      AI
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Submit Evidence Modal */}
      <AnimatePresence>
        {showSubmitModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowSubmitModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
              <div className="p-5 border-b border-gray-100 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Submit New Evidence</h2>
                <button onClick={() => setShowSubmitModal(false)}><X className="h-5 w-5 text-gray-400" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Case *</label>
                  <select value={newEvidence.caseId} onChange={(e) => setNewEvidence({...newEvidence, caseId: e.target.value})}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2">
                    <option value="">-- Choose a case --</option>
                    {casesList.map(c => (
                      <option key={c.id} value={c.id}>{c.id} - {c.patientName} ({c.accidentType})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select File *</label>
                  <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:border-emerald-400 transition">
                    <input type="file" id="fileUpload" className="hidden" onChange={handleFileSelect}
                      accept="image/*,application/pdf,video/*,audio/*" />
                    <label htmlFor="fileUpload" className="cursor-pointer flex flex-col items-center gap-2">
                      <Upload className="h-8 w-8 text-gray-400" />
                      <span className="text-sm text-gray-500">Click to upload or drag and drop</span>
                      <span className="text-xs text-gray-400">Images, PDFs, Videos, Audio (max 50MB)</span>
                    </label>
                  </div>
                  {selectedFile && (
                    <div className="mt-3 flex items-center justify-between bg-gray-50 p-2 rounded-lg">
                      <div className="flex items-center gap-2">
                        {filePreview ? <img src={filePreview} alt="Preview" className="h-10 w-10 object-cover rounded" /> :
                          getFileIconByType(newEvidence.fileMime, newEvidence.fileName)}
                        <div><p className="text-sm font-medium truncate max-w-[150px]">{newEvidence.fileName}</p>
                        <p className="text-xs text-gray-400">{newEvidence.size}</p></div>
                      </div>
                      <button onClick={removeSelectedFile} className="text-red-500 hover:text-red-700"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
                  <textarea value={newEvidence.description} onChange={(e) => setNewEvidence({...newEvidence, description: e.target.value})}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2" rows="2" placeholder="Brief description..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Submitted By</label>
                  <input type="text" value={newEvidence.submittedBy} onChange={(e) => setNewEvidence({...newEvidence, submittedBy: e.target.value})}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Relevance Score (%)</label>
                  <input type="number" min="0" max="100" value={newEvidence.relevance} onChange={(e) => setNewEvidence({...newEvidence, relevance: parseInt(e.target.value)})}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2" />
                </div>
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end gap-3">
                <button onClick={() => setShowSubmitModal(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl">Cancel</button>
                <button onClick={handleSubmitEvidence} className="px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700">Submit Evidence</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Analysis Modal */}
      <AnimatePresence>
        {aiResult && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeAIModal}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
                <div className="flex items-center gap-2"><Shield className="h-5 w-5 text-emerald-500" /><h2 className="text-xl font-bold text-gray-800">AI Evidence Analysis</h2></div>
                <button onClick={closeAIModal}><X className="h-5 w-5 text-gray-400" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="bg-emerald-50 rounded-xl p-4">
                  <p className="text-sm text-emerald-700 font-medium">Evidence ID</p>
                  <p className="text-lg font-semibold text-gray-800">{aiResult.evidenceId}</p>
                  <p className="text-sm text-gray-600">{aiResult.fileName} • Case {aiResult.caseId}</p>
                </div>
                <div><h3 className="font-semibold text-gray-800 flex items-center gap-2"><CheckCircle className="h-4 w-4 text-emerald-500" />Evidentiary Value</h3>
                  <p className="text-sm text-gray-600">Classification: <span className="font-medium">{aiResult.evidentiaryValue}</span></p>
                  <div className="mt-2 flex items-center gap-2"><span className="text-sm text-gray-600">Relevance Score:</span><div className="flex-1 bg-gray-200 rounded-full h-2"><div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${aiResult.relevanceScore}%` }}></div></div><span className="text-sm font-bold text-emerald-600">{aiResult.relevanceScore}%</span></div>
                </div>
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

export default EvidenceSubmitted;