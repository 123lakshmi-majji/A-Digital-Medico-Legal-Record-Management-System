// frontend/src/pages/patient/CaseReports.jsx
import { useState, useEffect } from 'react';
import { 
  FileText, Download, Eye, ChevronDown, ChevronUp, FolderOpen, 
  Calendar, User, Scale, Heart, Clock, CheckCircle, XCircle 
} from 'lucide-react';
import FooterMarquee from '../../components/FooterMarquee';
import { getCases, getMedicalRecords } from '../../services/localStorageService';

const CaseReports = () => {
  const [cases, setCases] = useState([]);
  const [expandedCase, setExpandedCase] = useState(null);
  const [records, setRecords] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const allCases = getCases();
    const allRecords = getMedicalRecords();

    const storedVerifications = localStorage.getItem('legal_verification_requests');
    const verifications = storedVerifications ? JSON.parse(storedVerifications) : [];

    const mergedCases = allCases.map(caseItem => {
      const caseVerifications = verifications.filter(v => v.caseId === caseItem.id);
      const legalDocs = caseVerifications.map(v => ({
        id: v.id,
        name: v.reportName,
        type: v.reportType,
        status: v.status,
        submittedAt: v.submittedAt,
        isOfficial: v.isOfficial || false,
        remarks: v.remarks,
        aiAnalysis: v.aiAnalysis,
        fileName: v.fileName || null,
        fileType: v.fileType || null,
        fileContent: v.fileContent || null,
        reportId: v.reportId
      }));
      const existingLegalDocs = caseItem.legalDocs || [];
      const allLegalDocs = [...existingLegalDocs, ...legalDocs];
      const uniqueLegalDocs = allLegalDocs.filter((doc, index, self) => 
        index === self.findIndex(d => d.id === doc.id)
      );
      return { ...caseItem, legalDocs: uniqueLegalDocs };
    });

    setCases(mergedCases);
    setRecords(allRecords);
  };

  const toggleExpand = (caseId) => {
    setExpandedCase(expandedCase === caseId ? null : caseId);
  };

  const getCaseRecords = (caseId) => {
    return records.filter(record => record.caseId === caseId);
  };

  const getVerificationStatus = (status) => {
    switch(status) {
      case 'pending': return { bg: 'bg-amber-100', text: 'text-amber-700', icon: <Clock className="h-3 w-3" /> };
      case 'approved': return { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: <CheckCircle className="h-3 w-3" /> };
      case 'rejected': return { bg: 'bg-rose-100', text: 'text-rose-700', icon: <XCircle className="h-3 w-3" /> };
      default: return { bg: 'bg-gray-100', text: 'text-gray-700', icon: null };
    }
  };

  // ===== ULTIMATE DOWNLOAD HANDLER =====
  const handleDownload = async (doc) => {
    console.log('=== Download Started for doc:', doc.id, doc.name);
    
    let base64 = null;
    let fileName = doc.fileName || 'document.pdf';
    let mimeType = doc.fileType || 'application/pdf';
    let source = 'none';

    // 1. Try to get from separate storage (most reliable)
    if (doc.reportId) {
      const stored = localStorage.getItem(`report_verification_${doc.reportId}`);
      if (stored) {
        try {
          const data = JSON.parse(stored);
          base64 = data.fileContent;
          fileName = data.fileName || fileName;
          mimeType = data.fileType || mimeType;
          source = 'separate-storage';
          console.log('✅ Found in separate storage:', { fileName, mimeType, base64Length: base64?.length });
        } catch (e) {
          console.error('Failed to parse separate storage:', e);
        }
      }
    }

    // 2. If not found, try the doc's own fileContent
    if (!base64 && doc.fileContent) {
      base64 = doc.fileContent;
      source = 'doc-fileContent';
      console.log('✅ Found in doc.fileContent:', { base64Length: base64.length });
    }

    // 3. If still not found, try the main verification list (fallback)
    if (!base64) {
      const allRequests = JSON.parse(localStorage.getItem('legal_verification_requests') || '[]');
      const found = allRequests.find(r => r.id === doc.id);
      if (found && found.fileContent) {
        base64 = found.fileContent;
        fileName = found.fileName || fileName;
        mimeType = found.fileType || mimeType;
        source = 'main-list';
        console.log('✅ Found in main list:', { fileName, mimeType });
      }
    }

    if (!base64) {
      alert('❌ No file content found for this document. It may have been created without an attachment.');
      console.error('No base64 found from any source.');
      return;
    }

    // ---- Clean and extract base64 ----
    // If it's a data URL (starts with "data:"), extract MIME and base64
    if (base64.startsWith('data:')) {
      const match = base64.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        base64 = match[2];
        console.log('✅ Extracted from data URL:', { mimeType });
      } else {
        // Fallback: split by comma
        const parts = base64.split(',');
        if (parts.length === 2) {
          const header = parts[0];
          const ct = header.match(/data:([^;]+)/);
          if (ct) mimeType = ct[1];
          base64 = parts[1];
        }
      }
    }

    // If base64 is JSON-wrapped (edge case), try to parse
    if (base64.startsWith('{')) {
      try {
        const parsed = JSON.parse(base64);
        if (parsed.fileContent) {
          base64 = parsed.fileContent;
          fileName = parsed.fileName || fileName;
          mimeType = parsed.fileType || mimeType;
          console.log('✅ Extracted from JSON wrapper.');
        }
      } catch (e) { /* ignore */ }
    }

    // ---- Detect file type from base64 content (signature) ----
    let signature = '';
    try {
      const binary = atob(base64);
      signature = binary.substring(0, 10);
      console.log('📄 File signature:', signature);
      if (signature.startsWith('%PDF')) {
        mimeType = 'application/pdf';
        console.log('✅ Detected PDF signature, forced MIME type to application/pdf');
      } else if (signature.startsWith('PK')) {
        mimeType = 'application/zip'; // or office document
        console.log('✅ Detected ZIP/Office signature');
      } else if (signature.startsWith('iVBOR')) {
        // PNG - but we are already base64, so this check is for raw binary, but we are checking before decoding? Actually we are checking after atob, so it's correct.
        // We might want to detect image MIME types by magic bytes, but for simplicity we keep the existing mimeType.
      }
    } catch (e) {
      console.warn('Could not decode base64 for signature detection:', e);
    }

    // Ensure file name has correct extension
    const ext = mimeType.split('/')[1] || 'bin';
    if (!fileName.includes('.')) {
      fileName = fileName + '.' + ext;
    }

    // ---- Decode and download ----
    try {
      const binaryString = atob(base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      console.log('✅ Download triggered successfully:', fileName);
    } catch (error) {
      console.error('❌ Download error:', error);
      alert('Unable to download the file. It may be corrupted. Check console for details.');
    }
  };

  // Rendering (unchanged, but note the download button calls handleDownload)
  return (
    <div className="ml-0 md:ml-64 min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      <div className="p-6 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">📑 Case Reports & Medical Records</h1>
          <p className="text-sm text-gray-500 mt-1">Complete documentation for all your medico-legal cases</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="bg-white rounded-xl shadow-md p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-full"><FolderOpen className="h-5 w-5 text-blue-600" /></div>
              <div><p className="text-2xl font-bold text-gray-800">{cases.length}</p><p className="text-xs text-gray-500">Total Cases</p></div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-md p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-full"><FileText className="h-5 w-5 text-emerald-600" /></div>
              <div><p className="text-2xl font-bold text-gray-800">{records.length}</p><p className="text-xs text-gray-500">Medical Records</p></div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-md p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-full"><Scale className="h-5 w-5 text-purple-600" /></div>
              <div><p className="text-2xl font-bold text-gray-800">{cases.filter(c => c.status === 'Closed').length}</p><p className="text-xs text-gray-500">Resolved Cases</p></div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-gray-800">Case-wise Documentation</h2>
          {cases.map(caseItem => (
            <div key={caseItem.id} className="bg-white rounded-xl shadow-md overflow-hidden">
              <button
                onClick={() => toggleExpand(caseItem.id)}
                className="w-full p-5 flex items-center justify-between hover:bg-gray-50 transition text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 rounded-lg"><FolderOpen className="h-5 w-5 text-blue-600" /></div>
                  <div>
                    <p className="font-bold text-gray-800">{caseItem.id}</p>
                    <p className="text-sm text-gray-600">{caseItem.title}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${caseItem.status === 'Closed' ? 'bg-gray-100 text-gray-600' : 'bg-blue-100 text-blue-700'}`}>{caseItem.status}</span>
                  {expandedCase === caseItem.id ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
                </div>
              </button>

              {expandedCase === caseItem.id && (
                <div className="border-t border-gray-100 p-5 bg-gray-50/50">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2"><Heart className="h-4 w-4 text-red-500" /> Case Information</h3>
                      <div className="space-y-2 text-sm">
                        <p><span className="text-gray-500">Stage:</span> {caseItem.stage}</p>
                        <p><span className="text-gray-500">Last Update:</span> {caseItem.lastUpdate}</p>
                        <p><span className="text-gray-500">Description:</span> {caseItem.description || 'No description provided'}</p>
                      </div>
                      <h3 className="font-semibold text-gray-800 mt-4 mb-3 flex items-center gap-2"><FileText className="h-4 w-4 text-blue-500" /> Case Reports</h3>
                      <div className="space-y-2">
                        {caseItem.reports?.map((report, idx) => (
                          <div key={idx} className="flex items-center justify-between bg-white p-3 rounded-lg shadow-sm">
                            <div><p className="text-sm font-medium text-gray-800">{report.name}</p><p className="text-xs text-gray-400">Generated: {report.date || 'N/A'}</p></div>
                            <div className="flex gap-2">
                              <button className="text-blue-600 hover:text-blue-800"><Eye className="h-4 w-4" /></button>
                              <button className="text-emerald-600 hover:text-emerald-800"><Download className="h-4 w-4" /></button>
                            </div>
                          </div>
                        ))}
                        {(!caseItem.reports || caseItem.reports.length === 0) && <p className="text-sm text-gray-400">No reports attached</p>}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2"><User className="h-4 w-4 text-teal-500" /> Medical Records</h3>
                      <div className="space-y-2">
                        {getCaseRecords(caseItem.id).map(record => (
                          <div key={record.id} className="bg-white p-3 rounded-lg shadow-sm">
                            <p className="text-sm font-medium text-gray-800">{record.title}</p>
                            <p className="text-xs text-gray-500">{record.date} • {record.doctor}</p>
                            <p className="text-xs text-gray-600 mt-1 line-clamp-2">{record.summary}</p>
                            <div className="flex gap-2 mt-2">
                              <button className="text-xs text-blue-600">View Details</button>
                              <button className="text-xs text-emerald-600">Download</button>
                            </div>
                          </div>
                        ))}
                        {getCaseRecords(caseItem.id).length === 0 && <p className="text-sm text-gray-400">No medical records linked</p>}
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2"><Scale className="h-4 w-4 text-purple-500" /> Legal Documents</h3>
                    <div className="flex flex-wrap gap-3">
                      {caseItem.legalDocs?.map((doc) => {
                        const statusBadge = getVerificationStatus(doc.status);
                        return (
                          <div key={doc.id} className="bg-white px-4 py-2 rounded-lg shadow-sm flex items-center gap-3">
                            <FileText className="h-4 w-4 text-purple-500" />
                            <div>
                              <span className="text-sm font-medium">{doc.name}</span>
                              {doc.isOfficial && <span className="ml-2 text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full">Official</span>}
                              <div className="flex items-center gap-1 mt-0.5">
                                {statusBadge.icon}
                                <span className={`text-xs ${statusBadge.text}`}>{doc.status}</span>
                              </div>
                              {doc.fileName && <p className="text-xs text-gray-400 mt-0.5">📎 {doc.fileName}</p>}
                            </div>
                            <div className="flex gap-2 ml-2">
                              <button className="text-blue-600 hover:text-blue-800"><Eye className="h-4 w-4" /></button>
                              <button 
                                onClick={() => handleDownload(doc)} 
                                className="text-emerald-600 hover:text-emerald-800"
                                title="Download Document"
                              >
                                <Download className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {(!caseItem.legalDocs || caseItem.legalDocs.length === 0) && <p className="text-sm text-gray-400">No legal documents attached</p>}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <FooterMarquee />
      </div>
    </div>
  );
};

export default CaseReports;