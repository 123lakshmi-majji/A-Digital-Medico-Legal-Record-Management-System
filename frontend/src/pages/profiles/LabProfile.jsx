import React, { useState, useEffect, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Mail, Phone, Calendar, MapPin, Shield, Microscope,
  Briefcase, Building, Activity, FileText, Edit2,
  Save, X, Heart, Clock, CheckCircle, ChevronLeft, Camera,
  Users, GraduationCap
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useAuth } from '../../hooks/useAuth';
import { loadProfile, saveProfile } from '../../utils/profileStorage';

// ----- Constants (unchanged) -----
const GENDER_OPTIONS = [
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Other', label: 'Other' }
];

const DEPARTMENT_OPTIONS = [
  { value: 'Clinical Laboratory', label: 'Clinical Laboratory' },
  { value: 'Pathology', label: 'Pathology' },
  { value: 'Microbiology', label: 'Microbiology' },
  { value: 'Biochemistry', label: 'Biochemistry' },
  { value: 'Hematology', label: 'Hematology' },
  { value: 'Immunology', label: 'Immunology' },
  { value: 'Genetics', label: 'Genetics' },
  { value: 'Toxicology', label: 'Toxicology' }
];

const SPECIALIZATION_OPTIONS = [
  { value: 'Clinical Biochemistry', label: 'Clinical Biochemistry' },
  { value: 'Hematology', label: 'Hematology' },
  { value: 'Microbiology', label: 'Microbiology' },
  { value: 'Immunology', label: 'Immunology' },
  { value: 'Pathology', label: 'Pathology' },
  { value: 'Molecular Biology', label: 'Molecular Biology' },
  { value: 'Genetics', label: 'Genetics' },
  { value: 'Toxicology', label: 'Toxicology' },
  { value: 'Other', label: 'Other' }
];

const STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
  { value: 'Suspended', label: 'Suspended' }
];

const ROLE_OPTIONS = [
  { value: 'Lab Technician', label: 'Lab Technician' },
  { value: 'Senior Technician', label: 'Senior Technician' },
  { value: 'Lab Supervisor', label: 'Lab Supervisor' },
  { value: 'Lab Manager', label: 'Lab Manager' },
  { value: 'Pathologist', label: 'Pathologist' },
  { value: 'Administrator', label: 'Administrator' }
];

const blueAccent = '#077cae';

// ----- Image compression helper -----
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

