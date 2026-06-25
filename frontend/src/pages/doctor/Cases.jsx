import { useState, useEffect, useCallback } from 'react';
import { 
  Search, Eye, FileText, AlertCircle, CheckCircle, 
  TrendingUp, ChevronLeft, ChevronRight, PlusCircle, Activity, Users, RefreshCw, 
  X, Clock, Calendar, User, Stethoscope, AlertTriangle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { useAuth } from '../../hooks/useAuth';
import { getStableUserId } from '../../services/clinicService';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// ---- Helpers ----
const getAllCases = () => {
  const stored = localStorage.getItem('patient_cases');
  return stored ? JSON.parse(stored) : [];
};

const saveCases = (cases) => {
  localStorage.setItem('patient_cases', JSON.stringify(cases));
  window.dispatchEvent(new CustomEvent('caseDataUpdated'));
};

const generateMonthlyData = (cases) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();
  const last6Months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    last6Months.push(months[d.getMonth()] + (d.getFullYear() !== now.getFullYear() ? ` ${d.getFullYear()}` : ''));
  }
  
  const monthlyMap = new Map();
  last6Months.forEach(month => monthlyMap.set(month, { month, cases: 0, resolved: 0 }));
  
  cases.forEach(c => {
    if (c.createdAt) {
      const date = new Date(c.createdAt);
      const monthKey = months[date.getMonth()] + (date.getFullYear() !== now.getFullYear() ? ` ${date.getFullYear()}` : '');
      if (monthlyMap.has(monthKey)) {
        monthlyMap.get(monthKey).cases += 1;
        if (c.status === 'Closed') monthlyMap.get(monthKey).resolved += 1;
      }
    }
  });
  
  return Array.from(monthlyMap.values());
};

