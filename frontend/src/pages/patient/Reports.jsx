import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Download, FileText, Clock, CheckCircle, TrendingUp, FileBarChart, 
  FileSpreadsheet, FileBadge, RefreshCw, Eye, X, Send, AlertCircle, 
  Shield, Sparkles, User, Calendar, Gavel, MapPin, ChevronDown, ChevronUp
} from 'lucide-react';
import FooterMarquee from '../../components/FooterMarquee';
import { getCases, getUploadHistory } from '../../services/localStorageService';
import { useAuth } from '../../hooks/useAuth';
import { getStableUserId } from '../../services/clinicService';
import { getLocalData, onDataChange, offDataChange } from '../../services/eventDispatcher';

// --- Storage keys ---
const STORAGE_HEARINGS_KEY = 'court_hearings_repo';
const STORAGE_PATIENT_CASES_KEY = 'patient_cases';
const STORAGE_COURT_CASES_KEY = 'court_cases_repo';
const STORAGE_COURT_UPLOADS_KEY = 'court_uploads';

// Helper to load all cases from both keys (no filtering – used only for the current patient later)
const loadAllCases = () => {
  let all = [];
  const patientData = localStorage.getItem(STORAGE_PATIENT_CASES_KEY);
  if (patientData) {
    try { all = JSON.parse(patientData); } catch (e) {}
  }
  const courtData = localStorage.getItem(STORAGE_COURT_CASES_KEY);
  if (courtData) {
    try {
      const courtCases = JSON.parse(courtData);
      courtCases.forEach(cc => {
        if (!all.some(c => c.id === cc.id)) {
          all.push(cc);
        }
      });
    } catch (e) {}
  }
  return all;
};

const getStoredHearings = () => {
  const data = localStorage.getItem(STORAGE_HEARINGS_KEY);
  return data ? JSON.parse(data) : [];
};

const getNextHearingForCase = (caseId, hearings) => {
  const today = new Date().toISOString().slice(0, 10);
  const caseHearings = hearings.filter(h => h.caseId === caseId && h.date >= today);
  if (caseHearings.length === 0) return null;
  caseHearings.sort((a, b) => a.date.localeCompare(b.date));
  return caseHearings[0];
};

// ---- Helper: load court uploads for a patient ----
const getCourtUploadsForPatient = (patientId) => {
  const allUploads = getLocalData(STORAGE_COURT_UPLOADS_KEY) || [];
  return allUploads.filter(u => String(u.patientId) === String(patientId));
};

// ---- Helper: get all legal verification requests for this patient ----
const getVerificationRequests = (patientId) => {
  const allRequests = JSON.parse(localStorage.getItem('legal_verification_requests') || '[]');
  return allRequests.filter(req => String(req.patientId) === String(patientId));
};

