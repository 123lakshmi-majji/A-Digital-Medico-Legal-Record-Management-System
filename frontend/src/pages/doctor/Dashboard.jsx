import { useState, useEffect, useCallback } from 'react';
import { 
  Users, FileText, ClipboardCheck, TrendingUp, Calendar, 
  Stethoscope, ArrowRight, Activity, Clock, ChevronRight,
  PlusCircle, Upload, Eye, Download, HeartPulse, FolderKanban, RefreshCw, FlaskConical
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getDisplayName, getStableUserId } from '../../services/clinicService';
import { getLocalData, onDataChange, offDataChange } from '../../services/eventDispatcher';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const [currentDate, setCurrentDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [doctorId, setDoctorId] = useState(null);
  const [doctorName, setDoctorName] = useState('');

  // ---- State for dashboard data ----
  const [appointments, setAppointments] = useState([]);
  const [records, setRecords] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [patients, setPatients] = useState([]);

  // ---- Stats ----
  const [totalAppointments, setTotalAppointments] = useState(0);
  const [pendingAppointments, setPendingAppointments] = useState(0);
  const [completedAppointments, setCompletedAppointments] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalLabTests, setTotalLabTests] = useState(0);
  const [pendingLabTests, setPendingLabTests] = useState(0);
  const [uniquePatients, setUniquePatients] = useState(0);
  const [recentActivities, setRecentActivities] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [clinicalOverview, setClinicalOverview] = useState({
    pendingApprovals: 0,
    completedToday: 0,
    urgentCases: 0,
    labResultsPending: 0,
  });

  useEffect(() => {
    const date = new Date();
    setCurrentDate(date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
  }, []);

  // ---- Get doctor ID ----
  useEffect(() => {
    if (authUser) {
      const id = getStableUserId(authUser);
      setDoctorId(id);
      setDoctorName(getDisplayName(authUser));
    }
  }, [authUser]);

  // ---- Core data loading ----
  const loadDashboardData = useCallback(() => {
    console.log('🔄 Loading dashboard data for doctorId:', doctorId);
    if (!doctorId) {
      console.log('❌ No doctorId, skipping load');
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // 1. Fetch appointments for this doctor
      const allAppointments = getLocalData('medilex_appointments') || [];
      console.log('📋 All appointments:', allAppointments.length);
      const myAppointments = allAppointments.filter(apt => String(apt.doctorId) === String(doctorId));
      console.log('📋 My appointments:', myAppointments.length);
      setAppointments(myAppointments);

      // 2. Fetch medical records for this doctor
      const allRecords = getLocalData('medilex_records') || [];
      console.log('📋 All records:', allRecords.length);
      const myRecords = allRecords.filter(rec => String(rec.doctorId) === String(doctorId));
      console.log('📋 My records:', myRecords.length);
      setRecords(myRecords);

      // 3. Fetch lab tests
      const allLabTests = getLocalData('medilex_lab_tests') || [];
      console.log('📋 All lab tests:', allLabTests.length);
      // Filter lab tests for patients who have appointments with this doctor (or records)
      const patientIds = new Set(myAppointments.map(apt => apt.patientId).concat(myRecords.map(rec => rec.patientId)));
      const myLabTests = allLabTests.filter(test => patientIds.has(String(test.patientId)));
      console.log('📋 My lab tests:', myLabTests.length);
      setLabTests(myLabTests);

      // 4. Build unique patients list (from appointments + records)
      const patientMap = new Map();
      myAppointments.forEach(apt => {
        if (!patientMap.has(apt.patientId)) {
          patientMap.set(apt.patientId, {
            id: apt.patientId,
            name: apt.patientName || 'Unknown',
            lastVisit: apt.date,
          });
        }
      });
      myRecords.forEach(rec => {
        if (!patientMap.has(rec.patientId)) {
          patientMap.set(rec.patientId, {
            id: rec.patientId,
            name: rec.patientName || 'Unknown',
            lastVisit: rec.createdAt?.split('T')[0] || 'N/A',
          });
        }
      });
      setPatients(Array.from(patientMap.values()));
      setUniquePatients(patientMap.size);

      // ---- Compute stats ----
      setTotalAppointments(myAppointments.length);
      setPendingAppointments(myAppointments.filter(apt => apt.status === 'Pending').length);
      setCompletedAppointments(myAppointments.filter(apt => apt.status === 'Completed' || apt.status === 'Confirmed').length);
      setTotalRecords(myRecords.length);
      setTotalLabTests(myLabTests.length);
      setPendingLabTests(myLabTests.filter(t => t.status === 'Pending').length);

      // ---- Clinical Overview ----
      const today = new Date().toISOString().split('T')[0];
      const pendingApprovals = myRecords.filter(r => r.status === 'Draft' || r.status === 'Pending').length;
      const completedToday = myAppointments.filter(apt => apt.date === today && (apt.status === 'Completed' || apt.status === 'Confirmed')).length;
      const urgentCases = myAppointments.filter(apt => apt.urgency === 'Critical' || apt.urgency === 'Urgent').length;
      const labResultsPending = myLabTests.filter(t => t.status === 'Pending').length;

      setClinicalOverview({
        pendingApprovals,
        completedToday,
        urgentCases,
        labResultsPending,
      });

      // ---- Recent Activities (combine appointments, records, lab tests) ----
      const activities = [];

      myAppointments.forEach(apt => {
        activities.push({
          id: `apt-${apt.id}`,
          patient: apt.patientName || 'Unknown',
          caseId: apt.id,
          activity: `Appointment on ${apt.date} at ${apt.time}`,
          date: apt.date,
          status: apt.status === 'Completed' || apt.status === 'Confirmed' ? 'completed' : 'pending',
          type: 'appointment',
        });
      });

      myRecords.forEach(rec => {
        activities.push({
          id: `rec-${rec.id}`,
          patient: rec.patientName || 'Unknown',
          caseId: rec.id,
          activity: `Medical Record "${rec.title}" - ${rec.status}`,
          date: rec.createdAt?.split('T')[0] || 'N/A',
          status: rec.status === 'Finalized' || rec.status === 'Approved' ? 'completed' : 'pending',
          type: 'record',
        });
      });

      myLabTests.forEach(test => {
        activities.push({
          id: `lab-${test.id}`,
          patient: test.patientName || 'Unknown',
          caseId: test.id,
          activity: `Lab Test "${test.testName}" - ${test.status}`,
          date: test.createdAt?.split('T')[0] || 'N/A',
          status: test.status === 'Completed' ? 'completed' : 'pending',
          type: 'lab',
        });
      });

      activities.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      setRecentActivities(activities.slice(0, 5));

      // ---- Monthly Chart (from appointments) ----
      const monthMap = new Map();
      myAppointments.forEach(apt => {
        if (!apt.date) return;
        const month = apt.date.slice(0, 7); // YYYY-MM
        monthMap.set(month, (monthMap.get(month) || 0) + 1);
      });
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const chartData = [];
      const now = new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
        const monthName = months[d.getMonth()];
        const consultations = monthMap.get(monthKey) || 0;
        chartData.push({ month: monthName, consultations });
      }
      setMonthlyData(chartData);

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  // ---- Initial load ----
  useEffect(() => {
    if (doctorId) {
      loadDashboardData();
    }
  }, [doctorId, loadDashboardData]);

  // ---- Real-time event listeners ----
  useEffect(() => {
    const handleDataUpdate = () => {
      console.log('📡 Data update event – reloading dashboard');
      if (doctorId) loadDashboardData();
    };
    onDataChange('appointmentsUpdated', handleDataUpdate);
    onDataChange('recordsUpdated', handleDataUpdate);
    onDataChange('labTestsUpdated', handleDataUpdate);
    window.addEventListener('storage', handleDataUpdate);
    return () => {
      offDataChange('appointmentsUpdated', handleDataUpdate);
      offDataChange('recordsUpdated', handleDataUpdate);
      offDataChange('labTestsUpdated', handleDataUpdate);
      window.removeEventListener('storage', handleDataUpdate);
    };
  }, [doctorId, loadDashboardData]);

  // ---- Stats cards ----
  const statsCards = [
    { title: 'Total Appointments', value: totalAppointments, icon: Calendar, color: 'blue' },
    { title: 'Pending Appointments', value: pendingAppointments, icon: Clock, color: 'amber' },
    { title: 'Medical Records', value: totalRecords, icon: FileText, color: 'emerald' },
    { title: 'Lab Tests', value: totalLabTests, icon: FlaskConical, color: 'purple' },
  ];

  const quickActions = [
    { label: 'View Patients', icon: Users, onClick: () => navigate('/doctor/patients'), color: 'blue' },
    { label: 'Medical Records', icon: FileText, onClick: () => navigate('/doctor/records'), color: 'teal' },
    { label: 'Upload Reports', icon: Upload, onClick: () => navigate('/doctor/upload'), color: 'purple' },
    { label: 'Appointments', icon: Calendar, onClick: () => navigate('/doctor/appointments'), color: 'rose' },
  ];

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#077cae]"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Welcome back, Dr. {doctorName}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{currentDate}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs">
              <Clock className="h-3 w-3" /> Online
            </span>
            <button onClick={() => loadDashboardData()} className="p-1 hover:bg-gray-100 rounded-full transition" title="Refresh">
              <RefreshCw className="h-3 w-3 text-gray-400" />
            </button>
          </div>
        </div>
        <div className="flex gap-2">
          <Button className="bg-white border border-gray-300 shadow-sm hover:shadow-md transition text-gray-700">
            <Calendar className="h-4 w-4 mr-1 text-gray-600" /> View Schedule
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((stat, idx) => (
          <div key={idx} className="relative overflow-hidden rounded-2xl bg-white shadow-md hover:shadow-xl transition-all duration-300 group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-50 to-transparent rounded-full -mr-10 -mt-10 opacity-50" />
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <CardTitle className="text-sm font-medium text-gray-500">{stat.title}</CardTitle>
                <div className={`p-2 rounded-lg bg-${stat.color}-50`}>
                  <stat.icon className={`h-5 w-5 text-${stat.color}-600`} />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-800">{stat.value}</span>
              </div>
              <p className="text-xs text-gray-400 mt-1">current data</p>
            </CardContent>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-0 shadow-md bg-white dark:bg-gray-800 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#077cae]" />
              Monthly Consultations
            </CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyData.length > 0 && monthlyData.some(d => d.consultations > 0) ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="colorConsultations" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#077cae" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#077cae" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip />
                  <Area type="monotone" dataKey="consultations" stroke="#077cae" fillOpacity={1} fill="url(#colorConsultations)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-72 flex items-center justify-center text-gray-400">No appointment data available</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-white dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#077cae]" />
              Quick Clinical Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                <p className="text-xs text-blue-600 font-medium">Pending Approvals</p>
                <p className="text-2xl font-bold text-blue-700">{clinicalOverview.pendingApprovals}</p>
                <p className="text-xs text-blue-500 mt-1">Records waiting for finalization</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                <p className="text-xs text-emerald-600 font-medium">Completed Today</p>
                <p className="text-2xl font-bold text-emerald-700">{clinicalOverview.completedToday}</p>
                <p className="text-xs text-emerald-500 mt-1">Appointments done today</p>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
                <p className="text-xs text-amber-600 font-medium">Urgent Cases</p>
                <p className="text-2xl font-bold text-amber-700">{clinicalOverview.urgentCases}</p>
                <p className="text-xs text-amber-500 mt-1">High priority appointments</p>
              </div>
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-100">
                <p className="text-xs text-purple-600 font-medium">Pending Lab Tests</p>
                <p className="text-2xl font-bold text-purple-700">{clinicalOverview.labResultsPending}</p>
                <p className="text-xs text-purple-500 mt-1">Lab tests awaiting results</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activities Table */}
      <Card className="border-0 shadow-md bg-white dark:bg-gray-800">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-800 dark:text-white flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#077cae]" />
            Recent Activities
          </CardTitle>
          <button className="text-sm text-[#077cae] hover:underline" onClick={() => navigate('/doctor/activities')}>View All</button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600">Patient</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600">Activity</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600">Date</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600"></th>
                </tr>
              </thead>
              <tbody>
                {recentActivities.map((activity) => (
                  <tr key={activity.id} className="border-b border-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 transition">
                    <td className="py-3 px-4 font-medium text-gray-800">{activity.patient || 'N/A'}</td>
                    <td className="py-3 px-4 text-gray-600">{activity.activity}</td>
                    <td className="py-3 px-4 text-gray-400 text-xs">{activity.date || 'N/A'}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        activity.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {activity.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button className="text-[#077cae] hover:underline text-xs">Review</button>
                    </td>
                  </tr>
                ))}
                {recentActivities.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-6 text-gray-500">No recent activities</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div>
        <h3 className="text-md font-semibold text-gray-700 mb-3">Quick Actions</h3>
        <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
          {quickActions.map((action, idx) => (
            <button
              key={idx}
              onClick={action.onClick}
              className="flex flex-col items-center gap-2 p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-all border border-gray-100 group"
            >
              <div className={`p-2 rounded-full bg-${action.color}-50 group-hover:bg-${action.color}-100 transition`}>
                <action.icon className={`h-5 w-5 text-${action.color}-600`} />
              </div>
              <span className="text-sm font-medium text-gray-700">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Medical Insight Banner */}
      <Card className="border-0 shadow-md bg-gradient-to-r from-white to-blue-50 dark:from-gray-800 dark:to-gray-800 border-l-4 border-l-[#077cae]">
        <CardContent className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#077cae]/10 rounded-full">
              <HeartPulse className="h-6 w-6 text-[#077cae]" />
            </div>
            <div>
              <p className="font-semibold text-gray-800">Medical Insight of the Day</p>
              <p className="text-sm text-gray-500">Regular monitoring of vitals reduces complication risks by 40%</p>
            </div>
          </div>
          <Button variant="outline" className="border-[#077cae] text-[#077cae] hover:bg-[#077cae] hover:text-white">
            Learn More <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;