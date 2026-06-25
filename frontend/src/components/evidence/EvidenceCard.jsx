import { useState } from 'react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Eye, Download, CheckCircle, XCircle, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { evidenceService } from '../../services/evidenceService';

const EvidenceCard = ({ evidence, onRefresh }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleApprove = async () => {
    if (window.confirm('Approve this evidence?')) {
      setLoading(true);
      await evidenceService.approve(evidence.id, 'Approved by legal authority');
      onRefresh();
      setLoading(false);
    }
  };

  const handleReject = async () => {
    const reason = prompt('Rejection reason:');
    if (reason) {
      setLoading(true);
      await evidenceService.reject(evidence.id, reason);
      onRefresh();
      setLoading(false);
    }
  };

  return (
    <motion.div whileHover={{ y: -5 }} transition={{ type: 'spring', stiffness: 300 }}>
      <Card className="overflow-hidden rounded-2xl border-0 shadow-lg">
        <div className="h-32 bg-gradient-to-r from-primary/20 to-secondary/20 flex items-center justify-center">
          {evidence.file_type?.startsWith('image/') ? <img src={evidence.file_url} alt={evidence.title} className="h-full w-full object-cover" /> : <FileText className="w-12 h-12 text-primary" />}
        </div>
        <CardContent className="p-4">
          <div className="flex justify-between items-start"><h3 className="font-semibold truncate">{evidence.title}</h3><Badge variant={evidence.status === 'approved' ? 'success' : evidence.status === 'rejected' ? 'destructive' : 'secondary'}>{evidence.status}</Badge></div>
          <p className="text-xs text-muted-foreground mt-1">Uploaded: {new Date(evidence.uploaded_at).toLocaleDateString()}</p>
          <div className="flex gap-2 mt-3">
            <Button size="sm" variant="outline" onClick={() => navigate(`/viewer/${evidence.id}`)}><Eye size={14} /> Preview</Button>
            <Button size="sm" variant="outline"><Download size={14} /> Download</Button>
            {evidence.status === 'pending' && (
              <>
                <Button size="sm" variant="default" onClick={handleApprove} disabled={loading} className="bg-green-600"><CheckCircle size={14} /></Button>
                <Button size="sm" variant="destructive" onClick={handleReject} disabled={loading}><XCircle size={14} /></Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};
export default EvidenceCard;
