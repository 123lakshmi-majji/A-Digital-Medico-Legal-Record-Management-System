import { evidenceService } from '../../services/evidenceService';

const EvidenceTable = ({ data, onRefresh }) => {
  const handleApprove = async (id) => {
    const notes = prompt('Approval notes:');
    if (notes) await evidenceService.approve(id, notes);
    onRefresh();
  };
  const handleReject = async (id) => {
    const notes = prompt('Rejection reason:');
    if (notes) await evidenceService.reject(id, notes);
    onRefresh();
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full bg-white border">
        <thead>
          <tr className="bg-gray-200">
            <th className="p-2 border">ID</th><th>Title</th><th>Status</th><th>Uploaded At</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.map(item => (
            <tr key={item.id} className="border-t">
              <td className="p-2">{item.id}</td>
              <td>{item.title}</td>
              <td><span className={`px-2 py-1 rounded text-xs ${item.status === 'approved' ? 'bg-green-200' : item.status === 'rejected' ? 'bg-red-200' : 'bg-yellow-200'}`}>{item.status}</span></td>
              <td>{new Date(item.uploaded_at).toLocaleDateString()}</td>
              <td>
                {item.status === 'pending' && (
                  <>
                    <button onClick={() => handleApprove(item.id)} className="bg-green-500 text-white px-2 py-1 rounded mr-2">Approve</button>
                    <button onClick={() => handleReject(item.id)} className="bg-red-500 text-white px-2 py-1 rounded">Reject</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
export default EvidenceTable;
