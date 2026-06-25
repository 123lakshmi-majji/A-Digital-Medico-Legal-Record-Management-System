import React, { useState, useEffect, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Gavel, User, Mail, Phone, MapPin, Briefcase, Award, Calendar,
  Camera, ChevronLeft, Edit2, Save, X, FileText, Users, Shield,
  Clock, Activity, Building, CheckCircle
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useAuth } from '../../hooks/useAuth';
import { loadProfile, saveProfile } from '../../utils/profileStorage';

// ----- Constants (unchanged) -----
const DESIGNATION_OPTIONS = [
  { value: 'Judge', label: 'Judge' },
  { value: 'Magistrate', label: 'Magistrate' },
  { value: 'District Judge', label: 'District Judge' },
  { value: 'Session Judge', label: 'Session Judge' },
  { value: 'High Court Justice', label: 'High Court Justice' },
  { value: 'Supreme Court Justice', label: 'Supreme Court Justice' },
  { value: 'Advocate', label: 'Advocate' },
  { value: 'Public Prosecutor', label: 'Public Prosecutor' },
  { value: 'Administrative Officer', label: 'Administrative Officer' }
];

const STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
  { value: 'Suspended', label: 'Suspended' }
];

const ROLE_OPTIONS = [
  { value: 'Judicial Officer', label: 'Judicial Officer' },
  { value: 'Court Clerk', label: 'Court Clerk' },
  { value: 'Administrator', label: 'Administrator' },
  { value: 'Registrar', label: 'Registrar' }
];

const ACCOUNT_STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' }
];

const pinkAccent = '#e61c95';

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

