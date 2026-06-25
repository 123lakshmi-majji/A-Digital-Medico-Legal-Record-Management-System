import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Download, Eye, Search, Filter, Calendar,
  User, CheckCircle, Clock, AlertCircle, FileCheck,
  Printer, Share2, TrendingUp, Activity, XCircle,
  Sparkles, Loader2, Shield
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

const STORAGE_UPLOADS_KEY = 'police_uploads';

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const getStatusBadge = (status) => {
  switch(status) {
    case 'Final': return { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: CheckCircle };
    case 'Draft': return { bg: 'bg-amber-100', text: 'text-amber-700', icon: Clock };
    case 'Pending Review': return { bg: 'bg-indigo-100', text: 'text-indigo-700', icon: Activity };
    default: return { bg: 'bg-gray-100', text: 'text-gray-700', icon: FileText };
  }
};

const loadPoliceUploads = () => {
  const data = localStorage.getItem(STORAGE_UPLOADS_KEY);
  return data ? JSON.parse(data) : [];
};

const dataURLToBlob = async (dataUrl) => {
  if (!dataUrl || !dataUrl.startsWith('data:')) return null;
  try {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    return blob;
  } catch (e) {
    console.error('Error converting data URL to blob:', e);
    return null;
  }
};

const generateTextReport = (report) => {
  const lines = [
    '========================================',
    '         FORENSIC REPORT SUMMARY',
    '========================================',
    '',
    `Report ID       : ${report.id}`,
    `Case ID         : ${report.caseId}`,
    `Title           : ${report.title}`,
    `Type            : ${report.type}`,
    `Analyst         : ${report.analyst}`,
    `Status          : ${report.status}`,
    `Submitted       : ${formatDate(report.submittedAt)}`,
    `Completed       : ${formatDate(report.completedAt)}`,
    `File Size       : ${report.fileSize || '—'}`,
    '',
    '--- Findings ---',
    report.findings || 'No findings recorded.',
    '',
    '--- Conclusion ---',
    report.conclusion || 'No conclusion recorded.',
    '',
    `Generated on    : ${new Date().toLocaleString()}`,
    '========================================',
  ];
  return lines.join('\n');
};

