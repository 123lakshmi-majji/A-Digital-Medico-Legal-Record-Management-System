import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Upload, FileText, X, CheckCircle, File, ArrowUp, AlertCircle, Loader2 } from 'lucide-react';
import { clinicService } from '../../services/clinicService';

const UploadReports = () => {
  const [formData, setFormData] = useState({
    patientId: '',
    caseId: '',
    reportTitle: '',
    description: '',
    testType: '',
  });
  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [pendingTests, setPendingTests] = useState([]);
  const [selectedTestId, setSelectedTestId] = useState('');
  const [referringDoctorName, setReferringDoctorName] = useState('');

  // Fetch doctor name and pending tests
  useEffect(() => {
    const fetchPatientData = async () => {
      if (!formData.patientId) {
        setReferringDoctorName('');
        setPendingTests([]);
        setSelectedTestId('');
        return;
      }
      try {
        const appointments = await clinicService.getAppointments({ patientId: formData.patientId });
        // Get the first doctor name from appointments
        const doctorName = appointments?.[0]?.doctorName || '';
        setReferringDoctorName(doctorName);
        const allTests = await clinicService.getLabTests({ patientId: formData.patientId });
        const pending = allTests.filter(t => t.status === 'Pending');
        setPendingTests(pending);
        if (pending.length === 1 && !selectedTestId) setSelectedTestId(pending[0].id);
      } catch (error) {
        console.error('Error fetching patient data:', error);
        setReferringDoctorName('');
      }
    };
    fetchPatientData();
  }, [formData.patientId]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleFileChange = (e) => {
    if (e.target.files?.length) setFiles(prev => [...prev, ...Array.from(e.target.files)]);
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
    if (e.dataTransfer.files?.length) setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
  };
  const removeFile = (idx) => setFiles(prev => prev.filter((_, i) => i !== idx));
  const convertFileToDataURL = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  // Save to localStorage and notify all tabs + same‑tab custom event
  const syncToLocalStorage = (patientId, testId, testData) => {
    const localKey = `labTests_${patientId}`;
    let existing = JSON.parse(localStorage.getItem(localKey) || '[]');
    existing = existing.filter(t => t.id !== testId);
    existing.push({
      id: testId,
      ...testData,
      uploadedAt: new Date().toISOString()
    });
    localStorage.setItem(localKey, JSON.stringify(existing));
    // Cross‑tab storage event
    window.dispatchEvent(new StorageEvent('storage', { key: localKey, newValue: JSON.stringify(existing) }));
    // Same‑tab custom event (for React SPA)
    window.dispatchEvent(new CustomEvent('labTestUploaded', { detail: { patientId, testId, testData } }));
    console.log(`✅ Lab test saved to localStorage for patient ${patientId}`);
  };

  const handleUpload = async () => {
    if (!formData.patientId || !formData.reportTitle) {
      setUploadStatus({ type: 'error', message: 'Patient ID and Report Title are required.' });
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }
    if (files.length === 0) {
      setUploadStatus({ type: 'error', message: 'Please select at least one file.' });
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }

    setIsUploading(true);
    setUploadStatus(null);

    try {
      const fileDataURLs = await Promise.all(files.map(f => convertFileToDataURL(f)));
      const fileNames = files.map(f => f.name);
      const labTestData = {
        patientId: formData.patientId,
        testName: formData.testType || formData.reportTitle,
        status: 'Completed',
        resultFiles: fileDataURLs,
        resultFileNames: fileNames,
        resultNotes: formData.description,
        resultDate: new Date().toISOString(),
        requestedDate: new Date().toISOString().split('T')[0],
        reportTitle: formData.reportTitle,
        // Store the doctor name with the report
        doctorName: referringDoctorName || '',
      };

      let savedTestId;
      if (selectedTestId) {
        await clinicService.updateLabTestResult(selectedTestId, labTestData);
        savedTestId = selectedTestId;
      } else {
        const created = await clinicService.createLabTest(labTestData);
        savedTestId = created.id;
      }

      // Store in localStorage + notify
      syncToLocalStorage(formData.patientId, savedTestId, labTestData);

      // Build doctor display name
      const doctorDisplay = referringDoctorName ? `Dr. ${referringDoctorName}` : 'the corresponding doctor';
      setUploadStatus({ type: 'success', message: `✅ "${formData.reportTitle}" uploaded to ${doctorDisplay}'s medical records.` });

      // Reset form
      setFiles([]);
      setFormData({ patientId: '', caseId: '', reportTitle: '', description: '', testType: '' });
      setSelectedTestId('');
      const fileInput = document.getElementById('file-upload');
      if (fileInput) fileInput.value = '';
    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus({ type: 'error', message: 'Upload failed. Please try again.' });
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadStatus(null), 4000);
    }
  };

  return (
    <div className="min-h-screen py-8 px-4 md:px-8">
      <div className="space-y-8">
        {/* Header */}
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Laboratory Workspace</p>
          <h1 className="text-3xl font-bold text-gray-800">Upload Reports</h1>
          <p className="text-gray-500 mt-1">Upload lab test results – they will appear instantly in doctor & patient records</p>
        </div>

        {uploadStatus && (
          <div className={`flex items-center gap-3 p-4 rounded-xl ${uploadStatus.type === 'success' ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
            {uploadStatus.type === 'success' ? <CheckCircle className="h-5 w-5 text-emerald-600" /> : <AlertCircle className="h-5 w-5 text-red-600" />}
            <p className={uploadStatus.type === 'success' ? 'text-emerald-800' : 'text-red-800'}>{uploadStatus.message}</p>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Report Info Card */}
          <Card className="border-0 shadow-xl bg-white rounded-2xl overflow-hidden flex flex-col h-full">
            <CardHeader className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 py-6">
              <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <FileText className="h-6 w-6 text-[#077cae]" />
                Report Information
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 flex-1 space-y-5">
              <div className="grid md:grid-cols-2 gap-5">
                <div><label className="text-sm font-medium text-gray-700">Patient ID *</label><Input name="patientId" placeholder="e.g., PT001" value={formData.patientId} onChange={handleChange} className="h-11" /></div>
                <div><label className="text-sm font-medium text-gray-700">Case ID</label><Input name="caseId" placeholder="Optional" value={formData.caseId} onChange={handleChange} className="h-11" /></div>
              </div>
              {pendingTests.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-gray-700">Link to pending lab request</label>
                  <select value={selectedTestId} onChange={(e) => setSelectedTestId(e.target.value)} className="w-full p-2 border rounded-lg mt-1">
                    <option value="">-- Select a pending test --</option>
                    {pendingTests.map(test => <option key={test.id} value={test.id}>{test.testName} (requested {test.requestedDate})</option>)}
                  </select>
                </div>
              )}
              <div><label className="text-sm font-medium text-gray-700">Report Title *</label><Input name="reportTitle" placeholder="e.g., Complete Blood Count Report" value={formData.reportTitle} onChange={handleChange} className="h-11" /></div>
              <div><label className="text-sm font-medium text-gray-700">Test Type</label><Input name="testType" placeholder="e.g., CBC, Lipid Profile" value={formData.testType} onChange={handleChange} className="h-11" /></div>
              <div><label className="text-sm font-medium text-gray-700">Result Notes</label><Textarea name="description" placeholder="Add any relevant notes..." rows="4" value={formData.description} onChange={handleChange} className="resize-none" /></div>
            </CardContent>
          </Card>

          {/* File Upload Card */}
          <Card className="border-0 shadow-xl bg-white rounded-2xl overflow-hidden flex flex-col h-full">
            <CardHeader className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 py-6">
              <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <Upload className="h-6 w-6 text-[#077cae]" />
                File Upload
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 flex-1 flex flex-col justify-between space-y-6">
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-200 flex flex-col items-center justify-center min-h-[200px] ${
                  dragActive ? 'border-[#077cae] bg-blue-50' : 'border-gray-300 bg-gray-50'
                }`}
              >
                <input type="file" id="file-upload" onChange={handleFileChange} className="hidden" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" multiple />
                <label htmlFor="file-upload" className="cursor-pointer w-full">
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-4 bg-[#077cae]/10 rounded-full"><ArrowUp className="h-8 w-8 text-[#077cae]" /></div>
                    <p className="text-gray-700 font-medium">Click or drag files here</p>
                    <p className="text-sm text-gray-500">PDF, JPG, PNG, DOC, DOCX up to 10MB each</p>
                  </div>
                </label>
              </div>
              {files.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  <p className="text-sm font-medium text-gray-700">Selected files ({files.length})</p>
                  {files.map((file, idx) => (
                    <div key={idx} className="p-3 bg-gray-50 rounded-xl flex items-center justify-between border border-gray-200">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#077cae]/10 rounded-lg"><File className="h-5 w-5 text-[#077cae]" /></div>
                        <div><p className="text-sm font-semibold text-gray-800">{file.name}</p><p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</p></div>
                      </div>
                      <button onClick={() => removeFile(idx)} className="p-2 text-red-500 hover:bg-red-50 rounded-full"><X className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
              )}
              <Button onClick={handleUpload} disabled={isUploading} className="w-full bg-[#077cae] hover:bg-[#066699] text-white py-6 text-lg font-semibold flex items-center justify-center gap-2 rounded-xl shadow-md">
                {isUploading ? <><Loader2 className="h-5 w-5 animate-spin" /> Uploading...</> : <><Upload className="h-5 w-5" /> Upload & Save to Records</>}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default UploadReports;