// ----- Helper: generate random Employee ID -----
const generateEmployeeId = () => {
  const prefix = 'LAB';
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${random}`;
};

// ----- Memoised Field Component (unchanged) -----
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
            className={`w-full pl-10 pr-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-[#077cae] focus:border-[#077cae] text-sm ${!Icon ? 'pl-3' : ''} ${isDisabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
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
            className={`w-full pl-10 pr-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-[#077cae] focus:border-[#077cae] text-sm ${!Icon ? 'pl-3' : ''} ${isDisabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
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
          className={`w-full pl-10 pr-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-[#077cae] focus:border-[#077cae] text-sm ${!Icon ? 'pl-3' : ''} ${isDisabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
        />
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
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
const LabProfile = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Get user email (used as unique identifier)
  const userEmail = user?.email || 'lab@default.com';

  // Initialise with user data or localStorage (user‑specific)
  const [formData, setFormData] = useState(() => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const defaultData = {
      name: user?.name || user?.full_name || '',
      email: user?.email || '',
      phone: user?.phone || user?.phone_number || '',
      employeeId: user?.employeeId || generateEmployeeId(),
      gender: user?.gender || '',
      dateOfBirth: user?.dateOfBirth || '',
      nationality: user?.nationality || '',
      address: user?.address || '',
      department: user?.department || 'Clinical Laboratory',
      qualification: user?.qualification || 'M.Sc. Medical Lab Technology',
      specialization: user?.specialization || 'Clinical Biochemistry',
      labName: user?.labName || 'MediLex Central Lab',
      joiningDate: user?.joiningDate || today,
      employmentStatus: user?.employmentStatus || 'Active',
      role: user?.role || 'Lab Technician',
      username: user?.username || '',
      lastLogin: user?.lastLogin || new Date().toLocaleString(),
      bio: user?.bio || 'Dedicated lab specialist with expertise in diagnostic testing and quality control.',
      profilePhoto: user?.profilePhoto || ''
    };
    // Load saved profile for this user
    const saved = loadProfile('lab', userEmail);
    if (saved && Object.keys(saved).length > 0) {
      return saved;
    }
    return defaultData;
  });

  // Persist to localStorage (user‑specific)
  useEffect(() => {
    saveProfile('lab', userEmail, formData);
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
      setFormData(prev => ({ ...prev, profilePhoto: compressed }));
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
    // Save to user‑specific key already done by useEffect
    setMessage({ type: 'success', text: 'Profile updated successfully!' });
    setIsEditing(false);
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  }, [formData, updateUser]);

  const handleCancel = useCallback(() => {
    // Reload from saved profile
    const saved = loadProfile('lab', userEmail);
    if (saved && Object.keys(saved).length > 0) {
      setFormData(saved);
    } else {
      // If nothing saved, fallback to default (user data)
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      setFormData({
        name: user?.name || user?.full_name || '',
        email: user?.email || '',
        phone: user?.phone || user?.phone_number || '',
        employeeId: user?.employeeId || generateEmployeeId(),
        gender: user?.gender || '',
        dateOfBirth: user?.dateOfBirth || '',
        nationality: user?.nationality || '',
        address: user?.address || '',
        department: user?.department || 'Clinical Laboratory',
        qualification: user?.qualification || 'M.Sc. Medical Lab Technology',
        specialization: user?.specialization || 'Clinical Biochemistry',
        labName: user?.labName || 'MediLex Central Lab',
        joiningDate: user?.joiningDate || today,
        employmentStatus: user?.employmentStatus || 'Active',
        role: user?.role || 'Lab Technician',
        username: user?.username || '',
        lastLogin: user?.lastLogin || new Date().toLocaleString(),
        bio: user?.bio || 'Dedicated lab specialist with expertise in diagnostic testing and quality control.',
        profilePhoto: user?.profilePhoto || ''
      });
    }
    setIsEditing(false);
    setMessage({ type: '', text: '' });
  }, [user, userEmail]);

  // ----- Section helper -----
  const Section = ({ title, icon: Icon, children }) => (
    <div className="mb-6">
      <h3 className="text-md font-semibold flex items-center gap-2 text-gray-700 border-b pb-2 mb-3">
        <Icon className="h-5 w-5 text-[#077cae]" /> {title}
      </h3>
      <div className="grid md:grid-cols-2 gap-x-6 gap-y-3">
        {children}
      </div>
    </div>
  );

  // ----- Field definitions -----
  const fieldGroups = {
    basic: [
      { label: 'Full Name', name: 'name', type: 'text', icon: User },
      { label: 'Email', name: 'email', type: 'email', icon: Mail },
      { label: 'Employee ID', name: 'employeeId', type: 'text', icon: FileText, readOnly: false },
      { label: 'Gender', name: 'gender', type: 'select', icon: Users, options: GENDER_OPTIONS },
      { label: 'Date of Birth', name: 'dateOfBirth', type: 'date', icon: Calendar },
      { label: 'Nationality', name: 'nationality', type: 'text', icon: MapPin },
      { label: 'Address', name: 'address', type: 'textarea', icon: MapPin }
    ],
    professional: [
      { label: 'Department', name: 'department', type: 'select', icon: Building, options: DEPARTMENT_OPTIONS },
      { label: 'Qualification', name: 'qualification', type: 'text', icon: GraduationCap },
      { label: 'Specialization', name: 'specialization', type: 'select', icon: Activity, options: SPECIALIZATION_OPTIONS },
      { label: 'Laboratory / Hospital', name: 'labName', type: 'text', icon: Microscope },
      { label: 'Joining Date', name: 'joiningDate', type: 'date', icon: Calendar },
      { label: 'Role', name: 'role', type: 'select', icon: Users, options: ROLE_OPTIONS },
      { label: 'Employment Status', name: 'employmentStatus', type: 'select', icon: Shield, options: STATUS_OPTIONS }
    ],
    account: [
      { label: 'Username', name: 'username', type: 'text', icon: User },
      { label: 'Last Login', name: 'lastLogin', type: 'text', icon: Clock, readOnly: true },
      { label: 'Phone Number', name: 'phone', type: 'tel', icon: Phone }
    ]
  };

  return (
    <div className="min-h-screen py-8 px-4 md:px-8 bg-[#ceebf7]">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header with Back Button */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate('/lab')}
            className="p-2 rounded-lg hover:bg-white/50 transition-colors"
            aria-label="Back to Dashboard"
          >
            <ChevronLeft className="h-6 w-6 text-gray-700" />
          </button>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#077cae]">Laboratory Workspace</p>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800">My Professional Profile</h1>
            <p className="text-gray-600 mt-1">Manage your credentials and laboratory information</p>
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
          {/* Left Card – Avatar & Bio (Compact) */}
          <Card className="border-0 shadow-xl bg-white rounded-2xl overflow-hidden">
            <div className="relative h-24 bg-gradient-to-r from-[#077cae] to-[#0ba2c0]">
              <div className="absolute -bottom-10 left-1/2 transform -translate-x-1/2">
                <div className="w-20 h-20 rounded-full bg-white p-1 shadow-lg relative">
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-[#077cae] to-[#0ba2c0] flex items-center justify-center text-white text-2xl font-bold overflow-hidden">
                    {formData.profilePhoto ? (
                      <img 
                        src={formData.profilePhoto} 
                        alt="Lab Specialist" 
                        className="w-full h-full object-cover rounded-full" 
                      />
                    ) : (
                      formData.name?.charAt(0) || 'L'
                    )}
                  </div>
                  {isEditing && (
                    <label className="absolute bottom-0 right-0 bg-white rounded-full p-0.5 cursor-pointer shadow-md hover:bg-gray-100 transition">
                      <Camera className="h-3.5 w-3.5 text-[#077cae]" />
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
              <h2 className="text-lg font-bold text-gray-800">{formData.name || 'Lab Specialist'}</h2>
              <p className="text-xs text-gray-500 capitalize mt-0.5">{formData.role || 'Laboratory Specialist'}</p>
              <div className="mt-2 flex justify-center">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                  formData.employmentStatus === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  <CheckCircle className="h-3 w-3 mr-1" /> {formData.employmentStatus || 'Active'}
                </span>
              </div>
              <div className="mt-3 pt-2 border-t">
                <p className="text-xs text-gray-600 italic line-clamp-2">{formData.bio}</p>
              </div>
              <div className="mt-3 flex flex-col gap-1.5">
                <Button
                  variant="outline"
                  onClick={() => setIsEditing(!isEditing)}
                  className="w-full flex items-center justify-center gap-1.5 border-[#077cae] text-[#077cae] hover:bg-[#077cae] hover:text-white transition text-sm py-1.5"
                >
                  {isEditing ? <X className="h-3.5 w-3.5" /> : <Edit2 className="h-3.5 w-3.5" />}
                  {isEditing ? 'Cancel Editing' : 'Edit Profile'}
                </Button>
                {isEditing && (
                  <Button
                    onClick={handleSave}
                    className="w-full bg-[#077cae] hover:bg-[#066699] text-white flex items-center justify-center gap-1.5 text-sm py-1.5"
                  >
                    <Save className="h-3.5 w-3.5" /> Save Changes
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Right Card – Detailed Info */}
          <Card className="lg:col-span-2 border-0 shadow-xl bg-white rounded-2xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 border-b pb-4 mb-5">
                <Microscope className="h-6 w-6 text-[#077cae]" />
                <h3 className="text-lg font-semibold text-gray-800">Professional Details</h3>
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

                <Section title="Professional Information" icon={Briefcase}>
                  {fieldGroups.professional.map(field => (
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

                <Section title="Account Information" icon={Shield}>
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

        {/* Additional Info Card */}
        <Card className="border-0 shadow-lg bg-white rounded-2xl">
          <CardContent className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#077cae]/10 rounded-full">
                <Heart className="h-5 w-5 text-[#077cae]" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">Lab Quality Standard</p>
                <p className="text-xs text-gray-500">Accredited by NABL | ISO 15189:2022</p>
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

export default LabProfile;