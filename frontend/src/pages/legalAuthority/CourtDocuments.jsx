// frontend/src/pages/legalAuthority/CourtDocuments.jsx
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Scale, FileText, Calendar, User, Download, Eye, Tag } from 'lucide-react';
import api from '../../services/api';

const CourtDocuments = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const response = await api.get('/legal/court-documents');
        setDocuments(response.data);
      } catch (error) {
        setDocuments([
          { id: 'DOC-001', caseId: 'CASE-001', title: 'Summons Order', type: 'Court Order', date: '2024-02-15', issuedBy: 'District Court', status: 'Active' },
          { id: 'DOC-002', caseId: 'CASE-002', title: 'Witness Notice', type: 'Notice', date: '2024-02-20', issuedBy: 'High Court', status: 'Pending' },
          { id: 'DOC-003', caseId: 'CASE-003', title: 'Judgment Copy', type: 'Judgment', date: '2024-01-10', issuedBy: 'Supreme Court', status: 'Archived' },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchDocs();
  }, []);

  if (loading) return <div className="p-6 animate-pulse"><div className="h-64 bg-gray-200 rounded"></div></div>;

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Scale className="h-6 w-6 text-purple-500" />
            Court Documents
          </h1>
          <p className="text-gray-500 mt-1">Legal documents, orders, and notices</p>
        </motion.div>

        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Case ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Issued By</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{doc.title}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{doc.caseId}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{doc.type}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{doc.issuedBy}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{doc.date}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${doc.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : doc.status === 'Pending' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-700'}`}>
                        {doc.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button className="text-indigo-600 hover:text-indigo-800"><Eye className="h-4 w-4" /></button>
                        <button className="text-gray-600 hover:text-gray-800"><Download className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourtDocuments;
