// frontend/src/pages/legalAuthority/ActiveInvestigations.jsx
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  AlertTriangle, User, Calendar, ClipboardList, Eye, 
  Sparkles, Loader2, TrendingUp, FileSearch 
} from 'lucide-react';
import api from '../../services/api';

const ActiveInvestigations = () => {
  const [investigations, setInvestigations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedCase, setSelectedCase] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await api.get('/legal/active-investigations');
        setInvestigations(response.data);
      } catch (error) {
        setInvestigations([
          { id: 'INV-101', caseId: 'CASE-001', officer: 'Inspector Sharma', startDate: '2024-02-10', status: 'Ongoing', progress: 65, priority: 'High' },
          { id: 'INV-102', caseId: 'CASE-004', officer: 'Officer Patel', startDate: '2024-02-20', status: 'Evidence Collection', progress: 40, priority: 'Medium' },
          { id: 'INV-103', caseId: 'CASE-007', officer: 'Detective Kumar', startDate: '2024-01-15', status: 'Court Preparation', progress: 90, priority: 'Low' },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // AI Analysis function
  const handleAIAnalysis = async (investigation) => {
    setSelectedCase(investigation.caseId);
    setAiLoading(true);
    setAiResult(null);
    
    // Simulate AI API call (replace with real endpoint)
    setTimeout(() => {
      const mockAnalysis = {
        caseId: investigation.caseId,
        summary: `AI analysis suggests high probability of case closure within ${Math.floor(Math.random() * 30) + 15} days based on current evidence strength.`,
        riskFactors: [
          'Pending witness statements (3 missing)',
          'Forensic report delayed by 5 days',
          'Similar pattern to resolved cases with 85% success rate'
        ],
        recommendations: [
          'Prioritize collecting outstanding witness statements',
          'Request expedited forensic analysis',
          'Schedule case review meeting within 3 days'
        ],
        confidenceScore: Math.floor(Math.random() * 30) + 65
      };
      setAiResult(mockAnalysis);
      setAiLoading(false);
    }, 2000);
  };

  const closeAIModal = () => {
    setAiResult(null);
    setSelectedCase(null);
  };

  if (loading) return <div className="p-6 animate-pulse"><div className="h-64 bg-gray-200 rounded"></div></div>;

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with AI Assistant badge */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <AlertTriangle className="h-6 w-6 text-rose-500" />
              Active Investigations
            </h1>
            <p className="text-gray-500 mt-1">Ongoing investigations requiring attention</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-full border border-indigo-100">
            <Sparkles className="h-4 w-4 text-indigo-500" />
            <span className="text-sm text-indigo-700 font-medium">AI‑Powered Insights</span>
          </div>
        </motion.div>

        {/* Investigations Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {investigations.map((inv) => (
            <motion.div 
              key={inv.id} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl shadow-md border border-gray-100 p-5 hover:shadow-lg transition"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-indigo-600 font-medium">{inv.id}</p>
                  <h3 className="text-lg font-semibold text-gray-800 mt-1">Case: {inv.caseId}</h3>
                </div>
                <div className="flex gap-2">
                  <span className="px-2 py-1 bg-rose-100 text-rose-700 text-xs rounded-full">Active</span>
                  {inv.priority === 'High' && (
                    <span className="px-2 py-1 bg-amber-100 text-amber-700 text-xs rounded-full">High Priority</span>
                  )}
                </div>
              </div>
              
              <div className="mt-4 space-y-2">
                <div className="flex items-center gap-2 text-gray-600">
                  <User className="h-4 w-4" />
                  <span className="text-sm">Officer: {inv.officer}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <Calendar className="h-4 w-4" />
                  <span className="text-sm">Started: {inv.startDate}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-600">
                  <ClipboardList className="h-4 w-4" />
                  <span className="text-sm">Status: {inv.status}</span>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Progress</span>
                    <span>{inv.progress}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${inv.progress}%` }}></div>
                  </div>
                </div>
              </div>
              
              <div className="mt-4 flex gap-3">
                <button className="flex-1 py-2 border border-indigo-200 text-indigo-600 rounded-xl hover:bg-indigo-50 transition flex items-center justify-center gap-2">
                  <Eye className="h-4 w-4" /> View Details
                </button>
                <button 
                  onClick={() => handleAIAnalysis(inv)}
                  disabled={aiLoading && selectedCase === inv.caseId}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl hover:from-indigo-600 hover:to-purple-600 transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {aiLoading && selectedCase === inv.caseId ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  AI Analysis
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* AI Analysis Modal */}
      {aiResult && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeAIModal}>
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-gray-100 p-5 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-500" />
                <h2 className="text-xl font-bold text-gray-800">AI Case Analysis</h2>
              </div>
              <button onClick={closeAIModal} className="text-gray-400 hover:text-gray-600">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-5 space-y-5">
              <div className="bg-indigo-50 rounded-xl p-4">
                <p className="text-sm text-indigo-700 font-medium mb-1">Case ID</p>
                <p className="text-lg font-semibold text-gray-800">{aiResult.caseId}</p>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2">
                  <FileSearch className="h-4 w-4 text-indigo-500" />
                  AI Summary
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">{aiResult.summary}</p>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Risk Factors
                </h3>
                <ul className="space-y-1">
                  {aiResult.riskFactors.map((factor, idx) => (
                    <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                      <span className="text-amber-500">•</span> {factor}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2">
                  <TrendingUp className="h-4 w-4 text-emerald-500" />
                  Recommendations
                </h3>
                <ul className="space-y-1">
                  {aiResult.recommendations.map((rec, idx) => (
                    <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                      <span className="text-emerald-500">✓</span> {rec}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">Confidence Score</span>
                  <span className="text-sm font-bold text-indigo-600">{aiResult.confidenceScore}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${aiResult.confidenceScore}%` }}></div>
                </div>
              </div>
            </div>
            
            <div className="border-t border-gray-100 p-5 flex justify-end">
              <button onClick={closeAIModal} className="px-5 py-2 bg-indigo-100 text-indigo-700 rounded-xl hover:bg-indigo-200 transition">
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default ActiveInvestigations;
