import { useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';

const DocumentViewer = () => {
  const { id } = useParams();

  return (
    <div className="p-6">
      <Card>
        <CardHeader>
          <CardTitle>Document Viewer</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          Preview area for document or evidence ID: {id}
        </CardContent>
      </Card>
    </div>
  );
};

export default DocumentViewer;
