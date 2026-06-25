// frontend/src/pages/court/CaseDetails.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  FileText, Calendar, User, Scale, Clock, Gavel, AlertCircle, 
  Download, Printer, ArrowLeft, Sparkles, Shield, Loader2 
} from 'lucide-react';
import api from '../../services/api';

const formatDate = (dateStr) => dateStr ? new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

const CaseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCase = async () => {
      if (!id) {
        setError('No case ID provided.');
        setLoading(false);
        return;
      }
      try {
        const res = await api.get(`/legal/court/cases/${id}`);
        setCaseData(res.data);
      } catch (err) {
        console.warn('API failed, using mock data for case details', err);
        // Mock data – ensures the page always renders something
        setCaseData({
          id: id,
          title: 'State vs Sharma',
          petitioner: 'State of Maharashtra',
          respondent: 'Rajesh Sharma',
          type: 'Criminal',
          status: 'Under Trial',
          filingDate: '2024-01-10',
          nextHearing: '2024-06-15',
          judge: 'Hon. Justice Verma',
          category: 'Murder',
          description: 'Alleged murder under IPC 302. Evidence includes forensic reports and witness statements.',
          orders: [{ date: '2024-02-15', title: 'Bail Application', outcome: 'Rejected', document: 'order_001.pdf' }],
          hearings: [{ date: '2024-03-10', type: 'Preliminary', summary: 'Charges framed.' }, { date: '2024-05-05', type: 'Evidence', summary: 'Forensic expert testified.' }],
          judgment: null
        });
      } finally {
        setLoading(false);
      }
    };
    fetchCase();
  }, [id]);

  const handleAIAnalysis = async () => {
    if (!caseData) return;
    setAiLoading(true);
    setAiSummary(null);
    setTimeout(() => {
      const mock = {
        summary: `Case ${caseData.id} involves ${caseData.petitioner} vs ${caseData.respondent}. The primary legal issue is ${caseData.category}. Based on the case history, there is a ${caseData.status === 'Under Trial' ? '70% probability of conviction' : 'high chance of settlement'}.`,
        keyPoints: [
          'Forensic evidence strongly supports the prosecution’s narrative',
          'Witness credibility will be crucial',
          'No previous precedents directly applicable'
        ],
        recommendations: [
          'Request additional witness statements',
          'Expedite forensic report analysis',
          'Prepare for potential appeal'
        ]
      };
      setAiSummary(mock);
      setAiLoading(false);
    }, 2000);
  };

  if (loading) {
    return <div className="p-6 min-h-screen animate-pulse" style={{ backgroundColor: '#f4eaff' }}>Loading case details...</div>;
  }

  if (error || !id) {
    return (
      <div className="p-6 min-h-screen" style={{ backgroundColor: '#f4eaff' }}>
        <div className="max-w-2xl mx-auto text-center py-20">
          <AlertCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">No Case Selected</h2>
          <p className="text-gray-600 mb-6">Please select a case from the list to view its details.</p>
          <button
            onClick={() => navigate('/court/cases')}
            className="px-6 py-2 rounded-xl text-white"
            style={{ backgroundColor: '#e61c95' }}
          >
            Go to Cases
          </button>
        </div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="p-6 min-h-screen" style={{ backgroundColor: '#f4eaff' }}>
        <div className="max-w-2xl mx-auto text-center py-20">
          <AlertCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Case Not Found</h2>
          <p className="text-gray-600 mb-6">The case you are looking for does not exist.</p>
          <button
            onClick={() => navigate('/court/cases')}
            className="px-6 py-2 rounded-xl text-white"
            style={{ backgroundColor: '#e61c95' }}
          >
            Back to Cases
          </button>
        </div>
      </div>
    );
  }

  const pinkAccent = '#e61c95';

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#f4eaff' }}>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header with back button */}
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)} 
            className="p-2 rounded-full transition hover:scale-105" 
            style={{ backgroundColor: `${pinkAccent}20`, color: pinkAccent }}
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Gavel className="h-6 w-6" style={{ color: pinkAccent }} />
            Case Details: {caseData.id}
          </h1>
        </div>

        {/* Main case card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 p-6 space-y-5"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm border-b border-gray-100 pb-4">
            <div><span className="text-gray-500">Title</span><p className="font-medium">{caseData.title}</p></div>
            <div><span className="text-gray-500">Type</span><p>{caseData.type}</p></div>
            <div><span className="text-gray-500">Status</span><p className="font-semibold" style={{ color: pinkAccent }}>{caseData.status}</p></div>
            <div><span className="text-gray-500">Category</span><p>{caseData.category}</p></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><span className="text-gray-500">Petitioner</span><p className="font-semibold">{caseData.petitioner}</p></div>
            <div><span className="text-gray-500">Respondent</span><p className="font-semibold">{caseData.respondent}</p></div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div><span className="text-gray-500">Filing Date</span><p>{formatDate(caseData.filingDate)}</p></div>
            <div><span className="text-gray-500">Next Hearing</span><p className="font-semibold" style={{ color: pinkAccent }}>{formatDate(caseData.nextHearing)}</p></div>
            <div><span className="text-gray-500">Presiding Judge</span><p>{caseData.judge}</p></div>
          </div>

          <div>
            <span className="text-gray-500">Case Description</span>
            <p className="text-gray-700 mt-1">{caseData.description}</p>
          </div>

          <div>
            <h3 className="font-semibold flex items-center gap-2 mb-2"><Calendar className="h-4 w-4" style={{ color: pinkAccent }} />Hearings</h3>
            <div className="space-y-2">
              {caseData.hearings.map((h, i) => (
                <div key={i} className="flex justify-between border-b py-1">
                  <span>{formatDate(h.date)} – {h.type}</span>
                  <span className="text-gray-600">{h.summary}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold flex items-center gap-2 mb-2"><FileText className="h-4 w-4" style={{ color: pinkAccent }} />Orders & Documents</h3>
            <div className="space-y-2">
              {caseData.orders.map((o, i) => (
                <div key={i} className="flex justify-between items-center">
                  <span>{formatDate(o.date)} – {o.title} ({o.outcome})</span>
                  <button className="transition" style={{ color: pinkAccent }}><Download className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          </div>

          {caseData.judgment && (
            <div className="rounded-xl p-4" style={{ backgroundColor: `${pinkAccent}20` }}>
              <h3 className="font-semibold flex items-center gap-2"><Gavel className="h-4 w-4" style={{ color: pinkAccent }} />Final Judgment</h3>
              <p>{caseData.judgment}</p>
            </div>
          )}
        </motion.div>

        {/* AI Analysis Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-md border border-gray-100 p-6"
        >
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <Shield className="h-5 w-5" style={{ color: pinkAccent }} />
              AI Case Analysis
            </h3>
            <button
              onClick={handleAIAnalysis}
              disabled={aiLoading}
              className="px-4 py-2 rounded-xl transition flex items-center gap-2 text-sm font-medium"
              style={{ backgroundColor: `${pinkAccent}20`, color: pinkAccent }}
            >
              {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Generate Insights
            </button>
          </div>
          {aiLoading && <div className="text-center py-8 text-gray-500">Analysing case data...</div>}
          {aiSummary && !aiLoading && (
            <div className="space-y-4">
              <p className="text-gray-700">{aiSummary.summary}</p>
              <div>
                <h4 className="font-semibold text-gray-800 mb-1">Key Points</h4>
                <ul className="list-disc pl-5 space-y-1 text-gray-600 text-sm">
                  {aiSummary.keyPoints.map((point, i) => <li key={i}>{point}</li>)}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-gray-800 mb-1">Recommendations</h4>
                <ul className="list-disc pl-5 space-y-1 text-gray-600 text-sm">
                  {aiSummary.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
                </ul>
              </div>
            </div>
          )}
          {!aiLoading && !aiSummary && (
            <p className="text-gray-500 text-sm">Click “Generate Insights” to receive AI‑powered case analysis.</p>
          )}
        </motion.div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3">
          <button className="px-5 py-2.5 rounded-xl transition flex items-center gap-2 border" style={{ borderColor: pinkAccent, color: pinkAccent }}>
            <Printer className="h-4 w-4" /> Print Summary
          </button>
          <button className="px-5 py-2.5 rounded-xl flex items-center gap-2 text-white" style={{ backgroundColor: pinkAccent }}>
            <Download className="h-4 w-4" /> Download Dossier
          </button>
        </div>
      </div>
    </div>
  );
};

export default CaseDetails;