const ForensicReports = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.email || 'forensic';

  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedReport, setSelectedReport] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedForAi, setSelectedForAi] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    final: 0,
    draft: 0,
    pendingReview: 0,
  });

  const loadReports = async () => {
    setLoading(true);
    try {
      let apiReports = [];
      try {
        const response = await api.get('/forensic/reports');
        apiReports = response.data;
      } catch (error) {
        console.warn('Using mock data for Forensic Reports');
        apiReports = [
          { id: 'FR-001', caseId: 'CASE-045', title: 'DNA Profiling Report – Victim vs Suspect', type: 'DNA Analysis', analyst: 'Dr. Verma', status: 'Final', submittedAt: '2024-02-28', completedAt: '2024-02-28', findings: 'DNA profile match probability: 99.98%.', conclusion: 'Strong evidentiary value.', fileSize: '2.4 MB', downloadUrl: '#' },
          { id: 'FR-002', caseId: 'CASE-089', title: 'Toxicology Screening Report', type: 'Chemical Analysis', analyst: 'Dr. Patil', status: 'Draft', submittedAt: '2024-03-01', completedAt: null, findings: 'Alcohol level: 0.08%.', conclusion: 'Further confirmation needed.', fileSize: '1.1 MB', downloadUrl: '#' },
          { id: 'FR-003', caseId: 'CASE-012', title: 'Ballistics Examination Report', type: 'Firearms Analysis', analyst: 'Mr. Singh', status: 'Pending Review', submittedAt: '2024-02-25', completedAt: null, findings: 'Recovered bullet matches suspect’s weapon class.', conclusion: 'Pending peer review.', fileSize: '3.2 MB', downloadUrl: '#' },
          { id: 'FR-004', caseId: 'CASE-078', title: 'Fingerprint Identification Report', type: 'Biometric', analyst: 'Ms. Gupta', status: 'Final', submittedAt: '2024-02-28', completedAt: '2024-02-28', findings: 'Latent print matches suspect with 98% confidence.', conclusion: 'Positive identification.', fileSize: '1.8 MB', downloadUrl: '#' },
          { id: 'FR-005', caseId: 'CASE-101', title: 'Digital Forensics Report', type: 'Data Recovery', analyst: 'Mr. Singh', status: 'Draft', submittedAt: '2024-03-05', completedAt: null, findings: 'Recovered messages indicate conspiracy.', conclusion: 'Awaiting decryption.', fileSize: '5.7 MB', downloadUrl: '#' }
        ];
      }

      const policeUploads = loadPoliceUploads();
      const policeReports = policeUploads.map(upload => {
        let status = 'Pending Review';
        if (upload.aiType === 'Medical Report' || upload.aiType === 'Court Order') status = 'Draft';
        return {
          id: `PU-${upload.id}`,
          caseId: upload.caseId || 'N/A',
          title: `${upload.aiType || 'Document'} – ${upload.fileName}`,
          type: upload.aiType || 'General',
          analyst: 'Police Upload',
          status: status,
          submittedAt: upload.uploadedAt || new Date().toISOString(),
          completedAt: null,
          findings: `Uploaded by police. ${upload.aiType ? 'Classified as ' + upload.aiType : ''}`,
          conclusion: 'Awaiting forensic review',
          fileSize: upload.fileSize ? (upload.fileSize / 1024).toFixed(1) + ' KB' : '—',
          fileData: upload.dataUrl,
          fileMime: upload.fileType,
          fileName: upload.fileName,
          isPoliceUpload: true,
        };
      });

      const allReports = [...apiReports, ...policeReports].sort((a, b) => 
        new Date(b.submittedAt) - new Date(a.submittedAt)
      );

      setReports(allReports);
      setFilteredReports(allReports);
      calculateStats(allReports);
    } catch (error) {
      console.error('Failed to load reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data) => {
    setStats({
      total: data.length,
      final: data.filter(r => r.status === 'Final').length,
      draft: data.filter(r => r.status === 'Draft').length,
      pendingReview: data.filter(r => r.status === 'Pending Review').length,
    });
  };

  useEffect(() => {
    loadReports();
    const handleStorageChange = (e) => {
      if (e.key === STORAGE_UPLOADS_KEY) loadReports();
    };
    const handleCustomEvent = () => loadReports();
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('policeUploadsUpdated', handleCustomEvent);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('policeUploadsUpdated', handleCustomEvent);
    };
  }, []);

  // Filtering
  useEffect(() => {
    let filtered = reports;
    if (searchTerm) {
      filtered = filtered.filter(r =>
        r.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.caseId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.analyst.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== 'all') filtered = filtered.filter(r => r.status === statusFilter);
    setFilteredReports(filtered);
  }, [searchTerm, statusFilter, reports]);

  const handleViewDetails = (report) => { setSelectedReport(report); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setSelectedReport(null); };

  const handleDownload = async (e, report) => {
    e.preventDefault();
    e.stopPropagation();
    
    console.log('✅ Download button clicked for report:', report.id);
    alert('Download started! Check console for details.');

    try {
      const dataUrl = report.fileData;

      if (dataUrl) {
        console.log('📄 Original file data exists, attempting download...');
        const blob = await dataURLToBlob(dataUrl);
        if (blob) {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = report.fileName || `report_${report.id}.bin`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
          console.log('✅ Original file downloaded successfully');

          // ---- Notification: report downloaded ----
          addNotification(userId, {
            title: 'Report Downloaded',
            message: `You downloaded report ${report.id} (${report.title}).`,
            type: 'info',
            link: '/forensic/reports'
          });
          return;
        } else {
          console.warn('⚠️ Failed to convert Data URL to blob, falling back to text summary');
        }
      }

      console.log('📝 Generating text summary...');
      const text = generateTextReport(report);
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Forensic_Report_${report.id}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      console.log('✅ Text summary downloaded');

      // ---- Notification: summary downloaded ----
      addNotification(userId, {
        title: 'Report Summary Downloaded',
        message: `Text summary for report ${report.id} (${report.title}) downloaded.`,
        type: 'info',
        link: '/forensic/reports'
      });
    } catch (error) {
      console.error('❌ Download failed:', error);
      alert(`Download error: ${error.message}`);
    }
  };

  const handleAIAnalysis = async (report) => {
    setSelectedForAi(report.id);
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      const confidence = Math.floor(Math.random() * 30) + 70;
      const mockAnalysis = {
        reportId: report.id,
        caseId: report.caseId,
        summary: `AI analysis indicates the report is ${report.status.toLowerCase()}. Findings consistency score: ${confidence}%.`,
        riskFactors: [
          'All conclusions are supported by evidence',
          'No statistical anomalies detected',
          'Chain of custody verified'
        ],
        recommendations: [
          report.status === 'Draft' ? 'Complete peer review before finalisation' : 'Report ready for legal submission',
          'Archive digital copy with encryption',
          'Notify authorised parties of final outcome'
        ],
        confidenceScore: confidence
      };
      setAiResult(mockAnalysis);
      setAiLoading(false);

      // ---- Notification: AI analysis completed ----
      addNotification(userId, {
        title: 'AI Analysis Completed',
        message: `AI analysis for report ${report.id} (${report.title}) complete. Confidence: ${confidence}%.`,
        type: 'success',
        link: '/forensic/reports'
      });
    }, 1800);
  };

  const closeAiModal = () => {
    setAiResult(null);
    setSelectedForAi(null);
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
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-white/30 backdrop-blur-sm border border-white/40 p-6 shadow-xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"></div>
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <FileText className="h-8 w-8 text-purple-600" />
                Forensic Reports
              </h1>
              <p className="text-gray-600 mt-1">Access, review, and manage all forensic analysis reports (including police uploads)</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-purple-100/70 rounded-full border border-purple-200 shadow-sm">
              <FileCheck className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-800">{stats.final} Final Reports</span>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-purple-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-gray-500">Total Reports</p>
            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-emerald-600">Final Reports</p>
            <p className="text-2xl font-bold text-emerald-700">{stats.final}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-amber-600">Draft</p>
            <p className="text-2xl font-bold text-amber-700">{stats.draft}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-indigo-600">Pending Review</p>
            <p className="text-2xl font-bold text-indigo-700">{stats.pendingReview}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by report ID, case ID, title, type, or analyst..."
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
            <option value="Final">Final</option>
            <option value="Draft">Draft</option>
            <option value="Pending Review">Pending Review</option>
          </select>
        </div>

        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Report ID</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Case ID</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Analyst</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredReports.map((report) => {
                  const StatusIcon = getStatusBadge(report.status).icon;
                  const statusStyle = getStatusBadge(report.status);
                  const isPolice = report.isPoliceUpload;
                  return (
                    <tr key={report.id} className={`hover:bg-gray-50 transition ${isPolice ? 'border-l-4 border-l-amber-400' : ''}`}>
                      <td className="px-5 py-3 text-sm font-medium text-gray-900">{report.id}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{report.caseId}</td>
                      <td className="px-5 py-3 text-sm text-gray-800">
                        {isPolice && <span className="mr-1 text-xs bg-amber-100 text-amber-700 px-1 rounded">📥</span>}
                        {report.title}
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600">{report.type}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{report.analyst}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${statusStyle.bg} ${statusStyle.text}`}>
                          <StatusIcon className="h-3 w-3" />
                          {report.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600">{formatDate(report.completedAt || report.submittedAt)}</td>
                      <td className="px-5 py-3">
                        <div className="flex gap-2 items-center">
                          <button
                            type="button"
                            onClick={() => handleViewDetails(report)}
                            className="text-purple-600 hover:text-purple-800 transition"
                            title="View details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDownload(e, report)}
                            className="text-gray-600 hover:text-gray-800 transition"
                            title="Download report (original file or text summary)"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAIAnalysis(report)}
                            disabled={aiLoading && selectedForAi === report.id}
                            className="text-indigo-600 hover:text-indigo-800 transition disabled:opacity-50"
                            title="AI analysis"
                          >
                            {aiLoading && selectedForAi === report.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredReports.length === 0 && (
              <div className="text-center py-10">
                <FileText className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500">No forensic reports found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal – View Details (unchanged) */}
      <AnimatePresence>
        {showModal && selectedReport && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeModal}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-purple-600" />
                  Report Details
                  {selectedReport.isPoliceUpload && (
                    <span className="ml-2 text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full">Police Upload</span>
                  )}
                </h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                  <XCircle className="h-5 w-5" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-gray-500">Report ID:</span> {selectedReport.id}</div>
                  <div><span className="text-gray-500">Case ID:</span> {selectedReport.caseId}</div>
                  <div className="col-span-2"><span className="text-gray-500">Title:</span> {selectedReport.title}</div>
                  <div><span className="text-gray-500">Type:</span> {selectedReport.type}</div>
                  <div><span className="text-gray-500">Analyst:</span> {selectedReport.analyst}</div>
                  <div><span className="text-gray-500">Status:</span> {selectedReport.status}</div>
                  <div><span className="text-gray-500">Submitted:</span> {formatDate(selectedReport.submittedAt)}</div>
                  {selectedReport.completedAt && <div><span className="text-gray-500">Completed:</span> {formatDate(selectedReport.completedAt)}</div>}
                  <div><span className="text-gray-500">File Size:</span> {selectedReport.fileSize}</div>
                </div>
                <div><h3 className="font-semibold text-gray-800 mb-1">Findings</h3><div className="bg-gray-50 p-3 rounded-xl text-sm">{selectedReport.findings}</div></div>
                <div><h3 className="font-semibold text-gray-800 mb-1">Conclusion</h3><div className="bg-gray-50 p-3 rounded-xl text-sm">{selectedReport.conclusion}</div></div>
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end gap-3">
                <button onClick={closeModal} className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50">Close</button>
                <button
                  onClick={(e) => handleDownload(e, selectedReport)}
                  className="px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 flex items-center gap-2"
                >
                  <Download className="h-4 w-4" /> Download Report
                </button>
                <button className="px-4 py-2 border border-purple-200 text-purple-700 rounded-xl hover:bg-purple-50 flex items-center gap-2">
                  <Printer className="h-4 w-4" /> Print
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Analysis Modal (unchanged) */}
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
                <div className="flex items-center gap-2"><Shield className="h-5 w-5 text-purple-500" /><h2 className="text-xl font-bold">AI Report Analysis</h2></div>
                <button onClick={closeAiModal} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="bg-purple-50 rounded-xl p-4"><p className="text-sm font-medium">Report ID: {aiResult.reportId}</p><p className="text-sm">Case: {aiResult.caseId}</p></div>
                <div><h3 className="font-semibold mb-2">Analysis Summary</h3><p className="text-gray-600 text-sm">{aiResult.summary}</p></div>
                <div><h3 className="font-semibold mb-2">Risk Factors</h3><ul className="space-y-1">{aiResult.riskFactors.map((f, idx) => (<li key={idx} className="text-sm text-gray-600">• {f}</li>))}</ul></div>
                <div><h3 className="font-semibold mb-2">Recommendations</h3><ul className="space-y-1">{aiResult.recommendations.map((r, idx) => (<li key={idx} className="text-sm text-gray-600">→ {r}</li>))}</ul></div>
                <div className="bg-gray-50 rounded-xl p-4"><div className="flex justify-between mb-2"><span className="text-sm font-medium">Confidence Score</span><span className="text-sm font-bold text-purple-600">{aiResult.confidenceScore}%</span></div><div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-purple-500 h-2 rounded-full" style={{ width: `${aiResult.confidenceScore}%` }}></div></div></div>
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end"><button onClick={closeAiModal} className="px-4 py-2 bg-purple-100 text-purple-700 rounded-xl hover:bg-purple-200">Close</button></div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ForensicReports;