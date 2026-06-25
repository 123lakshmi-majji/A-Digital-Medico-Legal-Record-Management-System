// frontend/src/pages/court/CourtDashboard.jsx
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Gavel, Scale, Calendar, FileText, TrendingUp, TrendingDown,
  BarChart3, BookOpen, Award, PieChart, RefreshCw
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RePieChart, Pie, Cell, Legend } from 'recharts';
import { useNavigate } from 'react-router-dom';

// ---------- Storage keys ----------
const STORAGE_PATIENT_CASES_KEY = 'patient_cases';
const STORAGE_HEARINGS_KEY = 'court_hearings_repo';
const STORAGE_JUDGMENTS_KEY = 'court_judgments_repo';

// ---------- Helpers ----------
const getStoredData = (key) => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

const formatNumber = (num) => {
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

const getMonthRange = (date) => {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
};

const getYearMonth = (dateStr) => {
  const d = new Date(dateStr);
  if (isNaN(d)) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const countInRange = (items, dateField, start, end) => {
  return items.filter(item => {
    const d = new Date(item[dateField]);
    return d >= start && d <= end;
  }).length;
};

// ---------- VIBRANT COLOUR PALETTE (extend as needed) ----------
const STATUS_COLORS = {
  pending: '#FF6B6B',          // red
  under_trial: '#FFA94D',      // orange
  disposed: '#51CF66',         // green
  settled: '#4DABF7',          // blue
  dismissed: '#CC5DE8',        // purple
  closed: '#FCC419',           // yellow
  'under review': '#845EF7',   // violet
  investigation: '#20C997',    // teal – new!
  active: '#94D82D',           // lime – new!
  unknown: '#ADB5BD'           // grey fallback
};

// Generate a vibrant colour for any status not listed
const getVibrantColor = (status) => {
  // Use a simple hash to generate a consistent hue
  let hash = 0;
  for (let i = 0; i < status.length; i++) {
    hash = status.charCodeAt(i) + ((hash << 5) - hash);
  }
  // Pick a saturation of 70-80% and lightness of 55-65% for vibrancy
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 75%, 60%)`;
};

// ---------- Stat Card (with gradient border & hover) ----------
const StatCard = ({ title, value, icon: Icon, subtitle, trend, colorClass, bgLightClass, lineColor, onClick }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -4, scale: 1.02 }}
    transition={{ type: 'spring', stiffness: 300 }}
    className={`relative bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 p-5 hover:shadow-xl transition-all overflow-hidden group ${onClick ? 'cursor-pointer' : ''}`}
    onClick={onClick}
  >
    <div className={`absolute top-0 left-0 w-1 h-full ${lineColor} group-hover:w-1.5 transition-all rounded-l-2xl`}></div>
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-gray-800">{formatNumber(value)}</h3>
        {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        {trend !== undefined && trend !== 0 && (
          <div className="flex items-center gap-1 mt-2">
            {trend > 0 ? <TrendingUp className="h-3 w-3 text-green-400" /> : <TrendingDown className="h-3 w-3 text-rose-400" />}
            <span className={`text-xs ${trend > 0 ? 'text-green-500' : 'text-rose-500'}`}>{Math.abs(trend)}% from last month</span>
          </div>
        )}
        {trend === 0 && <div className="mt-2 text-xs text-gray-400">No change from last month</div>}
      </div>
      <div className={`p-3 rounded-2xl ${bgLightClass} group-hover:scale-110 transition`}>
        <Icon className={`h-6 w-6 ${colorClass}`} />
      </div>
    </div>
  </motion.div>
);

// ---------- Main Component ----------
const CourtDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [stats, setStats] = useState({
    totalCases: 0,
    activeHearings: 0,
    pendingOrders: 0,
    totalJudgments: 0,
  });
  const [trends, setTrends] = useState({
    totalCases: 0,
    activeHearings: 0,
    pendingOrders: 0,
    totalJudgments: 0,
  });
  const [chartData, setChartData] = useState([]);
  const [statusData, setStatusData] = useState([]);
  const [upcomingHearings, setUpcomingHearings] = useState([]);
  const [recentJudgments, setRecentJudgments] = useState([]);

  const loadDashboardData = () => {
    setLoading(true);

    const patientCases = getStoredData(STORAGE_PATIENT_CASES_KEY);
    const hearings = getStoredData(STORAGE_HEARINGS_KEY);
    const judgments = getStoredData(STORAGE_JUDGMENTS_KEY);

    console.log('📊 [Dashboard] Patient cases:', patientCases.length);
    console.log('📊 [Dashboard] Hearings:', hearings.length);
    console.log('📊 [Dashboard] Judgments:', judgments.length);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // ---------- Stats ----------
    const totalCases = patientCases.length;
    const totalJudgments = judgments.length;
    const activeHearings = hearings.filter(h => new Date(h.date) >= today).length;

    const disposedCaseIds = new Set(judgments.map(j => j.caseId));
    const pendingOrders = patientCases.filter(c => !disposedCaseIds.has(c.id)).length;

    setStats({ totalCases, activeHearings, pendingOrders, totalJudgments });

    // ---------- Trends ----------
    const now = new Date();
    const { start: currentStart, end: currentEnd } = getMonthRange(now);
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const { start: lastStart, end: lastEnd } = getMonthRange(lastMonthDate);

    const casesThisMonth = countInRange(patientCases, 'date', currentStart, currentEnd);
    const casesLastMonth = countInRange(patientCases, 'date', lastStart, lastEnd);
    const casesTrend = casesLastMonth === 0 ? (casesThisMonth > 0 ? 100 : 0) : Math.round(((casesThisMonth - casesLastMonth) / casesLastMonth) * 100);

    const hearingsThisMonth = countInRange(hearings, 'date', currentStart, currentEnd);
    const hearingsLastMonth = countInRange(hearings, 'date', lastStart, lastEnd);
    const hearingsTrend = hearingsLastMonth === 0 ? (hearingsThisMonth > 0 ? 100 : 0) : Math.round(((hearingsThisMonth - hearingsLastMonth) / hearingsLastMonth) * 100);

    const judgmentsThisMonth = countInRange(judgments, 'date', currentStart, currentEnd);
    const judgmentsLastMonth = countInRange(judgments, 'date', lastStart, lastEnd);
    const judgmentsTrend = judgmentsLastMonth === 0 ? (judgmentsThisMonth > 0 ? 100 : 0) : Math.round(((judgmentsThisMonth - judgmentsLastMonth) / judgmentsLastMonth) * 100);

    const casesBeforeLastMonth = patientCases.filter(c => new Date(c.date) < lastStart).length;
    const judgmentsBeforeLastMonth = judgments.filter(j => new Date(j.date) < lastStart).length;
    const pendingLastMonth = casesBeforeLastMonth - judgmentsBeforeLastMonth;
    const pendingTrend = pendingLastMonth === 0 ? (pendingOrders > 0 ? 100 : 0) : Math.round(((pendingOrders - pendingLastMonth) / pendingLastMonth) * 100);

    setTrends({
      totalCases: casesTrend,
      activeHearings: hearingsTrend,
      pendingOrders: pendingTrend,
      totalJudgments: judgmentsTrend,
    });

    // ---------- Chart Data ----------
    const filingsMap = {};
    patientCases.forEach(c => {
      if (c.date) {
        const monthKey = getYearMonth(c.date);
        if (monthKey) filingsMap[monthKey] = (filingsMap[monthKey] || 0) + 1;
      }
    });
    const disposalsMap = {};
    judgments.forEach(j => {
      if (j.date) {
        const monthKey = getYearMonth(j.date);
        if (monthKey) disposalsMap[monthKey] = (disposalsMap[monthKey] || 0) + 1;
      }
    });
    const allMonths = new Set([...Object.keys(filingsMap), ...Object.keys(disposalsMap)]);
    const sortedMonths = Array.from(allMonths).sort();
    const recentMonths = sortedMonths.slice(-6);
    const chartData = recentMonths.map(month => {
      const [year, monthNum] = month.split('-');
      const monthName = new Date(parseInt(year), parseInt(monthNum) - 1, 1).toLocaleString('default', { month: 'short' });
      return {
        month: monthName,
        cases: filingsMap[month] || 0,
        disposed: disposalsMap[month] || 0
      };
    });
    setChartData(chartData);

    // ---------- Status Distribution with dynamic colours ----------
    const statusCounts = {};
    patientCases.forEach(c => {
      const status = c.status ? c.status.toLowerCase().trim() : 'unknown';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    const statusData = Object.keys(statusCounts).map(status => {
      // Use predefined colour if available, otherwise generate a vibrant one
      const color = STATUS_COLORS[status] || getVibrantColor(status);
      return {
        name: status.charAt(0).toUpperCase() + status.slice(1),
        value: statusCounts[status],
        color: color
      };
    });
    statusData.sort((a, b) => b.value - a.value);
    setStatusData(statusData);

    // ---------- Upcoming Hearings ----------
    const sortedHearings = hearings
      .filter(h => new Date(h.date) >= today)
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 4);
    setUpcomingHearings(sortedHearings);

    // ---------- Recent Judgments ----------
    const sortedJudgments = judgments
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 3);
    setRecentJudgments(sortedJudgments);

    setLastUpdated(new Date().toLocaleString());
    setLoading(false);
  };

  useEffect(() => {
    loadDashboardData();
    const handleStorage = (e) => {
      if ([STORAGE_PATIENT_CASES_KEY, STORAGE_HEARINGS_KEY, STORAGE_JUDGMENTS_KEY].includes(e.key)) {
        loadDashboardData();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleRefresh = () => loadDashboardData();

  const goToCases = () => navigate('/court/cases');
  const goToHearings = () => navigate('/court/hearing-schedule');
  const goToJudgments = () => navigate('/court/judgment-records');

  const pinkAccent = '#e61c95';
  const darkPink = '#b0156e';

  if (loading) {
    return (
      <div className="p-6 min-h-screen" style={{ backgroundColor: '#f4eaff' }}>
        <div className="max-w-7xl mx-auto animate-pulse space-y-6">
          <div className="h-10 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded-2xl"></div>
          <div className="h-64 bg-gray-200 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#f4eaff' }}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-purple-100 to-pink-100 p-6 shadow-md border border-purple-200"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-200/30 rounded-full blur-3xl"></div>
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <Gavel className="h-6 w-6" style={{ color: pinkAccent }} />
                Court Dashboard
              </h1>
              <p className="text-gray-600 mt-1">Live counts from patient cases only</p>
              {lastUpdated && (
                <p className="text-xs text-gray-400 mt-1">Last updated: {lastUpdated}</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleRefresh}
                className="p-2 rounded-full bg-white/60 hover:bg-white/80 transition shadow-sm"
                title="Refresh data"
              >
                <RefreshCw className="h-5 w-5" style={{ color: darkPink }} />
              </button>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-white/60 rounded-full border border-pink-200 shadow-sm">
                <Award className="h-4 w-4" style={{ color: pinkAccent }} />
                <span className="text-sm font-medium" style={{ color: darkPink }}>Hon'ble Judges' Portal</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            title="Total Patient Cases"
            value={stats.totalCases}
            icon={Scale}
            subtitle="Only from patient_cases"
            trend={trends.totalCases}
            colorClass="text-pink-700"
            bgLightClass="bg-pink-100"
            lineColor="bg-pink-600"
            onClick={goToCases}
          />
          <StatCard
            title="Active Hearings"
            value={stats.activeHearings}
            icon={Calendar}
            subtitle="Scheduled today or later"
            trend={trends.activeHearings}
            colorClass="text-rose-700"
            bgLightClass="bg-rose-100"
            lineColor="bg-rose-600"
            onClick={goToHearings}
          />
          <StatCard
            title="Pending Orders"
            value={stats.pendingOrders}
            icon={FileText}
            subtitle="Patient cases without a judgment"
            trend={trends.pendingOrders}
            colorClass="text-indigo-700"
            bgLightClass="bg-indigo-100"
            lineColor="bg-indigo-600"
            onClick={goToCases}
          />
          <StatCard
            title="Judgments Delivered"
            value={stats.totalJudgments}
            icon={BookOpen}
            subtitle="Final judgments"
            trend={trends.totalJudgments}
            colorClass="text-emerald-700"
            bgLightClass="bg-emerald-100"
            lineColor="bg-emerald-600"
            onClick={goToJudgments}
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100">
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
              <BarChart3 className="h-5 w-5" style={{ color: pinkAccent }} />
              Monthly Case Flow (Patient Cases)
            </h3>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="cases" fill={pinkAccent} name="Filed" radius={[4,4,0,0]} />
                  <Bar dataKey="disposed" fill="#3B82F6" name="Disposed" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-400">No data yet</div>
            )}
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100">
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
              <PieChart className="h-5 w-5" style={{ color: pinkAccent }} />
              Case Status Distribution
            </h3>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <RePieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="value"
                    label
                    animationDuration={800}
                    animationEasing="ease-in-out"
                  >
                    {statusData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} stroke="#fff" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} />
                </RePieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-400">No status data</div>
            )}
          </div>
        </div>

        {/* Upcoming Hearings & Recent Judgments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100">
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5" style={{ color: pinkAccent }} />
              Upcoming Hearings
            </h3>
            {upcomingHearings.length > 0 ? (
              <div className="space-y-3">
                {upcomingHearings.map(hearing => (
                  <div key={hearing.id} className="flex items-center justify-between border-b border-gray-100 pb-2 last:border-0">
                    <div>
                      <p className="font-medium text-gray-800">{hearing.title || hearing.caseId}</p>
                      <p className="text-xs text-gray-500">{hearing.caseId} • {hearing.type || 'Hearing'}</p>
                      <p className="text-xs text-gray-400">Judge: {hearing.judge || 'TBA'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold" style={{ color: pinkAccent }}>
                        {hearing.date ? new Date(hearing.date).toLocaleDateString('en-US', { day:'2-digit', month:'short', year:'numeric' }) : '—'}
                      </p>
                      <p className="text-xs text-gray-500">{hearing.time || '—'}</p>
                    </div>
                  </div>
                ))}
                <button onClick={goToHearings} className="w-full mt-2 py-2 text-sm font-medium rounded-lg transition hover:bg-pink-50" style={{ color: pinkAccent }}>
                  View Full Schedule →
                </button>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">No upcoming hearings</div>
            )}
          </div>
          <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100">
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5" style={{ color: pinkAccent }} />
              Recent Judgments
            </h3>
            {recentJudgments.length > 0 ? (
              <div className="space-y-3">
                {recentJudgments.map(judgment => (
                  <div key={judgment.id} className="flex items-center justify-between border-b border-gray-100 pb-2 last:border-0">
                    <div>
                      <p className="font-medium text-gray-800">{judgment.title || judgment.caseId}</p>
                      <p className="text-xs text-gray-500">Verdict: {judgment.verdict} • {judgment.caseId}</p>
                      <p className="text-xs text-gray-400">Delivered: {judgment.date ? new Date(judgment.date).toLocaleDateString('en-US', { day:'2-digit', month:'short', year:'numeric' }) : '—'}</p>
                    </div>
                    <button onClick={goToJudgments} className="text-xs hover:underline" style={{ color: pinkAccent }}>
                      View
                    </button>
                  </div>
                ))}
                <button onClick={goToJudgments} className="w-full mt-2 py-2 text-sm font-medium rounded-lg transition hover:bg-pink-50" style={{ color: pinkAccent }}>
                  View All Judgments →
                </button>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">No judgments recorded</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourtDashboard;