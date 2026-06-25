import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Microscope, FileText, CheckCircle, Clock, Users, TrendingUp, Activity, ArrowRight, Calendar, Download, Upload, BarChart3, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { useAuth } from '../../hooks/useAuth';
import { getDisplayName } from '../../services/clinicService';
import { Link } from 'react-router-dom';
import { getLocalData, onDataChange, offDataChange } from '../../services/eventDispatcher';

const Dashboard = () => {
  const { user } = useAuth();
  const [tests, setTests] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(false);

  // ---- Load all tests from localStorage (both keys) ----
  const loadData = useCallback(() => {
    setLoading(true);
    // Primary key: medilex_lab_tests
    let allTests = getLocalData('medilex_lab_tests') || [];
    // If empty, try fallback key (lab_tests)
    if (allTests.length === 0) {
      const fallback = getLocalData('lab_tests') || [];
      if (fallback.length > 0) {
        allTests = fallback;
      }
    }
    // Deduplicate by id (just in case)
    const unique = new Map();
    allTests.forEach(t => {
      if (t.id) unique.set(t.id, t);
    });
    const finalTests = Array.from(unique.values());
    console.log('📋 Lab Dashboard: loaded tests:', finalTests);
    setTests(finalTests);
    setLoading(false);
  }, []);

  // ---- Initial load + real‑time events ----
  useEffect(() => {
    loadData();

    const handleLabTestsUpdate = () => {
      console.log('📡 labTestsUpdated event – refreshing lab dashboard');
      loadData();
    };
    onDataChange('labTestsUpdated', handleLabTestsUpdate);

    const handleStorageChange = (e) => {
      if (e.key === 'medilex_lab_tests' || e.key === 'lab_tests') {
        console.log('📡 Storage event – refreshing lab dashboard');
        loadData();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    const clock = setInterval(() => setCurrentTime(new Date()), 1000);

    return () => {
      offDataChange('labTestsUpdated', handleLabTestsUpdate);
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(clock);
    };
  }, [loadData]);

  // ---- Derived stats ----
  const totalRequests = tests.length;
  const pendingCount = tests.filter(t => t.status === 'Pending').length;
  const completedCount = tests.filter(t => t.status === 'Completed').length;
  const reportsGenerated = tests.filter(t => t.resultText || t.resultFileData).length;
  const patientsServed = [...new Set(tests.map(t => t.patientId || t.patientName).filter(Boolean))].length;
  const completionRate = totalRequests === 0 ? 0 : Math.round((completedCount / totalRequests) * 100);
  const recentCompleted = tests.filter(t => t.status === 'Completed').slice(0, 4);

  const formattedDate = currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const formattedTime = currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const stats = [
    { title: 'Test Requests', value: totalRequests, icon: ClipboardList, color: 'text-blue-600', bg: 'bg-blue-50', trend: `${totalRequests} total` },
    { title: 'Pending', value: pendingCount, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', trend: pendingCount > 0 ? `${pendingCount} pending` : 'All clear' },
    { title: 'Completed', value: completedCount, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50', trend: `${completionRate}% rate` },
    { title: 'Reports Generated', value: reportsGenerated, icon: FileText, color: 'text-purple-600', bg: 'bg-purple-50', trend: `out of ${totalRequests}` },
    { title: 'Patients Served', value: patientsServed, icon: Users, color: 'text-teal-600', bg: 'bg-teal-50', trend: 'unique patients' },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#077cae] to-[#055a7e] p-6 text-white shadow-lg">
        <div className="relative z-10 flex justify-between items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide opacity-90">Laboratory Workspace</p>
            <h1 className="text-3xl font-bold mt-1">Welcome back, {getDisplayName(user)}</h1>
            <div className="flex flex-wrap gap-4 mt-3 text-sm opacity-90">
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                <span>{formattedDate}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{formattedTime}</span>
              </div>
            </div>
          </div>
          <Button
            onClick={loadData}
            disabled={loading}
            className="bg-white/20 hover:bg-white/30 text-white border-0"
          >
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
        <div className="absolute top-0 right-0 opacity-10">
          <Microscope className="h-32 w-32" />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat, idx) => (
          <Card key={idx} className="border-0 shadow-md bg-white transition-all duration-300 hover:shadow-xl hover:-translate-y-1 group">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{stat.title}</p>
                  <p className="text-2xl font-bold text-gray-800 mt-1">{stat.value}</p>
                  <p className="text-xs text-gray-400 mt-1">{stat.trend}</p>
                </div>
                <div className={`p-2 rounded-xl ${stat.bg} group-hover:scale-110 transition-transform`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Two‑column layout */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Performance Insights */}
        <Card className="border-0 shadow-md bg-white overflow-hidden">
          <CardHeader className="border-b border-gray-100 pb-3">
            <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#077cae]" />
              Performance Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Completion Rate</span>
                <span className="font-semibold text-gray-800">{completionRate}%</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all duration-700" style={{ width: `${completionRate}%` }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-blue-50 rounded-xl p-3 text-center">
                <p className="text-xs text-gray-500">Pending Tests</p>
                <p className="text-2xl font-bold text-blue-600">{pendingCount}</p>
                <p className="text-xs text-gray-400 mt-1">awaiting processing</p>
              </div>
              <div className="bg-purple-50 rounded-xl p-3 text-center">
                <p className="text-xs text-gray-500">Reports Ready</p>
                <p className="text-2xl font-bold text-purple-600">{reportsGenerated}</p>
                <p className="text-xs text-gray-400 mt-1">total generated</p>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-2 text-sm text-gray-600">
              <Activity className="h-4 w-4 text-[#077cae]" />
              <span>Last updated: {new Date().toLocaleTimeString()}</span>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="border-0 shadow-md bg-white">
          <CardHeader className="border-b border-gray-100 pb-3">
            <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#077cae]" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid gap-3">
              <Link to="/lab/upload-reports">
                <Button className="w-full justify-between bg-[#077cae] hover:bg-[#066699] text-white py-5">
                  <span className="flex items-center gap-2"><Upload className="h-4 w-4" /> Upload Lab Reports</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/lab/generate-reports">
                <Button variant="outline" className="w-full justify-between border-[#077cae] text-[#077cae] hover:bg-blue-50 py-5">
                  <span className="flex items-center gap-2"><Download className="h-4 w-4" /> Generate & Print Reports</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/lab/test-requests">
                <Button variant="outline" className="w-full justify-between border-gray-300 text-gray-700 hover:bg-gray-50 py-5">
                  <span className="flex items-center gap-2"><ClipboardList className="h-4 w-4" /> View All Test Requests</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Completed Tests */}
      {recentCompleted.length > 0 && (
        <Card className="border-0 shadow-md bg-white">
          <CardHeader className="border-b border-gray-100 pb-3">
            <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-600" />
              Recent Completions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="space-y-3">
              {recentCompleted.map((test) => (
                <div key={test.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white rounded-lg shadow-sm">
                      <Microscope className="h-4 w-4 text-[#077cae]" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{test.testName}</p>
                      <p className="text-xs text-gray-500">Patient: {test.patientName || 'Unknown'} • ID: {test.patientId || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">Completed</span>
                    <span className="text-xs text-gray-400">{test.requestedDate || '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Dashboard;