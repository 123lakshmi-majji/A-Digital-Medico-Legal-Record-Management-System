import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Upload, File, X, CheckCircle, AlertCircle, FolderOpen,
  FileText, Image, FileArchive, Microscope, TestTube,
  Loader2, Plus, Calendar, Hash, User
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';

const STORAGE_EVIDENCE_KEY = 'forensic_evidence';
const MAX_LOCAL_STORAGE_SIZE = 5 * 1024 * 1024; // 5 MB

const loadEvidence = () => {
  const stored = localStorage.getItem(STORAGE_EVIDENCE_KEY);
  return stored ? JSON.parse(stored) : [];
};

const saveEvidence = (evidence) => {
  localStorage.setItem(STORAGE_EVIDENCE_KEY, JSON.stringify(evidence));
};

const readFileAsDataURL = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
};

const ForensicUpload = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.email || 'forensic';

  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [uploadStatus, setUploadStatus] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [metadata, setMetadata] = useState({
    caseId: '',
    evidenceType: '',
    sampleId: '',
    collectedBy: '',
    collectionDate: '',
    remarks: ''
  });

  const evidenceTypes = [
    'DNA Sample', 'Fingerprint', 'Toxicology', 'Ballistics',
    'Digital Evidence', 'Hair/Fiber', 'Blood Sample', 'Urine Sample',
    'Drug Sample', 'Weapon', 'Document', 'Other'
  ];

  const handleMetadataChange = (e) => {
    setMetadata({ ...metadata, [e.target.name]: e.target.value });
  };

  const validateFile = (file) => {
    const maxSize = 100 * 1024 * 1024; // 100MB
    const allowedTypes = [
      'application/pdf', 'image/jpeg', 'image/png', 'image/tiff',
      'video/mp4', 'application/zip', 'application/x-zip-compressed',
      'text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    if (!allowedTypes.includes(file.type) && !file.type.includes('image') && !file.type.includes('video')) {
      return { valid: false, error: 'Unsupported file type. Allowed: PDF, JPG, PNG, TIFF, MP4, ZIP, CSV, XLSX' };
    }
    if (file.size > maxSize) {
      return { valid: false, error: 'File too large. Maximum 100MB.' };
    }
    return { valid: true };
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    addFiles(selectedFiles);
  };

  const addFiles = async (newFiles) => {
    const validFiles = [];
    const errors = [];
    for (const file of newFiles) {
      const validation = validateFile(file);
      if (validation.valid) {
        let dataUrl = null;
        let isLarge = false;
        if (file.size <= MAX_LOCAL_STORAGE_SIZE) {
          try {
            dataUrl = await readFileAsDataURL(file);
          } catch (e) {
            console.error('Failed to read file as data URL:', e);
          }
        } else {
          isLarge = true;
          console.warn(`File ${file.name} (${formatFileSize(file.size)}) exceeds local storage limit – metadata only.`);
        }
        validFiles.push({
          id: `${Date.now()}-${Math.random()}`,
          file: file,
          name: file.name,
          size: file.size,
          type: file.type,
          dataUrl: dataUrl,
          isLarge: isLarge,
          status: 'pending'
        });
      } else {
        errors.push(validation.error);
      }
    }
    if (errors.length > 0) {
      setUploadStatus({ type: 'error', message: errors.join(', ') });
      setTimeout(() => setUploadStatus(null), 4000);
    }
    if (validFiles.length > 0) {
      setFiles(prev => [...prev, ...validFiles]);
    }
  };

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    addFiles(droppedFiles);
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const getFileIcon = (file) => {
    const type = file.type;
    if (type.includes('pdf')) return <FileText className="h-5 w-5 text-rose-500" />;
    if (type.includes('image')) return <Image className="h-5 w-5 text-indigo-500" />;
    if (type.includes('video')) return <File className="h-5 w-5 text-purple-500" />;
    if (type.includes('zip')) return <FileArchive className="h-5 w-5 text-amber-500" />;
    return <File className="h-5 w-5 text-gray-500" />;
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      setUploadStatus({ type: 'error', message: 'Please select files to upload.' });
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }

    const trimmedCaseId = metadata.caseId.trim();
    if (!trimmedCaseId) {
      setUploadStatus({ type: 'error', message: 'Case ID is required.' });
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }

    console.log('📌 Uploading evidence for Case ID:', trimmedCaseId);

    setUploading(true);
    setUploadStatus(null);

    const formData = new FormData();
    files.forEach(fileObj => {
      formData.append('files', fileObj.file);
    });
    formData.append('case_id', trimmedCaseId);
    formData.append('evidence_type', metadata.evidenceType);
    formData.append('sample_id', metadata.sampleId);
    formData.append('collected_by', metadata.collectedBy);
    formData.append('collection_date', metadata.collectionDate);
    formData.append('remarks', metadata.remarks);

    const evidenceEntries = files.map(fileObj => ({
      caseId: trimmedCaseId,
      evidenceType: metadata.evidenceType,
      sampleId: metadata.sampleId,
      collectedBy: metadata.collectedBy,
      collectionDate: metadata.collectionDate,
      remarks: metadata.remarks,
      fileName: fileObj.file.name,
      fileSize: fileObj.file.size,
      fileType: fileObj.file.type,
      dataUrl: fileObj.dataUrl || null,
      isLarge: fileObj.isLarge || false,
      uploadedAt: new Date().toISOString(),
    }));

    console.log('📦 Evidence entries to save:', evidenceEntries);

    try {
      // Simulate progress
      const totalFiles = files.length;
      for (let i = 0; i < totalFiles; i++) {
        setUploadProgress(prev => ({ ...prev, [i]: 0 }));
        for (let p = 0; p <= 100; p += 25) {
          await new Promise(r => setTimeout(r, 80));
          setUploadProgress(prev => ({ ...prev, [i]: p }));
        }
      }

      // Attempt API upload
      await api.post('/forensic/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Save to localStorage
      let storageSuccess = false;
      try {
        const existingEvidence = loadEvidence();
        const updatedEvidence = [...existingEvidence, ...evidenceEntries];
        saveEvidence(updatedEvidence);
        storageSuccess = true;
        console.log('✅ Evidence saved to localStorage successfully.');
      } catch (storageError) {
        console.error('localStorage save error:', storageError);
        try {
          const metadataOnly = evidenceEntries.map(entry => ({ ...entry, dataUrl: null }));
          const existing = loadEvidence();
          saveEvidence([...existing, ...metadataOnly]);
          storageSuccess = true;
          console.log('✅ Metadata-only saved after quota error.');
        } catch (fallbackError) {
          console.error('Fallback save also failed:', fallbackError);
          storageSuccess = false;
        }
      }

      // Dispatch event for other pages
      window.dispatchEvent(new Event('forensicEvidenceUpdated'));
      console.log('📡 Dispatched forensicEvidenceUpdated event');

      // ---- Send notification to forensic user ----
      const fileNames = files.map(f => f.file.name).join(', ');
      addNotification(userId, {
        title: 'Evidence Uploaded',
        message: `Uploaded ${files.length} file(s) for case ${trimmedCaseId}: ${fileNames}`,
        type: 'success',
        link: '/forensic/evidence'
      });

      if (storageSuccess) {
        const largeFiles = files.filter(f => f.isLarge);
        const message = largeFiles.length > 0 
          ? `${files.length} file(s) uploaded. ${largeFiles.length} file(s) are too large for local download.`
          : `${files.length} file(s) uploaded successfully.`;
        setUploadStatus({ type: 'success', message });
      } else {
        setUploadStatus({
          type: 'warning',
          message: 'Files uploaded but could not be stored locally. Please check console for details.'
        });
      }

      // Reset form
      setFiles([]);
      setMetadata({
        caseId: '', evidenceType: '', sampleId: '', collectedBy: '', collectionDate: '', remarks: ''
      });
      setUploadProgress({});
    } catch (error) {
      console.error('Upload error:', error);
      // Attempt to save locally
      try {
        const existingEvidence = loadEvidence();
        let saved = false;
        try {
          const updatedEvidence = [...existingEvidence, ...evidenceEntries];
          saveEvidence(updatedEvidence);
          saved = true;
        } catch (storageError) {
          const metadataOnly = evidenceEntries.map(entry => ({ ...entry, dataUrl: null }));
          saveEvidence([...existingEvidence, ...metadataOnly]);
          saved = true;
        }
        if (saved) {
          window.dispatchEvent(new Event('forensicEvidenceUpdated'));
          setUploadStatus({
            type: 'warning',
            message: 'API upload failed, but evidence saved locally (some files may not be downloadable).'
          });

          // ---- Send notification even on local save ----
          addNotification(userId, {
            title: 'Evidence Saved Locally',
            message: `API upload failed, but ${files.length} file(s) for case ${trimmedCaseId} saved locally.`,
            type: 'warning',
            link: '/forensic/evidence'
          });
        } else {
          setUploadStatus({ type: 'error', message: 'Upload failed and local storage quota exceeded. Please try again.' });
        }
      } catch (finalError) {
        setUploadStatus({ type: 'error', message: 'Upload failed and local storage quota exceeded. Please try again.' });
      }
      setFiles([]);
      setMetadata({
        caseId: '', evidenceType: '', sampleId: '', collectedBy: '', collectionDate: '', remarks: ''
      });
      setUploadProgress({});
    } finally {
      setUploading(false);
      setTimeout(() => setUploadStatus(null), 5000);
    }
  };

  return (
    <div className="p-6 min-h-screen" style={{ backgroundColor: '#d2b7f3' }}>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-white/30 backdrop-blur-sm border border-white/40 p-6 shadow-xl"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl"></div>
          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Upload className="h-8 w-8 text-purple-600" />
                Forensic Evidence Upload
              </h1>
              <p className="text-gray-600 mt-1">Upload forensic evidence, samples, and reports</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-purple-100/70 rounded-full border border-purple-200 shadow-sm">
              <Microscope className="h-4 w-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-800">Chain of Custody</span>
            </div>
          </div>
        </motion.div>

        {/* Metadata Form */}
        <div className="bg-white rounded-2xl shadow-md p-5 border border-gray-100">
          <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <TestTube className="h-5 w-5 text-purple-500" />
            Evidence Metadata
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Case ID *</label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  name="caseId"
                  value={metadata.caseId}
                  onChange={handleMetadataChange}
                  placeholder="e.g., CASE-001 (must match a case)"
                  className="w-full pl-9 pr-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-300"
                />
                <p className="text-xs text-gray-400 mt-1">Enter a Case ID that exists in the system</p>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Evidence Type</label>
              <select
                name="evidenceType"
                value={metadata.evidenceType}
                onChange={handleMetadataChange}
                className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-300 bg-white"
              >
                <option value="">Select type</option>
                {evidenceTypes.map(type => <option key={type} value={type}>{type}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sample / Evidence ID</label>
              <input
                type="text"
                name="sampleId"
                value={metadata.sampleId}
                onChange={handleMetadataChange}
                placeholder="Optional"
                className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Collected By</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  name="collectedBy"
                  value={metadata.collectedBy}
                  onChange={handleMetadataChange}
                  placeholder="Officer / Analyst name"
                  className="w-full pl-9 pr-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-300"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Collection Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="date"
                  name="collectionDate"
                  value={metadata.collectionDate}
                  onChange={handleMetadataChange}
                  className="w-full pl-9 pr-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-300"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
              <textarea
                name="remarks"
                rows="2"
                value={metadata.remarks}
                onChange={handleMetadataChange}
                placeholder="Any additional notes about the evidence"
                className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-300"
              />
            </div>
          </div>
        </div>

        {/* Drag & Drop Zone */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`relative bg-white rounded-2xl shadow-md border-2 border-dashed transition-all duration-200 p-10 text-center cursor-pointer
            ${dragActive ? 'border-purple-400 bg-purple-50/30' : 'border-gray-200 hover:border-purple-300'}`}
        >
          <input
            type="file"
            multiple
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            id="forensic-file-upload"
          />
          <div className="relative z-10 pointer-events-none">
            <div className={`mx-auto w-20 h-20 rounded-2xl flex items-center justify-center mb-4 transition-colors ${dragActive ? 'bg-purple-100' : 'bg-gray-50'}`}>
              {dragActive ? <Plus className="h-10 w-10 text-purple-500" /> : <FolderOpen className="h-10 w-10 text-gray-400" />}
            </div>
            <p className="text-gray-700 font-medium mb-1">
              {dragActive ? 'Drop files here' : 'Drag & drop files here'}
            </p>
            <p className="text-sm text-gray-400 mb-2">or click to browse</p>
            <p className="text-xs text-gray-400">Supported: PDF, JPG, PNG, TIFF, MP4, ZIP, CSV, XLSX (max 100MB per file)</p>
            <p className="text-xs text-gray-400 mt-2 text-amber-600">⚠️ Files over 5 MB will be stored as metadata only (no download)</p>
          </div>
        </motion.div>

        {/* File List */}
        {files.length > 0 && (
          <div className="bg-white rounded-2xl shadow-md overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
              <h3 className="font-semibold text-gray-800">Files to Upload ({files.length})</h3>
              <button onClick={() => setFiles([])} className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1">
                <X className="h-3 w-3" /> Clear All
              </button>
            </div>
            <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
              {files.map((fileObj, idx) => (
                <div key={fileObj.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition">
                  <div className="flex items-center gap-3 flex-1">
                    {getFileIcon(fileObj.file)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{fileObj.file.name}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                        <span>{formatFileSize(fileObj.file.size)}</span>
                        {uploadProgress[idx] !== undefined && uploadProgress[idx] < 100 && (
                          <span className="text-purple-600">Uploading {uploadProgress[idx]}%</span>
                        )}
                        {!fileObj.dataUrl && fileObj.isLarge && (
                          <span className="text-amber-600" title="File too large – metadata only">📦</span>
                        )}
                        {!fileObj.dataUrl && !fileObj.isLarge && (
                          <span className="text-amber-600" title="File could not be read">⚠️</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {uploadProgress[idx] === undefined && (
                    <button onClick={() => removeFile(fileObj.id)} className="text-gray-400 hover:text-rose-500 p-1">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                  {uploadProgress[idx] === 100 && <CheckCircle className="h-5 w-5 text-emerald-500" />}
                </div>
              ))}
            </div>
            <div className="p-4 bg-gray-50 flex gap-3">
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="flex-1 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {uploading ? 'Uploading...' : `Upload ${files.length} File(s)`}
              </button>
              <button
                onClick={() => setFiles([])}
                disabled={uploading}
                className="px-5 py-2.5 border border-gray-300 rounded-xl hover:bg-gray-100 transition disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Status Message */}
        {uploadStatus && (
          <div className={`p-4 rounded-xl flex items-center gap-2 shadow-md ${
            uploadStatus.type === 'success'
              ? 'bg-gradient-to-r from-emerald-50 to-purple-50 text-emerald-700 border-l-4 border-emerald-500'
              : uploadStatus.type === 'warning'
              ? 'bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-700 border-l-4 border-amber-500'
              : 'bg-gradient-to-r from-rose-50 to-red-50 text-rose-700 border-l-4 border-rose-500'
          }`}>
            {uploadStatus.type === 'success' ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
            <span className="text-sm font-medium">{uploadStatus.message}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForensicUpload;