import { useState } from 'react';
import { evidenceService } from '../../services/evidenceService';

const EvidenceUpload = ({ onUploadComplete }) => {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [investigationId, setInvestigationId] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return alert('Please select a file');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    formData.append('investigation_id', investigationId);
    setUploading(true);
    try {
      await evidenceService.upload(formData);
      alert('Upload successful');
      setFile(null);
      setTitle('');
      setInvestigationId('');
      onUploadComplete();
    } catch (err) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow space-y-4">
      <h3 className="font-semibold">Upload New Evidence</h3>
      <input type="text" placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} className="border p-2 rounded w-full" required />
      <input type="text" placeholder="Investigation ID" value={investigationId} onChange={e => setInvestigationId(e.target.value)} className="border p-2 rounded w-full" required />
      <input type="file" onChange={e => setFile(e.target.files[0])} className="border p-2 rounded w-full" accept="image/*,application/pdf" required />
      <button type="submit" disabled={uploading} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Upload</button>
    </form>
  );
};
export default EvidenceUpload;
