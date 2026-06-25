import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Search } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import api from '../../services/api';

const SearchModal = ({ open, onOpenChange }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (debouncedQuery.length > 2) {
      api.get(`/search?q=${debouncedQuery}`).then(res => setResults(res.data));
    } else {
      setResults([]);
    }
  }, [debouncedQuery]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>Global Search</DialogTitle></DialogHeader>
        <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input placeholder="Search patients, cases, evidence..." className="pl-9" value={query} onChange={e => setQuery(e.target.value)} /></div>
        <div className="mt-4 space-y-2 max-h-96 overflow-y-auto">
          {results.map(item => (
            <div key={item.id} className="p-2 hover:bg-muted rounded cursor-pointer" onClick={() => { onOpenChange(false); window.location.href = `/${item.type}/${item.id}`; }}>
              <p className="font-medium">{item.title}</p>
              <p className="text-xs text-muted-foreground">{item.type} • {item.description}</p>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
export default SearchModal;
