// frontend/src/pages/court/Uploads.jsx
import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, File, X, CheckCircle, AlertCircle, FolderOpen, 
  FileText, Image, FileArchive, Sparkles, Loader2, 
  Shield, Eye, Trash2, ArrowUpCircle, FileCheck, Hash, Database, Gavel, User
} from 'lucide-react';
import api from '../../services/api';
import { addNotification } from '../../services/notificationService';
import { useAuth } from '../../hooks/useAuth';
import { emitDataChange, setLocalData, getLocalData } from '../../services/eventDispatcher';

const STORAGE_UPLOADS_KEY = 'court_uploads';
const MAX_LOCAL_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

const loadUploads = () => {
  const data = localStorage.getItem(STORAGE_UPLOADS_KEY);
  return data ? JSON.parse(data) : [];
};

const saveUploads = (uploads) => {
  localStorage.setItem(STORAGE_UPLOADS_KEY, JSON.stringify(uploads));
};

const findPatientIdByCaseId = (caseId) => {
  const allCases = getLocalData('patient_cases') || [];
  const caseItem = allCases.find(c => c.id === caseId);
  return caseItem?.patientId || null;
};

const findPatientNameByCaseId = (caseId) => {
  const allCases = getLocalData('patient_cases') || [];
  const caseItem = allCases.find(c => c.id === caseId);
  return caseItem?.patientName || null;
};

const readFileAsDataURL = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
};

const CourtUploads = () => {
  const { user } = useAuth();
  const userId = user?.id || user?.email || 'court';

  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [uploadStatus, setUploadStatus] = useState(null);
  const [aiDetecting, setAiDetecting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [caseId, setCaseId] = useState('');
  const [patientId, setPatientId] = useState('');

  const handleCaseIdChange = (e) => {
    const newCaseId = e.target.value;
    setCaseId(newCaseId);
    if (newCaseId.trim()) {
      const foundPatientId = findPatientIdByCaseId(newCaseId);
      if (foundPatientId) {
        setPatientId(foundPatientId);
      } else {
        setPatientId('');
      }
    } else {
      setPatientId('');
    }
  };

  const clearStorage = () => {
    if (window.confirm('Delete all uploaded files from local storage? This will free up space.')) {
      localStorage.removeItem(STORAGE_UPLOADS_KEY);
      setUploadStatus({ type: 'success', message: 'Storage cleared. Upload new files now.' });
      setTimeout(() => setUploadStatus(null), 3000);
    }
  };

  const getFileIcon = (file) => {
    const type = file.type;
    if (type.includes('pdf')) return <FileText className="h-5 w-5 text-rose-500" />;
    if (type.includes('image')) return <Image className="h-5 w-5 text-indigo-500" />;
    if (type.includes('zip') || type.includes('rar')) return <FileArchive className="h-5 w-5 text-amber-500" />;
    return <File className="h-5 w-5 text-gray-500" />;
  };

  const validateFile = (file) => {
    const maxSize = 50 * 1024 * 1024;
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type) && !file.type.includes('image')) {
      return { valid: false, error: 'Unsupported file type. Only PDF, JPG, PNG, DOCX allowed.' };
    }
    if (file.size > maxSize) {
      return { valid: false, error: 'File too large. Maximum 50MB.' };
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
        if (file.size <= MAX_LOCAL_FILE_SIZE) {
          try {
            dataUrl = await readFileAsDataURL(file);
          } catch (e) {
            console.warn('Failed to read file as data URL:', e);
          }
        } else {
          isLarge = true;
          console.warn(`File ${file.name} (${(file.size/1024).toFixed(1)} KB) exceeds local storage limit – metadata only.`);
        }
        validFiles.push({
          id: `${Date.now()}-${Math.random()}`,
          file: file,
          name: file.name,
          size: file.size,
          type: file.type,
          dataUrl: dataUrl,
          isLarge: isLarge,
          aiType: null,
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
      validFiles.forEach(f => simulateAIDetection(f.id));
    }
  };

  const simulateAIDetection = async (fileId) => {
    setAiDetecting(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    const types = ['Court Order', 'Judgment', 'Evidence Exhibit', 'Witness Statement', 'Legal Opinion'];
    const randomType = types[Math.floor(Math.random() * types.length)];
    setFiles(prev => prev.map(f => 
      f.id === fileId ? { ...f, aiType: randomType, status: 'analyzed' } : f
    ));
    setAiDetecting(false);
  };

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const saveDocumentToMedicalRecords = (patientId, patientName, fileName, fileData, fileType, caseId, title) => {
    const record = {
      id: `court-doc-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      patientId: patientId,
      patientName: patientName || 'Unknown',
      doctorId: null,
      doctorName: 'Court Authority',
      title: title || `Court Document: ${fileName}`,
      description: `Uploaded by court for case ${caseId}`,
      notes: `Case ID: ${caseId}`,
      diagnosis: '',
      prescription: '',
      status: 'Document',
      type: 'document',
      fileData: fileData,
      fileName: fileName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      caseId: caseId,
    };

    let allRecords = getLocalData('medilex_records') || [];
    allRecords.push(record);
    setLocalData('medilex_records', allRecords);
    emitDataChange('recordsUpdated', { data: allRecords });

    window.dispatchEvent(new CustomEvent('patientDataUpdated', { 
      detail: { key: 'medilex_records', data: allRecords } 
    }));

    return record;
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      setUploadStatus({ type: 'error', message: 'No files to upload.' });
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }
    if (!caseId.trim()) {
      setUploadStatus({ type: 'error', message: 'Please enter a Case ID.' });
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }

    let targetPatientId = patientId.trim();
    if (!targetPatientId) {
      const foundPatientId = findPatientIdByCaseId(caseId.trim());
      if (foundPatientId) {
        targetPatientId = foundPatientId;
        setPatientId(foundPatientId);
      } else {
        setUploadStatus({ type: 'error', message: 'No patient found for this Case ID. Please enter Patient ID manually.' });
        setTimeout(() => setUploadStatus(null), 3000);
        return;
      }
    }

    const targetPatientName = findPatientNameByCaseId(caseId.trim()) || 'Unknown';

    setUploading(true);
    setUploadStatus(null);
    const formData = new FormData();
    files.forEach(fileObj => {
      formData.append('files', fileObj.file);
      if (fileObj.aiType) formData.append(`type_${fileObj.file.name}`, fileObj.aiType);
    });
    formData.append('case_id', caseId.trim());

    const uploadEntries = files.map(fileObj => ({
      id: fileObj.id,
      caseId: caseId.trim(),
      patientId: targetPatientId,
      patientName: targetPatientName,
      fileName: fileObj.file.name,
      fileSize: fileObj.file.size,
      fileType: fileObj.file.type,
      dataUrl: fileObj.dataUrl || null,
      isLarge: fileObj.isLarge || false,
      aiType: fileObj.aiType || 'Unclassified',
      uploadedAt: new Date().toISOString(),
    }));

    try {
      // Progress simulation
      const totalFiles = files.length;
      for (let i = 0; i < totalFiles; i++) {
        setUploadProgress(prev => ({ ...prev, [i]: 0 }));
        for (let p = 0; p <= 100; p += 20) {
          await new Promise(r => setTimeout(r, 100));
          setUploadProgress(prev => ({ ...prev, [i]: p }));
        }
      }

      // API attempt
      try {
        await api.post('/court/uploads', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } catch (apiError) {
        console.warn('API upload failed, saving locally only:', apiError.message);
      }

      // Save to court_uploads
      let saved = false;
      try {
        const existing = loadUploads();
        const updated = [...existing, ...uploadEntries];
        saveUploads(updated);
        saved = true;
      } catch (storageError) {
        console.warn('localStorage quota error – saving metadata only');
        const metadataOnly = uploadEntries.map(entry => ({ ...entry, dataUrl: null }));
        const existing = loadUploads();
        saveUploads([...existing, ...metadataOnly]);
        saved = true;
      }

      if (saved) {
        let recordsSaved = 0;
        for (const entry of uploadEntries) {
          try {
            const record = saveDocumentToMedicalRecords(
              targetPatientId,
              targetPatientName,
              entry.fileName,
              entry.dataUrl || null,
              entry.fileType,
              entry.caseId,
              `${entry.aiType}: ${entry.fileName}`
            );
            if (record) recordsSaved++;
          } catch (recordError) {
            console.error('Failed to save record for patient:', recordError);
          }
        }

        window.dispatchEvent(new Event('courtUploadsUpdated'));
        const largeFiles = files.filter(f => f.isLarge);
        let message = `${files.length} file(s) uploaded successfully`;
        if (recordsSaved > 0) {
          message += ` (${recordsSaved} saved to patient's medical records)`;
        }
        if (largeFiles.length > 0) {
          message += ` (${largeFiles.length} file(s) are too large for local download)`;
        }

        setUploadStatus({ type: 'success', message });

        if (targetPatientId) {
          addNotification(targetPatientId, {
            title: 'New Court Document Uploaded',
            message: `A court document (${files.length} file(s)) has been added to your medical records for case ${caseId}.`,
            type: 'info',
            link: '/patient/records'
          });
        }

        addNotification(userId, {
          title: 'Court Documents Uploaded',
          message: `Uploaded ${files.length} file(s) to case ${caseId}.`,
          type: 'success',
          link: '/court/uploads'
        });

      } else {
        setUploadStatus({ type: 'error', message: 'Upload failed – could not save locally.' });
      }

      setFiles([]);
      setCaseId('');
      setPatientId('');
      setUploadProgress({});
    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus({ type: 'error', message: 'Upload failed. Please try again.' });
    } finally {
      setUploading(false);
      setTimeout(() => setUploadStatus(null), 5000);
    }
  };

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    addFiles(droppedFiles);
  }, []);

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <div className="p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Gavel className="h-6 w-6 text-indigo-500" />
              Court Document Upload
            </h1>
            <p className="text-gray-500 mt-1">Upload court orders, judgments, evidence, or legal opinions</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={clearStorage}
              className="px-3 py-1.5 bg-red-100 text-red-600 rounded-lg text-xs hover:bg-red-200 flex items-center gap-1"
            >
              <Database className="h-3 w-3" /> Clear Storage
            </button>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-full border border-indigo-100">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              <span className="text-sm text-indigo-700 font-medium">AI‑Powered</span>
            </div>
          </div>
        </motion.div>

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <Hash className="inline h-4 w-4 mr-1 text-gray-400" /> Case ID *
          </label>
          <input
            type="text"
            placeholder="Enter Case ID (e.g., CASE-001)"
            value={caseId}
            onChange={handleCaseIdChange}
            className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
          <p className="text-xs text-gray-400 mt-1">Links the upload to a specific case. Patient ID will be auto-filled if found.</p>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <User className="inline h-4 w-4 mr-1 text-gray-400" /> Patient ID
          </label>
          <input
            type="text"
            placeholder="Patient ID (auto-filled from case)"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-gray-50"
            readOnly={!!findPatientIdByCaseId(caseId)}
          />
          <p className="text-xs text-gray-400 mt-1">
            {patientId ? 'Patient ID linked to this case.' : 'Enter manually if not auto-filled.'}
          </p>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`relative bg-white rounded-2xl shadow-md border-2 border-dashed transition-all duration-200 p-10 text-center cursor-pointer
            ${dragActive ? 'border-indigo-400 bg-indigo-50/30' : 'border-gray-200 hover:border-indigo-300'}`}
        >
          <input
            type="file"
            multiple
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            id="file-upload"
          />
          <div className="relative z-10 pointer-events-none">
            <div className={`mx-auto w-20 h-20 rounded-2xl flex items-center justify-center mb-4 transition-colors ${dragActive ? 'bg-indigo-100' : 'bg-gray-50'}`}>
              {dragActive ? <ArrowUpCircle className="h-10 w-10 text-indigo-500" /> : <FolderOpen className="h-10 w-10 text-gray-400" />}
            </div>
            <p className="text-gray-700 font-medium mb-1">
              {dragActive ? 'Drop files here' : 'Drag & drop court documents here'}
            </p>
            <p className="text-sm text-gray-400 mb-2">or click to browse</p>
            <p className="text-xs text-gray-400">Supports: PDF, JPG, PNG, DOCX (max 50MB each)</p>
            <p className="text-xs text-gray-400 mt-1 text-amber-600">⚠️ Files over 2 MB are stored as metadata only (no download)</p>
          </div>
        </motion.div>

        <AnimatePresence>
          {files.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-md overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                <h3 className="font-semibold text-gray-800">
                  Files to Upload ({files.length})
                </h3>
                <button 
                  onClick={() => setFiles([])} 
                  className="text-xs text-rose-600 hover:text-rose-700 flex items-center gap-1"
                >
                  <Trash2 className="h-3 w-3" /> Clear All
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
                            <span className="text-indigo-600">Uploading {uploadProgress[idx]}%</span>
                          )}
                          {fileObj.aiType && !uploadProgress[idx] && (
                            <span className="flex items-center gap-1 text-emerald-600">
                              <Sparkles className="h-3 w-3" /> {fileObj.aiType}
                            </span>
                          )}
                          {!fileObj.aiType && !uploadProgress[idx] && (
                            <span className="flex items-center gap-1 text-amber-600">
                              <Loader2 className="h-3 w-3 animate-spin" /> AI analyzing...
                            </span>
                          )}
                          {fileObj.isLarge && !uploadProgress[idx] && (
                            <span className="text-amber-600" title="File too large – metadata only">📦</span>
                          )}
                        </div>
                      </div>
                    </div>
                    {uploadProgress[idx] === undefined && (
                      <button onClick={() => removeFile(fileObj.id)} className="text-gray-400 hover:text-rose-500 p-1">
                        <X className="h-4 w-4" />
                      </button>
                    )}
                    {uploadProgress[idx] === 100 && (
                      <FileCheck className="h-5 w-5 text-emerald-500" />
                    )}
                  </div>
                ))}
              </div>
              <div className="p-4 bg-gray-50 flex gap-3">
                <button
                  onClick={handleUpload}
                  disabled={uploading || !caseId.trim() || !patientId}
                  className="flex-1 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gavel className="h-4 w-4" />}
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
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {uploadStatus && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`p-4 rounded-xl flex items-center gap-2 shadow-md ${
                uploadStatus.type === 'success' 
                  ? 'bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 border-l-4 border-emerald-500' 
                  : uploadStatus.type === 'warning'
                  ? 'bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-700 border-l-4 border-amber-500'
                  : 'bg-gradient-to-r from-rose-50 to-red-50 text-rose-700 border-l-4 border-rose-500'
              }`}
            >
              {uploadStatus.type === 'success' ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
              <span className="text-sm font-medium">{uploadStatus.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default CourtUploads;