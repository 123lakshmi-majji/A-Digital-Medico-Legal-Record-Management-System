import { useState, useEffect, useCallback } from 'react';
import { 
  FileText, Plus, Search, Download, Trash2, Eye, 
  Filter, Calendar, Users, Activity, CheckCircle, 
  X, Edit2, Printer, FileSpreadsheet, Clock,
  Database, Microscope, Stethoscope, BookOpen
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { getReports, addReport, updateReport, deleteReport, addAuditLog } from '../../services/adminStorageService';
import { clinicService } from '../../services/clinicService';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

// ---- Transform helpers ----
const recordToReport = (record) => ({
  id: `record-${record.id}`,
  title: record.title || 'Medical Record',
  caseId: record.caseId || record.patientId || '',
  reportType: 'Medical Record',
  generatedBy: record.doctorName || 'Unknown Doctor',
  status: record.status === 'Finalized' ? 'Finalized' : 'Draft',
  description: record.notes || record.diagnosis || '',
  createdAt: record.updatedAt || record.createdAt || new Date().toISOString(),
  source: 'Medical Record',
  originalData: record,
});

const labTestToReport = (test) => ({
  id: `lab-${test.id}`,
  title: test.testName || 'Lab Test',
  caseId: test.patientId || '',
  reportType: 'Lab Report',
  generatedBy: test.doctorName || 'Lab Specialist',
  status: test.status === 'Completed' ? 'Finalized' : 'Pending Review',
  description: test.resultNotes || test.description || '',
  createdAt: test.updatedAt || test.requestedDate || new Date().toISOString(),
  source: 'Lab Report',
  originalData: test,
});

const ReportManagement = () => {
  const { user } = useAuth();
  const adminId = user?.id || 'admin';

  const [allRecords, setAllRecords] = useState([]);
  const [filteredRecords, setFilteredRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSource, setFilterSource] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: '',
    caseId: '',
    reportType: 'Medical',
    generatedBy: '',
    status: 'Draft',
    description: ''
  });

  // ---- Load all data sources ----
  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      let manualRecords = getReports();
      if (!Array.isArray(manualRecords)) manualRecords = [];
      const manualMapped = manualRecords.map(r => ({ ...r, source: 'Manual' }));

      let records = [];
      try {
        records = await clinicService.getRecords({});
        if (!Array.isArray(records)) records = [];
      } catch (e) { console.warn('Failed to load records:', e); }
      const recordReports = records.map(recordToReport);

      let labTests = [];
      try {
        labTests = await clinicService.getLabTests({});
        if (!Array.isArray(labTests)) labTests = [];
      } catch (e) { console.warn('Failed to load lab tests:', e); }
      const labReports = labTests.map(labTestToReport);

      const merged = [...manualMapped, ...recordReports, ...labReports];
      merged.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAllRecords(merged);
    } catch (error) {
      console.error('Failed to load records:', error);
      const manual = getReports();
      const safeManual = Array.isArray(manual) ? manual : [];
      setAllRecords(safeManual.map(r => ({ ...r, source: 'Manual' })));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
    const interval = setInterval(loadAllData, 10000);
    const handleUpdate = () => loadAllData();
    window.addEventListener('recordUpdated', handleUpdate);
    window.addEventListener('labTestUploaded', handleUpdate);
    window.addEventListener('forensicEvidenceUpdated', handleUpdate);
    return () => {
      clearInterval(interval);
      window.removeEventListener('recordUpdated', handleUpdate);
      window.removeEventListener('labTestUploaded', handleUpdate);
      window.removeEventListener('forensicEvidenceUpdated', handleUpdate);
    };
  }, [loadAllData]);

  // ---- Filters ----
  useEffect(() => {
    let filtered = [...allRecords];
    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter(r => 
        r.title?.toLowerCase().includes(term) || 
        r.caseId?.toLowerCase().includes(term) ||
        r.reportType?.toLowerCase().includes(term) ||
        r.generatedBy?.toLowerCase().includes(term) ||
        r.description?.toLowerCase().includes(term)
      );
    }
    if (filterType) filtered = filtered.filter(r => r.reportType === filterType);
    if (filterStatus) filtered = filtered.filter(r => r.status === filterStatus);
    if (filterSource !== 'all') filtered = filtered.filter(r => r.source === filterSource);
    setFilteredRecords(filtered);
  }, [allRecords, search, filterType, filterStatus, filterSource]);

  // ---- Actions with notifications ----
  const handleSubmit = () => {
    if (!formData.title) {
      alert('Record Title is required.');
      return;
    }
    let action = 'created';
    let recordTitle = formData.title;

    if (editingRecord) {
      updateReport({ ...formData, id: editingRecord.id });
      addAuditLog({ action: 'UPDATE_RECORD', details: `Record ${formData.title} updated` });
      action = 'updated';
      recordTitle = formData.title;
    } else {
      addReport(formData);
      addAuditLog({ action: 'CREATE_RECORD', details: `Record ${formData.title} created` });
      action = 'created';
      recordTitle = formData.title;
    }

    // ---- Send notification to admin ----
    addNotification(adminId, {
      title: `Record ${action === 'created' ? 'Created' : 'Updated'}`,
      message: `Manual record "${recordTitle}" has been ${action}.`,
      type: 'success',
      link: '/admin/reports'
    });

    setShowModal(false);
    setEditingRecord(null);
    setFormData({ title: '', caseId: '', reportType: 'Medical', generatedBy: '', status: 'Draft', description: '' });
    loadAllData();
  };

  const handleEdit = (record) => {
    if (record.source !== 'Manual') {
      alert('This record is auto-generated and cannot be edited manually.');
      return;
    }
    setEditingRecord(record);
    setFormData({
      title: record.title || '',
      caseId: record.caseId || '',
      reportType: record.reportType || 'Medical',
      generatedBy: record.generatedBy || '',
      status: record.status || 'Draft',
      description: record.description || ''
    });
    setShowModal(true);
  };

  const handleDelete = (id, title, source) => {
    if (source !== 'Manual') {
      alert('Only manually created records can be deleted.');
      return;
    }
    if (window.confirm(`Delete record "${title}" permanently?`)) {
      deleteReport(id);
      addAuditLog({ action: 'DELETE_RECORD', details: `Record ${title} deleted` });
      loadAllData();

      // ---- Send notification to admin ----
      addNotification(adminId, {
        title: 'Record Deleted',
        message: `Manual record "${title}" has been deleted.`,
        type: 'warning',
        link: '/admin/reports'
      });
    }
  };

  // ---- View Record ----
  const handleView = (record) => {
    setSelectedRecord(record);
    setShowViewModal(true);
  };

  // ---- PDF Generation ----
  const handlePDF = (record) => {
    const content = `
      <html>
        <head>
          <title>${record.title}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; }
            h1 { color: #1e293b; border-bottom: 2px solid #2563eb; padding-bottom: 10px; }
            .meta { display: flex; gap: 20px; flex-wrap: wrap; margin: 20px 0; }
            .meta-item { background: #f1f5f9; padding: 8px 16px; border-radius: 8px; }
            .label { font-weight: bold; color: #475569; }
            .description { background: #f8fafc; padding: 16px; border-radius: 8px; border-left: 4px solid #2563eb; }
          </style>
        </head>
        <body>
          <h1>${record.title}</h1>
          <div class="meta">
            <div class="meta-item"><span class="label">Case ID:</span> ${record.caseId || 'N/A'}</div>
            <div class="meta-item"><span class="label">Type:</span> ${record.reportType}</div>
            <div class="meta-item"><span class="label">Status:</span> ${record.status}</div>
            <div class="meta-item"><span class="label">Generated By:</span> ${record.generatedBy || 'Admin'}</div>
            <div class="meta-item"><span class="label">Created:</span> ${new Date(record.createdAt).toLocaleString()}</div>
            <div class="meta-item"><span class="label">Source:</span> ${record.source}</div>
          </div>
          ${record.description ? `<div class="description"><strong>Description:</strong><br>${record.description}</div>` : ''}
          <p style="margin-top: 40px; color: #94a3b8; font-size: 12px;">Generated from MediLex Record Management System</p>
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    if (win) {
      win.document.write(content);
      win.document.close();
      win.focus();
      win.print();
    } else {
      alert('Please allow popups to print the PDF.');
    }
  };

  // ---- Export CSV ----
  const exportToCSV = () => {
    const headers = ['Title', 'Case ID', 'Type', 'Generated By', 'Status', 'Source', 'Created Date', 'Description'];
    const rows = filteredRecords.map(r => [
      r.title, r.caseId, r.reportType, r.generatedBy, r.status, r.source,
      new Date(r.createdAt).toLocaleDateString(), r.description || ''
    ]);
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `records_${new Date().toISOString().slice(0,19)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ---- Stats ----
  const stats = {
    total: allRecords.length,
    approved: allRecords.filter(r => r.status === 'Finalized' || r.status === 'Approved').length,
    pending: allRecords.filter(r => r.status === 'Pending Review' || r.status === 'Draft').length,
    byType: allRecords.reduce((acc, r) => {
      acc[r.reportType] = (acc[r.reportType] || 0) + 1;
      return acc;
    }, {}),
    bySource: allRecords.reduce((acc, r) => {
      acc[r.source] = (acc[r.source] || 0) + 1;
      return acc;
    }, {})
  };

  const recordTypes = ['Medical', 'Forensic', 'Investigation', 'Court Submission', 'Autopsy', 'Lab Report', 'Medical Record'];
  const statuses = ['Draft', 'Pending Review', 'Approved', 'Rejected', 'Finalized'];
  const sources = ['all', 'Manual', 'Medical Record', 'Lab Report'];

  const getSourceIcon = (source) => {
    if (source === 'Medical Record') return <Stethoscope className="h-4 w-4 text-blue-500" />;
    if (source === 'Lab Report') return <Microscope className="h-4 w-4 text-purple-500" />;
    return <Database className="h-4 w-4 text-gray-500" />;
  };

  return (
    <div className="bg-blue-50 min-h-screen p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Administration</p>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-blue-500" />
            Record Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">Unified view of all records (manual, medical, lab)</p>
        </div>
        <button
          onClick={() => { setEditingRecord(null); setFormData({ title: '', caseId: '', reportType: 'Medical', generatedBy: '', status: 'Draft', description: '' }); setShowModal(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" /> New Record
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Total Records</p><p className="text-2xl font-bold text-gray-800">{stats.total}</p></div>
            <div className="p-2 bg-blue-100 rounded-lg"><FileText className="h-5 w-5 text-blue-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Finalized/Approved</p><p className="text-2xl font-bold text-emerald-600">{stats.approved}</p></div>
            <div className="p-2 bg-emerald-100 rounded-lg"><CheckCircle className="h-5 w-5 text-emerald-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Pending/Draft</p><p className="text-2xl font-bold text-amber-600">{stats.pending}</p></div>
            <div className="p-2 bg-amber-100 rounded-lg"><Clock className="h-5 w-5 text-amber-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Manual</p><p className="text-2xl font-bold text-gray-800">{stats.bySource?.Manual || 0}</p></div>
            <div className="p-2 bg-gray-100 rounded-lg"><Database className="h-5 w-5 text-gray-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Auto‑generated</p><p className="text-2xl font-bold text-gray-800">{(stats.bySource?.['Medical Record'] || 0) + (stats.bySource?.['Lab Report'] || 0)}</p></div>
            <div className="p-2 bg-purple-100 rounded-lg"><Activity className="h-5 w-5 text-purple-600" /></div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-md bg-white">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input type="text" placeholder="Search records..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500" />
            </div>
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="px-4 py-2 border rounded-lg bg-white">
              <option value="">All Types</option>
              {recordTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-4 py-2 border rounded-lg bg-white">
              <option value="">All Status</option>
              {statuses.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={filterSource} onChange={(e) => setFilterSource(e.target.value)} className="px-4 py-2 border rounded-lg bg-white">
              <option value="all">All Sources</option>
              <option value="Manual">Manual</option>
              <option value="Medical Record">Medical Record</option>
              <option value="Lab Report">Lab Report</option>
            </select>
            <button onClick={exportToCSV} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Records Grid */}
      {loading ? (
        <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredRecords.map(record => (
            <Card key={record.id} className="border-0 shadow-md bg-white hover:shadow-lg transition relative">
              <CardContent className="p-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    {getSourceIcon(record.source)}
                    <span className="text-xs text-gray-400">{record.source}</span>
                  </div>
                  {record.source === 'Manual' && (
                    <div className="flex gap-1">
                      <button onClick={() => handleEdit(record)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit2 className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(record.id, record.title, record.source)} className="p-1 text-red-600 hover:bg-red-50 rounded"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  )}
                </div>
                <h3 className="text-md font-bold text-gray-800 mt-1">{record.title}</h3>
                <div className="space-y-2 mt-2 text-xs">
                  <div className="flex justify-between"><span className="text-gray-500">Case ID:</span><span className="font-medium">{record.caseId || 'N/A'}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Type:</span><span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{record.reportType}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Status:</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      record.status === 'Finalized' || record.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' :
                      record.status === 'Pending Review' ? 'bg-amber-100 text-amber-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>{record.status}</span>
                  </div>
                  <div className="flex justify-between"><span className="text-gray-500">Generated By:</span><span>{record.generatedBy || 'Admin'}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Created:</span><span>{new Date(record.createdAt).toLocaleDateString()}</span></div>
                  {record.description && <p className="text-gray-500 mt-1 line-clamp-2">{record.description}</p>}
                </div>
                <div className="flex gap-2 mt-3">
                  <button 
                    onClick={() => handleView(record)}
                    className="flex-1 flex items-center justify-center gap-1 text-blue-600 text-xs border rounded-lg py-1.5 hover:bg-blue-50 transition"
                  >
                    <Eye className="h-3 w-3" /> View
                  </button>
                  <button 
                    onClick={() => handlePDF(record)}
                    className="flex-1 flex items-center justify-center gap-1 text-emerald-600 text-xs border rounded-lg py-1.5 hover:bg-emerald-50 transition"
                  >
                    <Printer className="h-3 w-3" /> PDF
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && filteredRecords.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl shadow-md">
          <FileText className="h-12 w-12 mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500">No records found</p>
          <button onClick={() => { setEditingRecord(null); setFormData({ title: '', caseId: '', reportType: 'Medical', generatedBy: '', status: 'Draft', description: '' }); setShowModal(true); }} className="mt-3 text-blue-600 hover:underline">Create your first record</button>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">{editingRecord ? 'Edit Record' : 'Create Record'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-3">
              <input type="text" placeholder="Record Title *" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full p-2 border rounded-lg" />
              <input type="text" placeholder="Case ID" value={formData.caseId} onChange={(e) => setFormData({...formData, caseId: e.target.value})} className="w-full p-2 border rounded-lg" />
              <select value={formData.reportType} onChange={(e) => setFormData({...formData, reportType: e.target.value})} className="w-full p-2 border rounded-lg">
                {recordTypes.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <input type="text" placeholder="Generated By" value={formData.generatedBy} onChange={(e) => setFormData({...formData, generatedBy: e.target.value})} className="w-full p-2 border rounded-lg" />
              <select value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} className="w-full p-2 border rounded-lg">
                {statuses.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <textarea placeholder="Description" rows="3" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full p-2 border rounded-lg" />
              <button onClick={handleSubmit} className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Record</button>
            </div>
          </div>
        </div>
      )}

      {/* View Record Modal */}
      {showViewModal && selectedRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <FileText className="h-6 w-6 text-blue-500" />
                {selectedRecord.title}
              </h2>
              <button onClick={() => setShowViewModal(false)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>

            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div><label className="text-sm text-gray-500">Case ID</label><p className="font-medium">{selectedRecord.caseId || 'N/A'}</p></div>
              <div><label className="text-sm text-gray-500">Type</label><p className="font-medium">{selectedRecord.reportType}</p></div>
              <div><label className="text-sm text-gray-500">Status</label>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  selectedRecord.status === 'Finalized' || selectedRecord.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' :
                  selectedRecord.status === 'Pending Review' ? 'bg-amber-100 text-amber-700' :
                  'bg-gray-100 text-gray-700'
                }`}>{selectedRecord.status}</span>
              </div>
              <div><label className="text-sm text-gray-500">Source</label><p className="font-medium">{selectedRecord.source}</p></div>
              <div><label className="text-sm text-gray-500">Generated By</label><p className="font-medium">{selectedRecord.generatedBy || 'Admin'}</p></div>
              <div><label className="text-sm text-gray-500">Created At</label><p className="font-medium">{new Date(selectedRecord.createdAt).toLocaleString()}</p></div>
            </div>

            {/* Description */}
            {selectedRecord.description && (
              <div className="border-t pt-4">
                <label className="text-sm text-gray-500">Description</label>
                <div className="mt-1 bg-gray-50 p-4 rounded-lg whitespace-pre-wrap">{selectedRecord.description}</div>
              </div>
            )}

            {/* Original Data */}
            {selectedRecord.originalData && (
              <div className="border-t pt-4 mt-4">
                <label className="text-sm text-gray-500 font-semibold">Source Details</label>
                <div className="mt-2 bg-gray-50 p-4 rounded-lg">
                  {selectedRecord.source === 'Lab Report' && (
                    <div className="space-y-2 text-sm">
                      <div><span className="font-medium">Test Name:</span> {selectedRecord.originalData.testName || 'N/A'}</div>
                      <div><span className="font-medium">Patient ID:</span> {selectedRecord.originalData.patientId || 'N/A'}</div>
                      <div><span className="font-medium">Doctor:</span> {selectedRecord.originalData.doctorName || 'N/A'}</div>
                      <div><span className="font-medium">Urgency:</span> 
                        <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                          selectedRecord.originalData.urgency === 'Critical' ? 'bg-red-100 text-red-700' :
                          selectedRecord.originalData.urgency === 'Urgent' ? 'bg-orange-100 text-orange-700' :
                          'bg-green-100 text-green-700'
                        }`}>{selectedRecord.originalData.urgency || 'Normal'}</span>
                      </div>
                      <div><span className="font-medium">Requested Date:</span> {selectedRecord.originalData.requestedDate ? new Date(selectedRecord.originalData.requestedDate).toLocaleDateString() : 'N/A'}</div>
                      {selectedRecord.originalData.resultText && (
                        <div><span className="font-medium">Result Notes:</span> <p className="mt-1 whitespace-pre-wrap">{selectedRecord.originalData.resultText}</p></div>
                      )}
                      {selectedRecord.originalData.resultFiles && selectedRecord.originalData.resultFiles.length > 0 && (
                        <div>
                          <span className="font-medium">Result Files:</span>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {selectedRecord.originalData.resultFiles.map((file, idx) => (
                              <a key={idx} href={file} download={selectedRecord.originalData.resultFileNames?.[idx] || `result-${idx}.pdf`} 
                                 className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-xs hover:bg-blue-200 flex items-center gap-1">
                                <Download className="h-3 w-3" /> {selectedRecord.originalData.resultFileNames?.[idx] || `File ${idx+1}`}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {selectedRecord.source === 'Medical Record' && (
                    <div className="space-y-2 text-sm">
                      <div><span className="font-medium">Diagnosis:</span> {selectedRecord.originalData.diagnosis || 'N/A'}</div>
                      <div><span className="font-medium">Prescription:</span> {selectedRecord.originalData.prescription || 'N/A'}</div>
                      <div><span className="font-medium">Notes:</span> {selectedRecord.originalData.notes || 'N/A'}</div>
                    </div>
                  )}
                  {selectedRecord.source === 'Manual' && (
                    <div className="text-sm text-gray-500">Manual record – no additional source data.</div>
                  )}
                  {!['Lab Report', 'Medical Record', 'Manual'].includes(selectedRecord.source) && (
                    <pre className="text-xs overflow-auto max-h-40">
                      {JSON.stringify(selectedRecord.originalData, null, 2)}
                    </pre>
                  )}
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => handlePDF(selectedRecord)} className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 flex items-center gap-2">
                <Printer className="h-4 w-4" /> Print / PDF
              </button>
              <button onClick={() => setShowViewModal(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportManagement;