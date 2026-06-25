import { useState } from 'react';
import { Upload, FileText, Pill, Microscope, FolderOpen, X, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { addEvidence, addPrescription, addMedicalReport } from '../../services/medicalOfficerService';
import { getStableUserId, getDisplayName } from '../../services/clinicService';
import { useAuth } from '../../hooks/useAuth';
import { setLocalData, emitDataChange } from '../../services/eventDispatcher';

const UploadReport = () => {
  const { user } = useAuth();
  const doctorId = getStableUserId(user);
  const doctorName = getDisplayName(user);

  const [activeTab, setActiveTab] = useState('prescription');
  const [file, setFile] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    patientId: '',
    description: '',
    medicines: [{ name: '', dosage: '', frequency: '', duration: '' }],
    findings: '',
    diagnosis: '',
    conclusion: '',
  });
  const [uploadStatus, setUploadStatus] = useState(null);

  // Tabs: removed "Evidence Upload"
  const tabs = [
    { id: 'prescription', label: 'Prescription', icon: Pill },
    { id: 'reports', label: 'Medical Report', icon: FileText },
    { id: 'other', label: 'Other Documents', icon: FolderOpen },
  ];

  const handleFileChange = (e) => setFile(e.target.files[0]);

  const handleAddMedicine = () => {
    setFormData({
      ...formData,
      medicines: [...formData.medicines, { name: '', dosage: '', frequency: '', duration: '' }]
    });
  };

  const handleMedicineChange = (idx, field, value) => {
    const updated = [...formData.medicines];
    updated[idx][field] = value;
    setFormData({ ...formData, medicines: updated });
  };

  // ---- Helper: convert file to base64 ----
  const convertFileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // ---- Helper: save to medical records (for documents) ----
  const saveDocumentToMedicalRecords = async (patientId, title, description, fileData, fileName) => {
    const record = {
      id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      patientId: patientId,
      patientName: '', // will be filled later if needed
      doctorId: doctorId,
      doctorName: doctorName,
      title: title || 'Uploaded Document',
      description: description || '',
      notes: description || '',
      diagnosis: '',
      prescription: '',
      status: 'Document',
      type: 'document',
      fileData: fileData,
      fileName: fileName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Get existing records
    let allRecords = JSON.parse(localStorage.getItem('medilex_records') || '[]');
    allRecords.push(record);
    setLocalData('medilex_records', allRecords);
    emitDataChange('recordsUpdated', { data: allRecords });

    // Also notify patient via a custom event
    window.dispatchEvent(new CustomEvent('patientDataUpdated', { detail: { key: 'medilex_records', data: allRecords } }));

    return record;
  };

  const handleSubmit = async () => {
    let success = false;

    if (activeTab === 'prescription') {
      if (!formData.patientId || formData.medicines.some(m => !m.name)) {
        setUploadStatus({ type: 'error', message: 'Please fill patient ID and at least one medicine' });
        setTimeout(() => setUploadStatus(null), 3000);
        return;
      }
      const prescriptionData = {
        patientId: formData.patientId,
        medicines: formData.medicines,
        date: new Date().toISOString(),
        doctor: doctorName || 'Current Doctor'
      };
      addPrescription(prescriptionData);

      // Save to localStorage for patient module
      const localKey = `prescriptions_${formData.patientId}`;
      let existing = JSON.parse(localStorage.getItem(localKey) || '[]');
      existing.push({ ...prescriptionData, id: Date.now() });
      localStorage.setItem(localKey, JSON.stringify(existing));
      window.dispatchEvent(new CustomEvent('patientDataUpdated', { detail: { key: localKey, data: existing } }));

      success = true;
    } else if (activeTab === 'reports') {
      if (!formData.patientId || !formData.findings) {
        setUploadStatus({ type: 'error', message: 'Please fill patient ID and findings' });
        setTimeout(() => setUploadStatus(null), 3000);
        return;
      }
      const reportData = {
        patientId: formData.patientId,
        findings: formData.findings,
        diagnosis: formData.diagnosis,
        conclusion: formData.conclusion,
        createdAt: new Date().toISOString(),
        status: 'Draft'
      };
      addMedicalReport(reportData);

      // Save to localStorage for patient module
      const localKey = `medicalReports_${formData.patientId}`;
      let existing = JSON.parse(localStorage.getItem(localKey) || '[]');
      existing.push({ ...reportData, id: Date.now() });
      localStorage.setItem(localKey, JSON.stringify(existing));
      window.dispatchEvent(new CustomEvent('patientDataUpdated', { detail: { key: localKey, data: existing } }));

      success = true;
    } else if (activeTab === 'other') {
      // ---- Other Documents ----
      if (!formData.patientId || !file || !formData.title) {
        setUploadStatus({ type: 'error', message: 'Please fill Patient ID, Title, and select a file' });
        setTimeout(() => setUploadStatus(null), 3000);
        return;
      }

      try {
        const base64Data = await convertFileToBase64(file);
        await saveDocumentToMedicalRecords(
          formData.patientId,
          formData.title,
          formData.description,
          base64Data,
          file.name
        );
        success = true;
      } catch (error) {
        console.error('Error saving document:', error);
        setUploadStatus({ type: 'error', message: 'Failed to save document. Please try again.' });
        setTimeout(() => setUploadStatus(null), 3000);
        return;
      }
    }

    if (success) {
      setUploadStatus({ type: 'success', message: 'Uploaded successfully! Patient can now view it in their medical records.' });
      setFile(null);
      setFormData({
        title: '',
        patientId: '',
        description: '',
        medicines: [{ name: '', dosage: '', frequency: '', duration: '' }],
        findings: '',
        diagnosis: '',
        conclusion: '',
      });
      setTimeout(() => setUploadStatus(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Upload & Manage Records</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Upload prescriptions, medical reports, or other documents</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-700 pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
              activeTab === tab.id
                ? 'text-white shadow-md'
                : 'bg-white text-gray-600 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-300'
            }`}
            style={activeTab === tab.id ? { backgroundColor: '#077cae' } : {}}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Status Message */}
      {uploadStatus && (
        <div className={`flex items-center gap-3 p-4 rounded-xl ${
          uploadStatus.type === 'success' ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'
        }`}>
          {uploadStatus.type === 'success' ? <CheckCircle className="h-5 w-5 text-emerald-600" /> : <X className="h-5 w-5 text-red-600" />}
          <p className={uploadStatus.type === 'success' ? 'text-emerald-800' : 'text-red-800'}>{uploadStatus.message}</p>
        </div>
      )}

      <Card className="border-0 shadow-md bg-white dark:bg-gray-800">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-gray-800 dark:text-white">
            {tabs.find(t => t.id === activeTab)?.label}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Common fields */}
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              placeholder="Patient ID *"
              value={formData.patientId}
              onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
            />
            <Input
              placeholder="Title / Description"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          {/* Prescription specific */}
          {activeTab === 'prescription' && (
            <div className="space-y-3">
              <p className="font-medium text-gray-700">Medicines</p>
              {formData.medicines.map((med, idx) => (
                <div key={idx} className="grid gap-2 md:grid-cols-4 p-3 border rounded-lg">
                  <Input placeholder="Medicine name *" value={med.name} onChange={(e) => handleMedicineChange(idx, 'name', e.target.value)} />
                  <Input placeholder="Dosage (e.g., 500mg)" value={med.dosage} onChange={(e) => handleMedicineChange(idx, 'dosage', e.target.value)} />
                  <Input placeholder="Frequency (e.g., twice daily)" value={med.frequency} onChange={(e) => handleMedicineChange(idx, 'frequency', e.target.value)} />
                  <Input placeholder="Duration (e.g., 5 days)" value={med.duration} onChange={(e) => handleMedicineChange(idx, 'duration', e.target.value)} />
                </div>
              ))}
              <Button variant="outline" onClick={handleAddMedicine}>+ Add Another Medicine</Button>
            </div>
          )}

          {/* Reports specific */}
          {activeTab === 'reports' && (
            <>
              <Textarea placeholder="Findings / Clinical Notes *" rows="3" value={formData.findings} onChange={(e) => setFormData({ ...formData, findings: e.target.value })} />
              <Input placeholder="Diagnosis" value={formData.diagnosis} onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })} />
              <Textarea placeholder="Conclusion / Recommendations" rows="2" value={formData.conclusion} onChange={(e) => setFormData({ ...formData, conclusion: e.target.value })} />
            </>
          )}

          {/* Other Documents: file upload + description */}
          {activeTab === 'other' && (
            <>
              <div 
                className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center transition"
                onMouseEnter={(e) => e.currentTarget.style.borderColor = '#077cae'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = '#d1d5db'}
              >
                <input type="file" onChange={handleFileChange} className="hidden" id="fileUpload" />
                <label htmlFor="fileUpload" className="cursor-pointer flex flex-col items-center gap-2">
                  <Upload className="h-8 w-8 text-gray-400" />
                  <p className="text-gray-600">Click to select file or drag and drop</p>
                  <p className="text-xs text-gray-400">PDF, JPG, PNG, DOCX (Max 10MB)</p>
                </label>
                {file && <p className="mt-2 text-sm" style={{ color: '#0072a2' }}>Selected: {file.name}</p>}
              </div>
              <Textarea placeholder="Additional description (optional)" rows="2" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </>
          )}

          <button
            onClick={handleSubmit}
            className="w-full py-2 rounded-lg text-white font-medium transition"
            style={{ backgroundColor: '#077cae' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#066699'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#077cae'}
          >
            Submit
          </button>
        </CardContent>
      </Card>
    </div>
  );
};

export default UploadReport;