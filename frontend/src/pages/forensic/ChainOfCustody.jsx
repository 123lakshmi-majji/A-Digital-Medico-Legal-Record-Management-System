// frontend/src/pages/forensic/ChainOfCustody.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Link, Package, User, Calendar, MapPin, Search, Filter, Eye,
  CheckCircle, Clock, AlertCircle, Shield, Truck, ClipboardList,
  Download, XCircle, ArrowRight, Hash, Sparkles, Loader2,
  TrendingUp
} from 'lucide-react';
import api from '../../services/api';

const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const getStatusBadge = (status) => {
  switch(status) {
    case 'Active': return { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: CheckCircle };
    case 'In Transit': return { bg: 'bg-indigo-100', text: 'text-indigo-700', icon: Truck };
    case 'Pending': return { bg: 'bg-amber-100', text: 'text-amber-700', icon: Clock };
    case 'Closed': return { bg: 'bg-gray-100', text: 'text-gray-700', icon: CheckCircle };
    default: return { bg: 'bg-gray-100', text: 'text-gray-700', icon: Clock };
  }
};

const ChainOfCustody = () => {
  const [chains, setChains] = useState([]);
  const [filteredChains, setFilteredChains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedChain, setSelectedChain] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedForAi, setSelectedForAi] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await api.get('/forensic/custody');
        setChains(response.data);
        setFilteredChains(response.data);
      } catch (error) {
        console.warn('Using mock data for Chain of Custody');
        const mockData = [
          {
            id: 'COC-001', evidenceId: 'EVI-001', evidenceName: 'Blood Sample – Victim', caseId: 'CASE-045',
            status: 'Active', currentLocation: 'DNA Section, Forensic Lab', currentHolder: 'Dr. Verma',
            createdAt: '2024-02-10T14:30:00',
            transfers: [
              { from: 'Inspector Sharma', to: 'Forensic Lab', date: '2024-02-10T14:30:00', location: 'Crime Scene', remarks: 'Sealed and tagged' },
              { from: 'Forensic Lab', to: 'Dr. Verma', date: '2024-02-11T09:00:00', location: 'Forensic Lab', remarks: 'Received for DNA analysis' }
            ]
          },
          {
            id: 'COC-002', evidenceId: 'EVI-002', evidenceName: 'Toxicology Sample – Urine', caseId: 'CASE-089',
            status: 'In Transit', currentLocation: 'Courier Service', currentHolder: 'Logistics Dept',
            createdAt: '2024-02-28T11:00:00',
            transfers: [
              { from: 'Dr. Patil', to: 'Hospital Storage', date: '2024-02-28T11:00:00', location: 'City Hospital', remarks: 'Refrigerated' },
              { from: 'Hospital Storage', to: 'Courier Service', date: '2024-02-28T16:00:00', location: 'City Hospital', remarks: 'Dispatched to lab' }
            ]
          },
          {
            id: 'COC-003', evidenceId: 'EVI-003', evidenceName: 'Weapon – Knife', caseId: 'CASE-012',
            status: 'Pending', currentLocation: 'Evidence Room', currentHolder: 'Officer Khan',
            createdAt: '2024-03-01T10:30:00',
            transfers: [{ from: 'Officer Khan', to: 'Evidence Room', date: '2024-03-01T10:30:00', location: 'Police Station', remarks: 'Logged in' }]
          },
          {
            id: 'COC-004', evidenceId: 'EVI-004', evidenceName: 'Fingerprint Latent', caseId: 'CASE-078',
            status: 'Closed', currentLocation: 'Archived', currentHolder: 'Records Dept',
            createdAt: '2024-02-15T09:00:00',
            transfers: [
              { from: 'Forensic Team A', to: 'AFIS Lab', date: '2024-02-15T09:00:00', location: 'Crime Scene', remarks: 'Lifted from scene' },
              { from: 'AFIS Lab', to: 'Ms. Gupta', date: '2024-02-16T10:00:00', location: 'Forensic Lab', remarks: 'Assigned for analysis' },
              { from: 'Ms. Gupta', to: 'Archives', date: '2024-02-28T14:00:00', location: 'Forensic Lab', remarks: 'Case closed, evidence stored' }
            ]
          },
          {
            id: 'COC-005', evidenceId: 'EVI-005', evidenceName: 'Mobile Phone Data', caseId: 'CASE-101',
            status: 'Active', currentLocation: 'Digital Forensics Lab', currentHolder: 'Mr. Singh',
            createdAt: '2024-03-03T15:00:00',
            transfers: [{ from: 'Cyber Cell', to: 'Digital Forensics Lab', date: '2024-03-03T15:00:00', location: 'Cyber Cell', remarks: 'Sealed device' }]
          }
        ];
        setChains(mockData);
        setFilteredChains(mockData);
      } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  useEffect(() => {
    let filtered = chains;
    if (searchTerm) {
      filtered = filtered.filter(c =>
        c.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.evidenceId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.caseId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.evidenceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.currentHolder.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== 'all') filtered = filtered.filter(c => c.status === statusFilter);
    setFilteredChains(filtered);
  }, [searchTerm, statusFilter, chains]);

  const handleViewDetails = (chain) => { setSelectedChain(chain); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setSelectedChain(null); };

  // AI Analysis (mock)
  const handleAIAnalysis = async (chain) => {
    setSelectedForAi(chain.id);
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      const mockAnalysis = {
        chainId: chain.id,
        evidenceName: chain.evidenceName,
        caseId: chain.caseId,
        summary: `Chain of custody analysis shows a compliance score of ${Math.floor(Math.random() * 30) + 70}%. No anomalies detected in the transfer log.`,
        riskFactors: [
          'All transfers have proper timestamps',
          'Chain of custody documentation complete',
          'Evidence integrity maintained throughout'
        ],
        recommendations: [
          'Continue current handling protocols',
          'Schedule periodic audit of evidence room',
          'Ensure digital signatures on next transfer'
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
                <Link className="h-8 w-8 text-purple-600" />
                Chain of Custody
              </h1>
              <p className="text-gray-600 mt-1">Track evidence movement, handling, and accountability</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-purple-100/70 rounded-full border border-purple-200 shadow-sm">
              <Shield className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-800">Tamper-Proof Tracking</span>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards with left line */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-purple-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-gray-500">Total Chains</p>
            <p className="text-2xl font-bold text-gray-800">{chains.length}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-emerald-600">Active</p>
            <p className="text-2xl font-bold text-emerald-700">{chains.filter(c => c.status === 'Active').length}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-indigo-600">In Transit</p>
            <p className="text-2xl font-bold text-indigo-700">{chains.filter(c => c.status === 'In Transit').length}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-amber-600">Pending Transfer</p>
            <p className="text-2xl font-bold text-amber-700">{chains.filter(c => c.status === 'Pending').length}</p>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by chain ID, evidence ID, case ID, evidence name, or holder..."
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
            <option value="Active">Active</option>
            <option value="In Transit">In Transit</option>
            <option value="Pending">Pending</option>
            <option value="Closed">Closed</option>
          </select>
        </div>

        {/* Chain Cards with AI button */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredChains.map((chain) => {
            const StatusIcon = getStatusBadge(chain.status).icon;
            const statusStyle = getStatusBadge(chain.status);
            return (
              <motion.div
                key={chain.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ y: -6 }}
                className="group bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 hover:shadow-xl hover:border-purple-200 transition-all overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs text-gray-500 font-mono">{chain.id}</p>
                      <h3 className="font-bold text-gray-800 text-lg mt-1">{chain.evidenceName}</h3>
                      <p className="text-sm text-gray-600">Evidence: {chain.evidenceId} | Case: {chain.caseId}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                      <StatusIcon className="h-3 w-3" />
                      {chain.status}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="h-3.5 w-3.5" /> Current: {chain.currentLocation}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                    <User className="h-3.5 w-3.5" /> Holder: {chain.currentHolder}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                    <Calendar className="h-3.5 w-3.5" /> Created: {formatDate(chain.createdAt)}
                  </div>
                  <div className="mt-3 pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-500 mb-2">Last Transfer</p>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-gray-700">{chain.transfers[chain.transfers.length - 1]?.from}</span>
                      <ArrowRight className="h-3 w-3 text-gray-400" />
                      <span className="text-gray-700">{chain.transfers[chain.transfers.length - 1]?.to}</span>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-3">
                    <button
                      onClick={() => handleViewDetails(chain)}
                      className="flex-1 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition flex items-center justify-center gap-2 text-sm font-semibold shadow-sm"
                    >
                      <Eye className="h-4 w-4" /> View Full Chain
                    </button>
                    <button
                      onClick={() => handleAIAnalysis(chain)}
                      disabled={aiLoading && selectedForAi === chain.id}
                      className="px-4 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:from-indigo-600 hover:to-purple-600 transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                    >
                      {aiLoading && selectedForAi === chain.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      AI
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
        {filteredChains.length === 0 && (
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-12 text-center">
            <Link className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No chain of custody records found</p>
          </div>
        )}
      </div>

      {/* Details Modal – purple theme */}
      <AnimatePresence>
        {showModal && selectedChain && (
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
                  <Link className="h-5 w-5 text-purple-600" />
                  Chain of Custody Details
                </h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-gray-500">Chain ID:</span> {selectedChain.id}</div>
                    <div><span className="text-gray-500">Evidence ID:</span> {selectedChain.evidenceId}</div>
                    <div><span className="text-gray-500">Evidence Name:</span> {selectedChain.evidenceName}</div>
                    <div><span className="text-gray-500">Case ID:</span> {selectedChain.caseId}</div>
                    <div><span className="text-gray-500">Status:</span> {selectedChain.status}</div>
                    <div><span className="text-gray-500">Created:</span> {formatDateTime(selectedChain.createdAt)}</div>
                  </div>
                </div>
                <div className="bg-purple-50 rounded-xl p-4">
                  <h3 className="font-semibold text-purple-800 mb-2 flex items-center gap-2"><MapPin className="h-4 w-4" /> Current Location & Holder</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>Location: {selectedChain.currentLocation}</div>
                    <div>Holder: {selectedChain.currentHolder}</div>
                  </div>
                </div>
                <div className="bg-indigo-50 rounded-xl p-4">
                  <h3 className="font-semibold text-indigo-800 mb-3 flex items-center gap-2"><Truck className="h-4 w-4" /> Transfer History</h3>
                  <div className="space-y-3">
                    {selectedChain.transfers.map((transfer, idx) => (
                      <div key={idx} className="relative pl-6 pb-3 border-l-2 border-indigo-300 last:border-0">
                        <div className="absolute -left-[5px] top-0 w-2 h-2 bg-indigo-500 rounded-full"></div>
                        <div className="text-sm">
                          <div className="flex flex-wrap justify-between"><span className="font-medium">{formatDateTime(transfer.date)}</span></div>
                          <div className="mt-1 flex items-center gap-2"><span>{transfer.from}</span><ArrowRight className="h-3 w-3" /><span>{transfer.to}</span></div>
                          <div className="text-xs text-gray-500 mt-1">Location: {transfer.location}</div>
                          {transfer.remarks && <div className="text-xs text-gray-500 mt-1">Remarks: {transfer.remarks}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end gap-3">
                <button onClick={closeModal} className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50">Close</button>
                <button className="px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700">Add Transfer</button>
                <button className="px-4 py-2 border border-purple-200 text-purple-700 rounded-xl hover:bg-purple-50 flex items-center gap-2"><Download className="h-4 w-4" /> Export Log</button>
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
                <div className="flex items-center gap-2"><Shield className="h-5 w-5 text-purple-500" /><h2 className="text-xl font-bold">AI Custody Analysis</h2></div>
                <button onClick={closeAiModal} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="bg-purple-50 rounded-xl p-4"><p className="text-sm font-medium">Chain ID: {aiResult.chainId}</p><p className="text-sm">Evidence: {aiResult.evidenceName} | Case: {aiResult.caseId}</p></div>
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

export default ChainOfCustody;
