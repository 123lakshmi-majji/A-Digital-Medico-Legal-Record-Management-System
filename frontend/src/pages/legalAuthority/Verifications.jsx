// frontend/src/pages/legalAuthority/Verifications.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, CheckCircle, XCircle, Clock, Eye, Search, Filter, 
  Sparkles, Loader2, X, AlertTriangle, FileCheck, User, Calendar,
  Plus, FileText, Send, Gavel, Scale, Upload
} from 'lucide-react';
import api from '../../services/api';

const Verifications = () => {
  const [verifications, setVerifications] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedItem, setSelectedItem] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewingDoc, setViewingDoc] = useState(null);
  const [newDocument, setNewDocument] = useState({
    patientName: '',
    patientId: '',
    caseId: '',
    documentType: 'FIR',
    title: '',
    description: '',
    priority: 'Normal'
  });
  const [uploadedFile, setUploadedFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('');

  // ---- Load both verification requests AND patient uploads ----
  const loadData = () => {
    setLoading(true);
    
    // 1. Load legal verification requests
    const stored = localStorage.getItem('legal_verification_requests');
    const requests = stored ? JSON.parse(stored) : [];
    
    // 2. Load patient uploads from upload_history
    const uploadHistory = JSON.parse(localStorage.getItem('upload_history') || '[]');
    
    // 3. Convert patient uploads to verification requests (if not already present)
    const uploadRequests = uploadHistory.map(upload => ({
      id: upload.id || `upload-${Date.now()}`,
      reportId: upload.id || `upload-${Date.now()}`,
      reportName: upload.name || 'Uploaded Document',
      reportType: upload.category || 'Patient Upload',
      caseId: upload.caseId || upload.description || 'N/A',
      patientName: upload.patientName || 'Patient',
      patientId: upload.patientId || 'N/A',
      submittedAt: upload.uploadDate || new Date().toISOString(),
      status: 'pending', // patient uploads start as pending
      summary: upload.description || 'Patient uploaded document',
      priority: 'Normal',
      createdBy: 'Patient',
      isOfficial: false,
      fileName: upload.name || null,
      fileType: upload.type || null,
      fileContent: upload.fileContent || null,
      isPatientUpload: true, // flag to distinguish
      category: upload.category || 'Other',
    }));
    
    // Merge: if a patient upload already exists as a request, skip it
    const existingIds = new Set(requests.map(r => r.id));
    const newUploadRequests = uploadRequests.filter(u => !existingIds.has(u.id));
    
    // Combine and sort by date (newest first)
    const allRequests = [...requests, ...newUploadRequests];
    allRequests.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    
    setVerifications(allRequests);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    const handleUpdate = () => loadData();
    window.addEventListener('verification-request-new', handleUpdate);
    window.addEventListener('patient-data-updated', handleUpdate);
    window.addEventListener('focus', loadData);
    // Also listen to storage events for upload_history changes
    const storageHandler = (e) => {
      if (e.key === 'upload_history' || e.key === 'legal_verification_requests') {
        loadData();
      }
    };
    window.addEventListener('storage', storageHandler);
    return () => {
      window.removeEventListener('verification-request-new', handleUpdate);
      window.removeEventListener('patient-data-updated', handleUpdate);
      window.removeEventListener('focus', loadData);
      window.removeEventListener('storage', storageHandler);
    };
  }, []);

  // ---- Filtering ----
  useEffect(() => {
    let filteredList = verifications;
    if (searchTerm) {
      filteredList = filteredList.filter(v => 
        v.reportName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.caseId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.patientName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== 'all') {
      filteredList = filteredList.filter(v => v.status === statusFilter);
    }
    setFiltered(filteredList);
  }, [searchTerm, statusFilter, verifications]);

  // ---- File handling ----
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadedFile(file);
      setFileName(file.name);
      setFileType(file.type);
    }
  };

  // ---- Create official document ----
  const handleCreateDocument = () => {
    if (!newDocument.patientName || !newDocument.patientId || !newDocument.caseId || !newDocument.title) {
      alert('Please fill all required fields.');
      return;
    }
    const docId = `DOC-${Date.now()}`;
    const newRequest = {
      id: docId,
      reportId: docId,
      reportName: newDocument.title,
      reportType: newDocument.documentType,
      caseId: newDocument.caseId,
      patientName: newDocument.patientName,
      patientId: newDocument.patientId,
      submittedAt: new Date().toISOString(),
      status: 'pending',
      summary: newDocument.description,
      priority: newDocument.priority,
      createdBy: 'Legal Authority',
      isOfficial: true,
      fileName: fileName,
      fileType: fileType,
      isPatientUpload: false,
    };

    const existing = JSON.parse(localStorage.getItem('legal_verification_requests') || '[]');
    existing.push(newRequest);
    localStorage.setItem('legal_verification_requests', JSON.stringify(existing));

    const verificationData = {
      status: 'pending',
      requestId: docId,
      submittedAt: new Date().toISOString(),
      isOfficial: true,
      fileName: fileName,
      fileType: fileType
    };

    if (uploadedFile) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target.result;
        const base64String = base64.split(',')[1];
        verificationData.fileContent = base64String;
        newRequest.fileContent = base64String;
        const updatedRequests = JSON.parse(localStorage.getItem('legal_verification_requests') || '[]');
        const idx = updatedRequests.findIndex(r => r.id === docId);
        if (idx !== -1) {
          updatedRequests[idx].fileContent = base64String;
          localStorage.setItem('legal_verification_requests', JSON.stringify(updatedRequests));
        }
        localStorage.setItem(`report_verification_${docId}`, JSON.stringify(verificationData));
        window.dispatchEvent(new CustomEvent('verification-request-new', { detail: newRequest }));
        loadData();
        setShowCreateModal(false);
        resetForm();
        alert('Legal document created with file attachment.');
      };
      reader.readAsDataURL(uploadedFile);
    } else {
      localStorage.setItem(`report_verification_${docId}`, JSON.stringify(verificationData));
      window.dispatchEvent(new CustomEvent('verification-request-new', { detail: newRequest }));
      loadData();
      setShowCreateModal(false);
      resetForm();
      alert('Legal document created.');
    }
  };

  const resetForm = () => {
    setNewDocument({
      patientName: '',
      patientId: '',
      caseId: '',
      documentType: 'FIR',
      title: '',
      description: '',
      priority: 'Normal'
    });
    setUploadedFile(null);
    setFileName('');
    setFileType('');
  };

  // ---- Approve ----
  const handleApprove = (request) => {
    const reason = window.prompt('Approval remarks (optional):', request.remarks || 'Approved by legal authority.') || 'Approved by legal authority.';
    const updated = verifications.map(v => 
      v.id === request.id ? { ...v, status: 'approved', reviewedAt: new Date().toISOString(), remarks: reason } : v
    );
    localStorage.setItem('legal_verification_requests', JSON.stringify(updated));
    localStorage.setItem(`report_verification_${request.reportId || request.id}`, JSON.stringify({
      status: 'approved', requestId: request.id, reviewedAt: new Date().toISOString(), remarks: reason
    }));
    setVerifications(updated);
    window.dispatchEvent(new CustomEvent('verification-updated'));
    alert('Document approved and patient notified.');
    if (showViewModal) setShowViewModal(false);
  };

  // ---- Reject ----
  const handleReject = (request) => {
    const reason = window.prompt('Rejection reason:', request.remarks || 'Rejected by legal authority.') || 'Rejected by legal authority.';
    const updated = verifications.map(v => 
      v.id === request.id ? { ...v, status: 'rejected', reviewedAt: new Date().toISOString(), remarks: reason } : v
    );
    localStorage.setItem('legal_verification_requests', JSON.stringify(updated));
    localStorage.setItem(`report_verification_${request.reportId || request.id}`, JSON.stringify({
      status: 'rejected', requestId: request.id, reviewedAt: new Date().toISOString(), remarks: reason
    }));
    setVerifications(updated);
    window.dispatchEvent(new CustomEvent('verification-updated'));
    alert('Document rejected.');
    if (showViewModal) setShowViewModal(false);
  };

  // ---- AI Analysis ----
  const runAIAnalysis = (request) => {
    setSelectedItem(request.id);
    setAiLoading(true);
    setAiResult(null);
    setTimeout(() => {
      const docType = request.reportType || request.category || 'General';
      const caseId = request.caseId;
      const priority = request.priority || 'Normal';
      
      let issues = [];
      let recommendations = [];
      let complianceScore = 85;
      let riskLevel = 'Medium';
      
      if (docType === 'FIR') {
        issues = ['Check if FIR number matches police records', 'Verify date and time of incident', 'Ensure all parties are correctly named'];
        recommendations = ['Confirm with station records', 'Request additional witness statements if needed'];
        complianceScore = priority === 'Urgent' ? 70 : 88;
        riskLevel = priority === 'Urgent' ? 'High' : 'Medium';
      } else if (docType === 'Medical Report' || docType === 'medical_record') {
        issues = ['Verify doctor’s registration', 'Check consistency with case timeline', 'Ensure all tests are included'];
        recommendations = ['Cross-reference with hospital records', 'Ask for original signed copy'];
        complianceScore = 92;
        riskLevel = 'Low';
      } else if (docType === 'Court Order') {
        issues = ['Check seal and signature', 'Confirm judge’s name and court', 'Ensure order number exists'];
        recommendations = ['Validate with court registry', 'Check for any stay orders'];
        complianceScore = 80;
        riskLevel = 'High';
      } else if (request.isPatientUpload) {
        issues = ['Verify patient identity', 'Ensure document is legible', 'Check if document matches case'];
        recommendations = ['Cross-check with patient records', 'Request clarification if needed'];
        complianceScore = 75;
        riskLevel = 'Medium';
      } else {
        issues = ['General document verification needed', 'Check for tampering', 'Validate source'];
        recommendations = ['Standard verification process', 'Notify submitter if additional info needed'];
        complianceScore = 85;
        riskLevel = 'Medium';
      }
      
      if (caseId && caseId.includes('MLC')) {
        issues.push(`Verify case ${caseId} exists in system`);
        recommendations.push(`Match with medico-legal case database`);
      }
      
      const analysis = {
        verificationId: request.id,
        documentType: docType,
        caseId: caseId,
        riskAssessment: riskLevel,
        riskFactors: issues,
        recommendations: recommendations,
        complianceScore: complianceScore,
        estimatedProcessingTime: riskLevel === 'High' ? '2-3 business days' : (riskLevel === 'Medium' ? '1-2 days' : 'Same day')
      };
      setAiResult(analysis);
      setAiLoading(false);
    }, 1500);
  };

  const saveAIResult = () => {
    if (!selectedItem || !aiResult) return;
    const updated = verifications.map(v => 
      v.id === selectedItem ? { ...v, aiAnalysis: aiResult } : v
    );
    localStorage.setItem('legal_verification_requests', JSON.stringify(updated));
    const request = verifications.find(v => v.id === selectedItem);
    if (request) {
      const existing = JSON.parse(localStorage.getItem(`report_verification_${request.reportId || request.id}`) || '{}');
      existing.aiAnalysis = aiResult;
      localStorage.setItem(`report_verification_${request.reportId || request.id}`, JSON.stringify(existing));
    }
    setVerifications(updated);
    window.dispatchEvent(new CustomEvent('verification-updated'));
    alert('AI analysis saved and shared with patient.');
    setAiResult(null);
    setSelectedItem(null);
    if (showViewModal && viewingDoc) {
      const updatedDoc = updated.find(v => v.id === viewingDoc.id);
      if (updatedDoc) setViewingDoc(updatedDoc);
    }
  };

  const handleViewDocument = (request) => {
    setViewingDoc(request);
    setShowViewModal(true);
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'pending': return 'bg-amber-100 text-amber-700';
      case 'approved': return 'bg-emerald-100 text-emerald-700';
      case 'rejected': return 'bg-rose-100 text-rose-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Shield className="h-6 w-6 text-[#8B5CF6]" />
              Document Verifications
            </h1>
            <p className="text-gray-500">Review patient‑submitted documents and issue official legal records</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-white rounded-lg shadow-md hover:opacity-90 transition"
            style={{ backgroundColor: '#8B5CF6' }}
          >
            <Plus className="h-4 w-4" /> Create Legal Document
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by document, case ID, patient..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30 bg-white"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl bg-white"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-md p-12 text-center">
            <Shield className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No verification requests or patient uploads found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(req => (
              <div key={req.id} className="bg-white rounded-2xl shadow-md border-l-4 border-l-[#8B5CF6] hover:shadow-lg transition-all p-5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs text-gray-500">{req.id}</p>
                    <p className="font-semibold text-gray-800 mt-1">{req.reportName}</p>
                    <p className="text-sm text-gray-600">Case: {req.caseId}</p>
                    {req.isOfficial && <span className="inline-block mt-1 text-xs bg-[#8B5CF6]/10 text-[#8B5CF6] px-2 py-0.5 rounded-full">Official Document</span>}
                    {req.isPatientUpload && <span className="inline-block mt-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Patient Upload</span>}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusBadge(req.status)}`}>{req.status}</span>
                  </div>
                </div>
                <div className="mt-3 text-sm text-gray-500 space-y-1">
                  <p className="flex items-center gap-1"><User className="h-3 w-3" /> {req.patientName}</p>
                  <p className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(req.submittedAt).toLocaleDateString()}</p>
                </div>
                <div className="mt-4 flex gap-2">
                  <button onClick={() => handleViewDocument(req)} className="flex-1 px-3 py-1.5 bg-[#8B5CF6]/10 text-[#8B5CF6] rounded-lg text-sm hover:bg-[#8B5CF6]/20 flex items-center justify-center gap-1">
                    <Eye className="h-3 w-3" /> View
                  </button>
                  {req.status === 'pending' && (
                    <>
                      <button onClick={() => handleApprove(req)} className="px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-sm hover:bg-emerald-200">Approve</button>
                      <button onClick={() => handleReject(req)} className="px-3 py-1.5 bg-rose-100 text-rose-700 rounded-lg text-sm hover:bg-rose-200">Reject</button>
                    </>
                  )}
                  <button onClick={() => runAIAnalysis(req)} disabled={aiLoading && selectedItem === req.id} className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-lg text-sm hover:from-amber-600 hover:to-orange-600 flex items-center gap-1 disabled:opacity-50">
                    {aiLoading && selectedItem === req.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} AI
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ---- Modals (unchanged) ---- */}
      {/* View Document Modal */}
      <AnimatePresence>
        {showViewModal && viewingDoc && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowViewModal(false)}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }} 
              className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white border-b p-5 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-[#8B5CF6]" />
                  <h2 className="text-xl font-bold">Document Details</h2>
                </div>
                <button onClick={() => setShowViewModal(false)} className="p-1 hover:bg-gray-100 rounded-full">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><p className="text-xs text-gray-500">Document ID</p><p className="font-mono text-sm">{viewingDoc.id}</p></div>
                  <div><p className="text-xs text-gray-500">Status</p><span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getStatusBadge(viewingDoc.status)}`}>{viewingDoc.status}</span></div>
                  <div><p className="text-xs text-gray-500">Type</p><p className="font-medium">{viewingDoc.reportType || viewingDoc.category || 'N/A'}</p></div>
                  <div><p className="text-xs text-gray-500">Priority</p><p className="font-medium">{viewingDoc.priority || 'Normal'}</p></div>
                  <div><p className="text-xs text-gray-500">Case ID</p><p className="font-medium">{viewingDoc.caseId}</p></div>
                  <div><p className="text-xs text-gray-500">Submitted</p><p className="font-medium">{new Date(viewingDoc.submittedAt).toLocaleString()}</p></div>
                  <div><p className="text-xs text-gray-500">Patient Name</p><p className="font-medium">{viewingDoc.patientName}</p></div>
                  <div><p className="text-xs text-gray-500">Patient ID</p><p className="font-medium">{viewingDoc.patientId}</p></div>
                  {viewingDoc.reviewedAt && (
                    <div><p className="text-xs text-gray-500">Reviewed At</p><p className="font-medium">{new Date(viewingDoc.reviewedAt).toLocaleString()}</p></div>
                  )}
                  {viewingDoc.remarks && (
                    <div className="md:col-span-2"><p className="text-xs text-gray-500">Remarks</p><p className="bg-gray-50 p-3 rounded-lg text-sm">{viewingDoc.remarks}</p></div>
                  )}
                  {viewingDoc.isOfficial && (
                    <div className="md:col-span-2"><span className="inline-block bg-[#8B5CF6]/10 text-[#8B5CF6] px-3 py-1 rounded-full text-sm font-medium">Official Document</span></div>
                  )}
                  {viewingDoc.isPatientUpload && (
                    <div className="md:col-span-2"><span className="inline-block bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">Patient Upload</span></div>
                  )}
                  {viewingDoc.fileName && (
                    <div className="md:col-span-2"><p className="text-xs text-gray-500">Attached File</p><p className="text-sm font-medium">{viewingDoc.fileName}</p></div>
                  )}
                </div>

                {viewingDoc.summary && (
                  <div><p className="text-xs text-gray-500">Description</p><p className="bg-gray-50 p-4 rounded-lg text-sm whitespace-pre-wrap">{viewingDoc.summary}</p></div>
                )}

                {viewingDoc.aiAnalysis && (
                  <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                    <h3 className="font-semibold flex items-center gap-2 text-amber-700"><Sparkles className="h-4 w-4" /> AI Analysis</h3>
                    <div className="mt-2 space-y-3 text-sm">
                      <div className="flex gap-4 flex-wrap">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          viewingDoc.aiAnalysis.riskAssessment === 'High' ? 'bg-rose-100 text-rose-700' : 
                          viewingDoc.aiAnalysis.riskAssessment === 'Medium' ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'
                        }`}>{viewingDoc.aiAnalysis.riskAssessment} Risk</span>
                        <span>Compliance: {viewingDoc.aiAnalysis.complianceScore}%</span>
                      </div>
                      <div><p className="font-medium">Risk Factors:</p><ul className="list-disc list-inside ml-2">{viewingDoc.aiAnalysis.riskFactors?.map((f,i) => <li key={i}>{f}</li>)}</ul></div>
                      <div><p className="font-medium">Recommendations:</p><ul className="list-disc list-inside ml-2">{viewingDoc.aiAnalysis.recommendations?.map((r,i) => <li key={i}>{r}</li>)}</ul></div>
                      <p><span className="font-medium">Est. Processing Time:</span> {viewingDoc.aiAnalysis.estimatedProcessingTime}</p>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-4 border-t">
                  {viewingDoc.status === 'pending' && (
                    <>
                      <button onClick={() => handleApprove(viewingDoc)} className="px-5 py-2 bg-emerald-100 text-emerald-700 rounded-xl hover:bg-emerald-200"><CheckCircle className="h-4 w-4 inline mr-1" /> Approve</button>
                      <button onClick={() => handleReject(viewingDoc)} className="px-5 py-2 bg-rose-100 text-rose-700 rounded-xl hover:bg-rose-200"><XCircle className="h-4 w-4 inline mr-1" /> Reject</button>
                    </>
                  )}
                  <button onClick={() => { runAIAnalysis(viewingDoc); }} disabled={aiLoading && selectedItem === viewingDoc.id} className="px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl hover:from-amber-600 hover:to-orange-600 flex items-center gap-2 disabled:opacity-50">
                    {aiLoading && selectedItem === viewingDoc.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Run AI Analysis
                  </button>
                  <button onClick={() => setShowViewModal(false)} className="px-5 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50">Close</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Analysis Modal */}
      <AnimatePresence>
        {aiResult && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setAiResult(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="sticky top-0 bg-white border-b p-5 flex justify-between items-center">
                <div className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-amber-500" /><h2 className="text-xl font-bold">AI Risk Assessment</h2></div>
                <button onClick={() => setAiResult(null)}><X className="h-5 w-5" /></button>
              </div>
              <div className="p-5 space-y-5">
                <div className="bg-amber-50 p-4 rounded-xl"><p className="text-sm font-medium">Verification ID: {aiResult.verificationId}</p><p>{aiResult.documentType} • Case {aiResult.caseId}</p></div>
                <div><h3 className="font-semibold flex items-center gap-2"><Shield className="h-4 w-4" /> Risk Assessment</h3>
                  <div className="flex gap-3 mt-1">
                    <span className={`px-2 py-1 rounded-full text-sm ${aiResult.riskAssessment === 'High' ? 'bg-rose-100 text-rose-700' : aiResult.riskAssessment === 'Medium' ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'}`}>{aiResult.riskAssessment} Risk</span>
                    <span>Compliance: {aiResult.complianceScore}%</span>
                  </div>
                  <div className="mt-2 w-full bg-gray-200 rounded-full h-2"><div className="bg-amber-500 h-2 rounded-full" style={{ width: `${aiResult.complianceScore}%` }}></div></div>
                </div>
                <div><h3 className="font-semibold">Risk Factors / Issues</h3><ul className="list-disc list-inside space-y-1">{aiResult.riskFactors.map((f,i) => <li key={i}>{f}</li>)}</ul></div>
                <div><h3 className="font-semibold">Recommendations</h3><ul className="list-disc list-inside space-y-1">{aiResult.recommendations.map((r,i) => <li key={i}>{r}</li>)}</ul></div>
                <div><h3 className="font-semibold">Est. Processing Time</h3><p>{aiResult.estimatedProcessingTime}</p></div>
              </div>
              <div className="border-t p-5 flex justify-end gap-3">
                <button onClick={() => setAiResult(null)} className="px-5 py-2 bg-amber-100 text-amber-700 rounded-xl">Close</button>
                <button onClick={saveAIResult} className="px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl">Save AI Report & Notify Patient</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Document Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2"><FileText className="h-6 w-6 text-[#8B5CF6]" /> Issue Legal Document</h2>
              <button onClick={() => setShowCreateModal(false)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Patient Name *</label><input type="text" value={newDocument.patientName} onChange={(e) => setNewDocument({...newDocument, patientName: e.target.value})} className="w-full p-2 border rounded-lg" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Patient ID *</label><input type="text" value={newDocument.patientId} onChange={(e) => setNewDocument({...newDocument, patientId: e.target.value})} className="w-full p-2 border rounded-lg" /></div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Case ID *</label><input type="text" value={newDocument.caseId} onChange={(e) => setNewDocument({...newDocument, caseId: e.target.value})} className="w-full p-2 border rounded-lg" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Document Type *</label><select value={newDocument.documentType} onChange={(e) => setNewDocument({...newDocument, documentType: e.target.value})} className="w-full p-2 border rounded-lg">
                  <option value="FIR">FIR (First Information Report)</option>
                  <option value="Court Order">Court Order</option>
                  <option value="Legal Notice">Legal Notice</option>
                  <option value="Summons">Summons</option>
                  <option value="Warrant">Warrant</option>
                </select></div>
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Document Title *</label><input type="text" value={newDocument.title} onChange={(e) => setNewDocument({...newDocument, title: e.target.value})} className="w-full p-2 border rounded-lg" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Description / Contents</label><textarea rows="4" value={newDocument.description} onChange={(e) => setNewDocument({...newDocument, description: e.target.value})} className="w-full p-2 border rounded-lg" /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Priority</label><select value={newDocument.priority} onChange={(e) => setNewDocument({...newDocument, priority: e.target.value})} className="w-full p-2 border rounded-lg">
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Attach File (PDF, DOC, etc.)</label><input type="file" onChange={handleFileChange} className="w-full p-2 border rounded-lg file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#8B5CF6]/10 file:text-[#8B5CF6] hover:file:bg-[#8B5CF6]/20" />
                {fileName && <p className="mt-1 text-sm text-gray-600">Selected: {fileName}</p>}
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button onClick={() => setShowCreateModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg">Cancel</button>
                <button onClick={handleCreateDocument} className="px-4 py-2 text-white rounded-lg shadow-md hover:opacity-90" style={{ backgroundColor: '#8B5CF6' }}>Create Document</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Verifications;