// ----- Helper: generate random Court ID -----
const generateCourtId = () => {
  const prefix = 'CRT';
  const random = Math.floor(10000 + Math.random() * 90000);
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
            className={`w-full pl-10 pr-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-[#e61c95] focus:border-[#e61c95] text-sm ${!Icon ? 'pl-3' : ''} ${isDisabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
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
            className={`w-full pl-10 pr-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-[#e61c95] focus:border-[#e61c95] text-sm ${!Icon ? 'pl-3' : ''} ${isDisabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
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
          className={`w-full pl-10 pr-3 py-2 border rounded-lg bg-white focus:ring-2 focus:ring-[#e61c95] focus:border-[#e61c95] text-sm ${!Icon ? 'pl-3' : ''} ${isDisabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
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

// ----- Main Component (UPDATED) -----
const CourtProfile = () => {
  const navigate = useNavigate();
  const { user } = useAuth(); // we'll also use updateUser if needed
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Get user email (used as unique identifier)
  const userEmail = user?.email || 'court@default.com';
  const role = 'court';

  // Initialise with user data or localStorage (user‑specific)
  const [formData, setFormData] = useState(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const defaultData = {
      courtId: generateCourtId(),
      name: user?.name || user?.full_name || '',
      email: user?.email || '',
      phone: user?.phone || user?.phone_number || '',
      designation: user?.designation || '',
      courtName: user?.courtName || '',
      barCouncilId: user?.barCouncilId || '',
      yearsExperience: user?.yearsExperience || 0,
      specialization: user?.specialization || '',
      jurisdiction: user?.jurisdiction || '',
      qualification: user?.qualification || '',
      profilePhoto: user?.profilePhoto || '',
      joiningDate: user?.joiningDate || today,
      employmentStatus: user?.employmentStatus || 'Active',
      role: user?.role || '',
      username: user?.username || '',
      lastLogin: user?.lastLogin || now.toLocaleString(),
      accountStatus: user?.accountStatus || 'Active',
      bio: user?.bio || 'Dedicated judicial professional committed to upholding the rule of law and delivering justice.'
    };
    // Load saved profile for this user
    const saved = loadProfile(role, userEmail);
    if (saved && Object.keys(saved).length > 0) {
      return saved;
    }
    return defaultData;
  });

  // Persist to localStorage (user‑specific)
  useEffect(() => {
    saveProfile(role, userEmail, formData);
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
    // If there's a function to update user context, call it
    // (But CourtProfile doesn't currently use updateUser; we'll add it if available)
    // For now, just save and show message.
    setMessage({ type: 'success', text: 'Court profile saved successfully!' });
    setIsEditing(false);
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  }, []);

  const handleCancel = useCallback(() => {
    // Reload from saved profile
    const saved = loadProfile(role, userEmail);
    if (saved && Object.keys(saved).length > 0) {
      setFormData(saved);
    } else {
      // Fallback to default (user data)
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      setFormData({
        courtId: generateCourtId(),
        name: user?.name || user?.full_name || '',
        email: user?.email || '',
        phone: user?.phone || user?.phone_number || '',
        designation: user?.designation || '',
        courtName: user?.courtName || '',
        barCouncilId: user?.barCouncilId || '',
        yearsExperience: user?.yearsExperience || 0,
        specialization: user?.specialization || '',
        jurisdiction: user?.jurisdiction || '',
        qualification: user?.qualification || '',
        profilePhoto: user?.profilePhoto || '',
        joiningDate: user?.joiningDate || today,
        employmentStatus: user?.employmentStatus || 'Active',
        role: user?.role || '',
        username: user?.username || '',
        lastLogin: user?.lastLogin || now.toLocaleString(),
        accountStatus: user?.accountStatus || 'Active',
        bio: user?.bio || 'Dedicated judicial professional committed to upholding the rule of law and delivering justice.'
      });
    }
    setIsEditing(false);
    setMessage({ type: '', text: '' });
  }, [user, userEmail]);

  // ----- Section wrapper (unchanged) -----
  const Section = ({ title, icon: Icon, children }) => (
    <div className="mb-6">
      <h3 className="text-md font-semibold flex items-center gap-2 text-gray-700 border-b pb-2 mb-3">
        <Icon className="h-5 w-5" style={{ color: pinkAccent }} /> {title}
      </h3>
      <div className="grid md:grid-cols-2 gap-x-6 gap-y-3">
        {children}
      </div>
    </div>
  );

  // ----- Field definitions (unchanged) -----
  const fieldGroups = {
    basic: [
      { label: 'Court ID', name: 'courtId', type: 'text', icon: null, readOnly: false },
      { label: 'Full Name', name: 'name', type: 'text', icon: User },
      { label: 'Email', name: 'email', type: 'email', icon: Mail },
      { label: 'Phone', name: 'phone', type: 'tel', icon: Phone },
      { label: 'Designation', name: 'designation', type: 'select', icon: Briefcase, options: DESIGNATION_OPTIONS },
      { label: 'Court Name', name: 'courtName', type: 'text', icon: Building },
      { label: 'Bar Council ID', name: 'barCouncilId', type: 'text', icon: Award },
      { label: 'Years of Experience', name: 'yearsExperience', type: 'number', icon: Calendar },
      { label: 'Specialization', name: 'specialization', type: 'text', icon: FileText },
      { label: 'Qualification', name: 'qualification', type: 'text', icon: Award },
    ],
    jurisdiction: [
      { label: 'Jurisdiction', name: 'jurisdiction', type: 'textarea', icon: MapPin }
    ],
    administrative: [
      { label: 'Joining Date', name: 'joiningDate', type: 'date', icon: Calendar },
      { label: 'Employment Status', name: 'employmentStatus', type: 'select', icon: Activity, options: STATUS_OPTIONS },
      { label: 'Role', name: 'role', type: 'select', icon: Users, options: ROLE_OPTIONS }
    ],
    account: [
      { label: 'Username', name: 'username', type: 'text', icon: User },
      { label: 'Last Login', name: 'lastLogin', type: 'text', icon: Clock, readOnly: true },
      { label: 'Account Status', name: 'accountStatus', type: 'select', icon: Shield, options: ACCOUNT_STATUS_OPTIONS }
    ]
  };

  return (
    <div className="min-h-screen py-8 px-4 md:px-8" style={{ backgroundColor: '#f4eaff' }}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate('/court')}
            className="p-2 rounded-lg hover:bg-white/50 transition-colors"
            aria-label="Back to Dashboard"
          >
            <ChevronLeft className="h-6 w-6 text-gray-700" />
          </button>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: pinkAccent }}>Judicial Workspace</p>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800">Judicial Officer Profile</h1>
            <p className="text-gray-600 mt-1">Manage your court and judicial credentials</p>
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
          {/* Left Card */}
          <Card className="border-0 shadow-xl bg-pink-50/90 rounded-2xl overflow-hidden border border-pink-200">
            <div className="relative h-24 bg-gradient-to-r from-pink-600 to-rose-600">
              <div className="absolute -bottom-10 left-1/2 transform -translate-x-1/2">
                <div className="w-20 h-20 rounded-full bg-white p-1 shadow-lg relative">
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-pink-600 to-rose-600 flex items-center justify-center text-white text-2xl font-bold overflow-hidden">
                    {formData.profilePhoto ? (
                      <img 
                        src={formData.profilePhoto} 
                        alt="Court Officer" 
                        className="w-full h-full object-cover rounded-full" 
                      />
                    ) : (
                      formData.name?.charAt(0) || 'J'
                    )}
                  </div>
                  {isEditing && (
                    <label className="absolute bottom-0 right-0 bg-white rounded-full p-0.5 cursor-pointer shadow-md hover:bg-gray-100 transition">
                      <Camera className="h-3.5 w-3.5" style={{ color: pinkAccent }} />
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
              <h2 className="text-lg font-bold text-gray-800">{formData.name || 'Judicial Officer'}</h2>
              <p className="text-xs text-gray-500 capitalize mt-0.5">{formData.designation || 'Judge'}</p>
              <div className="mt-2 flex justify-center">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                  formData.employmentStatus === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  <CheckCircle className="h-3 w-3 mr-1" /> {formData.employmentStatus || 'Active'}
                </span>
              </div>
              <div className="mt-3 pt-2 border-t border-pink-200">
                <p className="text-xs text-gray-600 italic line-clamp-2">{formData.bio}</p>
              </div>
              <div className="mt-3 flex flex-col gap-1.5">
                <Button
                  variant="outline"
                  onClick={() => setIsEditing(!isEditing)}
                  className="w-full flex items-center justify-center gap-1.5 border-pink-600 text-pink-600 hover:bg-pink-600 hover:text-white transition text-sm py-1.5"
                >
                  {isEditing ? <X className="h-3.5 w-3.5" /> : <Edit2 className="h-3.5 w-3.5" />}
                  {isEditing ? 'Cancel Editing' : 'Edit Profile'}
                </Button>
                {isEditing && (
                  <Button
                    onClick={handleSave}
                    className="w-full bg-pink-600 hover:bg-pink-700 text-white flex items-center justify-center gap-1.5 text-sm py-1.5"
                  >
                    <Save className="h-3.5 w-3.5" /> Save Changes
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Right Card */}
          <Card className="lg:col-span-2 border-0 shadow-xl bg-pink-50/90 rounded-2xl border border-pink-200">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 border-b border-pink-200 pb-4 mb-5">
                <Gavel className="h-6 w-6" style={{ color: pinkAccent }} />
                <h3 className="text-lg font-semibold text-gray-800">Judicial Details</h3>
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

                <Section title="Jurisdiction Details" icon={MapPin}>
                  {fieldGroups.jurisdiction.map(field => (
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
        <Card className="border-0 shadow-lg bg-pink-50/90 rounded-2xl border border-pink-200">
          <CardContent className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-pink-100 rounded-full">
                <Gavel className="h-5 w-5" style={{ color: pinkAccent }} />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">Judicial Standards</p>
                <p className="text-xs text-gray-500">Upholding justice | Rule of law</p>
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

export default CourtProfile;