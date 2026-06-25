import { useState, useEffect } from 'react';
import { 
  Search, Filter, Eye, ChevronLeft, ChevronRight, 
  AlertCircle, CheckCircle, Clock, FolderOpen, 
  Activity, Users, FileText, Calendar
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { getCases } from '../../services/localStorageService';

const CaseManagement = () => {
  const [cases, setCases] = useState([]);
  const [filteredCases, setFilteredCases] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCase, setSelectedCase] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const itemsPerPage = 10;

  useEffect(() => {
    loadCases();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [cases, search, filterStatus]);

  const loadCases = () => {
    const allCases = getCases();
    setCases(allCases);
  };

  const applyFilters = () => {
    let filtered = [...cases];
    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter(c => 
        c.id?.toLowerCase().includes(term) ||
        c.title?.toLowerCase().includes(term) ||
        c.patientName?.toLowerCase().includes(term)
      );
    }
    if (filterStatus) {
      filtered = filtered.filter(c => c.status === filterStatus);
    }
    setFilteredCases(filtered);
    setCurrentPage(1);
  };

  const statusOptions = ['All', 'Open', 'In Progress', 'Under Review', 'Investigation', 'Document Verification', 'Closed'];
  
  const getStatusColor = (status) => {
    const colors = {
      'Open': 'bg-blue-100 text-blue-700',
      'In Progress': 'bg-amber-100 text-amber-700',
      'Under Review': 'bg-purple-100 text-purple-700',
      'Investigation': 'bg-indigo-100 text-indigo-700',
      'Document Verification': 'bg-orange-100 text-orange-700',
      'Closed': 'bg-emerald-100 text-emerald-700'
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getStatusIcon = (status) => {
    if (status === 'Closed') return <CheckCircle className="h-4 w-4" />;
    if (status === 'In Progress' || status === 'Investigation') return <Clock className="h-4 w-4" />;
    return <AlertCircle className="h-4 w-4" />;
  };

  const stats = {
    total: cases.length,
    active: cases.filter(c => c.status !== 'Closed').length,
    closed: cases.filter(c => c.status === 'Closed').length,
    underReview: cases.filter(c => c.status === 'Under Review').length
  };

  const totalPages = Math.ceil(filteredCases.length / itemsPerPage);
  const paginatedCases = filteredCases.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleViewDetails = (caseItem) => {
    setSelectedCase(caseItem);
    setShowDetails(true);
  };

  return (
    <div className="bg-blue-50 min-h-screen p-6 space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Administration</p>
        <h1 className="text-2xl font-bold text-gray-800">Case Management</h1>
        <p className="text-sm text-gray-500 mt-1">Monitor all medico-legal cases across the platform</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Total Cases</p><p className="text-2xl font-bold text-gray-800">{stats.total}</p></div>
            <div className="p-2 bg-blue-100 rounded-lg"><FolderOpen className="h-5 w-5 text-blue-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Active Cases</p><p className="text-2xl font-bold text-amber-600">{stats.active}</p></div>
            <div className="p-2 bg-amber-100 rounded-lg"><Activity className="h-5 w-5 text-amber-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Closed Cases</p><p className="text-2xl font-bold text-emerald-600">{stats.closed}</p></div>
            <div className="p-2 bg-emerald-100 rounded-lg"><CheckCircle className="h-5 w-5 text-emerald-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Under Review</p><p className="text-2xl font-bold text-purple-600">{stats.underReview}</p></div>
            <div className="p-2 bg-purple-100 rounded-lg"><Users className="h-5 w-5 text-purple-600" /></div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-md bg-white">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Search by Case ID, Title, or Patient..." 
                value={search} 
                onChange={(e) => setSearch(e.target.value)} 
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500" 
              />
            </div>
            <select 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)} 
              className="px-4 py-2 border rounded-lg bg-white"
            >
              <option value="">All Status</option>
              {statusOptions.filter(s => s !== 'All').map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Cases Table */}
      <Card className="border-0 shadow-md bg-white">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Case ID</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Title</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Patient</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Stage</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Last Updated</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedCases.map(c => (
                <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 font-medium text-gray-800">{c.id}</td>
                  <td className="py-3 px-4 text-gray-700">{c.title}</td>
                  <td className="py-3 px-4 text-gray-600">{c.patientName || 'N/A'}</td>
                  <td className="py-3 px-4 text-gray-600">{c.stage || 'N/A'}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(c.status)}`}>
                      {getStatusIcon(c.status)} {c.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-500">{c.lastUpdate || new Date(c.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 px-4">
                    <button onClick={() => handleViewDetails(c)} className="text-blue-600 hover:bg-blue-50 p-1 rounded" title="View Details">
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {paginatedCases.length === 0 && (
                <tr><td colSpan="7" className="text-center py-8 text-gray-500">No cases found</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button 
            onClick={() => setCurrentPage(p => Math.max(1, p-1))} 
            disabled={currentPage === 1} 
            className="px-3 py-1 border rounded-lg disabled:opacity-50 hover:bg-white"
          >
            Prev
          </button>
          <span className="px-4 py-1 bg-blue-600 text-white rounded-lg">{currentPage}</span>
          <button 
            onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} 
            disabled={currentPage === totalPages} 
            className="px-3 py-1 border rounded-lg disabled:opacity-50 hover:bg-white"
          >
            Next
          </button>
        </div>
      )}

      {/* Case Details Modal */}
      {showDetails && selectedCase && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-800">Case Details: {selectedCase.id}</h3>
              <button onClick={() => setShowDetails(false)} className="p-1 hover:bg-gray-100 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div><p className="text-xs text-gray-500">Title</p><p className="font-medium">{selectedCase.title}</p></div>
                <div><p className="text-xs text-gray-500">Patient Name</p><p className="font-medium">{selectedCase.patientName || 'N/A'}</p></div>
                <div><p className="text-xs text-gray-500">Stage</p><p className="font-medium">{selectedCase.stage || 'N/A'}</p></div>
                <div><p className="text-xs text-gray-500">Status</p><span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedCase.status)}`}>{getStatusIcon(selectedCase.status)} {selectedCase.status}</span></div>
                <div><p className="text-xs text-gray-500">Created Date</p><p className="font-medium">{new Date(selectedCase.createdAt).toLocaleDateString()}</p></div>
                <div><p className="text-xs text-gray-500">Last Updated</p><p className="font-medium">{selectedCase.lastUpdate || new Date(selectedCase.updatedAt).toLocaleDateString()}</p></div>
              </div>
              {selectedCase.description && (
                <div><p className="text-xs text-gray-500">Description</p><p className="text-sm">{selectedCase.description}</p></div>
              )}
              {selectedCase.reports && selectedCase.reports.length > 0 && (
                <div><p className="text-xs text-gray-500 mb-2">Reports ({selectedCase.reports.length})</p><div className="space-y-1">{selectedCase.reports.map((r, idx) => (<div key={idx} className="flex items-center gap-2 text-sm"><FileText className="h-3 w-3 text-blue-500" />{r.name}</div>))}</div></div>
              )}
            </div>
            <div className="sticky bottom-0 bg-gray-50 p-4 border-t flex justify-end">
              <button onClick={() => setShowDetails(false)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Close</button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
};

export default CaseManagement;
