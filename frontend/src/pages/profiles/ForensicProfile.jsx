import React, { useState, useEffect, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Mail, Phone, Microscope, FlaskConical, Award, Calendar,
  Camera, ChevronLeft, Edit2, Save, X, BadgeCheck,
  Building, MapPin, Briefcase, Clock, Key, Users, Shield,
  FileText, Activity, CheckCircle
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useAuth } from '../../hooks/useAuth';
import { loadProfile, saveProfile } from '../../utils/profileStorage';

// ----- Constants (unchanged) -----
const SPECIALIZATION_OPTIONS = [
  { value: 'Forensic Medicine', label: 'Forensic Medicine' },
  { value: 'DNA Analysis', label: 'DNA Analysis' },
  { value: 'Toxicology', label: 'Toxicology' },
  { value: 'Fingerprint Examination', label: 'Fingerprint Examination' },
  { value: 'Ballistics', label: 'Ballistics' },
  { value: 'Cyber Forensics', label: 'Cyber Forensics' },
  { value: 'Document Examination', label: 'Document Examination' },
  { value: 'Crime Scene Investigation', label: 'Crime Scene Investigation' }
];

const EMPLOYMENT_STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
  { value: 'Suspended', label: 'Suspended' }
];

const ROLE_OPTIONS = [
  { value: 'Forensic Expert', label: 'Forensic Expert' },
  { value: 'Laboratory Technician', label: 'Laboratory Technician' },
  { value: 'Senior Analyst', label: 'Senior Analyst' },
  { value: 'Lab Director', label: 'Lab Director' },
  { value: 'Administrator', label: 'Administrator' }
];

const ACCOUNT_STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' }
];

// ----- Image compression helper (unchanged) -----
const compressImage = (file, maxWidth = 200, quality = 0.7) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = (maxWidth / width) * height;
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
};

// ----- Helper: generate random Forensic ID -----
const generateForensicId = () => {
  const prefix = 'FOR';
  const random = Math.floor(10000 + Math.random() * 90000);
  return `${prefix}${random}`;
};

