// frontend/src/pages/forensic/LaboratoryAnalysis.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FlaskConical, Microscope, TestTube, Beaker, Activity,
  Clock, CheckCircle, AlertCircle, XCircle, Calendar,
  User, Search, Filter, Eye, Download, TrendingUp,
  FileText, ClipboardList, Syringe, Thermometer
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import api from '../../services/api';

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const getStatusBadge = (status) => {
  switch(status) {
    case 'Pending': return { bg: 'bg-amber-100', text: 'text-amber-700', icon: Clock };
    case 'In Progress': return { bg: 'bg-indigo-100', text: 'text-indigo-700', icon: Activity };
    case 'Completed': return { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: CheckCircle };
    case 'On Hold': return { bg: 'bg-rose-100', text: 'text-rose-700', icon: AlertCircle };
    default: return { bg: 'bg-gray-100', text: 'text-gray-700', icon: Clock };
  }
};

const LaboratoryAnalysis = () => {
  const [analyses, setAnalyses] = useState([]);
  const [filteredAnalyses, setFilteredAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await api.get('/forensic/analysis');
        setAnalyses(response.data);
        setFilteredAnalyses(response.data);
        calculateStats(response.data);
      } catch (error) {
        console.warn('Using mock data for Laboratory Analysis');
        const mockData = [
          { 
            id: 'ANL-001', requestId: 'FR-001', caseId: 'CASE-045', testType: 'DNA Profiling', 
            status: 'Completed', priority: 'High', submittedAt: '2024-02-15', startedAt: '2024-02-16', 
            completedAt: '2024-02-28', analyst: 'Dr. Sharma', parameters: ['STR Analysis', 'Mitochondrial DNA'],
            results: 'Match found with suspect’s DNA (99.98% probability)', qualityScore: 98,
            comments: 'Samples were intact; analysis completed without issues.'
          },
          { 
            id: 'ANL-002', requestId: 'FR-002', caseId: 'CASE-089', testType: 'Toxicology', 
            status: 'In Progress', priority: 'Urgent', submittedAt: '2024-03-01', startedAt: '2024-03-02', 
            completedAt: null, analyst: 'Dr. Verma', parameters: ['Blood Alcohol', 'Drug Screen (GC-MS)'],
            results: null, qualityScore: null,
            comments: 'Awaiting additional samples for confirmation.'
          },
          { 
            id: 'ANL-003', requestId: 'FR-003', caseId: 'CASE-012', testType: 'Ballistics', 
            status: 'Pending', priority: 'Medium', submittedAt: '2024-03-05', startedAt: null, 
            completedAt: null, analyst: null, parameters: ['Firearm ID', 'Bullet Trajectory'],
            results: null, qualityScore: null,
            comments: 'Sample received; awaiting analyst assignment.'
          },
          { 
            id: 'ANL-004', requestId: 'FR-004', caseId: 'CASE-078', testType: 'Fingerprint Analysis', 
            status: 'On Hold', priority: 'Low', submittedAt: '2024-02-20', startedAt: '2024-02-22', 
            completedAt: null, analyst: 'Ms. Gupta', parameters: ['Latent Print', 'AFIS Search'],
            results: null, qualityScore: null,
            comments: 'Additional exemplars requested from police.'
          },
          { 
            id: 'ANL-005', requestId: 'FR-005', caseId: 'CASE-101', testType: 'Digital Forensics', 
            status: 'In Progress', priority: 'High', submittedAt: '2024-03-03', startedAt: '2024-03-04', 
            completedAt: null, analyst: 'Mr. Singh', parameters: ['Data Recovery', 'Metadata Analysis'],
            results: null, qualityScore: null,
            comments: 'Encrypted drive – advanced tools in use.'
          },
        ];
        setAnalyses(mockData);
        setFilteredAnalyses(mockData);
        calculateStats(mockData);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const calculateStats = (data) => {
    const pending = data.filter(a => a.status === 'Pending').length;
    const inProgress = data.filter(a => a.status === 'In Progress').length;
    const completed = data.filter(a => a.status === 'Completed').length;
    setStats({
      total: data.length,
      pending,
      inProgress,
      completed,
    });
  };

  useEffect(() => {
    let filtered = analyses;
    if (searchTerm) {
      filtered = filtered.filter(a => 
        a.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.caseId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.testType.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (a.analyst && a.analyst.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    if (statusFilter !== 'all') {
      filtered = filtered.filter(a => a.status === statusFilter);
    }
    setFilteredAnalyses(filtered);
  }, [searchTerm, statusFilter, analyses]);

  const handleViewDetails = (analysis) => {
    setSelectedAnalysis(analysis);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedAnalysis(null);
  };

  // Updated chart colours to purple/indigo
  const testTypeData = [
    { name: 'DNA', value: 24, color: '#8B5CF6' },      // purple
    { name: 'Toxicology', value: 18, color: '#6366F1' }, // indigo
    { name: 'Ballistics', value: 12, color: '#3B82F6' }, // blue (kept as it's fine)
    { name: 'Fingerprint', value: 15, color: '#A78BFA' }, // light purple
    { name: 'Digital', value: 10, color: '#F59E0B' },    // amber
  ];

  const statusPieData = [
    { name: 'Pending', value: stats.pending, color: '#F59E0B' },
    { name: 'In Progress', value: stats.inProgress, color: '#8B5CF6' }, // purple
    { name: 'Completed', value: stats.completed, color: '#10B981' },
  ].filter(item => item.value > 0);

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
        {/* Header with glass effect – purple theme */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-white/30 backdrop-blur-sm border border-white/40 p-6 shadow-xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"></div>
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <FlaskConical className="h-8 w-8 text-purple-600" />
                Laboratory Analysis
              </h1>
              <p className="text-gray-600 mt-1">Manage forensic tests, track analysis progress, and view results</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-purple-100/70 rounded-full border border-purple-200 shadow-sm">
              <Beaker className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-800">Active Analysis</span>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards – with left line and purple accent */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-purple-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-gray-500">Total Analyses</p>
            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-amber-600">Pending</p>
            <p className="text-2xl font-bold text-amber-700">{stats.pending}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-indigo-600">In Progress</p>
            <p className="text-2xl font-bold text-indigo-700">{stats.inProgress}</p>
          </div>
          <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl shadow-md border border-white/30 p-5 overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 group-hover:w-1.5 transition-all"></div>
            <p className="text-sm text-emerald-600">Completed</p>
            <p className="text-2xl font-bold text-emerald-700">{stats.completed}</p>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-md p-4 border border-gray-100">
            <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <Microscope className="h-4 w-4 text-purple-500" />
              Test Type Distribution
            </h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={testTypeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#8B5CF6" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-white rounded-2xl shadow-md p-4 border border-gray-100">
            <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-500" />
              Status Distribution
            </h3>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" label>
                  {statusPieData.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by ID, case, test type, or analyst..."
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
            <option value="On Hold">On Hold</option>
          </select>
        </div>

        {/* Analysis Table */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Case ID</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Test Type</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Analyst</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredAnalyses.map((analysis) => {
                  const StatusIcon = getStatusBadge(analysis.status).icon;
                  const statusStyle = getStatusBadge(analysis.status);
                  return (
                    <tr key={analysis.id} className="hover:bg-gray-50 transition">
                      <td className="px-5 py-3 text-sm font-medium text-gray-900">{analysis.id}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{analysis.caseId}</td>
                      <td className="px-5 py-3 text-sm text-gray-800">{analysis.testType}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${statusStyle.bg} ${statusStyle.text}`}>
                          <StatusIcon className="h-3 w-3" />
                          {analysis.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          analysis.priority === 'Urgent' ? 'bg-rose-100 text-rose-700' :
                          analysis.priority === 'High' ? 'bg-orange-100 text-orange-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {analysis.priority}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-sm text-gray-600">{analysis.analyst || '—'}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">{formatDate(analysis.submittedAt)}</td>
                      <td className="px-5 py-3">
                        <button
                          onClick={() => handleViewDetails(analysis)}
                          className="text-purple-600 hover:text-purple-800 transition"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredAnalyses.length === 0 && (
              <div className="text-center py-10">
                <FlaskConical className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500">No laboratory analyses found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Analysis Details Modal – purple theme */}
      <AnimatePresence>
        {showModal && selectedAnalysis && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeModal}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <FlaskConical className="h-5 w-5 text-purple-600" />
                  <h2 className="text-xl font-bold text-gray-800">Analysis Details</h2>
                </div>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                  <XCircle className="h-5 w-5" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-xs text-gray-500">Analysis ID</p><p className="font-medium">{selectedAnalysis.id}</p></div>
                  <div><p className="text-xs text-gray-500">Request ID</p><p className="font-medium">{selectedAnalysis.requestId}</p></div>
                  <div><p className="text-xs text-gray-500">Case ID</p><p className="font-medium">{selectedAnalysis.caseId}</p></div>
                  <div><p className="text-xs text-gray-500">Test Type</p><p className="font-medium">{selectedAnalysis.testType}</p></div>
                  <div><p className="text-xs text-gray-500">Status</p><p className="font-medium">{selectedAnalysis.status}</p></div>
                  <div><p className="text-xs text-gray-500">Priority</p><p className="font-medium">{selectedAnalysis.priority}</p></div>
                  <div><p className="text-xs text-gray-500">Analyst</p><p className="font-medium">{selectedAnalysis.analyst || 'Not assigned'}</p></div>
                  <div><p className="text-xs text-gray-500">Submitted</p><p className="font-medium">{formatDate(selectedAnalysis.submittedAt)}</p></div>
                  {selectedAnalysis.startedAt && <div><p className="text-xs text-gray-500">Started</p><p className="font-medium">{formatDate(selectedAnalysis.startedAt)}</p></div>}
                  {selectedAnalysis.completedAt && <div><p className="text-xs text-gray-500">Completed</p><p className="font-medium">{formatDate(selectedAnalysis.completedAt)}</p></div>}
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Parameters</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedAnalysis.parameters.map((param, idx) => (
                      <span key={idx} className="px-2 py-1 bg-gray-100 rounded-lg text-xs">{param}</span>
                    ))}
                  </div>
                </div>
                {selectedAnalysis.results && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Results</p>
                    <div className="bg-gray-50 p-3 rounded-xl text-sm">{selectedAnalysis.results}</div>
                  </div>
                )}
                {selectedAnalysis.qualityScore && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Quality Score</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${selectedAnalysis.qualityScore}%` }}></div>
                      </div>
                      <span className="text-sm font-bold text-purple-600">{selectedAnalysis.qualityScore}%</span>
                    </div>
                  </div>
                )}
                {selectedAnalysis.comments && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Comments</p>
                    <p className="text-sm text-gray-600">{selectedAnalysis.comments}</p>
                  </div>
                )}
              </div>
              <div className="border-t border-gray-100 p-5 flex justify-end gap-3">
                <button onClick={closeModal} className="px-4 py-2 border border-gray-200 rounded-xl hover:bg-gray-50 transition">Close</button>
                <button className="px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition">Update Status</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LaboratoryAnalysis;
