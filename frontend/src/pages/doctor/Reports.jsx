import { useState, useEffect, useCallback } from 'react';
import { 
  FileText, Search, Eye, Edit, CheckCircle, Download, Clock, AlertCircle, 
  Plus, X, Calendar, User, FolderOpen, RefreshCw, Save, Printer
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getStableUserId } from '../../services/clinicService';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';

// Helper: get all cases
const getAllCases = () => {
  const stored = localStorage.getItem('patient_cases');
  return stored ? JSON.parse(stored) : [];
};

// Helper: save cases
const saveCases = (cases) => {
  localStorage.setItem('patient_cases', JSON.stringify(cases));
  window.dispatchEvent(new CustomEvent('caseDataUpdated'));
};

const Reports = () => {
  const { user } = useAuth();
  const doctorId = getStableUserId(user);

  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingReport, setEditingReport] = useState(null);
  const [newReport, setNewReport] = useState({
    title: '',
    type: 'Medical',
    content: '',
    caseId: '',
    caseTitle: '',
    patientName: '',
    patientId: ''
  });
  const [availableCases, setAvailableCases] = useState([]);
  
  const itemsPerPage = 5;

  // Load reports from doctor's cases
  const loadReports = useCallback(() => {
    if (!doctorId) {
      setReports([]);
      return;
    }
    setIsLoading(true);
    try {
      const allCases = getAllCases();
      const myCases = allCases.filter(c => c.doctorId === doctorId);
      setAvailableCases(myCases);
      
      // Extract all reports from cases, adding case and patient info
      const allReports = [];
      myCases.forEach(c => {
        if (c.reports && Array.isArray(c.reports)) {
          c.reports.forEach(r => {
            allReports.push({
              ...r,
              caseId: c.id,
              caseTitle: c.title || 'Medico-Legal Case',
              patientName: c.patientName,
              patientId: c.patientId,
            });
          });
        }
      });
      setReports(allReports);
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setIsLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const stats = {
    total: reports.length,
    draft: reports.filter(r => r.status === 'Draft').length,
    submitted: reports.filter(r => r.status === 'Submitted').length,
    pendingSignoff: reports.filter(r => r.status === 'Pending Sign-off').length,
  };

  const filteredReports = reports.filter(r =>
    (filterStatus === 'all' || r.status === filterStatus) &&
    (r.title?.toLowerCase().includes(search.toLowerCase()) ||
     r.patientName?.toLowerCase().includes(search.toLowerCase()) ||
     r.caseId?.toLowerCase().includes(search.toLowerCase()))
  );

  const totalPages = Math.ceil(filteredReports.length / itemsPerPage);
  const paginated = filteredReports.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getStatusBadge = (status) => {
    const styles = {
      Draft: 'bg-gray-100 text-gray-700',
      Submitted: 'bg-blue-100 text-blue-700',
      'Pending Sign-off': 'bg-amber-100 text-amber-700',
      Approved: 'bg-green-100 text-green-700',
    };
    return styles[status] || 'bg-gray-100 text-gray-700';
  };

  const getStatusIcon = (status) => {
    if (status === 'Draft') return <Clock className="h-3 w-3" />;
    if (status === 'Submitted') return <FileText className="h-3 w-3" />;
    if (status === 'Pending Sign-off') return <AlertCircle className="h-3 w-3" />;
    return <CheckCircle className="h-3 w-3" />;
  };

  // Create new report for a case
  const handleCreateReport = () => {
    if (!newReport.caseId || !newReport.title) {
      alert('Please select a case and enter a title');
      return;
    }
    const selectedCase = availableCases.find(c => c.id === newReport.caseId);
    const reportObj = {
      id: `RPT-${Date.now()}`,
      title: newReport.title,
      type: newReport.type,
      content: newReport.content,
      status: 'Draft',
      createdAt: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0],
      createdBy: user?.name || 'Doctor'
    };
    
    // Add to case's reports array
    const allCases = getAllCases();
    const updatedCases = allCases.map(c => {
      if (c.id === newReport.caseId && c.doctorId === doctorId) {
        const reports = c.reports || [];
        return { ...c, reports: [...reports, reportObj], lastUpdate: new Date().toISOString() };
      }
      return c;
    });
    saveCases(updatedCases);
    loadReports();
    setShowCreateModal(false);
    setNewReport({
      title: '',
      type: 'Medical',
      content: '',
      caseId: '',
      caseTitle: '',
      patientName: '',
      patientId: ''
    });
  };

  // Update report status (submit, etc.)
  const updateReportStatus = (report, newStatus) => {
    const allCases = getAllCases();
    const updatedCases = allCases.map(c => {
      if (c.id === report.caseId && c.doctorId === doctorId) {
        const updatedReports = (c.reports || []).map(r => 
          r.id === report.id ? { ...r, status: newStatus, lastUpdated: new Date().toISOString() } : r
        );
        return { ...c, reports: updatedReports, lastUpdate: new Date().toISOString() };
      }
      return c;
    });
    saveCases(updatedCases);
    loadReports();
  };

  // Edit report content
  const handleEditReport = (report) => {
    setEditingReport(report);
    setNewReport({
      title: report.title,
      type: report.type,
      content: report.content,
      caseId: report.caseId,
    });
    setShowCreateModal(true);
  };

  const saveEditedReport = () => {
    if (!editingReport) return;
    const allCases = getAllCases();
    const updatedCases = allCases.map(c => {
      if (c.id === editingReport.caseId && c.doctorId === doctorId) {
        const updatedReports = (c.reports || []).map(r => 
          r.id === editingReport.id ? { 
            ...r, 
            title: newReport.title,
            type: newReport.type,
            content: newReport.content,
            lastUpdated: new Date().toISOString()
          } : r
        );
        return { ...c, reports: updatedReports, lastUpdate: new Date().toISOString() };
      }
      return c;
    });
    saveCases(updatedCases);
    loadReports();
    setShowCreateModal(false);
    setEditingReport(null);
    setNewReport({
      title: '',
      type: 'Medical',
      content: '',
      caseId: '',
    });
  };

  // Download report as HTML/PDF
  const downloadReport = (report) => {
    const html = `
      <html>
        <head><title>${report.title}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          h1 { color: #0f766e; }
          .header { border-bottom: 2px solid #0f766e; margin-bottom: 20px; }
          .meta { margin-bottom: 10px; }
          .content { margin-top: 20px; white-space: pre-wrap; }
        </style>
        </head>
        <body>
          <div class="header">
            <h1>${report.title}</h1>
            <p>Generated: ${new Date().toLocaleString()}</p>
          </div>
          <div class="meta">
            <p><strong>Case ID:</strong> ${report.caseId}</p>
            <p><strong>Patient:</strong> ${report.patientName} (${report.patientId})</p>
            <p><strong>Report Type:</strong> ${report.type}</p>
            <p><strong>Status:</strong> ${report.status}</p>
            <p><strong>Created:</strong> ${report.createdAt}</p>
          </div>
          <div class="content">
            <h3>Report Content</h3>
            <p>${report.content || 'No content provided.'}</p>
          </div>
          <footer style="margin-top: 40px; font-size: 12px; color: gray;">Confidential medical report</footer>
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
    win.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Medical workspace</p>
          <h1 className="text-2xl font-bold text-gray-800">Medical Reports</h1>
          <p className="text-sm text-gray-500 mt-1">Create, review, and submit reports for medico-legal cases</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => { setEditingReport(null); setNewReport({ title: '', type: 'Medical', content: '', caseId: '' }); setShowCreateModal(true); }} className="bg-teal-600 hover:bg-teal-700 text-white">
            <Plus className="h-4 w-4 mr-1" /> New Report
          </Button>
          <Button onClick={loadReports} disabled={isLoading} variant="outline">
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white rounded-xl shadow-md p-4 flex items-center justify-between">
          <div><p className="text-xs text-gray-500">Total Reports</p><p className="text-2xl font-bold text-gray-800">{stats.total}</p></div>
          <FileText className="h-5 w-5 text-[#077cae]" />
        </div>
        <div className="bg-white rounded-xl shadow-md p-4 flex items-center justify-between">
          <div><p className="text-xs text-gray-500">Draft</p><p className="text-2xl font-bold text-amber-600">{stats.draft}</p></div>
          <Clock className="h-5 w-5 text-amber-600" />
        </div>
        <div className="bg-white rounded-xl shadow-md p-4 flex items-center justify-between">
          <div><p className="text-xs text-gray-500">Submitted</p><p className="text-2xl font-bold text-blue-600">{stats.submitted}</p></div>
          <FileText className="h-5 w-5 text-blue-600" />
        </div>
        <div className="bg-white rounded-xl shadow-md p-4 flex items-center justify-between">
          <div><p className="text-xs text-gray-500">Pending Sign-off</p><p className="text-2xl font-bold text-purple-600">{stats.pendingSignoff}</p></div>
          <AlertCircle className="h-5 w-5 text-purple-600" />
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by title, patient, or case ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#077cae]"
          />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-3 py-2 border rounded-lg bg-white">
          <option value="all">All Status</option>
          <option value="Draft">Draft</option>
          <option value="Submitted">Submitted</option>
          <option value="Pending Sign-off">Pending Sign-off</option>
        </select>
        <button
          onClick={() => { setSearch(''); setFilterStatus('all'); }}
          className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
        >
          Clear
        </button>
      </div>

      {/* Reports Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left py-3 px-4">Report ID</th>
                <th className="text-left py-3 px-4">Title</th>
                <th className="text-left py-3 px-4">Patient</th>
                <th className="text-left py-3 px-4">Case ID</th>
                <th className="text-left py-3 px-4">Type</th>
                <th className="text-left py-3 px-4">Status</th>
                <th className="text-left py-3 px-4">Created</th>
                <th className="text-left py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map(report => (
                <tr key={report.id} className="border-b hover:bg-gray-50 transition">
                  <td className="py-3 px-4 font-medium text-gray-800">{report.id}</td>
                  <td className="py-3 px-4 text-gray-700">{report.title}</td>
                  <td className="py-3 px-4 text-gray-600">{report.patientName}</td>
                  <td className="py-3 px-4 text-gray-600">{report.caseId}</td>
                  <td className="py-3 px-4 text-gray-600">{report.type}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(report.status)}`}>
                      {getStatusIcon(report.status)} {report.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-500">{report.createdAt}</td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2 flex-wrap">
                      <button onClick={() => downloadReport(report)} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded" title="Download"><Download className="h-4 w-4" /></button>
                      {report.status === 'Draft' && (
                        <>
                          <button onClick={() => handleEditReport(report)} className="p-1 text-amber-600 hover:bg-amber-50 rounded" title="Edit"><Edit className="h-4 w-4" /></button>
                          <button onClick={() => updateReportStatus(report, 'Submitted')} className="p-1 text-green-600 hover:bg-green-50 rounded" title="Submit"><CheckCircle className="h-4 w-4" /></button>
                        </>
                      )}
                      {report.status === 'Submitted' && (
                        <button onClick={() => updateReportStatus(report, 'Pending Sign-off')} className="p-1 text-purple-600 hover:bg-purple-50 rounded" title="Request Sign-off"><AlertCircle className="h-4 w-4" /></button>
                      )}
                      <button onClick={() => window.open(`/doctor/reports/${report.id}`, '_blank')} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="View"><Eye className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && !isLoading && (
                <tr>
                  <td colSpan="8" className="text-center py-8 text-gray-500">No reports found. Create a new report from a case.</td>
                </tr>
              )}
              {isLoading && (
                <tr><td colSpan="8" className="text-center py-8 text-gray-500">Loading reports...</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage === 1} className="px-3 py-1 border rounded-lg disabled:opacity-50 hover:bg-gray-50">Previous</button>
          <span className="px-4 py-1 text-gray-700">Page {currentPage} of {totalPages}</span>
          <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages} className="px-3 py-1 border rounded-lg disabled:opacity-50 hover:bg-gray-50">Next</button>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">{editingReport ? 'Edit Report' : 'Create New Report'}</h2>
              <button onClick={() => setShowCreateModal(false)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Case *</label>
                <select
                  value={newReport.caseId}
                  onChange={(e) => {
                    const selectedCase = availableCases.find(c => c.id === e.target.value);
                    setNewReport({
                      ...newReport,
                      caseId: e.target.value,
                      patientName: selectedCase?.patientName,
                      patientId: selectedCase?.patientId,
                      caseTitle: selectedCase?.title
                    });
                  }}
                  disabled={!!editingReport}
                  className="w-full p-2 border rounded-lg bg-white"
                  required
                >
                  <option value="">Select a case</option>
                  {availableCases.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.id} - {c.patientName} ({c.title || 'Medico-Legal Case'})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Report Title *</label>
                <Input value={newReport.title} onChange={(e) => setNewReport({...newReport, title: e.target.value})} placeholder="e.g., Initial Medical Assessment" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Report Type</label>
                <select value={newReport.type} onChange={(e) => setNewReport({...newReport, type: e.target.value})} className="w-full p-2 border rounded-lg bg-white">
                  <option value="Medical">Medical</option>
                  <option value="Radiology">Radiology</option>
                  <option value="Lab">Lab</option>
                  <option value="Psychiatric">Psychiatric</option>
                  <option value="Forensic">Forensic</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Report Content</label>
                <Textarea rows="8" value={newReport.content} onChange={(e) => setNewReport({...newReport, content: e.target.value})} placeholder="Write the report details here..." />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
                <Button onClick={editingReport ? saveEditedReport : handleCreateReport} className="bg-teal-600 hover:bg-teal-700 text-white">
                  {editingReport ? 'Save Changes' : 'Create Report'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;