// frontend/src/pages/legalAuthority/ClosedCases.jsx
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  CheckCircle, Calendar, User, FileText, Eye, Archive, 
  Sparkles, Loader2, TrendingUp, BookOpen, BarChart3 
} from 'lucide-react';
import api from '../../services/api';

const ClosedCases = () => {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [selectedCase, setSelectedCase] = useState(null);

  useEffect(() => {
    const fetchClosed = async () => {
      try {
        const response = await api.get('/legal/closed-cases');
        setCases(response.data);
      } catch (error) {
        setCases([
          { id: 'CASE-003', title: 'Medico-Legal Case #3', patient: 'Robert Johnson', closedDate: '2024-02-10', verdict: 'Settled', officer: 'Inspector Sharma', duration: 45 },
          { id: 'CASE-005', title: 'Medico-Legal Case #5', patient: 'Emily Davis', closedDate: '2024-01-25', verdict: 'Dismissed', officer: 'Officer Patel', duration: 32 },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchClosed();
  }, []);

  // AI Analysis for closed case
  const handleAIAnalysis = async (caseItem) => {
    setSelectedCase(caseItem.id);
    setAiLoading(true);
    setAiResult(null);
    
    // Simulate AI API call (replace with real endpoint)
    setTimeout(() => {
      const mockAnalysis = {
        caseId: caseItem.id,
        verdict: caseItem.verdict,
        closingEfficiency: caseItem.duration ? 
          (caseItem.duration <= 30 ? 'Excellent' : caseItem.duration <= 60 ? 'Good' : 'Average') : 'Good',
        keyFactors: [
          'Timely evidence submission was critical',
          'Witness cooperation significantly influenced outcome',
          'Legal representation quality above standard'
        ],
        lessonsLearned: [
          'Early documentation reduced delays by 30%',
          'Regular status updates improved stakeholder alignment',
          'Digital evidence management streamlined review'
        ],
        precedentValue: `This case sets a precedent for ${caseItem.verdict === 'Settled' ? 'settlement agreements in similar medico‑legal disputes' : 'dismissal criteria when evidence is insufficient'}.`,
        futureRecommendations: [
          'Implement automated deadline tracking for similar cases',
          'Use AI document classifier to speed up evidence review',
          'Schedule quarterly case audit for pattern identification'
        ],
        confidenceScore: 92
      };
      setAiResult(mockAnalysis);
      setAiLoading(false);
    }, 1800);
  };

  const closeAIModal = () => {
    setAiResult(null);
    setSelectedCase(null);
  };

  if (loading) return <div className="p-6 animate-pulse"><div className="h-64 bg-gray-200 rounded"></div></div>;

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with AI badge */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Archive className="h-6 w-6 text-teal-500" />
              Closed Cases
            </h1>
            <p className="text-gray-500 mt-1">Archived and resolved medico‑legal cases</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-teal-50 to-emerald-50 rounded-full border border-teal-100">
            <BarChart3 className="h-4 w-4 text-teal-500" />
            <span className="text-sm text-teal-700 font-medium">Post‑Case Intelligence</span>
          </div>
        </motion.div>

        {/* Closed Cases Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cases.map((caseItem) => (
            <motion.div 
              key={caseItem.id} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl shadow-md border border-gray-100 p-5 hover:shadow-lg transition"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm text-teal-600 font-medium">{caseItem.id}</p>
                  <h3 className="text-lg font-semibold text-gray-800 mt-1">{caseItem.title}</h3>
                </div>
                <CheckCircle className="h-5 w-5 text-teal-500" />
              </div>
              <div className="mt-3 space-y-2">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User className="h-4 w-4" /> Patient: {caseItem.patient}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="h-4 w-4" /> Closed: {caseItem.closedDate}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <FileText className="h-4 w-4" /> Verdict: {caseItem.verdict}
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User className="h-4 w-4" /> Officer: {caseItem.officer}
                </div>
                {caseItem.duration && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="h-4 w-4" /> Duration: {caseItem.duration} days
                  </div>
                )}
              </div>
              <div className="mt-4 flex gap-3">
                <button className="flex-1 py-2 border border-teal-200 text-teal-600 rounded-xl hover:bg-teal-50 transition flex items-center justify-center gap-2">
                  <Eye className="h-4 w-4" /> View Summary
                </button>
                <button 
                  onClick={() => handleAIAnalysis(caseItem)}
                  disabled={aiLoading && selectedCase === caseItem.id}
                  className="px-4 py-2 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-xl hover:from-teal-600 hover:to-emerald-600 transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {aiLoading && selectedCase === caseItem.id ? (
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
                <TrendingUp className="h-5 w-5 text-teal-500" />
                <h2 className="text-xl font-bold text-gray-800">AI Post‑Case Analysis</h2>
              </div>
              <button onClick={closeAIModal} className="text-gray-400 hover:text-gray-600">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-5 space-y-5">
              <div className="bg-teal-50 rounded-xl p-4">
                <p className="text-sm text-teal-700 font-medium mb-1">Case ID</p>
                <p className="text-lg font-semibold text-gray-800">{aiResult.caseId}</p>
                <div className="flex gap-3 mt-2 text-sm">
                  <span className="text-gray-600">Verdict: {aiResult.verdict}</span>
                  <span className="text-teal-600">Closure Efficiency: {aiResult.closingEfficiency}</span>
                </div>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2">
                  <CheckCircle className="h-4 w-4 text-teal-500" />
                  Key Success Factors
                </h3>
                <ul className="space-y-1">
                  {aiResult.keyFactors.map((factor, idx) => (
                    <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                      <span className="text-teal-500">✓</span> {factor}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2">
                  <BookOpen className="h-4 w-4 text-amber-500" />
                  Lessons Learned
                </h3>
                <ul className="space-y-1">
                  {aiResult.lessonsLearned.map((lesson, idx) => (
                    <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                      <span className="text-amber-500">→</span> {lesson}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2">
                  <Archive className="h-4 w-4 text-purple-500" />
                  Precedent Value
                </h3>
                <p className="text-sm text-gray-600">{aiResult.precedentValue}</p>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-2">
                  <BarChart3 className="h-4 w-4 text-emerald-500" />
                  Future Recommendations
                </h3>
                <ul className="space-y-1">
                  {aiResult.futureRecommendations.map((rec, idx) => (
                    <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                      <span className="text-emerald-500">•</span> {rec}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">Confidence Score</span>
                  <span className="text-sm font-bold text-teal-600">{aiResult.confidenceScore}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-teal-500 h-2 rounded-full" style={{ width: `${aiResult.confidenceScore}%` }}></div>
                </div>
              </div>
            </div>
            
            <div className="border-t border-gray-100 p-5 flex justify-end gap-3">
              <button onClick={closeAIModal} className="px-5 py-2 bg-teal-100 text-teal-700 rounded-xl hover:bg-teal-200 transition">
                Close
              </button>
              <button className="px-5 py-2 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-xl hover:from-teal-600 hover:to-emerald-600 transition">
                Export Report
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default ClosedCases;
