// frontend/src/pages/court/JudgmentRecords.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Gavel, Search, Download, Eye, Calendar, User, Award, Sparkles, 
  Loader2, Shield, XCircle, PlusCircle, Trash2, SortAsc, SortDesc,
  CheckCircle, Users, FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

// ---------- Storage keys ----------
const STORAGE_JUDGMENTS_KEY = 'court_judgments_repo';
const STORAGE_CASES_KEY = 'court_cases_repo';
const STORAGE_PATIENT_CASES_KEY = 'patient_cases';

// Helpers
const getStoredJudgments = () => {
  const data = localStorage.getItem(STORAGE_JUDGMENTS_KEY);
  return data ? JSON.parse(data) : [];
};

const saveJudgments = (judgments) => {
  localStorage.setItem(STORAGE_JUDGMENTS_KEY, JSON.stringify(judgments));
  window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_JUDGMENTS_KEY }));
  window.dispatchEvent(new CustomEvent('courtJudgmentsUpdated'));
};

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

const formatDate = (d) => {
  if (!d) return '—';
  const date = new Date(d);
  if (isNaN(date.getTime())) return d;
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

// ---------- Main Component ----------
const JudgmentRecords = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.email || 'court';
  const navigate = useNavigate();

  const [judgments, setJudgments] = useState([]);
  const [filteredJudgments, setFilteredJudgments] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedForAi, setSelectedForAi] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedJudgment, setSelectedJudgment] = useState(null);
  const [casesList, setCasesList] = useState([]);
  const [sortField, setSortField] = useState('date');
  const [sortDirection, setSortDirection] = useState('desc');
  const [pdfGenerating, setPdfGenerating] = useState(false);

  // New judgment form
  const [newJudgment, setNewJudgment] = useState({
    caseId: '',
    title: '',
    date: new Date().toISOString().slice(0,10),
    judge: '',
    verdict: '',
    summary: '',
    citation: '',
    petitionerName: '',
  });

  // Load data
  const loadData = () => {
    setLoading(true);
    const cases = loadCasesFromStorage();
    setCasesList(cases);
    const storedJudgments = getStoredJudgments();
    setJudgments(storedJudgments);
    setFilteredJudgments(storedJudgments);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    const handleStorage = (e) => {
      if (e.key === STORAGE_JUDGMENTS_KEY || e.key === STORAGE_CASES_KEY || e.key === STORAGE_PATIENT_CASES_KEY) {
        loadData();
      }
    };
    const handleCustomEvent = () => loadData();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('courtJudgmentsUpdated', handleCustomEvent);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('courtJudgmentsUpdated', handleCustomEvent);
    };
  }, []);

  // Search & sort
  useEffect(() => {
    let filtered = [...judgments];
    if (search.trim()) {
      const term = search.toLowerCase();
      filtered = filtered.filter(j =>
        j.caseId?.toLowerCase().includes(term) ||
        j.title?.toLowerCase().includes(term) ||
        j.verdict?.toLowerCase().includes(term) ||
        (j.petitionerName && j.petitionerName.toLowerCase().includes(term))
      );
    }
    filtered.sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      if (sortField === 'date') {
        valA = new Date(valA);
        valB = new Date(valB);
      } else {
        valA = String(valA).toLowerCase();
        valB = String(valB).toLowerCase();
      }
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    setFilteredJudgments(filtered);
  }, [search, judgments, sortField, sortDirection]);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Add judgment
  const handleAddJudgment = () => {
    if (!newJudgment.caseId || !newJudgment.verdict || !newJudgment.summary) {
      alert('Please select a case, enter verdict, and summary.');
      return;
    }
    const selectedCase = casesList.find(c => c.id === newJudgment.caseId);
    const judgment = {
      id: `JUD-${Date.now()}`,
      caseId: newJudgment.caseId,
      title: newJudgment.title || selectedCase?.title || `Judgment for ${newJudgment.caseId}`,
      date: newJudgment.date || new Date().toISOString().slice(0,10),
      judge: newJudgment.judge || selectedCase?.judge || 'TBA',
      verdict: newJudgment.verdict,
      summary: newJudgment.summary,
      citation: newJudgment.citation || '',
      petitionerName: selectedCase?.petitioner || selectedCase?.patientName || 'Unknown',
    };
    const updated = [...judgments, judgment];
    saveJudgments(updated);
    setJudgments(updated);
    setShowAddModal(false);
    setNewJudgment({
      caseId: '',
      title: '',
      date: new Date().toISOString().slice(0,10),
      judge: '',
      verdict: '',
      summary: '',
      citation: '',
      petitionerName: '',
    });

    // ---- Notification: judgment added ----
    addNotification(userId, {
      title: 'Judgment Added',
      message: `Judgment for case ${judgment.caseId} (${judgment.verdict}) has been recorded.`,
      type: 'success',
      link: '/court/judgments'
    });
  };

  // Delete
  const handleDeleteJudgment = (id) => {
    if (window.confirm('Delete this judgment permanently?')) {
      const deleted = judgments.find(j => j.id === id);
      const updated = judgments.filter(j => j.id !== id);
      saveJudgments(updated);
      setJudgments(updated);

      // ---- Notification: judgment deleted ----
      if (deleted) {
        addNotification(userId, {
          title: 'Judgment Deleted',
          message: `Judgment for case ${deleted.caseId} (${deleted.verdict}) has been deleted.`,
          type: 'warning',
          link: '/court/judgments'
        });
      }
    }
  };

  // ----- View Modal -----
  const openViewModal = (judgment) => {
    setSelectedJudgment(judgment);
    setShowViewModal(true);
  };

  const closeViewModal = () => {
    setSelectedJudgment(null);
    setShowViewModal(false);
  };

  // ----- Download PDF using jsPDF (dynamic import from CDN) -----
  const handleDownloadPDF = async (judgment) => {
    if (!judgment) return;
    setPdfGenerating(true);
    try {
      // Dynamically load jsPDF and autoTable from CDN
      const { jsPDF } = await import('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      if (!window.jspdf) {
        await import('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      }
      if (!window.jspdf?.autoTable) {
        await import('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js');
      }
      const { jsPDF: JsPDF } = window.jspdf;
      const doc = new JsPDF('p', 'pt', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();

      // Header
      doc.setFontSize(18);
      doc.setTextColor('#e61c95');
      doc.text('JUDGMENT RECORD', pageWidth / 2, 40, { align: 'center' });
      doc.setDrawColor('#e61c95');
      doc.setLineWidth(2);
      doc.line(40, 50, pageWidth - 40, 50);

      // Content
      doc.setFontSize(12);
      doc.setTextColor(50);
      let y = 70;
      const lineHeight = 22;
      const leftMargin = 40;
      const maxWidth = pageWidth - 80;

      const addField = (label, value) => {
        doc.setFont('helvetica', 'bold');
        doc.text(label + ':', leftMargin, y);
        doc.setFont('helvetica', 'normal');
        const textLines = doc.splitTextToSize(value || 'N/A', maxWidth - 70);
        doc.text(textLines, leftMargin + 100, y);
        y += (textLines.length * lineHeight);
      };

      addField('Case ID', judgment.caseId);
      addField('Petitioner', judgment.petitionerName || 'N/A');
      addField('Title', judgment.title);
      addField('Judge', judgment.judge);
      addField('Date', formatDate(judgment.date));
      addField('Verdict', judgment.verdict);
      addField('Citation', judgment.citation || '—');
      
      // Summary (multi-line)
      doc.setFont('helvetica', 'bold');
      doc.text('Summary:', leftMargin, y);
      doc.setFont('helvetica', 'normal');
      const summaryLines = doc.splitTextToSize(judgment.summary || 'No summary provided', maxWidth - 70);
      doc.text(summaryLines, leftMargin + 100, y);
      y += (summaryLines.length * lineHeight) + 10;

      // Footer
      doc.setFontSize(10);
      doc.setTextColor(150);
      doc.text(`Generated on ${new Date().toLocaleString()}`, leftMargin, y + 20);

      // Save PDF
      doc.save(`Judgment_${judgment.caseId}.pdf`);

      // ---- Notification: PDF downloaded ----
      addNotification(userId, {
        title: 'Judgment PDF Downloaded',
        message: `PDF for case ${judgment.caseId} downloaded successfully.`,
        type: 'info',
        link: '/court/judgments'
      });
    } catch (error) {
      console.error('PDF generation error:', error);
      alert('Failed to generate PDF. Please try again or use the print option.');
    } finally {
      setPdfGenerating(false);
    }
  };

  // AI Analysis
  const handleAIAnalysis = (judgment) => {
    setSelectedForAi(judgment.id);
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      const confidence = Math.floor(Math.random() * 30) + 70;
      const mockAnalysis = {
        judgmentId: judgment.id,
        caseId: judgment.caseId,
        summary: `AI analysis: This judgment (${judgment.verdict}) sets a precedent with a compliance score of ${confidence}%.`,
        riskFactors: [
          'Reasoning aligns with existing case law',
          'No dissenting opinions recorded',
          'Key evidence properly evaluated'
        ],
        recommendations: [
          'Ensure timely publication in official reporter',
          'Notify all parties of final decree',
          'Update legal databases with citation'
        ],
        confidenceScore: confidence
      };
      setAiResult(mockAnalysis);
      setAiLoading(false);

      // ---- Notification: AI analysis complete ----
      addNotification(userId, {
        title: 'AI Analysis Complete',
        message: `AI analysis for judgment ${judgment.caseId} completed. Confidence: ${confidence}%.`,
        type: 'success',
        link: '/court/judgments'
      });
    }, 1800);
  };

  const closeAiModal = () => {
    setAiResult(null);
    setSelectedForAi(null);
  };

  if (loading) return <div className="p-6 animate-pulse" style={{ backgroundColor: '#f4eaff' }}>Loading judgments...</div>;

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
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl" />
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Gavel className="h-8 w-8" style={{ color: pinkAccent }} />
                Judgment Records
              </h1>
              <p className="text-gray-600 mt-1">Final judgments and landmark decisions</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-4 py-2 bg-white/60 rounded-full border" style={{ borderColor: `${pinkAccent}30` }}>
                <Award className="h-4 w-4" style={{ color: pinkAccent }} />
                <span className="text-sm font-medium" style={{ color: '#b0156e' }}>{filteredJudgments.length} records</span>
              </div>
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-pink-600 text-white rounded-xl hover:bg-pink-700 transition shadow-sm"
              >
                <PlusCircle className="h-4 w-4" /> Add Judgment
              </button>
            </div>
          </div>
        </motion.div>

        {/* Search & Sort */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by case ID, title, verdict, petitioner..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 bg-white/80 backdrop-blur-sm"
              style={{ '--tw-ring-color': pinkAccent }}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => toggleSort('petitionerName')}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition flex items-center gap-1 ${sortField === 'petitionerName' ? 'bg-pink-100 text-pink-800' : 'bg-white/80 text-gray-600'}`}
            >
              <Users className="h-4 w-4" /> Petitioner
              {sortField === 'petitionerName' && (sortDirection === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />)}
            </button>
            <button
              onClick={() => toggleSort('date')}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition flex items-center gap-1 ${sortField === 'date' ? 'bg-pink-100 text-pink-800' : 'bg-white/80 text-gray-600'}`}
            >
              <Calendar className="h-4 w-4" /> Date
              {sortField === 'date' && (sortDirection === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />)}
            </button>
            <button
              onClick={() => toggleSort('verdict')}
              className={`px-3 py-2 rounded-xl text-sm font-medium transition flex items-center gap-1 ${sortField === 'verdict' ? 'bg-pink-100 text-pink-800' : 'bg-white/80 text-gray-600'}`}
            >
              <CheckCircle className="h-4 w-4" /> Verdict
              {sortField === 'verdict' && (sortDirection === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />)}
            </button>
          </div>
        </div>

        {/* Cards */}
        {filteredJudgments.length === 0 ? (
          <div className="text-center py-16 bg-white/80 backdrop-blur-sm rounded-2xl">
            <Gavel className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No judgment records found.</p>
            <p className="text-sm text-gray-400 mt-1">Click "Add Judgment" to record a new decision.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredJudgments.map((j, idx) => (
              <motion.div
                key={j.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ y: -4 }}
                className="group bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 hover:shadow-xl transition-all overflow-hidden"
              >
                <div className="border-l-4 p-5" style={{ borderLeftColor: pinkAccent }}>
                  <div className="flex justify-between items-start">
                    <div className="space-y-1 flex-1">
                      <p className="text-sm font-medium" style={{ color: pinkAccent }}>{j.caseId}</p>
                      <h3 className="font-bold text-gray-800 text-lg leading-tight">{j.title}</h3>
                      <div className="flex flex-wrap gap-x-4 text-sm text-gray-600">
                        <span><span className="font-medium">Judge:</span> {j.judge}</span>
                        <span><span className="font-medium">Date:</span> {formatDate(j.date)}</span>
                        {j.petitionerName && <span><span className="font-medium">Petitioner:</span> {j.petitionerName}</span>}
                      </div>
                    </div>
                    <Award className="h-8 w-8 flex-shrink-0" style={{ color: pinkAccent }} />
                  </div>
                  <div className="mt-3">
                    <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                      j.verdict?.toLowerCase() === 'acquitted' ? 'bg-emerald-100 text-emerald-800' :
                      j.verdict?.toLowerCase() === 'guilty' ? 'bg-red-100 text-red-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>{j.verdict}</span>
                    <p className="mt-2 text-gray-600 text-sm line-clamp-2">{j.summary}</p>
                    {j.citation && <p className="text-xs text-gray-400 mt-1">Citation: {j.citation}</p>}
                  </div>
                  <div className="mt-4 flex gap-2 flex-wrap">
                    <button onClick={() => openViewModal(j)} className="flex-1 py-2 rounded-xl transition flex items-center justify-center gap-2 text-sm font-semibold" style={{ border: `1px solid ${pinkAccent}`, color: pinkAccent }}>
                      <Eye className="h-4 w-4" /> View
                    </button>
                    <button onClick={() => handleDownloadPDF(j)} disabled={pdfGenerating} className="flex-1 py-2 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: pinkAccent }}>
                      {pdfGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                      {pdfGenerating ? 'Generating...' : 'PDF'}
                    </button>
                    <button
                      onClick={() => handleAIAnalysis(j)}
                      disabled={aiLoading && selectedForAi === j.id}
                      className="px-3 py-2 rounded-xl transition flex items-center justify-center gap-1 disabled:opacity-50"
                      style={{ backgroundColor: `${pinkAccent}20`, color: pinkAccent }}
                    >
                      {aiLoading && selectedForAi === j.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => handleDeleteJudgment(j.id)}
                      className="px-3 py-2 rounded-xl transition flex items-center justify-center gap-1 text-red-500 hover:bg-red-50"
                      title="Delete judgment"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* ====== ADD JUDGMENT MODAL ====== */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                  <Gavel className="h-6 w-6" style={{ color: pinkAccent }} />
                  Record New Judgment
                </h2>
                <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                  <XCircle className="h-6 w-6" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Case *</label>
                  <select
                    value={newJudgment.caseId}
                    onChange={(e) => {
                      const selectedCase = casesList.find(c => c.id === e.target.value);
                      setNewJudgment({
                        ...newJudgment,
                        caseId: e.target.value,
                        title: selectedCase?.title || '',
                        judge: selectedCase?.judge || '',
                        petitionerName: selectedCase?.petitioner || selectedCase?.patientName || '',
                      });
                    }}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-pink-300"
                  >
                    <option value="">-- Select a case --</option>
                    {casesList.map(c => (
                      <option key={c.id} value={c.id}>{c.id} – {c.title || c.petitioner || c.patientName}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Judgment Date</label>
                    <input
                      type="date"
                      value={newJudgment.date}
                      onChange={(e) => setNewJudgment({...newJudgment, date: e.target.value})}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Judge</label>
                    <input
                      type="text"
                      value={newJudgment.judge}
                      onChange={(e) => setNewJudgment({...newJudgment, judge: e.target.value})}
                      placeholder="Hon. Justice ..."
                      className="w-full border border-gray-300 rounded-xl px-3 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Verdict *</label>
                  <select
                    value={newJudgment.verdict}
                    onChange={(e) => setNewJudgment({...newJudgment, verdict: e.target.value})}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2"
                  >
                    <option value="">-- Select verdict --</option>
                    <option value="Acquitted">Acquitted</option>
                    <option value="Guilty">Guilty</option>
                    <option value="Decree of Divorce">Decree of Divorce</option>
                    <option value="Dismissed">Dismissed</option>
                    <option value="Settled">Settled</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Summary *</label>
                  <textarea
                    rows="3"
                    value={newJudgment.summary}
                    onChange={(e) => setNewJudgment({...newJudgment, summary: e.target.value})}
                    placeholder="Brief summary of the judgment..."
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-pink-300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Citation (optional)</label>
                  <input
                    type="text"
                    value={newJudgment.citation}
                    onChange={(e) => setNewJudgment({...newJudgment, citation: e.target.value})}
                    placeholder="e.g., 2024 SCC Online 123"
                    className="w-full border border-gray-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowAddModal(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200">Cancel</button>
                <button onClick={handleAddJudgment} className="px-4 py-2 bg-pink-600 text-white rounded-xl hover:bg-pink-700 flex items-center gap-2">
                  <Gavel className="h-4 w-4" /> Record Judgment
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====== VIEW MODAL (with PDF download) ====== */}
      <AnimatePresence>
        {showViewModal && selectedJudgment && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeViewModal}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                  <Gavel className="h-6 w-6" style={{ color: pinkAccent }} />
                  Judgment Details
                </h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleDownloadPDF(selectedJudgment)}
                    disabled={pdfGenerating}
                    className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white rounded-xl transition disabled:opacity-60"
                    style={{ backgroundColor: pinkAccent }}
                  >
                    {pdfGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    {pdfGenerating ? 'Generating...' : 'Download PDF'}
                  </button>
                  <button onClick={closeViewModal} className="text-gray-400 hover:text-gray-600">
                    <XCircle className="h-6 w-6" />
                  </button>
                </div>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-sm text-gray-500">Case ID</p><p className="font-medium">{selectedJudgment.caseId}</p></div>
                  <div><p className="text-sm text-gray-500">Petitioner</p><p className="font-medium">{selectedJudgment.petitionerName || 'N/A'}</p></div>
                  <div><p className="text-sm text-gray-500">Title</p><p className="font-medium">{selectedJudgment.title}</p></div>
                  <div><p className="text-sm text-gray-500">Judge</p><p className="font-medium">{selectedJudgment.judge}</p></div>
                  <div><p className="text-sm text-gray-500">Date</p><p className="font-medium">{formatDate(selectedJudgment.date)}</p></div>
                  <div><p className="text-sm text-gray-500">Verdict</p><p className={`font-bold ${
                    selectedJudgment.verdict?.toLowerCase() === 'acquitted' ? 'text-emerald-600' :
                    selectedJudgment.verdict?.toLowerCase() === 'guilty' ? 'text-red-600' :
                    'text-amber-600'
                  }`}>{selectedJudgment.verdict}</p></div>
                </div>
                <div><p className="text-sm text-gray-500">Summary</p><p className="text-gray-700 mt-1">{selectedJudgment.summary}</p></div>
                {selectedJudgment.citation && (
                  <div><p className="text-sm text-gray-500">Citation</p><p className="text-gray-700 mt-1">{selectedJudgment.citation}</p></div>
                )}
              </div>
              <div className="mt-6 flex justify-end">
                <button onClick={closeViewModal} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200">Close</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====== AI ANALYSIS MODAL ====== */}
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
                <div className="flex items-center gap-2"><Shield className="h-5 w-5" style={{ color: pinkAccent }} /><h2 className="text-xl font-bold">AI Judgment Analysis</h2></div>
                <button onClick={closeAiModal} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="rounded-xl p-4" style={{ backgroundColor: `${pinkAccent}10` }}>
                  <p className="text-sm font-medium">Judgment ID: {aiResult.judgmentId}</p>
                  <p className="text-sm">Case: {aiResult.caseId}</p>
                </div>
                <div><h3 className="font-semibold mb-2">Analysis Summary</h3><p className="text-gray-600 text-sm">{aiResult.summary}</p></div>
                <div><h3 className="font-semibold mb-2">Risk Factors</h3><ul className="space-y-1">{aiResult.riskFactors.map((f, idx) => (<li key={idx} className="text-sm text-gray-600">• {f}</li>))}</ul></div>
                <div><h3 className="font-semibold mb-2">Recommendations</h3><ul className="space-y-1">{aiResult.recommendations.map((r, idx) => (<li key={idx} className="text-sm text-gray-600">→ {r}</li>))}</ul></div>
                <div className="bg-gray-50 rounded-xl p-4"><div className="flex justify-between mb-2"><span className="text-sm font-medium">Confidence Score</span><span className="text-sm font-bold" style={{ color: pinkAccent }}>{aiResult.confidenceScore}%</span></div><div className="w-full bg-gray-200 rounded-full h-2"><div className="h-2 rounded-full" style={{ width: `${aiResult.confidenceScore}%`, backgroundColor: pinkAccent }}></div></div></div>
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end"><button onClick={closeAiModal} className="px-4 py-2 rounded-xl" style={{ backgroundColor: `${pinkAccent}20`, color: pinkAccent }}>Close</button></div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default JudgmentRecords;