const Reports = () => {
  const { user } = useAuth();
  const patientId = getStableUserId(user);
  const location = useLocation();
  const navigate = useNavigate();

  const [legalReports, setLegalReports] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [focusedCase, setFocusedCase] = useState(null);
  const [focusedHearing, setFocusedHearing] = useState(null);
  const [caseNotFound, setCaseNotFound] = useState(false);
  const [caseMismatch, setCaseMismatch] = useState(false);
  
  const [expandedNotes, setExpandedNotes] = useState({});
  const [allCases, setAllCases] = useState([]); // only current patient's cases

  const prevNotesCountRef = useRef(0);

  // ---------- Load reports ----------
  const loadReports = useCallback(() => {
    if (!patientId) {
      console.warn('No patientId – cannot load reports');
      return;
    }
    console.log('📋 loadReports called for patient:', patientId);
    setIsLoading(true);
    setCaseNotFound(false);
    setCaseMismatch(false);

    try {
      // 1. Load all cases (from both storage keys)
      const allCasesData = loadAllCases();
      
      // 2. 🔥 Filter to only this patient's cases
      const myCases = allCasesData.filter(c => String(c.patientId) === String(patientId));
      console.log('👤 My cases (filtered):', myCases);
      
      // Store only the filtered list (so the UI never sees other patients' data)
      setAllCases(myCases);
      
      // ---- Build reports from myCases ----
      const reportsFromCases = [];
      myCases.forEach(caseItem => {
        if (caseItem.reports && caseItem.reports.length > 0) {
          caseItem.reports.forEach(report => {
            const verification = localStorage.getItem(`report_verification_${report.id || report.name}`);
            reportsFromCases.push({
              ...report,
              caseId: caseItem.id,
              caseTitle: caseItem.title,
              type: 'case_report',
              uploadDate: report.date || caseItem.lastUpdate || new Date().toISOString().split('T')[0],
              verificationStatus: verification ? JSON.parse(verification).status : 'not_submitted',
              verificationDetails: verification ? JSON.parse(verification) : null
            });
          });
        }
      });
      
      // ---- Legal verification requests ----
      const myRequests = getVerificationRequests(patientId);
      const externalReports = myRequests.map(req => ({
        id: req.id,
        name: req.reportName,
        caseId: req.caseId,
        type: 'legal_document',
        uploadDate: new Date(req.submittedAt).toISOString().split('T')[0],
        verificationStatus: req.status,
        verificationDetails: {
          status: req.status,
          remarks: req.remarks,
          aiAnalysis: req.aiAnalysis,
          reviewedAt: req.reviewedAt
        },
        summary: req.summary,
        isOfficial: req.isOfficial || false,
        fileName: req.fileName || null,
        fileContent: req.fileContent || null,
        fileType: req.fileType || null,
      }));

      // ---- Court uploads ----
      const courtUploads = getCourtUploadsForPatient(patientId);
      const courtReports = courtUploads.map(upload => ({
        id: upload.id || upload.fileName,
        name: upload.fileName || 'Court Document',
        caseId: upload.caseId || 'N/A',
        type: 'court_document',
        uploadDate: upload.uploadedAt ? upload.uploadedAt.split('T')[0] : new Date().toISOString().split('T')[0],
        verificationStatus: 'approved',
        verificationDetails: {
          status: 'approved',
          remarks: 'Uploaded by court',
          aiAnalysis: null,
          reviewedAt: upload.uploadedAt
        },
        summary: `Court document uploaded for case ${upload.caseId}`,
        isOfficial: true,
        fileName: upload.fileName,
        fileContent: upload.dataUrl || null,
        fileType: upload.fileType,
        courtUpload: true,
      }));

      // ---- Merge and deduplicate ----
      const allMerged = [...reportsFromCases, ...externalReports, ...courtReports];
      const seen = new Set();
      const unique = allMerged.filter(r => {
        const key = r.id || `${r.name}-${r.caseId}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      setLegalReports(unique);

      // ---- Process focused case (URL param) ----
      const params = new URLSearchParams(location.search);
      const caseId = params.get('case');
      if (caseId) {
        console.log('🔍 Looking for case:', caseId);
        let caseData = myCases.find(c => c.id === caseId);
        if (caseData) {
          console.log('✅ Found case in myCases:', caseData);
          setCaseMismatch(false);
        } else {
          // Try to find in all cases (to detect mismatch)
          const fullList = loadAllCases();
          caseData = fullList.find(c => c.id === caseId);
          if (caseData) {
            console.warn('⚠️ Case found but patientId mismatch:', caseData);
            setCaseMismatch(true);
          }
        }
        if (caseData) {
          setFocusedCase(caseData);
          const hearings = getStoredHearings();
          const nextHearing = getNextHearingForCase(caseId, hearings);
          setFocusedHearing(nextHearing);
          setCaseNotFound(false);
        } else {
          console.warn('❌ Case not found at all:', caseId);
          setFocusedCase(null);
          setFocusedHearing(null);
          setCaseNotFound(true);
        }
      } else {
        setFocusedCase(null);
        setFocusedHearing(null);
        setCaseNotFound(false);
      }

      // ---- Count cases with legal notes (only among myCases) ----
      const casesWithNotes = myCases.filter(c => c.legalNotes && c.legalNotes.length > 0);
      console.log('📝 My cases with legal notes:', casesWithNotes);
      prevNotesCountRef.current = casesWithNotes.length;

    } catch (error) {
      console.error('Failed to load reports:', error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId, location.search]);

  // ---------- Effect to auto‑expand cases with legal notes ----------
  useEffect(() => {
    const casesWithNotes = allCases.filter(c => c.legalNotes && c.legalNotes.length > 0);
    if (casesWithNotes.length > 0) {
      const newExpanded = { ...expandedNotes };
      let changed = false;
      casesWithNotes.forEach(c => {
        if (!newExpanded[c.id]) {
          newExpanded[c.id] = true;
          changed = true;
        }
      });
      if (changed) {
        setExpandedNotes(newExpanded);
      }
    }
  }, [allCases]);

  // ---------- Effect to load on mount and on URL change ----------
  useEffect(() => {
    loadReports();
  }, [loadReports]);

  // ---------- Event listeners ----------
  useEffect(() => {
    const handleFocus = () => loadReports();
    const handleDataUpdate = () => loadReports();
    const handleVerificationUpdate = () => loadReports();
    const handleLegalAction = (event) => {
      console.log('⚖️ legalActionTaken event received – reloading reports');
      const caseId = event.detail?.caseId;
      if (caseId) {
        setExpandedNotes(prev => ({ ...prev, [caseId]: true }));
      }
      loadReports();
    };
    window.addEventListener('focus', handleFocus);
    window.addEventListener('patient-data-updated', handleDataUpdate);
    window.addEventListener('verification-updated', handleVerificationUpdate);
    window.addEventListener('verification-request-new', loadReports);
    window.addEventListener('legalActionTaken', handleLegalAction);
    
    const handleStorage = (e) => {
      if (e.key === STORAGE_HEARINGS_KEY || e.key === STORAGE_PATIENT_CASES_KEY || e.key === STORAGE_COURT_CASES_KEY || e.key === STORAGE_COURT_UPLOADS_KEY) {
        console.log('📦 Storage event for', e.key, '– reloading reports');
        loadReports();
      }
    };
    window.addEventListener('storage', handleStorage);

    // ---- Listen for recordsUpdated (court uploads also emit this) ----
    const handleRecordsUpdated = () => {
      console.log('📡 recordsUpdated event – reloading reports');
      loadReports();
    };
    onDataChange('recordsUpdated', handleRecordsUpdated);

    // ---- Listen for court-specific events ----
    const handleCourtUploadsUpdated = () => {
      console.log('⚖️ courtUploadsUpdated event – reloading reports');
      loadReports();
    };
    window.addEventListener('courtUploadsUpdated', handleCourtUploadsUpdated);

    // ---- Fallback interval – but now only checks patient's own cases ----
    const interval = setInterval(() => {
      const allCasesData = loadAllCases();
      const myCases = allCasesData.filter(c => String(c.patientId) === String(patientId));
      const currentNotesCount = myCases.filter(c => c.legalNotes && c.legalNotes.length > 0).length;
      if (currentNotesCount !== prevNotesCountRef.current) {
        console.log('🔄 Fallback interval: detected change in legal notes count – reloading');
        loadReports();
      }
    }, 5000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('patient-data-updated', handleDataUpdate);
      window.removeEventListener('verification-updated', handleVerificationUpdate);
      window.removeEventListener('verification-request-new', loadReports);
      window.removeEventListener('legalActionTaken', handleLegalAction);
      window.removeEventListener('storage', handleStorage);
      offDataChange('recordsUpdated', handleRecordsUpdated);
      window.removeEventListener('courtUploadsUpdated', handleCourtUploadsUpdated);
      clearInterval(interval);
    };
  }, [loadReports, patientId]);

  // ---------- Helpers ----------
  const downloadFile = (content, filename, mimeType = 'text/plain') => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownload = (report) => {
    if (report.courtUpload && report.fileContent) {
      try {
        const link = document.createElement('a');
        link.href = report.fileContent;
        link.download = report.fileName || 'court-document.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      } catch (e) {
        console.error('Download error:', e);
        alert('Unable to download the file.');
      }
      return;
    }
    if (report.url) {
      window.open(report.url, '_blank');
      return;
    }
    const content = `Report: ${report.name}\nCase ID: ${report.caseId || 'N/A'}\nDate: ${report.uploadDate}\n\nSummary: ${report.summary || 'No summary'}\n\nReport metadata:\n${JSON.stringify(report, null, 2)}`;
    const filename = `${report.name.replace(/[^a-z0-9]/gi, '_')}.txt`;
    downloadFile(content, filename);
  };

  const handleViewDetails = (report) => {
    setSelectedReport(report);
  };

  const handleSubmitForVerification = async (report) => {
    setSubmitting(true);
    try {
      const verificationRequest = {
        id: `VER-${Date.now()}`,
        reportId: report.id || report.name,
        reportName: report.name,
        reportType: report.type === 'case_report' ? 'Case Report' : 'Medical Document',
        caseId: report.caseId || 'N/A',
        patientName: user?.name || 'Patient',
        patientId: patientId,
        submittedAt: new Date().toISOString(),
        status: 'pending',
        reportData: report,
        summary: report.summary || 'No additional details provided.',
        fileUrl: report.url || null,
        priority: report.urgency || 'Normal'
      };
      
      const existing = JSON.parse(localStorage.getItem('legal_verification_requests') || '[]');
      existing.push(verificationRequest);
      localStorage.setItem('legal_verification_requests', JSON.stringify(existing));
      
      localStorage.setItem(`report_verification_${report.id || report.name}`, JSON.stringify({
        status: 'pending',
        requestId: verificationRequest.id,
        submittedAt: new Date().toISOString()
      }));
      
      window.dispatchEvent(new CustomEvent('verification-request-new', { detail: verificationRequest }));
      alert('Report submitted for legal verification. You will be notified once reviewed.');
      loadReports();
    } catch (error) {
      console.error('Submission error:', error);
      alert('Failed to submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getVerificationBadge = (status) => {
    switch(status) {
      case 'pending': return <span className="flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-amber-100 text-amber-700"><Clock className="h-3 w-3" /> Pending Review</span>;
      case 'approved': return <span className="flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-700"><CheckCircle className="h-3 w-3" /> Verified</span>;
      case 'rejected': return <span className="flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-red-100 text-red-700"><AlertCircle className="h-3 w-3" /> Rejected</span>;
      default: return null;
    }
  };

  const pendingCount = legalReports.filter(r => r.verificationStatus === 'pending').length;
  const approvedCount = legalReports.filter(r => r.verificationStatus === 'approved' || r.isOfficial).length;
  const totalCount = legalReports.length;

  const reportStats = [
    { title: 'Total Documents', count: totalCount, icon: FileText, color: 'teal', desc: 'All case reports & legal documents' },
    { title: 'Pending Verification', count: pendingCount, icon: Clock, color: 'amber', desc: 'Awaiting legal review' },
    { title: 'Verified Documents', count: approvedCount, icon: Shield, color: 'emerald', desc: 'Legally approved' },
  ];

  const clearFocus = () => {
    navigate('/patient/reports', { replace: true });
  };

  const toggleNotes = (caseId) => {
    setExpandedNotes(prev => ({ ...prev, [caseId]: !prev[caseId] }));
  };

  const casesWithNotes = allCases.filter(c => c.legalNotes && c.legalNotes.length > 0);

  return (
    <div className="ml-0 md:ml-64 min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <div className="p-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-teal-600 bg-teal-50 inline-block px-3 py-1 rounded-full">Patient Access</p>
            <h1 className="text-3xl font-bold text-gray-800 mt-2">Legal Reports & Documents</h1>
            <p className="text-sm text-gray-600 mt-1">Access case reports, legal documents, and track verification status</p>
          </div>
          <button onClick={loadReports} disabled={isLoading} className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm hover:shadow-md transition disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 text-gray-600 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="text-sm text-gray-700">Refresh</span>
          </button>
        </div>

        {/* Focused Case */}
        {focusedCase && (
          <div className="bg-white rounded-xl shadow-md border-l-4 border-orange-500 p-5">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <Gavel className="h-5 w-5 text-orange-500" />
                  Case: {focusedCase.id}
                </h2>
                <p className="text-sm text-gray-600">{focusedCase.title}</p>
                <p className="text-sm text-gray-500">Patient: {focusedCase.patientName || 'N/A'}</p>
                <p className="text-sm text-gray-500">Status: <span className="font-medium">{focusedCase.status}</span></p>
                {caseMismatch && (
                  <p className="text-xs text-amber-600 mt-1">⚠️ This case may not be associated with your patient account.</p>
                )}
              </div>
              <button onClick={clearFocus} className="text-gray-400 hover:text-gray-600 text-sm flex items-center gap-1">
                <X className="h-4 w-4" /> Clear
              </button>
            </div>

            {focusedHearing ? (
              <div className="mt-4 bg-orange-50 rounded-xl p-4 space-y-2">
                <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-orange-500" /> Next Hearing
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                  <div><span className="text-gray-500">Date:</span> {new Date(focusedHearing.date).toLocaleDateString()}</div>
                  <div><span className="text-gray-500">Time:</span> {focusedHearing.time}</div>
                  <div><span className="text-gray-500">Court Room:</span> {focusedHearing.courtRoom}</div>
                  <div><span className="text-gray-500">Judge:</span> {focusedHearing.judge}</div>
                  <div><span className="text-gray-500">Type:</span> {focusedHearing.type}</div>
                </div>
                <p className="text-xs text-gray-400 mt-1">* This hearing is scheduled and can be managed from the court module.</p>
              </div>
            ) : (
              <div className="mt-4 text-sm text-gray-500 bg-gray-50 p-3 rounded-lg">
                No upcoming hearings scheduled for this case.
              </div>
            )}

            {focusedCase.legalNotes && focusedCase.legalNotes.length > 0 && (
              <div className="mt-4 bg-blue-50 rounded-xl p-4 border border-blue-100">
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2">
                  <Gavel className="h-4 w-4 text-blue-600" />
                  Legal Actions / Notes
                </h3>
                <div className="space-y-2">
                  {focusedCase.legalNotes.map((note, idx) => (
                    <div key={idx} className="bg-white rounded-lg p-3 shadow-sm border border-gray-100">
                      <p className="text-sm text-gray-700">{note.note}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(note.date).toLocaleString()} • {note.action || 'Legal action'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {caseNotFound && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg">
            <p className="text-red-700 font-medium">Case not found</p>
            <p className="text-sm text-red-600">The case you are looking for does not exist.</p>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid gap-5 md:grid-cols-3">
          {reportStats.map((item, idx) => (
            <div key={idx} className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-5 border-l-4 border-l-teal-500">
              <div className="flex items-start justify-between">
                <div className={`p-2 rounded-lg bg-${item.color === 'teal' ? 'teal' : item.color === 'amber' ? 'amber' : 'emerald'}-50`}>
                  <item.icon className={`h-5 w-5 text-${item.color === 'teal' ? 'teal' : item.color === 'amber' ? 'amber' : 'emerald'}-600`} />
                </div>
                {idx === 0 && <TrendingUp className="h-4 w-4 text-emerald-500" />}
              </div>
              <h3 className="font-bold text-gray-800 mt-3">{item.title}</h3>
              <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className={`text-2xl font-bold ${item.color === 'amber' ? 'text-amber-600' : 'text-teal-600'}`}>{item.count}</span>
                {idx === 0 && (
                  <button onClick={() => { const content = legalReports.map(r => `${r.name} - ${r.caseId || 'N/A'} - ${r.uploadDate}`).join('\n'); downloadFile(content, `All_Reports_${new Date().toISOString().slice(0,10)}.txt`); }} className="flex items-center gap-1 text-teal-600 text-sm font-medium hover:text-teal-800">
                    <Download className="h-3 w-3" /> Download All
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Legal Actions on Your Cases – now only shows the current patient's cases */}
        {casesWithNotes.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Gavel className="h-5 w-5 text-blue-600" />
              Legal Actions on Your Cases
            </h2>
            <div className="space-y-3">
              {casesWithNotes.map(caseItem => (
                <div key={caseItem.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <button
                    onClick={() => toggleNotes(caseItem.id)}
                    className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition text-left"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">{caseItem.id}</p>
                      <p className="text-sm text-gray-600">{caseItem.title}</p>
                      <p className="text-xs text-gray-500">Patient: {caseItem.patientName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                        {caseItem.legalNotes.length} note{caseItem.legalNotes.length > 1 ? 's' : ''}
                      </span>
                      {expandedNotes[caseItem.id] ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
                    </div>
                  </button>
                  {expandedNotes[caseItem.id] && (
                    <div className="p-4 bg-blue-50 border-t border-gray-200 space-y-2">
                      {caseItem.legalNotes.map((note, idx) => (
                        <div key={idx} className="bg-white rounded-lg p-3 shadow-sm border border-gray-100">
                          <p className="text-sm text-gray-700">{note.note}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {new Date(note.date).toLocaleString()} • {note.action || 'Legal action'}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Case Reports & Legal Documents */}
        <div>
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2"><FileBarChart className="h-5 w-5 text-teal-600" /> Case Reports & Legal Documents</h2>
          {legalReports.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center text-gray-500"><FileText className="h-10 w-10 mx-auto mb-2 text-gray-300" /><p>No reports or legal documents available</p></div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {legalReports.map((report, idx) => (
                <div key={idx} className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-teal-50 rounded-lg">{report.isOfficial || report.courtUpload ? <Shield className="h-5 w-5 text-indigo-500" /> : <FileSpreadsheet className="h-5 w-5 text-teal-600" />}</div>
                      <div>
                        <p className="font-medium text-gray-800">{report.name}</p>
                        <p className="text-xs text-gray-500">Case: {report.caseId} {report.isOfficial && '• Official Document'}</p>
                        <p className="text-xs text-gray-400">{report.uploadDate}</p>
                        <div className="mt-1">{getVerificationBadge(report.verificationStatus)}</div>
                        {report.courtUpload && <span className="ml-2 text-xs bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full">Court Upload</span>}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleViewDetails(report)} className="text-teal-600 hover:text-teal-800 p-1"><Eye className="h-4 w-4" /></button>
                      <button onClick={() => handleDownload(report)} className="text-teal-600 hover:text-teal-800 p-1"><Download className="h-4 w-4" /></button>
                      {report.verificationStatus === 'not_submitted' && !report.isOfficial && !report.courtUpload && (
                        <button onClick={() => handleSubmitForVerification(report)} disabled={submitting} className="text-amber-600 hover:text-amber-800 p-1" title="Submit for Legal Verification"><Send className="h-4 w-4" /></button>
                      )}
                    </div>
                  </div>
                  {report.verificationDetails?.aiAnalysis && (
                    <div className="mt-2 p-2 bg-amber-50 rounded text-xs">
                      <p className="font-medium text-amber-700 flex items-center gap-1"><Sparkles className="h-3 w-3" /> AI Risk Assessment</p>
                      <p>Risk: {report.verificationDetails.aiAnalysis.riskAssessment} | Score: {report.verificationDetails.aiAnalysis.complianceScore}%</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <FooterMarquee />
      </div>

      {/* Report Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                {selectedReport.type === 'case_report' ? <FileBarChart className="h-6 w-6 text-teal-600" /> : selectedReport.isOfficial ? <Shield className="h-6 w-6 text-indigo-600" /> : <FileBadge className="h-6 w-6 text-emerald-600" />}
                Report Details
              </h2>
              <button onClick={() => setSelectedReport(null)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm text-gray-500">Name</label><p className="font-medium">{selectedReport.name}</p></div>
                <div><label className="text-sm text-gray-500">Type</label><p className="font-medium">{selectedReport.type === 'case_report' ? 'Case Report' : (selectedReport.category || (selectedReport.isOfficial ? 'Legal Document' : 'Medical Document'))}</p></div>
                <div><label className="text-sm text-gray-500">Case / Reference</label><p className="font-medium">{selectedReport.caseId || 'N/A'}</p></div>
                <div><label className="text-sm text-gray-500">Date</label><p className="font-medium">{selectedReport.uploadDate}</p></div>
                <div className="col-span-2"><label className="text-sm text-gray-500">Verification Status</label><p className="mt-1">{getVerificationBadge(selectedReport.verificationStatus)}</p></div>
                {selectedReport.verificationDetails?.remarks && (
                  <div className="col-span-2"><label className="text-sm text-gray-500">Legal Remarks</label><p className="mt-1 text-gray-700 bg-gray-50 p-2 rounded">{selectedReport.verificationDetails.remarks}</p></div>
                )}
                {selectedReport.verificationDetails?.aiAnalysis && (
                  <div className="col-span-2">
                    <label className="text-sm text-gray-500 flex items-center gap-1"><Sparkles className="h-4 w-4 text-amber-500" /> AI Risk Assessment</label>
                    <div className="mt-1 p-3 bg-amber-50 rounded-lg">
                      <p><strong>Risk Level:</strong> {selectedReport.verificationDetails.aiAnalysis.riskAssessment}</p>
                      <p><strong>Compliance Score:</strong> {selectedReport.verificationDetails.aiAnalysis.complianceScore}%</p>
                      <p><strong>Recommendations:</strong> {selectedReport.verificationDetails.aiAnalysis.recommendations?.join(', ')}</p>
                    </div>
                  </div>
                )}
                {selectedReport.courtUpload && (
                  <div className="col-span-2 bg-indigo-50 p-2 rounded">
                    <p className="text-xs text-indigo-700">📄 This document was uploaded by the court.</p>
                  </div>
                )}
              </div>
              <div><label className="text-sm text-gray-500">Description / Summary</label><p className="mt-1 text-gray-700">{selectedReport.summary || 'No additional information provided.'}</p></div>
            </div>
            <div className="flex gap-3 mt-6 pt-4 border-t">
              <button onClick={() => handleDownload(selectedReport)} className="flex-1 py-2 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition flex items-center justify-center gap-2">
                <Download className="h-4 w-4" /> Download Report
              </button>
              {selectedReport.verificationStatus === 'not_submitted' && !selectedReport.isOfficial && !selectedReport.courtUpload && (
                <button onClick={() => handleSubmitForVerification(selectedReport)} disabled={submitting} className="flex-1 py-2 bg-amber-600 text-white rounded-xl hover:bg-amber-700 transition flex items-center justify-center gap-2">
                  <Send className="h-4 w-4" /> Submit for Legal Verification
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;