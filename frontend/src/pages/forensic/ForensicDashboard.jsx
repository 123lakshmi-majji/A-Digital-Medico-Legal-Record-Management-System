// frontend/src/pages/forensic/ForensicDashboard.jsx
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Microscope, FlaskConical, ClipboardList, Package,
  FileCheck, TrendingUp, TrendingDown, Activity,
  Calendar, User, AlertCircle
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

// Helper: format numbers (K, M)
const formatNumber = (num) => {
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M';
  if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K';
  return num.toString();
};

// Professional stat card component (purple/violet theme)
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

const ForensicDashboard = () => {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    pendingExams: 0,
    samplesCollected: 0,
    reportsCompleted: 0,
  });
  const [chartData, setChartData] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  // Helper to load data from localStorage
  const loadLocalData = () => {
    const uploadsRaw = localStorage.getItem('police_uploads');
    const uploads = uploadsRaw ? JSON.parse(uploadsRaw) : [];
    
    // Stats
    const pendingExams = uploads.filter(u => !u.aiType || u.aiType === 'General').length;
    const samplesCollected = uploads.length;
    const reportsCompleted = uploads.filter(u => u.aiType === 'Medical Report' || u.aiType === 'Court Order').length;

    // Recent activity from uploads
    const activity = uploads
      .slice()
      .sort((a, b) => new Date(b.uploadedAt || 0) - new Date(a.uploadedAt || 0))
      .slice(0, 5)
      .map(u => {
        let icon = User;
        let type = 'submission';
        let title = `Uploaded: ${u.fileName}`;
        if (u.aiType) {
          title = `${u.aiType} - ${u.fileName}`;
          if (u.aiType === 'Medical Report' || u.aiType === 'Court Order') {
            type = 'completed';
          } else {
            type = 'pending';
          }
        }
        return {
          id: u.id || Date.now(),
          icon: icon,
          title: title,
          caseId: u.caseId || 'N/A',
          time: u.uploadedAt ? new Date(u.uploadedAt).toLocaleDateString() : 'recent',
          type: type,
        };
      });

    // Chart data: two bars – "Received" (all uploads) and "Completed" (reports finalized)
    const monthReceived = {};
    const monthCompleted = {};
    uploads.forEach(u => {
      if (u.uploadedAt) {
        const date = new Date(u.uploadedAt);
        const monthKey = date.toLocaleString('default', { month: 'short', year: 'numeric' });
        monthReceived[monthKey] = (monthReceived[monthKey] || 0) + 1;
        if (u.aiType === 'Medical Report' || u.aiType === 'Court Order') {
          monthCompleted[monthKey] = (monthCompleted[monthKey] || 0) + 1;
        }
      }
    });

    const allMonths = new Set([...Object.keys(monthReceived), ...Object.keys(monthCompleted)]);
    let chart = Array.from(allMonths)
      .sort((a, b) => new Date(a) - new Date(b))
      .map(name => ({
        name: name,
        received: monthReceived[name] || 0,
        completed: monthCompleted[name] || 0,
      }));

    // If no uploads, show placeholder with zero values
    if (chart.length === 0) {
      chart = [
        { name: 'No Data', received: 0, completed: 0 },
      ];
    }

    return {
      stats: {
        pendingExams,
        samplesCollected,
        reportsCompleted,
      },
      chartData: chart,
      recentActivity: activity.length > 0 ? activity : [
        { id: 1, icon: User, title: 'No recent activity', caseId: '—', time: '', type: 'submission' }
      ],
    };
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const localData = loadLocalData();
        setStats(localData.stats);
        setChartData(localData.chartData);
        setRecentActivity(localData.recentActivity);
        setLoading(false);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
        setStats({ pendingExams: 0, samplesCollected: 0, reportsCompleted: 0 });
        setChartData([{ name: 'Jan', received: 0, completed: 0 }]);
        setRecentActivity([]);
        setLoading(false);
      }
    };
    fetchData();

    const handleStorageChange = (e) => {
      if (e.key === 'police_uploads' || e.key === 'legal_cases') {
        const localData = loadLocalData();
        setStats(localData.stats);
        setChartData(localData.chartData);
        setRecentActivity(localData.recentActivity);
      }
    };
    const handleCustomEvent = () => {
      const localData = loadLocalData();
      setStats(localData.stats);
      setChartData(localData.chartData);
      setRecentActivity(localData.recentActivity);
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('policeUploadsUpdated', handleCustomEvent);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('policeUploadsUpdated', handleCustomEvent);
    };
  }, []);

  if (loading) {
    return (
      <div className="p-6 min-h-screen" style={{ backgroundColor: '#d2b7f3' }}>
        <div className="max-w-7xl mx-auto animate-pulse space-y-6">
          <div className="h-10 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(3)].map((_, i) => <div key={i} className="h-32 bg-gray-200 rounded-2xl"></div>)}
          </div>
          <div className="h-80 bg-gray-200 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  const safeStats = stats || { pendingExams: 0, samplesCollected: 0, reportsCompleted: 0 };

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#d2b7f3' }}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Microscope className="h-6 w-6 text-purple-600" />
              Forensic Dashboard
            </h1>
            <p className="text-gray-500 mt-1">Forensic laboratory overview and performance metrics</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-purple-50 to-violet-50 rounded-full border border-purple-100">
            <Activity className="h-4 w-4 text-purple-500" />
            <span className="text-sm text-purple-700 font-medium">Live Forensic Data</span>
          </div>
        </motion.div>

        {/* 3 Stat Cards – "Total Requests" removed */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <StatCard 
            title="Pending Exams" 
            value={safeStats.pendingExams} 
            icon={Microscope} 
            subtitle="Awaiting analysis" 
            trend={0} 
            colorClass="text-amber-600" 
            bgLightClass="bg-amber-100" 
            lineColor="bg-amber-500" 
          />
          <StatCard 
            title="Samples Collected" 
            value={safeStats.samplesCollected} 
            icon={Package} 
            subtitle="Total samples in lab" 
            trend={0} 
            colorClass="text-indigo-600" 
            bgLightClass="bg-indigo-100" 
            lineColor="bg-indigo-500" 
          />
          <StatCard 
            title="Reports Completed" 
            value={safeStats.reportsCompleted} 
            icon={FileCheck} 
            subtitle="Delivered to legal" 
            trend={0} 
            colorClass="text-emerald-600" 
            bgLightClass="bg-emerald-100" 
            lineColor="bg-emerald-500" 
          />
        </div>

        {/* Charts and Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Evidence Processing Trends with improved Y-axis */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl shadow-md p-5 border border-gray-100"
          >
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-purple-500" />
              Evidence Processing Trends
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} barGap={8} barCategoryGap={20} barSize={40}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis 
                  domain={[0, 'dataMax + 1']}
                  tickCount={Math.max(chartData.reduce((max, d) => Math.max(max, d.received, d.completed), 0) + 2, 3)}
                  allowDecimals={false}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip formatter={(value, name) => [`${value} items`, name]} />
                <Legend verticalAlign="top" height={36} />
                <Bar dataKey="received" fill="#8B5CF6" name="Received" radius={[4,4,0,0]} />
                <Bar dataKey="completed" fill="#d334a3" name="Completed Reports" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-2 text-center text-xs text-gray-400">
              Monthly comparison of evidence received vs. completed reports
            </div>
          </motion.div>

          {/* Recent Activity Feed */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl shadow-md p-5 border border-gray-100"
          >
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-500" />
              Recent Laboratory Activity
            </h3>
            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-2">
              {recentActivity.map((activity) => {
                const IconComponent = activity.icon;
                let iconBgClass = '';
                if (activity.type === 'submission') iconBgClass = 'bg-purple-100 text-purple-600';
                else if (activity.type === 'pending') iconBgClass = 'bg-amber-100 text-amber-600';
                else iconBgClass = 'bg-emerald-100 text-emerald-600';
                
                return (
                  <div key={activity.id} className="flex items-start gap-3 pb-3 border-b border-gray-100 last:border-0">
                    <div className={`p-2 rounded-xl ${iconBgClass}`}>
                      <IconComponent className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-700">{activity.title}</p>
                      <p className="text-xs text-gray-500">Case: {activity.caseId}</p>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap">{activity.time}</span>
                  </div>
                );
              })}
              {recentActivity.length === 0 && (
                <p className="text-gray-400 text-center py-8">No recent activity</p>
              )}
            </div>
          </motion.div>
        </div>

        {/* Quick Actions – updated navigation paths */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-2xl shadow-md p-5 border border-gray-100"
        >
          <h3 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
            <Microscope className="h-5 w-5 text-purple-500" />
            Quick Forensic Actions
          </h3>
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={() => navigate('/forensic/evidence-examination')}
              className="px-4 py-2 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-xl text-sm font-medium transition flex items-center gap-2 shadow-sm"
            >
              <Microscope className="h-4 w-4" /> Evidence Examination
            </button>
            <button 
              onClick={() => navigate('/forensic/sample-collection')}
              className="px-4 py-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-xl text-sm font-medium transition flex items-center gap-2 shadow-sm"
            >
              <Package className="h-4 w-4" /> Sample Collection
            </button>
            <button 
              onClick={() => navigate('/forensic/reports')}
              className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-700 rounded-xl text-sm font-medium transition flex items-center gap-2 shadow-sm"
            >
              <FileCheck className="h-4 w-4" /> Reports
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ForensicDashboard;