// ----- Memoised Field Component (with custom comparator) -----
const Field = memo(({ 
  label, name, value, type, icon: Icon, options, 
  isEditing, onChange, placeholder, readOnly 
}) => {
  const isSelect = type === 'select';
  const isTextarea = type === 'textarea';
  const isDisabled = !isEditing || readOnly;

  if (isSelect && options) {
    return (
      <div className="space-y-1">
        <Label className="text-sm font-medium text-gray-700">{label}</Label>
        <div className="relative">
          {Icon && <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />}
          <select
            name={name}
            value={value}
            onChange={onChange}
            disabled={isDisabled}
            className={`w-full pl-10 pr-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-sm ${!Icon ? 'pl-3' : ''} ${isDisabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
          >
            <option value="">Select</option>
            {options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  if (isTextarea) {
    return (
      <div className="space-y-1">
        <Label className="text-sm font-medium text-gray-700">{label}</Label>
        <div className="relative">
          {Icon && <Icon className="absolute left-3 top-3 h-4 w-4 text-gray-400" />}
          <textarea
            name={name}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            disabled={isDisabled}
            rows={2}
            className={`w-full pl-10 pr-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-sm ${!Icon ? 'pl-3' : ''} ${isDisabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <Label className="text-sm font-medium text-gray-700">{label}</Label>
      <div className="relative">
        {Icon && <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />}
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={isDisabled}
          className={`w-full pl-10 pr-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-violet-500 focus:border-violet-500 text-sm ${!Icon ? 'pl-3' : ''} ${isDisabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
        />
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  // Only re‑render if these specific props change
  return (
    prevProps.value === nextProps.value &&
    prevProps.isEditing === nextProps.isEditing &&
    prevProps.readOnly === nextProps.readOnly &&
    prevProps.label === nextProps.label &&
    prevProps.name === nextProps.name &&
    prevProps.type === nextProps.type &&
    prevProps.placeholder === nextProps.placeholder &&
    prevProps.options === nextProps.options &&
    prevProps.icon === nextProps.icon &&
    prevProps.onChange === nextProps.onChange
  );
});

// ----- Main Component -----
const ForensicProfile = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Get user email (used as unique identifier)
  const userEmail = user?.email || user?.officialEmail || 'forensic@default.com';

  // Initialise with user data or localStorage (user-specific)
  const [formData, setFormData] = useState(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const defaultData = {
      forensicId: generateForensicId(),
      fullName: user?.full_name || user?.name || '',
      employeeId: user?.employeeId || '',
      designation: user?.designation || '',
      specialization: user?.specialization || '',
      department: user?.department || '',
      photograph: user?.photograph || user?.profilePhoto || '',
      qualification: user?.qualification || '',
      licenseNumber: user?.licenseNumber || '',
      yearsExperience: user?.yearsExperience || 0,
      areaOfExpertise: user?.areaOfExpertise || '',
      specializationExamples: user?.specializationExamples || '',
      labName: user?.labName || '',
      departmentName: user?.departmentName || '',
      labAddress: user?.labAddress || '',
      district: user?.district || '',
      state: user?.state || '',
      officialEmail: user?.officialEmail || user?.email || '',
      mobileNumber: user?.mobileNumber || user?.phone || '',
      officeContact: user?.officeContact || '',
      joiningDate: user?.joiningDate || today,
      employmentStatus: user?.employmentStatus || 'Active',
      role: user?.role || '',
      username: user?.username || '',
      lastLogin: user?.lastLogin || now.toLocaleString(),
      accountStatus: user?.accountStatus || 'Active',
      bio: user?.bio || 'Dedicated forensic specialist with expertise in crime scene investigation and laboratory analysis.'
    };
    // Load saved profile for this user
    const saved = loadProfile('forensic', userEmail);
    if (saved && Object.keys(saved).length > 0) {
      return saved;
    }
    return defaultData;
  });

  // Persist to localStorage (user-specific)
  useEffect(() => {
    saveProfile('forensic', userEmail, formData);
  }, [formData, userEmail]);

  // Stable change handler
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  }, []);

  // Handle file upload
  const handleFileUpload = useCallback(async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setFormData(prev => ({ ...prev, photograph: compressed }));
      setMessage({ type: 'success', text: 'Photo uploaded successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (err) {
      console.error('Upload error:', err);
      setMessage({ type: 'error', text: 'Failed to compress image.' });
    }
  }, []);

  const handleSave = useCallback(() => {
    // Update user context if available
    if (updateUser) {
      updateUser(formData);
    }
    // Save to user-specific key already done by useEffect
    setMessage({ type: 'success', text: 'Forensic profile saved successfully!' });
    setIsEditing(false);
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  }, [formData, updateUser]);

  const handleCancel = useCallback(() => {
    // Reload from saved profile
    const saved = loadProfile('forensic', userEmail);
    if (saved && Object.keys(saved).length > 0) {
      setFormData(saved);
    } else {
      // If nothing saved, fallback to default (user data)
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      setFormData({
        forensicId: generateForensicId(),
        fullName: user?.full_name || user?.name || '',
        employeeId: user?.employeeId || '',
        designation: user?.designation || '',
        specialization: user?.specialization || '',
        department: user?.department || '',
        photograph: user?.photograph || user?.profilePhoto || '',
        qualification: user?.qualification || '',
        licenseNumber: user?.licenseNumber || '',
        yearsExperience: user?.yearsExperience || 0,
        areaOfExpertise: user?.areaOfExpertise || '',
        specializationExamples: user?.specializationExamples || '',
        labName: user?.labName || '',
        departmentName: user?.departmentName || '',
        labAddress: user?.labAddress || '',
        district: user?.district || '',
        state: user?.state || '',
        officialEmail: user?.officialEmail || user?.email || '',
        mobileNumber: user?.mobileNumber || user?.phone || '',
        officeContact: user?.officeContact || '',
        joiningDate: user?.joiningDate || today,
        employmentStatus: user?.employmentStatus || 'Active',
        role: user?.role || '',
        username: user?.username || '',
        lastLogin: user?.lastLogin || now.toLocaleString(),
        accountStatus: user?.accountStatus || 'Active',
        bio: user?.bio || 'Dedicated forensic specialist with expertise in crime scene investigation and laboratory analysis.'
      });
    }
    setIsEditing(false);
    setMessage({ type: '', text: '' });
  }, [user, userEmail]);

  // ----- Section wrapper (violet icons) -----
  const Section = ({ title, icon: Icon, children }) => (
    <div className="mb-6">
      <h3 className="text-md font-semibold flex items-center gap-2 text-gray-700 border-b pb-2 mb-3">
        <Icon className="h-5 w-5 text-violet-600" /> {title}
      </h3>
      <div className="grid md:grid-cols-2 gap-x-6 gap-y-3">
        {children}
      </div>
    </div>
  );

  // ----- Field definitions -----
  const fieldGroups = {
    basic: [
      { label: 'Forensic ID', name: 'forensicId', type: 'text', icon: null, readOnly: false },
      { label: 'Full Name', name: 'fullName', type: 'text', icon: User },
      { label: 'Employee ID', name: 'employeeId', type: 'text', icon: BadgeCheck },
      { label: 'Designation', name: 'designation', type: 'text', icon: Briefcase },
      { label: 'Specialization', name: 'specialization', type: 'select', icon: Microscope, options: SPECIALIZATION_OPTIONS },
      { label: 'Department', name: 'department', type: 'text', icon: Building }
    ],
    professional: [
      { label: 'Qualification', name: 'qualification', type: 'text', icon: Award },
      { label: 'License/Certification Number', name: 'licenseNumber', type: 'text', icon: FileText },
      { label: 'Years of Experience', name: 'yearsExperience', type: 'number', icon: Calendar },
      { label: 'Area of Expertise', name: 'areaOfExpertise', type: 'text', icon: Microscope },
      { label: 'Specialization Examples', name: 'specializationExamples', type: 'text', icon: FlaskConical }
    ],
    organization: [
      { label: 'Laboratory Name', name: 'labName', type: 'text', icon: FlaskConical },
      { label: 'Department Name', name: 'departmentName', type: 'text', icon: Building },
      { label: 'Laboratory Address', name: 'labAddress', type: 'text', icon: MapPin },
      { label: 'District', name: 'district', type: 'text', icon: MapPin },
      { label: 'State', name: 'state', type: 'text', icon: MapPin }
    ],
    contact: [
      { label: 'Official Email', name: 'officialEmail', type: 'email', icon: Mail },
      { label: 'Mobile Number', name: 'mobileNumber', type: 'tel', icon: Phone },
      { label: 'Office Contact Number', name: 'officeContact', type: 'tel', icon: Phone }
    ],
    administrative: [
      { label: 'Joining Date', name: 'joiningDate', type: 'date', icon: Calendar },
      { label: 'Employment Status', name: 'employmentStatus', type: 'select', icon: Activity, options: EMPLOYMENT_STATUS_OPTIONS },
      { label: 'Role', name: 'role', type: 'select', icon: Users, options: ROLE_OPTIONS }
    ],
    account: [
      { label: 'Username', name: 'username', type: 'text', icon: User },
      { label: 'Last Login', name: 'lastLogin', type: 'text', icon: Clock, readOnly: true },
      { label: 'Account Status', name: 'accountStatus', type: 'select', icon: Shield, options: ACCOUNT_STATUS_OPTIONS }
    ]
  };

  return (
    <div className="min-h-screen py-8 px-4 md:px-8 bg-gradient-to-br from-violet-100 via-purple-100 to-violet-100">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header with Back Button */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate('/forensic')}
            className="p-2 rounded-lg hover:bg-white/50 transition-colors"
            aria-label="Back to Dashboard"
          >
            <ChevronLeft className="h-6 w-6 text-gray-700" />
          </button>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-violet-700">Forensic Workspace</p>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800">Forensic Profile</h1>
            <p className="text-gray-600 mt-1">Manage your forensic and laboratory credentials</p>
          </div>
        </div>

        {/* Messages */}
        {message.text && (
          <div className={`mb-4 p-3 rounded-lg ${
            message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}>
            {message.text}
          </div>
        )}

        {/* Profile Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Card – Avatar & Bio (violet background) */}
          <Card className="border-0 shadow-xl bg-violet-50/90 rounded-2xl overflow-hidden border border-violet-200">
            <div className="relative h-24 bg-gradient-to-r from-violet-700 to-purple-700">
              <div className="absolute -bottom-10 left-1/2 transform -translate-x-1/2">
                <div className="w-20 h-20 rounded-full bg-white p-1 shadow-lg relative">
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-violet-700 to-purple-700 flex items-center justify-center text-white text-2xl font-bold overflow-hidden">
                    {formData.photograph ? (
                      <img 
                        src={formData.photograph} 
                        alt="Forensic Expert" 
                        className="w-full h-full object-cover rounded-full" 
                      />
                    ) : (
                      formData.fullName?.charAt(0) || 'F'
                    )}
                  </div>
                  {isEditing && (
                    <label className="absolute bottom-0 right-0 bg-white rounded-full p-0.5 cursor-pointer shadow-md hover:bg-gray-100 transition">
                      <Camera className="h-3.5 w-3.5 text-violet-700" />
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleFileUpload} 
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
            <CardContent className="pt-12 pb-4 text-center">
              <h2 className="text-lg font-bold text-gray-800">{formData.fullName || 'Forensic Expert'}</h2>
              <p className="text-xs text-gray-500 capitalize mt-0.5">{formData.designation || 'Specialist'}</p>
              <div className="mt-2 flex justify-center">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                  formData.employmentStatus === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  <CheckCircle className="h-3 w-3 mr-1" /> {formData.employmentStatus || 'Active'}
                </span>
              </div>
              <div className="mt-3 pt-2 border-t border-violet-200">
                <p className="text-xs text-gray-600 italic line-clamp-2">{formData.bio}</p>
              </div>
              <div className="mt-3 flex flex-col gap-1.5">
                <Button
                  variant="outline"
                  onClick={() => setIsEditing(!isEditing)}
                  className="w-full flex items-center justify-center gap-1.5 border-violet-700 text-violet-700 hover:bg-violet-700 hover:text-white transition text-sm py-1.5"
                >
                  {isEditing ? <X className="h-3.5 w-3.5" /> : <Edit2 className="h-3.5 w-3.5" />}
                  {isEditing ? 'Cancel Editing' : 'Edit Profile'}
                </Button>
                {isEditing && (
                  <Button
                    onClick={handleSave}
                    className="w-full bg-violet-700 hover:bg-violet-800 text-white flex items-center justify-center gap-1.5 text-sm py-1.5"
                  >
                    <Save className="h-3.5 w-3.5" /> Save Changes
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Right Card – Detailed Info (violet background) */}
          <Card className="lg:col-span-2 border-0 shadow-xl bg-violet-50/90 rounded-2xl border border-violet-200">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 border-b border-violet-200 pb-4 mb-5">
                <Microscope className="h-6 w-6 text-violet-600" />
                <h3 className="text-lg font-semibold text-gray-800">Forensic Details</h3>
              </div>

              <div className="space-y-5">
                <Section title="Basic Information" icon={User}>
                  {fieldGroups.basic.map(field => (
                    <Field
                      key={field.name}
                      label={field.label}
                      name={field.name}
                      value={formData[field.name] ?? ''}
                      type={field.type}
                      icon={field.icon}
                      options={field.options}
                      isEditing={isEditing}
                      onChange={handleChange}
                      readOnly={field.readOnly || false}
                    />
                  ))}
                </Section>

                <Section title="Professional Information" icon={Award}>
                  {fieldGroups.professional.map(field => (
                    <Field
                      key={field.name}
                      label={field.label}
                      name={field.name}
                      value={formData[field.name] ?? ''}
                      type={field.type}
                      icon={field.icon}
                      isEditing={isEditing}
                      onChange={handleChange}
                      readOnly={field.readOnly || false}
                    />
                  ))}
                </Section>

                <Section title="Organization Details" icon={Building}>
                  {fieldGroups.organization.map(field => (
                    <Field
                      key={field.name}
                      label={field.label}
                      name={field.name}
                      value={formData[field.name] ?? ''}
                      type={field.type}
                      icon={field.icon}
                      isEditing={isEditing}
                      onChange={handleChange}
                      readOnly={field.readOnly || false}
                    />
                  ))}
                </Section>

                <Section title="Contact Information" icon={Phone}>
                  {fieldGroups.contact.map(field => (
                    <Field
                      key={field.name}
                      label={field.label}
                      name={field.name}
                      value={formData[field.name] ?? ''}
                      type={field.type}
                      icon={field.icon}
                      isEditing={isEditing}
                      onChange={handleChange}
                      readOnly={field.readOnly || false}
                    />
                  ))}
                </Section>

                <Section title="Administrative Information" icon={Briefcase}>
                  {fieldGroups.administrative.map(field => (
                    <Field
                      key={field.name}
                      label={field.label}
                      name={field.name}
                      value={formData[field.name] ?? ''}
                      type={field.type}
                      icon={field.icon}
                      options={field.options}
                      isEditing={isEditing}
                      onChange={handleChange}
                      readOnly={field.readOnly || false}
                    />
                  ))}
                </Section>

                <Section title="Account Information" icon={Key}>
                  {fieldGroups.account.map(field => (
                    <Field
                      key={field.name}
                      label={field.label}
                      name={field.name}
                      value={formData[field.name] ?? ''}
                      type={field.type}
                      icon={field.icon}
                      options={field.options}
                      isEditing={isEditing}
                      onChange={handleChange}
                      readOnly={field.readOnly || false}
                    />
                  ))}
                </Section>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Additional Info Card (violet background) */}
        <Card className="border-0 shadow-lg bg-violet-50/90 rounded-2xl border border-violet-200">
          <CardContent className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-violet-100 rounded-full">
                <Shield className="h-5 w-5 text-violet-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">Forensic Lab Standards</p>
                <p className="text-xs text-gray-500">Accredited by NABL | ISO 17025:2017</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Clock className="h-4 w-4" />
              Last profile update: {new Date().toLocaleDateString()}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ForensicProfile;