import { Download, FileCheck2, FileText, FolderOpen, ChevronRight, Eye, Clock, Upload, Calendar, Activity, CheckCircle2, BarChart3, ArrowUp, ArrowDown, ClipboardList, Stethoscope, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import FooterMarquee from '../../components/FooterMarquee';
import { getAppointments, getRecentActivities } from '../../services/localStorageService';
import { useAuth } from '../../hooks/useAuth';
import { clinicService, getDisplayName, getStableUserId } from '../../services/clinicService';
import { getLocalData, onDataChange, offDataChange } from '../../services/eventDispatcher';

// ---- Helpers ----
const getCasesFromStorage = () => {
  const stored = localStorage.getItem('patient_cases');
  return stored ? JSON.parse(stored) : [];
};

const getRecordsFromStorage = (patientId) => {
  const allRecords = getLocalData('medilex_records') || [];
  if (patientId) {
    return allRecords.filter(r => String(r.patientId) === String(patientId));
  }
  return allRecords;
};

// ---- NEW: Get legal verification requests for patient ----
const getVerificationRequests = (patientId) => {
  const allRequests = JSON.parse(localStorage.getItem('legal_verification_requests') || '[]');
  return allRequests.filter(req => String(req.patientId) === String(patientId));
};

// ---- NEW: Get court uploads for patient ----
const getCourtUploads = (patientId) => {
  const allUploads = getLocalData('court_uploads') || [];
  return allUploads.filter(u => String(u.patientId) === String(patientId));
};

// ---- Date formatter ----
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return dateString;
  }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [patient, setPatient] = useState(null);
  const [cases, setCases] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({
    totalCases: 0,
    totalRecords: 0,
    totalReports: 0,
    caseChange: '+0%',
    recordChange: '+0%',
    reportChange: '+0%',
    caseTrend: 'up',
    recordTrend: 'up',
    reportTrend: 'up'
  });
  const [progress, setProgress] = useState({ percentage: 0, label: 'Investigation in Progress' });
  const patientId = getStableUserId(user);

  // ---- Stats calculation helpers ----
  const calculateChange = (current, previous) => {
    if (previous === 0) return { change: '+100%', trend: 'up' };
    const percentChange = ((current - previous) / previous) * 100;
    const rounded = Math.abs(percentChange).toFixed(0);
    return {
      change: `${percentChange >= 0 ? '+' : '-'}${rounded}%`,
      trend: percentChange >= 0 ? 'up' : 'down'
    };
  };

  const getThirtyDaysAgo = () => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date;
  };

  const getPreviousThirtyDaysRange = () => {
    const now = new Date();
    const end = getThirtyDaysAgo();
    const start = new Date(end);
    start.setDate(start.getDate() - 30);
    return { start, end };
  };

  // ---- Load dashboard data ----
  const loadDashboardData = useCallback(() => {
    if (!patientId) {
      setStats({
        totalCases: 0,
        totalRecords: 0,
        totalReports: 0,
        caseChange: '+0%',
        recordChange: '+0%',
        reportChange: '+0%',
        caseTrend: 'up',
        recordTrend: 'up',
        reportTrend: 'up'
      });
      setCases([]);
      setProgress({ percentage: 0, label: 'Investigation in Progress' });
      return;
    }

    setIsLoading(true);
    try {
      // 1. Patient info
      const userData = user || {};
      const patientData = { ...getLocalData('patientData'), ...userData };
      setPatient(patientData);

      // 2. Cases
      const allCasesRaw = getCasesFromStorage();
      const myCases = allCasesRaw.filter(c => String(c.patientId) === String(patientId));
      setCases(myCases.slice(0, 3));

      // 3. Records – from medilex_records
      const myRecords = getRecordsFromStorage(patientId);
      const totalRecords = myRecords.length;

      // 4. Appointments
      const allAppointments = getLocalData('medilex_appointments') || [];
      const myAppointments = allAppointments.filter(apt => String(apt.patientId) === String(patientId));
      const upcomingAppointments = myAppointments
        .filter(apt => apt.status !== 'Cancelled' && apt.status !== 'Completed')
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      setAppointments(upcomingAppointments.slice(0, 3));

      // 5. Activities – combine appointments, cases, records
      const activitiesList = [];
      myAppointments.forEach(apt => {
        activitiesList.push({
          id: `apt-${apt.id}`,
          action: `Appointment with Dr. ${apt.doctorName} on ${apt.date} at ${apt.time}`,
          time: apt.date,
          icon: 'appointment'
        });
      });
      myCases.forEach(c => {
        activitiesList.push({
          id: `case-${c.id}`,
          action: `Case ${c.id}: ${c.status}`,
          time: c.lastUpdate || c.updatedAt || c.createdAt,
          icon: 'case'
        });
      });
      myRecords.forEach(r => {
        activitiesList.push({
          id: `rec-${r.id}`,
          action: `Medical Record "${r.title}" uploaded`,
          time: r.createdAt || r.updatedAt,
          icon: 'upload'
        });
      });
      activitiesList.sort((a, b) => (b.time || '').localeCompare(a.time || ''));
      setActivities(activitiesList.slice(0, 4));

      // ---- Reports: sum from cases + verification requests + court uploads ----
      const caseReportsCount = myCases.reduce((sum, c) => sum + (c.reports?.length || 0), 0);
      const verificationCount = getVerificationRequests(patientId).length;
      const courtUploadsCount = getCourtUploads(patientId).length;
      const totalReports = caseReportsCount + verificationCount + courtUploadsCount;

      // 7. Change calculations (same as before, but now using totalReports)
      const now = new Date();
      const thirtyDaysAgo = getThirtyDaysAgo();
      const prevRange = getPreviousThirtyDaysRange();

      const recentCases = myCases.filter(c => {
        const d = c.createdAt || c.date;
        if (!d) return false;
        const date = new Date(d);
        return date >= thirtyDaysAgo && date <= now;
      }).length;
      const previousCases = myCases.filter(c => {
        const d = c.createdAt || c.date;
        if (!d) return false;
        const date = new Date(d);
        return date >= prevRange.start && date < thirtyDaysAgo;
      }).length;
      const caseChange = calculateChange(recentCases, previousCases);

      const recentRecords = myRecords.filter(r => {
        const d = r.createdAt || r.updatedAt;
        if (!d) return false;
        const date = new Date(d);
        return date >= thirtyDaysAgo && date <= now;
      }).length;
      const previousRecords = myRecords.filter(r => {
        const d = r.createdAt || r.updatedAt;
        if (!d) return false;
        const date = new Date(d);
        return date >= prevRange.start && date < thirtyDaysAgo;
      }).length;
      const recordChange = calculateChange(recentRecords, previousRecords);

      // For reports, we need to consider all sources (case reports, verifications, court uploads)
      // To keep it simple, we'll just count all reports created in the last 30 days from all sources.
      let recentReports = 0, previousReports = 0;
      // case reports
      myCases.forEach(c => {
        if (c.reports && Array.isArray(c.reports)) {
          c.reports.forEach(r => {
            const d = r.createdAt || r.date;
            if (!d) return;
            const date = new Date(d);
            if (date >= thirtyDaysAgo && date <= now) recentReports++;
            if (date >= prevRange.start && date < thirtyDaysAgo) previousReports++;
          });
        }
      });
      // verification requests
      const allVerifications = getVerificationRequests(patientId);
      allVerifications.forEach(v => {
        const d = v.submittedAt;
        if (!d) return;
        const date = new Date(d);
        if (date >= thirtyDaysAgo && date <= now) recentReports++;
        if (date >= prevRange.start && date < thirtyDaysAgo) previousReports++;
      });
      // court uploads
      const allCourtUploads = getCourtUploads(patientId);
      allCourtUploads.forEach(u => {
        const d = u.uploadedAt;
        if (!d) return;
        const date = new Date(d);
        if (date >= thirtyDaysAgo && date <= now) recentReports++;
        if (date >= prevRange.start && date < thirtyDaysAgo) previousReports++;
      });
      const reportChange = calculateChange(recentReports, previousReports);

      setStats({
        totalCases: myCases.length,
        totalRecords: totalRecords,
        totalReports: totalReports,
        caseChange: caseChange.change,
        recordChange: recordChange.change,
        reportChange: reportChange.change,
        caseTrend: caseChange.trend,
        recordTrend: recordChange.trend,
        reportTrend: reportChange.trend
      });

      // 8. Progress (unchanged)
      const completedCases = myCases.filter(c => c.status === 'Closed' || c.status === 'Completed').length;
      const inProgressCases = myCases.filter(c => c.status !== 'Closed' && c.status !== 'Completed');
      let progressPercent = 0;
      let progressLabel = 'Investigation in Progress';
      if (myCases.length > 0) {
        let weightedProgress = completedCases * 100;
        inProgressCases.forEach(c => {
          const weights = {
            'Under Review': 25,
            'Document Verification': 40,
            'Expert Opinion': 60,
            'Investigation': 75,
            'Treatment Planning': 85
          };
          weightedProgress += (weights[c.status] || 50);
        });
        progressPercent = Math.min(100, Math.round(weightedProgress / myCases.length));
        if (progressPercent >= 90) progressLabel = 'Near Completion';
        else if (progressPercent >= 70) progressLabel = 'Final Stages';
        else if (progressPercent >= 40) progressLabel = 'Active Investigation';
        else progressLabel = 'Initial Assessment';
      }
      setProgress({ percentage: progressPercent, label: progressLabel });

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user, patientId]);

  // ---- Initial load & event listeners ----
  useEffect(() => {
    loadDashboardData();

    const handleDataUpdate = () => {
      console.log('📡 Data updated – reloading dashboard');
      loadDashboardData();
    };

    // Existing events
    window.addEventListener('caseDataUpdated', handleDataUpdate);
    window.addEventListener('uploadDataUpdated', handleDataUpdate);
    window.addEventListener('patient-data-updated', handleDataUpdate);
    window.addEventListener('focus', handleDataUpdate);

    // eventDispatcher events
    onDataChange('appointmentsUpdated', handleDataUpdate);
    onDataChange('recordsUpdated', handleDataUpdate);
    onDataChange('labTestsUpdated', handleDataUpdate);

    // ---- NEW: Listen for legal/court events ----
    window.addEventListener('verification-request-new', handleDataUpdate);
    window.addEventListener('verification-updated', handleDataUpdate);
    window.addEventListener('courtUploadsUpdated', handleDataUpdate);

    // Storage events
    const storageHandler = (event) => {
      if (
        event.key === 'patient_cases' ||
        event.key === 'medilex_records' ||
        event.key === 'medilex_appointments' ||
        event.key === 'legal_verification_requests' ||
        event.key === 'court_uploads'
      ) {
        handleDataUpdate();
      }
    };
    window.addEventListener('storage', storageHandler);

    return () => {
      window.removeEventListener('caseDataUpdated', handleDataUpdate);
      window.removeEventListener('uploadDataUpdated', handleDataUpdate);
      window.removeEventListener('patient-data-updated', handleDataUpdate);
      window.removeEventListener('focus', handleDataUpdate);
      offDataChange('appointmentsUpdated', handleDataUpdate);
      offDataChange('recordsUpdated', handleDataUpdate);
      offDataChange('labTestsUpdated', handleDataUpdate);
      window.removeEventListener('verification-request-new', handleDataUpdate);
      window.removeEventListener('verification-updated', handleDataUpdate);
      window.removeEventListener('courtUploadsUpdated', handleDataUpdate);
      window.removeEventListener('storage', storageHandler);
    };
  }, [loadDashboardData]);

  // ---- Download full report (unchanged) ----
  const downloadFullReport = async () => {
    if (!patientId) return;
    const report = await clinicService.getFullReport(patientId);
    const patientInfo = report.patient || user || {};
    const rows = (items, empty, mapper) => items.length ? items.map(mapper).join('') : `<tr><td colspan="4">${empty}</td></tr>`;
    const html = `
      <html>
        <head>
          <title>Full Medical Report</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 32px; color: #172033; }
            header { border-bottom: 3px solid #0f766e; padding-bottom: 16px; margin-bottom: 24px; }
            h1 { margin: 0; color: #0f766e; font-size: 26px; }
            h2 { margin-top: 28px; color: #1f2937; font-size: 18px; }
            .meta { margin-top: 8px; font-size: 13px; color: #475569; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px; vertical-align: top; }
            th { background: #ecfdf5; color: #064e3b; text-align: left; }
            footer { margin-top: 32px; border-top: 1px solid #cbd5e1; padding-top: 10px; font-size: 11px; color: #64748b; text-align: center; }
          </style>
        </head>
        <body>
          <header>
            <h1>Digital Medico Legal Record Management System</h1>
            <div class="meta">Full Medical Report | Generated ${new Date().toLocaleString()}</div>
            <div class="meta"><strong>Patient:</strong> ${patientInfo.full_name || patientInfo.name || ''} | <strong>Date of Birth:</strong> ${patientInfo.date_of_birth || 'N/A'}</div>
          </header>
          <h2>Appointments</h2>
          <table><thead><tr><th>Date</th><th>Doctor</th><th>Health Issue</th><th>Status</th></tr></thead><tbody>
            ${rows(report.appointments || [], 'No appointments yet', (a) => `<tr><td>${a.date} ${a.time}</td><td>Dr. ${a.doctorName || ''}</td><td>${a.majorIssue || a.healthCondition || ''}</td><td>${a.status}</td></tr>`)}
          </tbody></table>
          <h2>Medical Records</h2>
          <table><thead><tr><th>Date</th><th>Doctor</th><th>Diagnosis</th><th>Prescription</th></tr></thead><tbody>
            ${rows(report.records || [], 'No records available', (r) => `<tr><td>${new Date(r.updatedAt || r.createdAt).toLocaleDateString()}</td><td>Dr. ${r.doctorName || ''}</td><td>${r.diagnosis || ''}</td><td>${r.prescription || ''}</td></tr>`)}
          </tbody></table>
          <h2>Lab Results</h2>
          <table><thead><tr><th>Test</th><th>Date</th><th>Result</th><th>Status</th></tr></thead><tbody>
            ${rows(report.labTests || [], 'No lab results available', (l) => `<tr><td>${l.testName || ''}</td><td>${l.requestedDate || ''}</td><td>${l.resultText || l.resultFileName || ''}</td><td>${l.status}</td></tr>`)}
          </tbody></table>
          <footer>Confidential medical report. Verify identity before disclosure.</footer>
        </body>
      </html>
    `;
    const win = window.open('', '_blank');
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  };

  const getStatusColor = (status) => {
    const colors = {
      'Under Review': 'text-amber-600 bg-amber-50',
      'Investigation': 'text-blue-600 bg-blue-50',
      'Closed': 'text-slate-500 bg-slate-100',
      'Document Verification': 'text-purple-600 bg-purple-50',
      'Expert Opinion': 'text-indigo-600 bg-indigo-50',
      'Treatment Planning': 'text-rose-600 bg-rose-50'
    };
    return colors[status] || 'text-gray-600 bg-gray-50';
  };

  const quickActions = [
    { id: 1, name: 'Upload Document', icon: Upload, color: 'bg-blue-500', onClick: () => navigate('/patient/upload') },
    { id: 2, name: 'Book Appointment', icon: Calendar, color: 'bg-emerald-500', onClick: () => navigate('/patient/appointments') },
    { id: 3, name: 'View Records', icon: Eye, color: 'bg-amber-500', onClick: () => navigate('/patient/records') },
    { id: 4, name: 'Download Report', icon: Download, color: 'bg-indigo-500', onClick: downloadFullReport },
  ];

  const statsCards = [
    { id: 1, title: 'Cases', value: stats.totalCases, change: stats.caseChange, trend: stats.caseTrend, icon: FolderOpen, color: 'from-blue-500 to-cyan-500' },
    { id: 2, title: 'Records', value: stats.totalRecords, change: stats.recordChange, trend: stats.recordTrend, icon: FileCheck2, color: 'from-emerald-500 to-teal-500' },
    { id: 3, title: 'Reports', value: stats.totalReports, change: stats.reportChange, trend: stats.reportTrend, icon: FileText, color: 'from-amber-500 to-orange-500' },
  ];

  return (
    <div className="ml-0 md:ml-64 min-h-screen bg-green-100">
      <div className="p-6 space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-gray-800">Welcome back, {getDisplayName(user)}</h1>
              <button onClick={loadDashboardData} disabled={isLoading} className="p-2 rounded-full bg-white/80 hover:bg-white transition-colors shadow-sm" title="Refresh dashboard data">
                <RefreshCw className={`h-4 w-4 text-gray-600 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Patient ID: {patient?.id || patient?.patient_id || 'PT1001'}{patient?.age ? ` | Age: ${patient.age}` : ''} | Last Login: {new Date().toLocaleDateString()}
            </p>
            {patient?.admissionDate && (
              <div className="flex items-center gap-2 mt-2 text-sm text-gray-600 bg-green-200 inline-flex px-3 py-1 rounded-full">
                <Activity className="h-3 w-3 text-green-700" />
                <span>Admitted on: {patient.admissionDate} | {patient.admissionReason || 'Under observation'}</span>
              </div>
            )}
          </div>
          {appointments.length > 0 && (
            <div className="bg-white rounded-xl shadow-md p-3 flex items-center gap-3 border-l-4 border-blue-500 min-w-[200px]">
              <div className="p-2 bg-blue-100 rounded-lg"><Stethoscope className="h-5 w-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-gray-500">Next Appointment</p>
                <p className="font-semibold text-gray-800">{appointments[0].doctorName}</p>
                <p className="text-xs text-gray-500">{appointments[0].date} at {appointments[0].time}</p>
              </div>
            </div>
          )}
          <button onClick={downloadFullReport} className="bg-white rounded-xl shadow-md p-3 flex items-center gap-3 border-l-4 border-emerald-500 min-w-[220px] hover:shadow-lg transition">
            <div className="p-2 bg-emerald-100 rounded-lg"><Download className="h-5 w-5 text-emerald-600" /></div>
            <div className="text-left">
              <p className="text-xs text-gray-500">Medical Report</p>
              <p className="font-semibold text-gray-800">Download Full Medical Report</p>
            </div>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {statsCards.map(({ id, title, value, change, trend, icon: Icon, color }) => (
            <Card key={id} className="border-0 shadow-md hover:shadow-xl transition-all rounded-2xl bg-white">
              <CardHeader className="flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-semibold text-gray-500 uppercase tracking-wide">{title}</CardTitle>
                <div className={`p-2 rounded-xl bg-gradient-to-br ${color} shadow-sm`}>
                  <Icon className="h-5 w-5 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-800">{isLoading ? '...' : value}</div>
                <div className="flex items-center gap-1 mt-1">
                  {trend === 'up' ? <ArrowUp className="h-4 w-4 text-emerald-600" /> : <ArrowDown className="h-4 w-4 text-rose-600" />}
                  <span className={`text-sm font-medium ${trend === 'up' ? 'text-emerald-600' : 'text-rose-600'}`}>{change}</span>
                  <span className="text-xs text-gray-400 ml-1">vs last 30 days</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600" />
            Quick Actions
          </h2>
          <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {quickActions.map((action) => (
              <button key={action.id} onClick={action.onClick} className="flex flex-col items-center gap-2 p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all border border-gray-100 hover:border-blue-200 group">
                <div className={`p-3 rounded-xl ${action.color} bg-opacity-10 group-hover:bg-opacity-20 transition`}>
                  <action.icon className={`h-6 w-6 ${action.color.replace('bg-', 'text-')}`} />
                </div>
                <span className="text-sm font-medium text-gray-700">{action.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-0 shadow-md rounded-2xl bg-white">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-blue-600" />
                Case Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Case ID</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Status</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-600">Last Updated</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cases.length === 0 ? (
                      <tr><td colSpan="4" className="py-8 text-center text-gray-500">No cases found. Start by uploading medical records.</td></tr>
                    ) : (
                      cases.map((caseItem) => (
                        <tr key={caseItem.id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                          <td className="py-3 px-4 font-medium text-gray-800">{caseItem.id}</td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(caseItem.status)}`}>
                              {caseItem.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-500">{formatDate(caseItem.lastUpdate || caseItem.updatedAt || caseItem.createdAt)}</td>
                          <td className="py-3 px-4">
                            <button onClick={() => navigate('/patient/cases')} className="text-blue-600 hover:text-blue-800">
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <button onClick={() => navigate('/patient/cases')} className="mt-4 text-sm text-blue-600 font-medium hover:text-blue-800 flex items-center gap-1">
                View all cases <ChevronRight className="h-3 w-3" />
              </button>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md rounded-2xl bg-white">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-600" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {activities.length === 0 ? (
                  <div className="py-8 text-center text-gray-500">No recent activities to display.</div>
                ) : (
                  activities.map((activity) => (
                    <div key={activity.id} className="flex items-start gap-3">
                      <div className="p-2 bg-gray-100 rounded-full">
                        {activity.icon === 'upload' && <Upload className="h-4 w-4 text-gray-600" />}
                        {activity.icon === 'appointment' && <Calendar className="h-4 w-4 text-gray-600" />}
                        {activity.icon === 'case' && <FolderOpen className="h-4 w-4 text-gray-600" />}
                        {!activity.icon && <FileText className="h-4 w-4 text-gray-600" />}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">{activity.action}</p>
                        <p className="text-xs text-gray-400">{formatDate(activity.time)}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <button onClick={() => navigate('/patient/documents')} className="mt-4 text-sm text-blue-600 font-medium hover:text-blue-800 flex items-center gap-1">
                View timeline <ChevronRight className="h-3 w-3" />
              </button>
            </CardContent>
          </Card>
        </div>

        {/* Progress Card */}
        <Card className="border-0 shadow-md rounded-2xl bg-white">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              Investigation Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium text-gray-700">{progress.label}</span>
                <span className="text-gray-500">{progress.percentage}%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2.5">
                <div className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2.5 rounded-full transition-all duration-500 ease-out" style={{ width: `${progress.percentage}%` }} />
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {progress.percentage === 100 ? 'All cases have been completed.' : `${progress.percentage}% complete - Stay updated with your case status`}
              </p>
            </div>
          </CardContent>
        </Card>

        <FooterMarquee />
      </div>
    </div>
  );
};

export default Dashboard;