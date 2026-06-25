import { useState } from 'react';
import { X, FlaskConical } from 'lucide-react';

const GATEWAY_URL = 'http://localhost:5000';

const LabRequestModal = ({ patient, doctorId, doctorName, onClose, onSuccess }) => {
  const [testName, setTestName] = useState('');
  const [urgency, setUrgency] = useState('Normal');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!testName.trim()) {
      setError('Test name is required');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const payload = {
        patientId: patient.id,
        patientName: patient.name,
        doctorId: doctorId,
        doctorName: doctorName,
        testName: testName,
        urgency: urgency,
        status: 'Pending'
      };
      const res = await fetch(`${GATEWAY_URL}/api/clinic/lab-tests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Failed to create lab request');
      const data = await res.json();
      if (onSuccess) onSuccess(data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-[#077cae]" />
            Request Lab Test
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Patient</label>
            <input
              type="text"
              value={patient.name}
              disabled
              className="w-full border border-gray-300 rounded-lg p-2 bg-gray-100"
            />
          </div>
          <div>
            <label htmlFor="testName" className="block text-sm font-medium text-gray-700 mb-1">
              Test Name *
            </label>
            <input
              id="testName"
              type="text"
              placeholder="e.g., Complete Blood Count, X-Ray, MRI"
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2"
              required
            />
          </div>
          <div>
            <label htmlFor="urgency" className="block text-sm font-medium text-gray-700 mb-1">
              Urgency
            </label>
            <select
              id="urgency"
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2"
            >
              <option value="Normal">Normal</option>
              <option value="Urgent">Urgent</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
          {error && <div className="text-red-600 text-sm">{error}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-[#077cae] text-white rounded-lg hover:bg-[#066699] disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LabRequestModal;