// ---- Component ----
const Cases = () => {
  const { user } = useAuth();
  const doctorId = getStableUserId(user);

  const [cases, setCases] = useState([]);
  const [filteredCases, setFilteredCases] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [patientCaseCounts, setPatientCaseCounts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [monthlyData, setMonthlyData] = useState([]);
  
  const [selectedCase, setSelectedCase] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  
  const itemsPerPage = 5;

  const getDefaultPriority = () => 'Medium';

  // ---- Load cases assigned to this doctor ----
  const loadDoctorCases = useCallback(() => {
    if (!doctorId) {
      console.warn('⚠️ No doctor ID found – clearing cases.');
      setCases([]);
      setPatientCaseCounts([]);
      setMonthlyData([]);
      return;
    }

    setIsLoading(true);
    try {
      const allCases = getAllCases();
      console.log(`📋 All cases: ${allCases.length}, filtering by doctorId: ${doctorId}`);
      
      // Filter cases where doctorId matches the logged-in doctor
      const myCases = allCases.filter(c => String(c.doctorId) === String(doctorId));
      console.log(`📋 My assigned cases: ${myCases.length}`, myCases);
      
      const casesWithDefaults = myCases.map(c => ({
        ...c,
        priority: c.priority || getDefaultPriority(),
        notes: c.notes || [],
        statusHistory: c.statusHistory || []
      }));
      setCases(casesWithDefaults);
      
      const chartData = generateMonthlyData(myCases);
      setMonthlyData(chartData);
      
      // Build patient case counts
      const countsMap = new Map();
      myCases.forEach(c => {
        const pid = c.patientId;
        countsMap.set(pid, (countsMap.get(pid) || 0) + 1);
      });
      const countsArray = Array.from(countsMap.entries()).map(([patientId, count]) => {
        const patientCase = myCases.find(c => c.patientId === patientId);
        return {
          patientId,
          patientName: patientCase?.patientName || 'Unknown',
          caseCount: count
        };
      }).sort((a, b) => b.caseCount - a.caseCount);
      setPatientCaseCounts(countsArray);
    } catch (error) {
      console.error('Error loading doctor cases:', error);
    } finally {
      setIsLoading(false);
    }
  }, [doctorId]);

  const applyFilters = useCallback(() => {
    let filtered = [...cases];
    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter(c => 
        c.id?.toLowerCase().includes(term) || 
        c.title?.toLowerCase().includes(term) ||
        c.patientName?.toLowerCase().includes(term)
      );
    }
    if (statusFilter) filtered = filtered.filter(c => c.status === statusFilter);
    if (priorityFilter) filtered = filtered.filter(c => c.priority === priorityFilter);
    setFilteredCases(filtered);
    setCurrentPage(1);
  }, [cases, search, statusFilter, priorityFilter]);

  useEffect(() => {
    loadDoctorCases();
  }, [loadDoctorCases]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  // ---- Real‑time event listeners ----
  useEffect(() => {
    const handleDataUpdate = () => {
      console.log('📡 Data update event – reloading doctor cases');
      loadDoctorCases();
    };

    window.addEventListener('storage', handleDataUpdate);
    window.addEventListener('caseDataUpdated', handleDataUpdate);
    window.addEventListener('caseDoctorAssigned', handleDataUpdate);

    return () => {
      window.removeEventListener('storage', handleDataUpdate);
      window.removeEventListener('caseDataUpdated', handleDataUpdate);
      window.removeEventListener('caseDoctorAssigned', handleDataUpdate);
    };
  }, [loadDoctorCases]);

  // ---- Stats ----
  const stats = {
    total: cases.length,
    pendingReports: cases.filter(c => c.status !== 'Closed').length,
    closed: cases.filter(c => c.status === 'Closed').length,
  };

  const totalPages = Math.ceil(filteredCases.length / itemsPerPage);
  const paginatedCases = filteredCases.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getPriorityBadge = (priority) => {
    const styles = {
      High: 'bg-red-100 text-red-700 border-red-200',
      Medium: 'bg-amber-100 text-amber-700 border-amber-200',
      Low: 'bg-green-100 text-green-700 border-green-200',
    };
    return styles[priority] || styles.Medium;
  };

  const getStatusBadge = (status) => {
    const styles = {
      'Under Review': 'bg-purple-100 text-purple-700',
      'Investigation': 'bg-blue-100 text-blue-700',
      'Document Verification': 'bg-amber-100 text-amber-700',
      'Closed': 'bg-gray-100 text-gray-700',
    };
    return styles[status] || 'bg-gray-100 text-gray-700';
  };

  const handleUpdateStatus = async (newStatusValue) => {
    if (!selectedCase) return;
    if (newStatusValue === selectedCase.status) return;
    
    setUpdatingStatus(true);
    const allCases = getAllCases();
    const updatedCases = allCases.map(c => {
      if (c.id === selectedCase.id && c.patientId === selectedCase.patientId) {
        const statusHistory = c.statusHistory || [];
        statusHistory.push({
          oldStatus: c.status,
          newStatus: newStatusValue,
          changedBy: user?.name || 'Doctor',
          changedAt: new Date().toISOString()
        });
        return { 
          ...c, 
          status: newStatusValue, 
          lastUpdate: new Date().toISOString(),
          statusHistory: statusHistory
        };
      }
      return c;
    });
    saveCases(updatedCases);
    
    setSelectedCase(prev => ({
      ...prev,
      status: newStatusValue,
      statusHistory: [...(prev.statusHistory || []), {
        oldStatus: prev.status,
        newStatus: newStatusValue,
        changedBy: user?.name || 'Doctor',
        changedAt: new Date().toISOString()
      }]
    }));
    loadDoctorCases();
    setUpdatingStatus(false);
  };

  const handleViewDetails = (caseItem) => {
    setSelectedCase(caseItem);
    setNewNote('');
    setShowDetailsModal(true);
  };

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    const allCases = getAllCases();
    const updatedCases = allCases.map(c => {
      if (c.id === selectedCase.id && c.patientId === selectedCase.patientId) {
        const updatedNotes = [...(c.notes || []), {
          id: Date.now(),
          text: newNote,
          doctorName: user?.name || 'Doctor',
          createdAt: new Date().toISOString()
        }];
        return { ...c, notes: updatedNotes, lastUpdate: new Date().toISOString() };
      }
      return c;
    });
    saveCases(updatedCases);
    setSelectedCase(prev => ({
      ...prev,
      notes: [...(prev.notes || []), {
        id: Date.now(),
        text: newNote,
        doctorName: user?.name || 'Doctor',
        createdAt: new Date().toISOString()
      }]
    }));
    setNewNote('');
    loadDoctorCases();
  };

  const handleGenerateReport = (caseItem) => {
    const reportHtml = `
      <html>
        <head><title>Case Report - ${caseItem.id}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          h1 { color: #0f766e; }
          .header { border-bottom: 2px solid #0f766e; margin-bottom: 20px; }
          .section { margin-bottom: 20px; }
          .label { font-weight: bold; width: 150px; display: inline-block; }
        </style>
        </head>
        <body>
          <div class="header">
            <h1>Medico-Legal Case Report</h1>
            <p>Generated: ${new Date().toLocaleString()}</p>
          </div>
          <div class="section">
            <h3>Case Information</h3>
            <p><span class="label">Case ID:</span> ${caseItem.id}</p>
            <p><span class="label">Patient:</span> ${caseItem.patientName} (ID: ${caseItem.patientId})</p>
            <p><span class="label">Accident Type:</span> ${caseItem.accidentType}</p>
            <p><span class="label">Injury Type:</span> ${caseItem.injuryType}</p>
            <p><span class="label">Injury Description:</span> ${caseItem.injuryDescription || 'N/A'}</p>
            <p><span class="label">Incident Date:</span> ${new Date(caseItem.date).toLocaleDateString()}</p>
            <p><span class="label">Current Status:</span> ${caseItem.status}</p>
            <p><span class="label">Priority:</span> ${caseItem.priority || 'Not set'}</p>
          </div>
          <div class="section">
            <h3>Status History</h3>
            ${caseItem.statusHistory?.length ? caseItem.statusHistory.map(h => `
              <div style="border-left: 3px solid #0f766e; padding-left: 10px; margin: 5px 0;">
                <p><strong>${h.changedBy}</strong> changed from <strong>${h.oldStatus}</strong> to <strong>${h.newStatus}</strong> on ${new Date(h.changedAt).toLocaleString()}</p>
              </div>
            `).join('') : '<p>No status changes recorded.</p>'}
          </div>
          <div class="section">
            <h3>Doctor Notes</h3>
            ${caseItem.notes?.length ? caseItem.notes.map(n => `
              <div style="border-left: 3px solid #0f766e; padding-left: 10px; margin: 10px 0;">
                <p><strong>Dr. ${n.doctorName}</strong> - ${new Date(n.createdAt).toLocaleString()}</p>
                <p>${n.text}</p>
              </div>
            `).join('') : '<p>No notes added yet.</p>'}
          </div>
          <footer style="margin-top: 40px; font-size: 12px; color: gray;">Confidential medical report</footer>
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    win.document.write(reportHtml);
    win.document.close();
    win.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Medical workspace</p>
          <h1 className="text-2xl font-bold text-gray-800">Case Management</h1>
          <p className="text-sm text-gray-500 mt-1">Review and update medico-legal cases of your assigned patients.</p>
        </div>
        <Button onClick={() => loadDoctorCases()} disabled={isLoading} variant="outline" className="flex items-center gap-2">
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Assigned Cases</p><p className="text-2xl font-bold text-gray-800">{stats.total}</p></div>
            <Activity className="h-5 w-5 text-[#077cae]" />
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Pending Reports</p><p className="text-2xl font-bold text-amber-600">{stats.pendingReports}</p></div>
            <FileText className="h-5 w-5 text-amber-600" />
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Closed Cases</p><p className="text-2xl font-bold text-emerald-600">{stats.closed}</p></div>
            <CheckCircle className="h-5 w-5 text-emerald-600" />
          </CardContent>
        </Card>
      </div>

      {/* Cases per Patient Summary */}
      {patientCaseCounts.length > 0 && (
        <Card className="border-0 shadow-md bg-white">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Users className="h-5 w-5 text-[#077cae]" />
              Cases per Patient
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr><th className="text-left py-2 px-3">Patient Name</th><th className="text-left py-2 px-3">Patient ID</th><th className="text-left py-2 px-3">Cases</th></tr>
                </thead>
                <tbody>
                  {patientCaseCounts.map(item => (
                    <tr key={item.patientId} className="border-b hover:bg-gray-50">
                      <td className="py-2 px-3">{item.patientName}</td>
                      <td className="py-2 px-3 font-mono text-xs">{item.patientId}</td>
                      <td className="py-2 px-3"><span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-medium">{item.caseCount}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dynamic Case Trend Chart */}
      <Card className="border-0 shadow-md bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#077cae]" />
            Case Trend (Last 6 Months)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {monthlyData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-gray-400">No case data available for chart</div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="caseGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#077cae" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#077cae" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="cases" stroke="#077cae" fill="url(#caseGradient)" name="Cases" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input placeholder="Search by case ID, patient, or title..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 border rounded-lg bg-white text-sm">
          <option value="">Select Status</option>
          <option value="Under Review">Under Review</option>
          <option value="Investigation">Investigation</option>
          <option value="Document Verification">Document Verification</option>
          <option value="Closed">Closed</option>
        </select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="px-3 py-2 border rounded-lg bg-white text-sm">
          <option value="">Select Priority</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <Button variant="outline" onClick={() => { setSearch(''); setStatusFilter(''); setPriorityFilter(''); }}>Clear Filters</Button>
      </div>

      {/* Cases Table */}
      <Card className="border-0 shadow-md bg-white">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left py-3 px-4">Case ID</th>
                <th className="text-left py-3 px-4">Patient</th>
                <th className="text-left py-3 px-4">Case Type</th>
                <th className="text-left py-3 px-4">Priority</th>
                <th className="text-left py-3 px-4">Status</th>
                <th className="text-left py-3 px-4">Created</th>
                <th className="text-left py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedCases.map(c => (
                <tr key={c.id} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4 font-medium">{c.id}</td>
                  <td className="py-3 px-4">{c.patientName}</td>
                  <td className="py-3 px-4">{c.title || 'Medico-Legal Case'}</td>
                  <td className="py-3 px-4"><span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityBadge(c.priority)}`}>{c.priority}</span></td>
                  <td className="py-3 px-4"><span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(c.status)}`}>{c.status}</span></td>
                  <td className="py-3 px-4 text-gray-500">{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : 'N/A'}</td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2">
                      <button onClick={() => handleViewDetails(c)} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="View Details"><Eye className="h-4 w-4" /></button>
                      <button onClick={() => handleGenerateReport(c)} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded" title="Generate Report"><FileText className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginatedCases.length === 0 && !isLoading && (
                <tr><td colSpan="7" className="text-center py-8 text-gray-500">No cases assigned to you yet.</td></tr>
              )}
              {isLoading && (
                <tr><td colSpan="7" className="text-center py-8 text-gray-500">Loading cases...</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /> Prev</Button>
          <span className="px-4 py-2 text-sm text-gray-700">Page {currentPage} of {totalPages}</span>
          <Button variant="outline" onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages}>Next <ChevronRight className="h-4 w-4" /></Button>
        </div>
      )}

      {/* Case Details Modal with Status Update */}
      {showDetailsModal && selectedCase && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Case Details: {selectedCase.id}</h2>
              <button onClick={() => setShowDetailsModal(false)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6 space-y-6">
              {/* Patient Info */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold text-gray-700 flex items-center gap-2"><User className="h-4 w-4" /> Patient</h3>
                  <p className="text-sm mt-1"><span className="font-medium">Name:</span> {selectedCase.patientName}</p>
                  <p className="text-sm"><span className="font-medium">ID:</span> {selectedCase.patientId}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-700 flex items-center gap-2"><Calendar className="h-4 w-4" /> Incident</h3>
                  <p className="text-sm mt-1"><span className="font-medium">Date:</span> {new Date(selectedCase.date).toLocaleDateString()}</p>
                  <p className="text-sm"><span className="font-medium">Accident Type:</span> {selectedCase.accidentType}</p>
                  <p className="text-sm"><span className="font-medium">Injury:</span> {selectedCase.injuryType}</p>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-700">Injury Description</h3>
                <p className="text-sm text-gray-600 mt-1">{selectedCase.injuryDescription || 'N/A'}</p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-700">Incident Details</h3>
                <p className="text-sm text-gray-600 mt-1">{selectedCase.description || 'N/A'}</p>
              </div>

              {/* Status Update Section */}
              <div className="border-t pt-4">
                <h3 className="font-semibold text-gray-700 flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> Case Status</h3>
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex-1">
                    <select
                      value={selectedCase.status}
                      onChange={(e) => handleUpdateStatus(e.target.value)}
                      disabled={updatingStatus}
                      className="w-full p-2 border rounded-lg bg-white text-sm"
                    >
                      <option value="Under Review">Under Review</option>
                      <option value="Investigation">Investigation</option>
                      <option value="Document Verification">Document Verification</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                  {updatingStatus && <span className="text-sm text-gray-500">Updating...</span>}
                </div>
                <p className="text-xs text-gray-400 mt-1">Changing status will log the update in the status history.</p>
              </div>

              {/* Status History */}
              {selectedCase.statusHistory && selectedCase.statusHistory.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-700">Status History</h3>
                  <div className="space-y-2 mt-2 max-h-40 overflow-y-auto text-sm">
                    {selectedCase.statusHistory.map((h, idx) => (
                      <div key={idx} className="bg-gray-50 p-2 rounded">
                        <p className="text-xs text-gray-500">{new Date(h.changedAt).toLocaleString()} by {h.changedBy}</p>
                        <p className="text-xs">{h.oldStatus} → <strong>{h.newStatus}</strong></p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Doctor Notes */}
              <div>
                <h3 className="font-semibold text-gray-700 flex items-center gap-2"><Stethoscope className="h-4 w-4" /> Doctor Notes</h3>
                <div className="space-y-2 mt-2 max-h-60 overflow-y-auto">
                  {selectedCase.notes?.length ? selectedCase.notes.map(note => (
                    <div key={note.id} className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500">Dr. {note.doctorName} - {new Date(note.createdAt).toLocaleString()}</p>
                      <p className="text-sm mt-1">{note.text}</p>
                    </div>
                  )) : <p className="text-sm text-gray-400">No notes added yet.</p>}
                </div>
                <div className="mt-3">
                  <Textarea rows="3" placeholder="Add a note..." value={newNote} onChange={(e) => setNewNote(e.target.value)} className="text-sm" />
                  <Button onClick={handleAddNote} disabled={!newNote.trim()} className="mt-2 bg-teal-600 hover:bg-teal-700 text-white">Add Note</Button>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button variant="outline" onClick={() => setShowDetailsModal(false)}>Close</Button>
                <Button onClick={() => handleGenerateReport(selectedCase)} className="bg-emerald-600 hover:bg-emerald-700 text-white">Generate Full Report</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cases;