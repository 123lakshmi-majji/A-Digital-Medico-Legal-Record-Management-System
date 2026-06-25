import { useState, useEffect } from 'react';
import { FileText, Search, Filter, Download, Eye, Clock, CheckCircle2, Shield, FileWarning, FolderOpen, Upload, PlusCircle } from 'lucide-react';
import FooterMarquee from '../../components/FooterMarquee';
import { getUploadHistory, getMedicalRecords } from '../../services/localStorageService';
import { useNavigate } from 'react-router-dom';

const Documents = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('reports');
  const [searchTerm, setSearchTerm] = useState('');
  const [reports, setReports] = useState([]);
  const [records, setRecords] = useState([]);
  const [firDocuments, setFirDocuments] = useState([]);
  const [otherDocs, setOtherDocs] = useState([]);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = () => {
    const allUploads = getUploadHistory();
    setReports(allUploads.filter(doc => doc.category === 'case_document' || doc.category === 'medical_record'));
    setFirDocuments(allUploads.filter(doc => doc.category === 'fir'));
    setOtherDocs(allUploads.filter(doc => doc.category === 'identification' || doc.category === 'other'));
    setRecords(getMedicalRecords());
  };

  const tabs = [
    { id: 'reports', label: 'Patient Reports', icon: FileText, count: reports.length },
    { id: 'records', label: 'Medical Records', icon: FolderOpen, count: records.length },
    { id: 'fir', label: 'FIR Documents', icon: Shield, count: firDocuments.length },
    { id: 'other', label: 'Other Docs', icon: FileWarning, count: otherDocs.length }
  ];

  const getDocumentCard = (doc) => (
    <div key={doc.id} className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all p-4 border border-slate-100">
      <div className="flex items-start justify-between">
        <div className="p-2 bg-teal-50 rounded-lg"><FileText className="h-5 w-5 text-teal-600" /></div>
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${doc.status === 'Verified' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
          {doc.status === 'Verified' ? <CheckCircle2 className="inline h-3 w-3 mr-1" /> : <Clock className="inline h-3 w-3 mr-1" />}{doc.status || 'Verified'}
        </span>
      </div>
      <h3 className="font-semibold text-slate-800 mt-3">{doc.name}</h3>
      <p className="text-xs text-slate-500 mt-1">{doc.description || 'No description'}</p>
      <div className="flex justify-between items-center mt-2 text-xs text-slate-400">
        <span>{new Date(doc.uploadDate || doc.date).toLocaleDateString()}</span>
        <span>{doc.size ? (doc.size / 1024).toFixed(1) + ' KB' : 'N/A'}</span>
      </div>
      <div className="flex gap-3 mt-3 pt-3 border-t border-slate-100">
        <button className="text-teal-600 text-sm font-medium flex items-center gap-1"><Eye className="h-3 w-3" /> Preview</button>
        <button className="text-slate-600 text-sm font-medium flex items-center gap-1"><Download className="h-3 w-3" /> Download</button>
      </div>
    </div>
  );

  const getRecordCard = (record) => (
    <div key={record.id} className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all p-4 border border-slate-100">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-teal-50 rounded-lg"><FileText className="h-5 w-5 text-teal-600" /></div>
        <div className="flex-1">
          <h3 className="font-semibold text-slate-800">{record.title}</h3>
          <p className="text-xs text-slate-500">{record.date} • {record.doctor}</p>
          <p className="text-sm text-slate-600 mt-2 line-clamp-2">{record.summary}</p>
          <div className="flex gap-3 mt-3">
            <button className="text-teal-600 text-xs font-medium">View Details</button>
            <button className="text-slate-600 text-xs font-medium">Download</button>
          </div>
        </div>
      </div>
    </div>
  );

  const EmptyState = ({ type, onUpload }) => (
    <div className="bg-white rounded-xl p-12 text-center">
      <div className="w-20 h-20 mx-auto mb-4 bg-teal-50 rounded-full flex items-center justify-center">
        <FileText className="h-10 w-10 text-teal-400" />
      </div>
      <h3 className="text-lg font-semibold text-gray-800 mb-2">No {type} yet</h3>
      <p className="text-gray-500 mb-6 max-w-md mx-auto">
        Upload your {type.toLowerCase()} to keep all your medical and legal documents organized in one place.
      </p>
      <button
        onClick={onUpload}
        className="inline-flex items-center gap-2 px-5 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition"
      >
        <Upload className="h-4 w-4" />
        Upload {type}
      </button>
    </div>
  );

  const renderContent = () => {
    const onUpload = () => navigate('/patient/upload');
    
    if (activeTab === 'reports') {
      if (reports.length === 0) return <EmptyState type="Reports" onUpload={onUpload} />;
      return <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{reports.map(getDocumentCard)}</div>;
    }
    if (activeTab === 'records') {
      if (records.length === 0) return <EmptyState type="Medical Records" onUpload={onUpload} />;
      return <div className="grid gap-4 md:grid-cols-2">{records.map(getRecordCard)}</div>;
    }
    if (activeTab === 'fir') {
      if (firDocuments.length === 0) return <EmptyState type="FIR Documents" onUpload={onUpload} />;
      return <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{firDocuments.map(getDocumentCard)}</div>;
    }
    if (otherDocs.length === 0) return <EmptyState type="Other Documents" onUpload={onUpload} />;
    return <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{otherDocs.map(getDocumentCard)}</div>;
  };

  return (
    <div className="ml-0 md:ml-64 min-h-screen bg-green-100">
      <div className="p-6 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">📄 Document Center</h1>
          <p className="text-sm text-gray-600 mt-1">Manage patient reports, medical records, FIR documents and more</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search documents..." 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500" 
            />
          </div>
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-gray-700">
            <Filter className="h-4 w-4" />Filter
          </button>
        </div>
        
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          {tabs.map(tab => (
            <button 
              key={tab.id} 
              onClick={() => setActiveTab(tab.id)} 
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${activeTab === tab.id ? 'bg-teal-600 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'}`}>{tab.count}</span>
            </button>
          ))}
        </div>
        
        <div>{renderContent()}</div>
        
        <FooterMarquee />
      </div>

    </div>
  );
};

export default Documents;
