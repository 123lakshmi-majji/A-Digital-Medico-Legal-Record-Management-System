import { useState, useEffect } from 'react';
import { UploadCloud, File, X, CheckCircle, AlertCircle, FileText, Image, Mic, Database } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import FooterMarquee from '../../components/FooterMarquee';
import { saveUploadedDocument, getUploadHistory } from '../../services/localStorageService';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

const Upload = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.patientId;
  const userName = user?.full_name || user?.name || 'Patient';

  const [uploadHistory, setUploadHistory] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [category, setCategory] = useState('case_document');
  const [caseId, setCaseId] = useState('');
  const [description, setDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = () => {
    const history = getUploadHistory();
    setUploadHistory(history);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Convert file to base64
  const readFileAsBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setUploadStatus({ type: 'error', message: 'Please select files to upload' });
      return;
    }

    setIsUploading(true);
    
    // Simulate upload delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const uploadedDocs = selectedFiles.map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      category: category,
      description: description,
      uploadDate: new Date().toISOString(),
      status: 'verified'
    }));
    
    uploadedDocs.forEach(doc => saveUploadedDocument(doc));
    loadHistory();
    
    // ---- If caseId is provided, also create a verification request ----
    if (caseId.trim()) {
      const categoryLabel = {
        case_document: 'Case Document',
        identification: 'Identification Proof',
        medical_record: 'Medical Record',
        fir: 'FIR Document',
        other: 'Other'
      }[category] || category;

      for (const file of selectedFiles) {
        try {
          const base64Content = await readFileAsBase64(file);
          const docId = `VER-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
          
          const verificationRequest = {
            id: docId,
            reportId: docId,
            reportName: file.name,
            reportType: categoryLabel,
            caseId: caseId.trim(),
            patientName: userName,
            patientId: userId,
            submittedAt: new Date().toISOString(),
            status: 'pending',
            summary: description || `Uploaded by patient: ${file.name}`,
            priority: 'Normal',
            isOfficial: false,
            fileName: file.name,
            fileType: file.type,
            fileContent: base64Content,
            createdBy: 'Patient',
          };

          // Save to legal_verification_requests
          const existingRequests = JSON.parse(localStorage.getItem('legal_verification_requests') || '[]');
          existingRequests.push(verificationRequest);
          localStorage.setItem('legal_verification_requests', JSON.stringify(existingRequests));

          // Also save a separate verification record
          localStorage.setItem(`report_verification_${docId}`, JSON.stringify({
            status: 'pending',
            requestId: docId,
            submittedAt: new Date().toISOString(),
            isOfficial: false,
            fileName: file.name,
            fileType: file.type,
            fileContent: base64Content,
          }));

          // Notify legal authority (via custom event)
          window.dispatchEvent(new CustomEvent('verification-request-new', { detail: verificationRequest }));
        } catch (e) {
          console.error('Failed to process file for verification:', e);
        }
      }
    }

    setUploadStatus({ type: 'success', message: `${selectedFiles.length} file(s) uploaded successfully` });
    setSelectedFiles([]);
    setDescription('');
    setCaseId('');
    setIsUploading(false);
    
    const categoryLabel = {
      case_document: 'Case Document',
      identification: 'Identification Proof',
      medical_record: 'Medical Record',
      fir: 'FIR Document',
      other: 'Other'
    }[category] || category;
    
    // Notification to patient
    addNotification(userId, {
      title: 'Documents Uploaded',
      message: `${selectedFiles.length} ${categoryLabel} document(s) uploaded successfully.${caseId.trim() ? ` Linked to case ${caseId}.` : ''}`,
      type: 'success',
      link: '/patient/upload'
    });
    
    setTimeout(() => setUploadStatus(null), 3000);
  };

  const getCategoryLabel = (cat) => {
    const labels = {
      case_document: 'Case Document',
      identification: 'Identification Proof',
      medical_record: 'Medical Record',
      fir: 'FIR Document',
      other: 'Other'
    };
    return labels[cat] || cat;
  };

  const getFileIcon = (type) => {
    if (type?.startsWith('image/')) return <Image className="h-4 w-4" />;
    if (type?.startsWith('audio/')) return <Mic className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  return (
    <div className="ml-0 md:ml-64 min-h-screen bg-green-100">
      <div className="p-6 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">📤 Upload Documents</h1>
          <p className="text-sm text-gray-600 mt-1">Upload case-related documents and identification proofs securely</p>
        </div>

        {uploadStatus && (
          <div className={`flex items-center gap-3 p-4 rounded-xl ${
            uploadStatus.type === 'success' ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'
          }`}>
            {uploadStatus.type === 'success' ? <CheckCircle className="h-5 w-5 text-emerald-600" /> : <AlertCircle className="h-5 w-5 text-red-600" />}
            <p className={uploadStatus.type === 'success' ? 'text-emerald-800' : 'text-red-800'}>{uploadStatus.message}</p>
          </div>
        )}

        {/* Upload Area - White Card */}
        <Card className="border-0 shadow-md rounded-2xl bg-white">
          <CardHeader>
            <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <UploadCloud className="h-5 w-5 text-teal-600" />
              New Upload
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Category Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Document Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                >
                  <option value="case_document">Case Document</option>
                  <option value="identification">Identification Proof</option>
                  <option value="medical_record">Medical Record</option>
                  <option value="fir">FIR Document</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Case ID (optional) - needed for legal verification */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Case ID <span className="text-xs text-gray-400">(optional – for legal verification)</span>
                </label>
                <input
                  type="text"
                  value={caseId}
                  onChange={(e) => setCaseId(e.target.value)}
                  placeholder="Enter Case ID to link this document for legal review"
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
                <p className="text-xs text-gray-400 mt-1">If provided, the document will be sent for legal verification.</p>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description (Optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Discharge summary, MRI report, Aadhar card..."
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* File Drop Zone */}
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-teal-400 transition">
                <input
                  type="file"
                  multiple
                  onChange={handleFileSelect}
                  className="hidden"
                  id="fileUpload"
                />
                <label htmlFor="fileUpload" className="cursor-pointer flex flex-col items-center gap-2">
                  <UploadCloud className="h-10 w-10 text-gray-400" />
                  <p className="text-gray-600">Click to select files or drag and drop</p>
                  <p className="text-xs text-gray-400">PDF, Images, Documents (Max 10MB each)</p>
                </label>
              </div>

              {/* Selected Files List */}
              {selectedFiles.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-sm font-medium text-gray-700 mb-2">Selected Files ({selectedFiles.length})</p>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {selectedFiles.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-white p-2 rounded-lg">
                        <div className="flex items-center gap-2">
                          {getFileIcon(file.type)}
                          <span className="text-sm text-gray-700">{file.name}</span>
                          <span className="text-xs text-gray-400">({(file.size / 1024).toFixed(1)} KB)</span>
                        </div>
                        <button onClick={() => removeFile(idx)} className="text-red-500 hover:text-red-700">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Upload Button */}
              <button
                onClick={handleUpload}
                disabled={isUploading || selectedFiles.length === 0}
                className={`w-full py-2 rounded-xl text-white font-medium transition ${
                  isUploading || selectedFiles.length === 0
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-teal-600 hover:bg-teal-700'
                }`}
              >
                {isUploading ? 'Uploading...' : `Upload ${selectedFiles.length} File(s)`}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Upload History */}
        <div>
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Database className="h-5 w-5 text-teal-600" />
            Upload History
          </h2>
          <div className="space-y-3">
            {uploadHistory.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center text-gray-500">
                <File className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                <p>No documents uploaded yet</p>
              </div>
            ) : (
              uploadHistory.map(doc => (
                <div key={doc.id} className="bg-white rounded-xl shadow-sm p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-teal-50 rounded-lg">
                      {getFileIcon(doc.type)}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{doc.name}</p>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span>{getCategoryLabel(doc.category)}</span>
                        <span>•</span>
                        <span>{new Date(doc.uploadDate).toLocaleDateString()}</span>
                        {doc.description && <span>• {doc.description}</span>}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs rounded-full">Verified</span>
                </div>
              ))
            )}
          </div>
        </div>

        <FooterMarquee />
      </div>
    </div>
  );
};

export default Upload;