import { useState, useEffect, useCallback } from 'react';
import {
  Activity, BarChart3, Users, Stethoscope, UserCog,
  Scale, TrendingUp, AlertCircle, CheckCircle, Clock,
  FileText, Microscope, Database, FolderKanban, ClipboardList
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { getUsers, getAuditLogs } from '../../services/adminStorageService';
import { clinicService } from '../../services/clinicService';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalCases: 0,
    activeCases: 0,
    totalRecords: 0,
    totalEvidence: 0,
    recentActivities: 0
  });
  const [monthlyData, setMonthlyData] = useState([]);
  const [statusDistribution, setStatusDistribution] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ---- Load all data ----
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const users = await getUsers();
      const userList = Array.isArray(users) ? users : [];

      const logs = await getAuditLogs();
      const logList = Array.isArray(logs) ? logs : [];

      let allCases = [];
      try {
        const stored = localStorage.getItem('patient_cases');
        allCases = stored ? JSON.parse(stored) : [];
        if (!Array.isArray(allCases)) allCases = [];
      } catch (e) { allCases = []; }

      let records = [];
      try {
        records = await clinicService.getRecords({});
        if (!Array.isArray(records)) records = [];
      } catch (e) { records = []; }

      let evidence = [];
      try {
        const adminEv = JSON.parse(localStorage.getItem('admin_evidence') || '[]');
        const forensicEv = JSON.parse(localStorage.getItem('forensic_evidence') || '[]');
        const legalEv = JSON.parse(localStorage.getItem('legal_evidence_repo') || '[]');
        evidence = [...adminEv, ...forensicEv, ...legalEv];
        if (!Array.isArray(evidence)) evidence = [];
      } catch (e) { evidence = []; }

      const activeCases = allCases.filter(c => c.status !== 'Closed').length;

      setStats({
        totalUsers: userList.length,
        totalCases: allCases.length,
        activeCases: activeCases,
        totalRecords: records.length,
        totalEvidence: evidence.length,
        recentActivities: logList.filter(l =>
          new Date(l.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000)
        ).length
      });

      // Monthly data
      const now = new Date();
      const months = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now);
        d.setMonth(d.getMonth() - i);
        months.push(d);
      }
      const monthLabels = months.map(d => d.toLocaleString('default', { month: 'short' }));
      const monthlyCases = months.map((m, idx) => {
        const start = new Date(m.getFullYear(), m.getMonth(), 1);
        const end = new Date(m.getFullYear(), m.getMonth() + 1, 0);
        const created = allCases.filter(c => {
          const d = new Date(c.createdAt || c.date);
          return d >= start && d <= end;
        });
        const resolved = allCases.filter(c => {
          const d = new Date(c.lastUpdate || c.updatedAt);
          return (c.status === 'Closed') && d >= start && d <= end;
        });
        return {
          month: monthLabels[idx],
          cases: created.length,
          resolved: resolved.length,
        };
      });
      setMonthlyData(monthlyCases);

      // Status distribution
      const statusMap = {};
      allCases.forEach(c => {
        const s = c.status || 'Unknown';
        statusMap[s] = (statusMap[s] || 0) + 1;
      });
      const statusDist = Object.entries(statusMap).map(([name, value]) => ({
        name,
        value,
        color: name === 'Active' ? '#f59e0b' :
               name === 'Closed' ? '#10b981' :
               name === 'Pending' ? '#8b5cf6' :
               '#6b7280'
      }));
      setStatusDistribution(statusDist);

      setRecentLogs(logList.slice(0, 5));

    } catch (err) {
      console.error('❌ Dashboard loadData error:', err);
      setError(err.message || 'Failed to load dashboard data');
      setStats({
        totalUsers: 0, totalCases: 0, activeCases: 0,
        totalRecords: 0, totalEvidence: 0, recentActivities: 0
      });
      setMonthlyData([]);
      setStatusDistribution([]);
      setRecentLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    const handleUpdate = () => loadData();
    window.addEventListener('recordUpdated', handleUpdate);
    window.addEventListener('labTestUploaded', handleUpdate);
    window.addEventListener('forensicEvidenceUpdated', handleUpdate);
    window.addEventListener('legalEvidenceUpdated', handleUpdate);
    window.addEventListener('caseDataUpdated', handleUpdate);
    window.addEventListener('auditLogUpdated', handleUpdate);
    return () => {
      clearInterval(interval);
      window.removeEventListener('recordUpdated', handleUpdate);
      window.removeEventListener('labTestUploaded', handleUpdate);
      window.removeEventListener('forensicEvidenceUpdated', handleUpdate);
      window.removeEventListener('legalEvidenceUpdated', handleUpdate);
      window.removeEventListener('caseDataUpdated', handleUpdate);
      window.removeEventListener('auditLogUpdated', handleUpdate);
    };
  }, [loadData]);

  const metrics = [
    { title: 'Total Users', value: stats.totalUsers, icon: Users, change: '+12%' },
    { title: 'Total Cases', value: stats.totalCases, icon: FolderKanban, change: '+8%' },
    { title: 'Active Cases', value: stats.activeCases, icon: ClipboardList, change: '+6%' },
    { title: 'Medical Records', value: stats.totalRecords, icon: FileText, change: '+10%' },
    { title: 'Evidence Items', value: stats.totalEvidence, icon: Database, change: '+4%' },
  ];

  const pieData = statusDistribution.length > 0 ? statusDistribution : [
    { name: 'Active', value: stats.activeCases || 1, color: '#f59e0b' },
    { name: 'Closed', value: stats.totalCases - stats.activeCases || 1, color: '#10b981' },
  ];

  if (loading) {
    return (
      <div className="bg-blue-50 min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-blue-50 min-h-screen p-6">
        <Card className="border-0 shadow-md bg-white border-l-4 border-l-red-500">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 text-red-600">
              <AlertCircle className="h-6 w-6" />
              <div>
                <h3 className="font-semibold">Error loading dashboard</h3>
                <p className="text-sm">{error}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="bg-blue-50 min-h-screen p-6 space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Administration</p>
        <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Real-time overview of all platform data</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {metrics.map((metric) => (
          <Card key={metric.title} className="border-0 shadow-md bg-white">
            <CardHeader className="flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold text-gray-600">{metric.title}</CardTitle>
              <div className="p-2 rounded-lg bg-blue-100">
                <metric.icon className="h-4 w-4 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-800">{metric.value}</div>
              <div className="flex items-center gap-1 mt-1">
                <TrendingUp className="h-3 w-3 text-emerald-600" />
                <span className="text-xs text-emerald-600">{metric.change}</span>
                <span className="text-xs text-gray-400 ml-1">vs last month</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-0 shadow-md bg-white">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              Monthly Cases (Last 6 Months)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="cases" fill="#2563eb" name="New Cases" />
                <Bar dataKey="resolved" fill="#10b981" name="Resolved" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-white">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" />
              Case Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label>
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-md bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-600" />
            Recent Activities
          </CardTitle>
          <div className="flex justify-end">
            <button
              onClick={loadData}
              className="text-xs text-blue-600 hover:underline flex items-center gap-1"
            >
              <Activity className="h-3 w-3" /> Refresh
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentLogs.length > 0 ? (
              recentLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-3 p-3 border-b border-gray-100">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Activity className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-800">{log.action}</p>
                    <p className="text-xs text-gray-500">{log.details}</p>
                    <p className="text-xs text-gray-400 mt-1">{new Date(log.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-500 py-4">No recent activities</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md bg-white border-l-4 border-l-amber-500">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-500" />
            System Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <span>{stats.totalUsers > 0 ? `${stats.totalUsers} total users in system` : 'No users registered yet'}</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <span>{stats.totalCases > 0 ? `${stats.activeCases} active cases, ${stats.totalCases - stats.activeCases} closed` : 'No cases created yet'}</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <span>{stats.totalEvidence > 0 ? `${stats.totalEvidence} evidence items submitted` : 'No evidence submitted yet'}</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <span>{stats.recentActivities > 0 ? `${stats.recentActivities} activities in the last 24 hours` : 'No recent activity'}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;