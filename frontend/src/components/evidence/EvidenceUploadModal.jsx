import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { useForm } from 'react-hook-form';
import { evidenceService } from '../../services/evidenceService';
import { toast } from '../ui/use-toast';

const EvidenceUploadModal = ({ open, onOpenChange, onSuccess }) => {
  const [file, setFile] = useState(null);
  const { register, handleSubmit, reset } = useForm();

  const onSubmit = async (data) => {
    if (!file) return toast({ title: 'Error', description: 'Please select a file', variant: 'destructive' });
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', data.title);
    formData.append('investigation_id', data.investigation_id);
    try {
      await evidenceService.upload(formData);
      toast({ title: 'Success', description: 'Evidence uploaded' });
      reset();
      setFile(null);
      onSuccess();
      onOpenChange(false);
    } catch (err) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Upload Evidence</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div><Label>Title</Label><Input {...register('title')} required /></div>
          <div><Label>Investigation ID</Label><Input {...register('investigation_id')} required /></div>
          <div><Label>File</Label><Input type="file" onChange={e => setFile(e.target.files[0])} accept="image/*,application/pdf" required /></div>
          <Button type="submit">Upload</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
export default EvidenceUploadModal;
