import { useState, useEffect } from 'react';
import { Search, Filter, Download, Calendar, ChevronLeft, ChevronRight, Activity, FileText, Users, Shield, AlertCircle, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { getAuditLogs } from '../../services/adminStorageService';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(15);

  useEffect(() => {
    loadLogs();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [logs, search, filterAction, startDate, endDate]);

  const loadLogs = () => {
    setLogs(getAuditLogs());
  };

  const applyFilters = () => {
    let filtered = [...logs];

    if (filterAction) {
      filtered = filtered.filter(log => log.action === filterAction);
    }

    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter(log =>
        (log.userId?.toLowerCase().includes(term)) ||
        (log.details?.toLowerCase().includes(term))
      );
    }

    if (startDate) {
      filtered = filtered.filter(log => new Date(log.timestamp) >= new Date(startDate));
    }
    if (endDate) {
      filtered = filtered.filter(log => new Date(log.timestamp) <= new Date(endDate));
    }

    setFilteredLogs(filtered);
    setCurrentPage(1);
  };

  const exportToCSV = () => {
    const headers = ['Timestamp', 'Action', 'User ID', 'Details', 'IP Address'];
    const rows = filteredLogs.map(log => [
      new Date(log.timestamp).toLocaleString(),
      log.action,
      log.userId || '-',
      log.details,
      log.ip || '127.0.0.1'
    ]);
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_logs_${new Date().toISOString().slice(0,19)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allActions = [...new Set(logs.map(log => log.action))].sort();

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const paginatedLogs = filteredLogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const stats = {
    total: logs.length,
    uniqueUsers: new Set(logs.map(l => l.userId).filter(Boolean)).size,
    last24h: logs.filter(l => new Date(l.timestamp) > new Date(Date.now() - 24*60*60*1000)).length,
    topAction: logs.reduce((acc, log) => {
      acc[log.action] = (acc[log.action] || 0) + 1;
      return acc;
    }, {})
  };
  const topAction = Object.entries(stats.topAction).sort((a,b) => b[1] - a[1])[0];

  return (
    <div className="bg-blue-50 min-h-screen p-6 space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Administration</p>
        <h1 className="text-2xl font-bold text-gray-800">Audit Logs</h1>
        <p className="text-sm text-gray-500 mt-1">Review authentication, case access, evidence activity, and administrative changes</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Total Events</p><p className="text-2xl font-bold text-gray-800">{stats.total}</p></div>
            <div className="p-2 bg-blue-100 rounded-lg"><Activity className="h-5 w-5 text-blue-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Unique Users</p><p className="text-2xl font-bold text-gray-800">{stats.uniqueUsers}</p></div>
            <div className="p-2 bg-emerald-100 rounded-lg"><Users className="h-5 w-5 text-emerald-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Last 24h</p><p className="text-2xl font-bold text-amber-600">{stats.last24h}</p></div>
            <div className="p-2 bg-amber-100 rounded-lg"><Clock className="h-5 w-5 text-amber-600" /></div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-white">
          <CardContent className="p-4 flex items-center justify-between">
            <div><p className="text-xs text-gray-500">Top Action</p><p className="text-sm font-bold text-gray-800 truncate max-w-[120px]">{topAction?.[0] || 'N/A'}</p></div>
            <div className="p-2 bg-purple-100 rounded-lg"><Shield className="h-5 w-5 text-purple-600" /></div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-md bg-white">
        <CardContent className="p-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input type="text" placeholder="Search logs..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500" />
              </div>
              <select value={filterAction} onChange={(e) => setFilterAction(e.target.value)} className="px-4 py-2 border rounded-lg bg-white">
                <option value="">All Actions</option>
                {allActions.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3 py-2 border rounded-lg" placeholder="Start Date" />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-3 py-2 border rounded-lg" placeholder="End Date" />
              <button onClick={exportToCSV} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
                <Download className="h-4 w-4" /> Export CSV
              </button>
            </div>
            <div className="text-xs text-gray-500">
              Showing {paginatedLogs.length} of {filteredLogs.length} logs (Page {currentPage} of {totalPages || 1})
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card className="border-0 shadow-md bg-white">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Timestamp</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Action</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">User ID</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">Details</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-600">IP Address</th>
              </tr>
            </thead>
            <tbody>
              {paginatedLogs.map((log) => (
                <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 text-gray-600">{new Date(log.timestamp).toLocaleString()}</td>
                  <td className="py-3 px-4"><span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">{log.action}</span></td>
                  <td className="py-3 px-4 text-gray-800">{log.userId || '-'}</td>
                  <td className="py-3 px-4 text-gray-600">{log.details}</td>
                  <td className="py-3 px-4 text-gray-500">{log.ip || '127.0.0.1'}</td>
                </tr>
              ))}
              {paginatedLogs.length === 0 && (
                <tr><td colSpan="5" className="text-center py-8 text-gray-500">No logs found</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button onClick={() => setCurrentPage(p => Math.max(1, p-1))} disabled={currentPage === 1} className="px-3 py-1 border rounded-lg disabled:opacity-50 hover:bg-white">Prev</button>
          <span className="px-4 py-1 bg-blue-600 text-white rounded-lg">{currentPage}</span>
          <button onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))} disabled={currentPage === totalPages} className="px-3 py-1 border rounded-lg disabled:opacity-50 hover:bg-white">Next</button>
        </div>
      )}


    </div>
  );
};

export default AuditLogs;
