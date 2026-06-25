// frontend/src/pages/court/CourtOrders.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, Search, Filter, Eye, Download, Calendar, 
  User, Scale, Clock, CheckCircle, AlertCircle, XCircle,
  ChevronLeft, ChevronRight, Sparkles, Loader2, Shield
} from 'lucide-react';
import api from '../../services/api';

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const getStatusBadge = (status) => {
  switch(status) {
    case 'Issued': return { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: CheckCircle };
    case 'Pending': return { bg: 'bg-amber-100', text: 'text-amber-700', icon: Clock };
    case 'Rescinded': return { bg: 'bg-rose-100', text: 'text-rose-700', icon: XCircle };
    default: return { bg: 'bg-gray-100', text: 'text-gray-700', icon: FileText };
  }
};

const CourtOrders = () => {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedForAi, setSelectedForAi] = useState(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await api.get('/legal/court/orders');
        setOrders(response.data);
        setFilteredOrders(response.data);
      } catch (error) {
        console.warn('Using mock data for Court Orders');
        const mockData = [
          { id: 'ORD-001', caseId: 'CASE-045', title: 'Interim Bail Order', type: 'Interim', date: '2024-02-15', judge: 'Justice Verma', status: 'Issued', summary: 'Bail application rejected due to severity of charges.', fileUrl: '#' },
          { id: 'ORD-002', caseId: 'CASE-045', title: 'Evidence Admissibility Order', type: 'Interlocutory', date: '2024-03-20', judge: 'Justice Verma', status: 'Issued', summary: 'Forensic reports admitted as evidence.', fileUrl: '#' },
          { id: 'ORD-003', caseId: 'CASE-089', title: 'Maintenance Order', type: 'Interim', date: '2024-04-10', judge: 'Justice Iyer', status: 'Issued', summary: 'Interim maintenance of ₹25,000/month granted.', fileUrl: '#' },
          { id: 'ORD-004', caseId: 'CASE-102', title: 'Stay Order', type: 'Stay', date: '2024-05-05', judge: 'Justice Kapoor', status: 'Pending', summary: 'Stay on bank liquidation until next hearing.', fileUrl: '#' },
          { id: 'ORD-005', caseId: 'CASE-034', title: 'Acquittal Order', type: 'Final', date: '2024-03-25', judge: 'Justice Desai', status: 'Issued', summary: 'Accused acquitted due to lack of evidence.', fileUrl: '#' },
          { id: 'ORD-006', caseId: 'CASE-123', title: 'Arrest Warrant', type: 'Warrant', date: '2024-06-01', judge: 'Justice Mehta', status: 'Pending', summary: 'Warrant issued against absconding accused.', fileUrl: '#' },
          { id: 'ORD-007', caseId: 'CASE-078', title: 'Summons Order', type: 'Summons', date: '2024-05-20', judge: 'Justice Roy', status: 'Rescinded', summary: 'Summons recalled due to improper service.', fileUrl: '#' },
        ];
        setOrders(mockData);
        setFilteredOrders(mockData);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  useEffect(() => {
    let filtered = orders;
    if (searchTerm) {
      filtered = filtered.filter(o => 
        o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.caseId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.judge.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (typeFilter !== 'all') filtered = filtered.filter(o => o.type === typeFilter);
    if (statusFilter !== 'all') filtered = filtered.filter(o => o.status === statusFilter);
    setFilteredOrders(filtered);
    setCurrentPage(1);
  }, [searchTerm, typeFilter, statusFilter, orders]);

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleViewDetails = (order) => { setSelectedOrder(order); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setSelectedOrder(null); };
  const handleDownload = (url, title) => alert(`Downloading order: ${title}`);

  // AI Analysis (mock)
  const handleAIAnalysis = async (order) => {
    setSelectedForAi(order.id);
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      const mockAnalysis = {
        orderId: order.id,
        caseId: order.caseId,
        summary: `AI analysis: This ${order.type} order is ${order.status.toLowerCase()}. Legal compliance score: ${Math.floor(Math.random() * 30) + 70}%.`,
        riskFactors: [
          'All procedural requirements appear satisfied',
          'No conflicting precedents identified',
          'Timeline consistent with case events'
        ],
        recommendations: [
          order.status === 'Pending' ? 'Prioritize issuance within 5 days' : 'File for permanent record',
          'Notify all parties via registered mail',
          'Update case management system'
        ],
        confidenceScore: order.status === 'Issued' ? 94 : order.status === 'Pending' ? 72 : 88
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
      <div className="p-6 min-h-screen" style={{ backgroundColor: '#f4eaff' }}>
        <div className="max-w-7xl mx-auto animate-pulse">
          <div className="h-10 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="h-64 bg-gray-200 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  const pinkAccent = '#e61c95';

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#f4eaff' }}>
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
                <FileText className="h-8 w-8" style={{ color: pinkAccent }} />
                Court Orders
              </h1>
              <p className="text-gray-600 mt-1">Manage all court orders – interim, final, stay, warrants, summons</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white/60 rounded-full border" style={{ borderColor: `${pinkAccent}30` }}>
              <FileText className="h-4 w-4" style={{ color: pinkAccent }} />
              <span className="text-sm font-medium" style={{ color: '#b0156e' }}>Total Orders: {filteredOrders.length}</span>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards – with pink left lines */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-purple-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-gray-500">Total Orders</p>
            <p className="text-2xl font-bold text-gray-800">{orders.length}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-emerald-600">Issued</p>
            <p className="text-2xl font-bold text-emerald-700">{orders.filter(o => o.status === 'Issued').length}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-amber-600">Pending</p>
            <p className="text-2xl font-bold text-amber-700">{orders.filter(o => o.status === 'Pending').length}</p>
          </div>
        </div>

        {/* Search and Filters – pink focus ring */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by order ID, case ID, title, or judge..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 bg-white/80 backdrop-blur-sm"
              style={{ focusRingColor: pinkAccent }}
              onFocus={(e) => e.target.style.setProperty('--tw-ring-color', pinkAccent)}
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2.5 border border-gray-200 rounded-xl bg-white/80 backdrop-blur-sm focus:outline-none focus:ring-2"
            style={{ focusRingColor: pinkAccent }}
            onFocus={(e) => e.target.style.setProperty('--tw-ring-color', pinkAccent)}
          >
            <option value="all">All Types</option>
            <option value="Interim">Interim</option>
            <option value="Interlocutory">Interlocutory</option>
            <option value="Stay">Stay</option>
            <option value="Final">Final</option>
            <option value="Warrant">Warrant</option>
            <option value="Summons">Summons</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 border border-gray-200 rounded-xl bg-white/80 backdrop-blur-sm focus:outline-none focus:ring-2"
            style={{ focusRingColor: pinkAccent }}
            onFocus={(e) => e.target.style.setProperty('--tw-ring-color', pinkAccent)}
          >
            <option value="all">All Status</option>
            <option value="Issued">Issued</option>
            <option value="Pending">Pending</option>
            <option value="Rescinded">Rescinded</option>
          </select>
        </div>

        {/* Orders Table */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order ID</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Case ID</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Judge</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedOrders.map((order) => {
                  const Status = getStatusBadge(order.status);
                  return (
                    <tr key={order.id} className="hover:bg-gray-50 transition">
                      <td className="px-5 py-3 text-sm font-medium text-gray-900">{order.id}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{order.caseId}</td>
                      <td className="px-5 py-3 text-sm text-gray-800">{order.title}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{order.type}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{formatDate(order.date)}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{order.judge}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${Status.bg} ${Status.text}`}>
                          <Status.icon className="h-3 w-3" />
                          {order.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex gap-2 items-center">
                          <button onClick={() => handleViewDetails(order)} className="transition" style={{ color: pinkAccent }}>
                            <Eye className="h-4 w-4" />
                          </button>
                          <button onClick={() => handleDownload(order.fileUrl, order.title)} className="text-gray-600 hover:text-gray-800 transition">
                            <Download className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleAIAnalysis(order)}
                            disabled={aiLoading && selectedForAi === order.id}
                            className="transition disabled:opacity-50"
                            style={{ color: pinkAccent }}
                          >
                            {aiLoading && selectedForAi === order.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredOrders.length === 0 && (
              <div className="text-center py-12 bg-white/50">
                <FileText className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500">No orders found</p>
              </div>
            )}
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-2">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 bg-white/80">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm text-gray-600">Page {currentPage} of {totalPages}</span>
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-2 rounded-lg border border-gray-200 disabled:opacity-50 bg-white/80">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Order Details Modal – pink theme */}
      <AnimatePresence>
        {showModal && selectedOrder && (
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
                  <Scale className="h-5 w-5" style={{ color: pinkAccent }} />
                  Order Details
                </h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-gray-500">Order ID:</span> {selectedOrder.id}</div>
                  <div><span className="text-gray-500">Case ID:</span> {selectedOrder.caseId}</div>
                  <div className="col-span-2"><span className="text-gray-500">Title:</span> {selectedOrder.title}</div>
                  <div><span className="text-gray-500">Type:</span> {selectedOrder.type}</div>
                  <div><span className="text-gray-500">Date:</span> {formatDate(selectedOrder.date)}</div>
                  <div><span className="text-gray-500">Judge:</span> {selectedOrder.judge}</div>
                  <div><span className="text-gray-500">Status:</span> {selectedOrder.status}</div>
                </div>
                <div><h3 className="font-semibold text-gray-800 mb-1">Summary / Content</h3><div className="bg-gray-50 p-3 rounded-xl text-sm">{selectedOrder.summary}</div></div>
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end gap-3">
                <button onClick={closeModal} className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50">Close</button>
                <button onClick={() => handleDownload(selectedOrder.fileUrl, selectedOrder.title)} className="px-4 py-2 rounded-xl flex items-center gap-2 text-white" style={{ backgroundColor: pinkAccent }}>
                  <Download className="h-4 w-4" /> Download PDF
                </button>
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
                <div className="flex items-center gap-2"><Shield className="h-5 w-5" style={{ color: pinkAccent }} /><h2 className="text-xl font-bold">AI Order Analysis</h2></div>
                <button onClick={closeAiModal} className="text-gray-400 hover:text-gray-600"><XCircle className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="rounded-xl p-4" style={{ backgroundColor: `${pinkAccent}10` }}>
                  <p className="text-sm font-medium">Order ID: {aiResult.orderId}</p>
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

export default CourtOrders;
