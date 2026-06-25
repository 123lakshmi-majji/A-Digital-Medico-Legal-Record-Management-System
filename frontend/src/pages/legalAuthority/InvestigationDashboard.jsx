// frontend/src/pages/legalAuthority/InvestigationDashboard.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileText, Clock, AlertTriangle, Database,
  Scale, Calendar, CheckCircle, Gavel,
  TrendingUp, TrendingDown, Users, FileCheck,
  Upload, Shield, Eye, Activity, BarChart3
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const formatNumber = (num) => {
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M';
  if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K';
  return num.toString();
};

const getCurrentDateTime = () => {
  const now = new Date();
  return now.toLocaleString('en-US', { 
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};

// ---- localStorage keys ----
const STORAGE_PATIENT_CASES = 'patient_cases';
const STORAGE_HEARINGS = 'court_hearings_repo';
const STORAGE_VERIFICATION_REQUESTS = 'legal_verification_requests';
const STORAGE_EVIDENCE_KEY = 'legal_evidence_repo';

// Helper: load patient cases
const loadPatientCases = () => {
  try {
    const data = localStorage.getItem(STORAGE_PATIENT_CASES);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
};

// Helper: load hearings
const loadHearings = () => {
  try {
    const data = localStorage.getItem(STORAGE_HEARINGS);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
};

// Helper: load verification requests
const loadVerificationRequests = () => {
  try {
    const data = localStorage.getItem(STORAGE_VERIFICATION_REQUESTS);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
};

// Helper: load evidence from the repository
const loadEvidence = () => {
  try {
    const data = localStorage.getItem(STORAGE_EVIDENCE_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
};

// Compute stats dynamically
const computeStats = () => {
  const cases = loadPatientCases();
  const hearings = loadHearings();
  const verifications = loadVerificationRequests();
  const evidence = loadEvidence();

  const totalCases = cases.length;
  const activeInvestigations = cases.filter(c => c.status !== 'Closed' && c.status !== 'Disposed').length;
  const closedCases = cases.filter(c => c.status === 'Closed' || c.status === 'Disposed').length;

  // Evidence Submitted: total items in the evidence repository
  const evidenceSubmitted = evidence.length;

  // Court documents: count of legalDocs inside cases
  let courtDocs = 0;
  cases.forEach(c => {
    if (c.legalDocs) courtDocs += c.legalDocs.length;
  });
  const courtDocuments = courtDocs;

  // Pending verifications: from verification requests with status 'pending'
  const pendingVerifications = verifications.filter(v => v.status === 'pending').length;

  // Pending hearings: hearings in the future (today or later)
  const today = new Date().toISOString().slice(0, 10);
  const pendingHearings = hearings.filter(h => h.date >= today).length;

  // Cases near deadline: count of cases with upcoming hearing within 7 days
  const sevenDaysFromNow = new Date();
  sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
  const deadlineThreshold = sevenDaysFromNow.toISOString().slice(0, 10);
  let nearDeadline = 0;
  cases.forEach(c => {
    const caseHearings = hearings.filter(h => h.caseId === c.id && h.date >= today);
    if (caseHearings.length > 0) {
      const nextHearing = caseHearings.sort((a, b) => a.date.localeCompare(b.date))[0];
      if (nextHearing.date <= deadlineThreshold) nearDeadline++;
    }
  });

  return {
    totalCases,
    pendingVerifications,
    activeInvestigations,
    evidenceSubmitted,
    courtDocuments,
    pendingHearings,
    closedCases,
    casesNearDeadline: nearDeadline,
  };
};

// StatCard (unchanged)
const StatCard = ({ title, value, icon: Icon, subtitle, trend, colorClass, bgLightClass, lineColor }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="relative bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 p-5 hover:shadow-lg transition-all duration-300 overflow-hidden group"
    >
      <div className={`absolute top-0 left-0 w-1 h-full ${lineColor} group-hover:w-1.5 transition-all duration-300 rounded-l-2xl`}></div>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-1">{title}</p>
          <h3 className="text-3xl font-bold text-gray-800">{formatNumber(value)}</h3>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
          {trend !== undefined && (
            <div className="flex items-center gap-1 mt-2">
              {trend > 0 ? 
                <TrendingUp className="h-3 w-3 text-green-400" /> : 
                <TrendingDown className="h-3 w-3 text-rose-400" />
              }
              <span className={`text-xs ${trend > 0 ? 'text-green-500' : 'text-rose-500'}`}>
                {Math.abs(trend)}% from last month
              </span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-2xl ${bgLightClass} group-hover:scale-110 transition-transform duration-300`}>
          <Icon className={`h-6 w-6 ${colorClass}`} />
        </div>
      </div>
    </motion.div>
  );
};

const ActivityItem = ({ icon: Icon, iconBgClass, title, description, time }) => (
  <div className="flex items-start gap-3 pb-4 border-b border-gray-100 last:border-0">
    <div className={`p-2 rounded-xl ${iconBgClass}`}>
      <Icon className="h-4 w-4 text-white" />
    </div>
    <div className="flex-1">
      <p className="text-sm font-medium text-gray-700">{title}</p>
      <p className="text-xs text-gray-500">{description}</p>
    </div>
    <span className="text-xs text-gray-400 whitespace-nowrap">{time}</span>
  </div>
);

const InvestigationDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(computeStats());
  const [loading, setLoading] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState(getCurrentDateTime());
  const [recentActivities, setRecentActivities] = useState([]);

  // Update time every minute
  useEffect(() => {
    const timer = setInterval(() => setCurrentDateTime(getCurrentDateTime()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Refresh stats
  const refreshStats = () => {
    setLoading(true);
    try {
      const newStats = computeStats();
      setStats(newStats);

      // Build recent activities from latest events
      const hearings = loadHearings();
      const verifications = loadVerificationRequests();
      const activities = [];

      // Add upcoming hearings
      const today = new Date().toISOString().slice(0, 10);
      const upcoming = hearings.filter(h => h.date >= today).sort((a, b) => a.date.localeCompare(b.date));
      if (upcoming.length > 0) {
        const next = upcoming[0];
        activities.push({
          id: 'h1',
          icon: Gavel,
          iconBgClass: 'bg-purple-400',
          title: `Hearing scheduled`,
          description: `${next.type || 'Hearing'} for case ${next.caseId} on ${next.date}`,
          time: 'Upcoming'
        });
      }

      // Add pending verifications
      const pending = verifications.filter(v => v.status === 'pending');
      if (pending.length > 0) {
        activities.push({
          id: 'v1',
          icon: Shield,
          iconBgClass: 'bg-amber-400',
          title: `Pending verifications`,
          description: `${pending.length} report(s) waiting for review`,
          time: 'Now'
        });
      }

      // Add recent cases (from patient_cases)
      const cases = loadPatientCases();
      const recent = cases.sort((a, b) => new Date(b.lastUpdate || b.createdAt) - new Date(a.lastUpdate || a.createdAt)).slice(0, 2);
      recent.forEach(c => {
        activities.push({
          id: `c-${c.id}`,
          icon: FileText,
          iconBgClass: 'bg-indigo-400',
          title: `Case updated`,
          description: `${c.title} – Status: ${c.status}`,
          time: 'Recently'
        });
      });

      if (activities.length === 0) {
        activities.push({
          id: 'default',
          icon: CheckCircle,
          iconBgClass: 'bg-emerald-400',
          title: 'All systems ready',
          description: 'No pending actions',
          time: 'Now'
        });
      }

      setRecentActivities(activities.slice(0, 5));
    } finally {
      setLoading(false);
    }
  };

  // Initial load and event listeners
  useEffect(() => {
    refreshStats();

    const handleStorage = (e) => {
      if (
        e.key === STORAGE_PATIENT_CASES ||
        e.key === STORAGE_HEARINGS ||
        e.key === STORAGE_VERIFICATION_REQUESTS ||
        e.key === STORAGE_EVIDENCE_KEY
      ) {
        refreshStats();
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', refreshStats);
    window.addEventListener('patient-data-updated', refreshStats);
    window.addEventListener('legalActionTaken', refreshStats);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', refreshStats);
      window.removeEventListener('patient-data-updated', refreshStats);
      window.removeEventListener('legalActionTaken', refreshStats);
    };
  }, []);

  // Pie chart data
  const totalActiveCases = stats.activeInvestigations + stats.closedCases + stats.casesNearDeadline;
  const pieData = [
    { name: 'Active Cases', value: stats.activeInvestigations, color: '#818CF8', percent: totalActiveCases ? ((stats.activeInvestigations / totalActiveCases) * 100).toFixed(0) : 0 },
    { name: 'Closed Cases', value: stats.closedCases, color: '#34D399', percent: totalActiveCases ? ((stats.closedCases / totalActiveCases) * 100).toFixed(0) : 0 },
    { name: 'Near Deadline', value: stats.casesNearDeadline, color: '#FBBF24', percent: totalActiveCases ? ((stats.casesNearDeadline / totalActiveCases) * 100).toFixed(0) : 0 },
  ].filter(item => item.value > 0);

  const renderCustomLabel = ({ cx, cy, midAngle, outerRadius, percent, name }) => {
    const RADIAN = Math.PI / 180;
    const radius = outerRadius * 1.2;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    const textAnchor = x > cx ? 'start' : 'end';
    if (percent < 0.05) return null;
    return (
      <text x={x} y={y} fill="#374151" textAnchor={textAnchor} fontSize={12} fontWeight="500">
        {`${name} ${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  const cardConfigs = [
    { title: 'Total Cases', key: 'totalCases', icon: FileText, colorClass: 'text-indigo-600', bgLightClass: 'bg-indigo-100', subtitle: 'Registered medico‑legal cases', trend: 12, lineColor: 'bg-indigo-500' },
    { title: 'Pending Verifications', key: 'pendingVerifications', icon: Clock, colorClass: 'text-amber-600', bgLightClass: 'bg-amber-100', subtitle: 'Awaiting legal review', trend: -5, lineColor: 'bg-amber-500' },
    { title: 'Active Investigations', key: 'activeInvestigations', icon: AlertTriangle, colorClass: 'text-rose-600', bgLightClass: 'bg-rose-100', subtitle: 'In progress', trend: 8, lineColor: 'bg-rose-500' },
    { title: 'Evidence Submitted', key: 'evidenceSubmitted', icon: Database, colorClass: 'text-emerald-600', bgLightClass: 'bg-emerald-100', subtitle: 'Total files uploaded', trend: 23, lineColor: 'bg-emerald-500' },
    { title: 'Court Documents', key: 'courtDocuments', icon: Scale, colorClass: 'text-purple-600', bgLightClass: 'bg-purple-100', subtitle: 'Orders, notices, legal docs', trend: 3, lineColor: 'bg-purple-500' },
    { title: 'Pending Hearings', key: 'pendingHearings', icon: Gavel, colorClass: 'text-sky-600', bgLightClass: 'bg-sky-100', subtitle: 'Upcoming court dates', trend: -2, lineColor: 'bg-sky-500' },
    { title: 'Closed Cases', key: 'closedCases', icon: CheckCircle, colorClass: 'text-teal-600', bgLightClass: 'bg-teal-100', subtitle: 'Successfully completed', trend: 15, lineColor: 'bg-teal-500' },
    { title: 'Cases Near Deadline', key: 'casesNearDeadline', icon: Calendar, colorClass: 'text-orange-600', bgLightClass: 'bg-orange-100', subtitle: 'Urgent action required', trend: 40, lineColor: 'bg-orange-500' },
  ];

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Hero header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 rounded-3xl shadow-sm p-6 text-gray-800 overflow-hidden border border-gray-100"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-200/30 to-transparent rounded-full blur-3xl"></div>
          <div className="relative z-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight flex items-center gap-2">
                  <Activity className="h-8 w-8 text-indigo-500" />
                  Police Command Center
                </h1>
                <p className="text-gray-500 mt-2">Real‑time case metrics and documentation oversight</p>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2 text-gray-500">
                  <Clock className="h-5 w-5" />
                  <span className="text-sm font-mono">{currentDateTime}</span>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-medium">Secure Session</span>
                  <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">Live Data</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {cardConfigs.map((config) => (
            <StatCard
              key={config.key}
              title={config.title}
              value={stats[config.key]}
              icon={config.icon}
              subtitle={config.subtitle}
              trend={config.trend}
              colorClass={config.colorClass}
              bgLightClass={config.bgLightClass}
              lineColor={config.lineColor}
            />
          ))}
        </div>

        {/* Charts and Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl shadow-md p-5 border border-gray-100"
          >
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-indigo-500" />
              Case Distribution
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                  label={renderCustomLabel}
                  labelLine={true}
                  stroke="white"
                  strokeWidth={2}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name, props) => [`${value} cases`, props.payload.name]} />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 text-center text-xs text-gray-400">
              Based on active, closed, and deadline‑near cases
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl shadow-md p-5 border border-gray-100 lg:col-span-2"
          >
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-500" />
              Recent Activity
            </h3>
            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-2">
              {recentActivities.map(activity => (
                <ActivityItem
                  key={activity.id}
                  icon={activity.icon}
                  iconBgClass={activity.iconBgClass}
                  title={activity.title}
                  description={activity.description}
                  time={activity.time}
                />
              ))}
              {recentActivities.length === 0 && (
                <p className="text-gray-400 text-center py-8">No recent activity</p>
              )}
            </div>
          </motion.div>
        </div>

        {/* Quick Actions – "Generate Report" button removed */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-2xl shadow-md p-5 border border-gray-100"
        >
          <h3 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
            <Eye className="h-5 w-5 text-indigo-500" />
            Quick Actions
          </h3>
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={() => navigate('/legal/uploads')}
              className="px-4 py-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-xl text-sm font-medium transition flex items-center gap-2 shadow-sm"
            >
              <Upload className="h-4 w-4" /> Upload Evidence
            </button>
            <button 
              onClick={() => navigate('/legal/verifications')}
              className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-xl text-sm font-medium transition flex items-center gap-2 shadow-sm"
            >
              <Shield className="h-4 w-4" /> Start Verification
            </button>
            {/* "Generate Report" button has been removed */}
            <button 
              onClick={() => navigate('/legal/court-documents')}
              className="px-4 py-2 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-xl text-sm font-medium transition flex items-center gap-2 shadow-sm"
            >
              <Calendar className="h-4 w-4" /> Schedule Hearing
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default InvestigationDashboard;