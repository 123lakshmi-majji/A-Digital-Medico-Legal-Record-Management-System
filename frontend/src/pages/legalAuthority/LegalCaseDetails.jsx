// frontend/src/pages/legalAuthority/LegalCaseDetails.jsx
import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Calendar, Clock, MapPin, User, Gavel, FileText, 
  ArrowLeft, AlertCircle
} from 'lucide-react';

const STORAGE_PATIENT_CASES_KEY = 'patient_cases';
const STORAGE_HEARINGS_KEY = 'court_hearings_repo';

const getStoredCases = () => {
  const data = localStorage.getItem(STORAGE_PATIENT_CASES_KEY);
  return data ? JSON.parse(data) : [];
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

const LegalCaseDetails = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const caseId = searchParams.get('case');
  const [caseData, setCaseData] = useState(null);
  const [hearing, setHearing] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!caseId) {
      setLoading(false);
      return;
    }
    const cases = getStoredCases();
    const found = cases.find(c => c.id === caseId);
    setCaseData(found || null);
    if (found) {
      const hearings = getStoredHearings();
      const next = getNextHearingForCase(caseId, hearings);
      setHearing(next);
    }
    setLoading(false);
  }, [caseId]);

  if (loading) return <div className="p-6 animate-pulse">Loading case details...</div>;

  if (!caseData) {
    return (
      <div className="p-6 text-center">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-gray-800">Case not found</h2>
        <p className="text-gray-500">The case ID "{caseId}" does not exist.</p>
        <button
          onClick={() => navigate('/legal/cases-near-deadline')}
          className="mt-4 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <button
        onClick={() => navigate('/legal/cases-near-deadline')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Deadline Cases
      </button>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
      >
        <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-orange-50 to-amber-50">
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Gavel className="h-6 w-6 text-orange-500" />
            Case Details
          </h1>
          <p className="text-sm text-gray-500 mt-1">View case information and upcoming hearing</p>
        </div>

        <div className="p-6 space-y-6">
          {/* Case Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-gray-500 font-medium">Case ID</label>
              <p className="font-mono text-sm font-semibold">{caseData.id}</p>
            </div>
            <div>
              <label className="text-xs text-gray-500 font-medium">Status</label>
              <p className={`text-sm font-semibold ${
                caseData.status === 'Active' ? 'text-green-600' : 'text-gray-600'
              }`}>{caseData.status}</p>
            </div>
            <div>
              <label className="text-xs text-gray-500 font-medium">Patient</label>
              <p className="text-sm">{caseData.patientName || 'N/A'}</p>
            </div>
            <div>
              <label className="text-xs text-gray-500 font-medium">Patient ID</label>
              <p className="text-sm">{caseData.patientId || 'N/A'}</p>
            </div>
            <div className="col-span-2">
              <label className="text-xs text-gray-500 font-medium">Title</label>
              <p className="text-sm font-medium text-gray-800">{caseData.title || 'Medico-Legal Case'}</p>
            </div>
            {caseData.description && (
              <div className="col-span-2">
                <label className="text-xs text-gray-500 font-medium">Description</label>
                <p className="text-sm text-gray-600">{caseData.description}</p>
              </div>
            )}
          </div>

          {/* Hearing Details */}
          {hearing ? (
            <div className="bg-orange-50 rounded-xl p-5 border border-orange-100">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-3">
                <Calendar className="h-5 w-5 text-orange-500" />
                Next Hearing
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-orange-500" />
                  <span className="font-medium">Date:</span> {new Date(hearing.date).toLocaleDateString()}
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-orange-500" />
                  <span className="font-medium">Time:</span> {hearing.time}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-orange-500" />
                  <span className="font-medium">Court Room:</span> {hearing.courtRoom}
                </div>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-orange-500" />
                  <span className="font-medium">Judge:</span> {hearing.judge}
                </div>
                <div className="col-span-2 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-orange-500" />
                  <span className="font-medium">Type:</span> {hearing.type}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-xl p-4 text-center text-gray-500">
              <AlertCircle className="h-5 w-5 mx-auto mb-2" />
              No upcoming hearing scheduled for this case.
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default LegalCaseDetails;