// frontend/src/pages/forensic/ReportVerification.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck, CheckCircle, XCircle, Clock, Eye, Search, Filter,
  FileText, User, Calendar, AlertCircle, Download, Printer,
  TrendingUp, Activity, Fingerprint, Stamp, Sparkles, Loader2
} from 'lucide-react';
import api from '../../services/api';

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const getStatusBadge = (status) => {
  switch(status) {
    case 'Verified': return { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: CheckCircle };
    case 'Pending': return { bg: 'bg-amber-100', text: 'text-amber-700', icon: Clock };
    case 'Rejected': return { bg: 'bg-rose-100', text: 'text-rose-700', icon: XCircle };
    case 'In Progress': return { bg: 'bg-indigo-100', text: 'text-indigo-700', icon: Activity };
    default: return { bg: 'bg-gray-100', text: 'text-gray-700', icon: FileText };
  }
};

const ReportVerification = () => {
  const [verifications, setVerifications] = useState([]);
  const [filteredVerifications, setFilteredVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedVerification, setSelectedVerification] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedForAi, setSelectedForAi] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    verified: 0,
    pending: 0,
    rejected: 0,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await api.get('/forensic/verification');
        setVerifications(response.data);
        setFilteredVerifications(response.data);
        calculateStats(response.data);
      } catch (error) {
        console.warn('Using mock data for Report Verification');
        const mockData = [
          { id: 'VRF-001', reportId: 'FR-001', caseId: 'CASE-045', reportTitle: 'DNA Profiling Report – Victim vs Suspect', type: 'DNA Analysis', submittedBy: 'Dr. Verma', submittedAt: '2024-02-28', status: 'Verified', verifiedBy: 'Dr. Sharma (Quality Head)', verifiedAt: '2024-03-01', verificationMethod: 'Digital Signature + QR Code', integrityCheck: 'Hash matched; chain of custody intact', remarks: 'All protocols followed. Report certified.' },
          { id: 'VRF-002', reportId: 'FR-002', caseId: 'CASE-089', reportTitle: 'Toxicology Screening Report', type: 'Chemical Analysis', submittedBy: 'Dr. Patil', submittedAt: '2024-03-01', status: 'Pending', verifiedBy: null, verifiedAt: null, verificationMethod: null, integrityCheck: null, remarks: 'Awaiting senior toxicologist review.' },
          { id: 'VRF-003', reportId: 'FR-003', caseId: 'CASE-012', reportTitle: 'Ballistics Examination Report', type: 'Firearms Analysis', submittedBy: 'Mr. Singh', submittedAt: '2024-02-25', status: 'In Progress', verifiedBy: null, verifiedAt: null, verificationMethod: 'Cross‑referencing with ballistic database', integrityCheck: 'Preliminary check passed', remarks: 'Peer review initiated.' },
          { id: 'VRF-004', reportId: 'FR-004', caseId: 'CASE-078', reportTitle: 'Fingerprint Identification Report', type: 'Biometric', submittedBy: 'Ms. Gupta', submittedAt: '2024-02-28', status: 'Verified', verifiedBy: 'Forensic Supervisor', verifiedAt: '2024-03-02', verificationMethod: 'AFIS Re‑run + Manual verification', integrityCheck: 'Match confirmed; no anomalies', remarks: 'Ready for court submission.' },
          { id: 'VRF-005', reportId: 'FR-005', caseId: 'CASE-101', reportTitle: 'Digital Forensics Report', type: 'Data Recovery', submittedBy: 'Mr. Singh', submittedAt: '2024-03-05', status: 'Rejected', verifiedBy: 'IT Forensics Lead', verifiedAt: '2024-03-06', verificationMethod: 'File integrity check', integrityCheck: 'Hash mismatch – possible tampering', remarks: 'Rejected due to chain of custody gap. Request re‑analysis.' }
        ];
        setVerifications(mockData);
        setFilteredVerifications(mockData);
        calculateStats(mockData);
      } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const calculateStats = (data) => {
    setStats({
      total: data.length,
      verified: data.filter(v => v.status === 'Verified').length,
      pending: data.filter(v => v.status === 'Pending').length,
      rejected: data.filter(v => v.status === 'Rejected').length,
    });
  };

  useEffect(() => {
    let filtered = verifications;
    if (searchTerm) {
      filtered = filtered.filter(v =>
        v.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.reportId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.caseId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.reportTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.submittedBy.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== 'all') filtered = filtered.filter(v => v.status === statusFilter);
    setFilteredVerifications(filtered);
  }, [searchTerm, statusFilter, verifications]);

  const handleViewDetails = (v) => { setSelectedVerification(v); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setSelectedVerification(null); };

  // AI analysis (mock)
  const handleAIAnalysis = async (v) => {
    setSelectedForAi(v.id);
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      const mockAnalysis = {
        verificationId: v.id,
        reportId: v.reportId,
        caseId: v.caseId,
        summary: `AI integrity check: ${v.integrityCheck || 'No integrity issues detected'}. Risk level: ${v.status === 'Rejected' ? 'High' : 'Low'}.`,
        riskFactors: [
          v.integrityCheck ? `Integrity: ${v.integrityCheck}` : 'Full chain of custody documented',
          'All timestamps are consistent',
          'Digital signatures verified'
        ],
        recommendations: [
          v.status === 'Rejected' ? 'Request new sample collection' : 'Proceed with legal submission',
          'Store final certificate in secure archive',
          'Notify all stakeholders of verification outcome'
        ],
        confidenceScore: v.status === 'Verified' ? 96 : v.status === 'Pending' ? 75 : 45
      };
      setAiResult(mockAnalysis);
      setAiLoading(false);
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
        {/* Glass‑morphism Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-white/30 backdrop-blur-sm border border-white/40 p-6 shadow-xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"></div>
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <ShieldCheck className="h-8 w-8 text-purple-600" />
                Report Verification
              </h1>
              <p className="text-gray-600 mt-1">Authenticate forensic reports, verify integrity, and certify for legal use</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-purple-100/70 rounded-full border border-purple-200 shadow-sm">
              <Fingerprint className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-800">{stats.verified} Verified Reports</span>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards with left coloured lines */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-purple-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-gray-500">Total Verifications</p>
            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-emerald-600">Verified</p>
            <p className="text-2xl font-bold text-emerald-700">{stats.verified}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-amber-600">Pending</p>
            <p className="text-2xl font-bold text-amber-700">{stats.pending}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-rose-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-rose-600">Rejected</p>
            <p className="text-2xl font-bold text-rose-700">{stats.rejected}</p>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by verification ID, report ID, case ID, title, or submitter..."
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
            <option value="Verified">Verified</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {/* Verification Cards with AI button */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredVerifications.map((item) => {
            const StatusIcon = getStatusBadge(item.status).icon;
            const statusStyle = getStatusBadge(item.status);
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ y: -6 }}
                className="group bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 hover:shadow-xl hover:border-purple-200 transition-all overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs text-gray-500 font-mono">{item.id}</p>
                      <h3 className="font-bold text-gray-800 text-lg mt-1">{item.reportTitle}</h3>
                      <p className="text-sm text-gray-600">Report: {item.reportId} | Case: {item.caseId}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                      <StatusIcon className="h-3 w-3" />
                      {item.status}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center gap-1 text-gray-500"><FileText className="h-3.5 w-3.5" /> Type: {item.type}</div>
                    <div className="flex items-center gap-1 text-gray-500"><User className="h-3.5 w-3.5" /> Submitter: {item.submittedBy}</div>
                    <div className="flex items-center gap-1 text-gray-500"><Calendar className="h-3.5 w-3.5" /> Submitted: {formatDate(item.submittedAt)}</div>
                    {item.verifiedBy && <div className="flex items-center gap-1 text-gray-500"><ShieldCheck className="h-3.5 w-3.5" /> Verified by: {item.verifiedBy}</div>}
                  </div>
                  {item.remarks && (
                    <div className="mt-2 p-2 bg-gray-50 rounded-lg text-xs text-gray-600">
                      {item.remarks.length > 80 ? item.remarks.substring(0, 80) + '...' : item.remarks}
                    </div>
                  )}
                  <div className="mt-4 flex gap-3">
                    <button
                      onClick={() => handleViewDetails(item)}
                      className="flex-1 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition flex items-center justify-center gap-2 text-sm font-semibold shadow-sm"
                    >
                      <Eye className="h-4 w-4" /> Verify & Review
                    </button>
                    <button
                      onClick={() => handleAIAnalysis(item)}
                      disabled={aiLoading && selectedForAi === item.id}
                      className="px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:from-indigo-600 hover:to-purple-600 transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                    >
                      {aiLoading && selectedForAi === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      AI
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
        {filteredVerifications.length === 0 && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-12 text-center">
            <ShieldCheck className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No verification records found</p>
          </div>
        )}
      </div>

      {/* Details Modal – Purple theme */}
      <AnimatePresence>
        {showModal && selectedVerification && (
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
                  <Stamp className="h-5 w-5 text-purple-600" />
                  Report Verification Details
                </h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-gray-500">Verification ID:</span> {selectedVerification.id}</div>
                    <div><span className="text-gray-500">Report ID:</span> {selectedVerification.reportId}</div>
                    <div className="col-span-2"><span className="text-gray-500">Title:</span> {selectedVerification.reportTitle}</div>
                    <div><span className="text-gray-500">Case ID:</span> {selectedVerification.caseId}</div>
                    <div><span className="text-gray-500">Type:</span> {selectedVerification.type}</div>
                    <div><span className="text-gray-500">Submitted By:</span> {selectedVerification.submittedBy}</div>
                    <div><span className="text-gray-500">Submitted At:</span> {formatDate(selectedVerification.submittedAt)}</div>
                    <div><span className="text-gray-500">Status:</span> {selectedVerification.status}</div>
                  </div>
                </div>
                <div className="bg-purple-50 rounded-xl p-4">
                  <h3 className="font-semibold text-purple-800 mb-3 flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Verification Evidence</h3>
                  <div className="space-y-2 text-sm">
                    {selectedVerification.verificationMethod && <div>Method: {selectedVerification.verificationMethod}</div>}
                    {selectedVerification.integrityCheck && <div>Integrity Check: {selectedVerification.integrityCheck}</div>}
                    {selectedVerification.verifiedBy && <div>Verified By: {selectedVerification.verifiedBy}</div>}
                    {selectedVerification.verifiedAt && <div>Verified At: {formatDate(selectedVerification.verifiedAt)}</div>}
                    <div>Remarks: {selectedVerification.remarks}</div>
                  </div>
                </div>
                {selectedVerification.status !== 'Verified' && selectedVerification.status !== 'Rejected' && (
                  <div className="bg-amber-50 rounded-xl p-4">
                    <h3 className="font-semibold text-amber-800 mb-3">Verification Actions</h3>
                    <div className="flex flex-wrap gap-3">
                      <button className="px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 flex items-center gap-2"><CheckCircle className="h-4 w-4" /> Approve & Certify</button>
                      <button className="px-4 py-2 bg-rose-600 text-white rounded-xl hover:bg-rose-700 flex items-center gap-2"><XCircle className="h-4 w-4" /> Reject Report</button>
                      <button className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 flex items-center gap-2"><Activity className="h-4 w-4" /> Request Re‑Analysis</button>
                    </div>
                  </div>
                )}
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end gap-3">
                <button onClick={closeModal} className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50">Close</button>
                <button className="px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 flex items-center gap-2"><Download className="h-4 w-4" /> Download Report</button>
                <button className="px-4 py-2 border border-purple-200 text-purple-700 rounded-xl hover:bg-purple-50 flex items-center gap-2"><Printer className="h-4 w-4" /> Print Certificate</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Analysis Modal */}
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
                <div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-purple-500" /><h2 className="text-xl font-bold">AI Verification Analysis</h2></div>
                <button onClick={closeAiModal} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="bg-purple-50 rounded-xl p-4"><p className="text-sm font-medium">Verification ID: {aiResult.verificationId}</p><p className="text-sm">Report: {aiResult.reportId} | Case: {aiResult.caseId}</p></div>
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

export default ReportVerification;
