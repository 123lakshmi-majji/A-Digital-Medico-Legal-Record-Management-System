import React, { useState, useEffect, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Mail, Phone, MapPin, Shield, Briefcase, Calendar,
  Activity, Camera, ChevronLeft, Edit2, Save, X, BadgeCheck,
  Building, Clock, Key, Users, CheckCircle
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { useAuth } from '../../hooks/useAuth';
import { loadProfile, saveProfile } from '../../utils/profileStorage';

// ----- Constants (unchanged) -----
const RANK_OPTIONS = [
  { value: 'Constable', label: 'Constable' },
  { value: 'Head Constable', label: 'Head Constable' },
  { value: 'SI', label: 'Sub-Inspector (SI)' },
  { value: 'CI', label: 'Circle Inspector (CI)' },
  { value: 'DSP', label: 'Deputy Superintendent (DSP)' },
  { value: 'Admin', label: 'Admin' }
];

const STATUS_OPTIONS = [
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

// ----- Helper: generate random Police ID -----
const generatePoliceId = () => {
  const prefix = 'POL';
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
const LegalProfile = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Get user email (used as unique identifier)
  const userEmail = user?.email || user?.officialEmail || 'legal@default.com';

  // Initialise with user data or localStorage (user‑specific)
  const [formData, setFormData] = useState(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const defaultData = {
      policeId: user?.policeId || generatePoliceId(),
      officerName: user?.name || user?.full_name || '',
      rank: user?.rank || '',
      badgeNumber: user?.badgeNumber || '',
      department: user?.department || '',
      policeStation: user?.policeStation || '',
      mobileNumber: user?.phone || user?.mobileNumber || '',
      officialEmail: user?.email || user?.officialEmail || '',
      policeStationContact: user?.policeStationContact || '',
      officeAddress: user?.address || user?.officeAddress || '',
      joiningDate: user?.joiningDate || today,
      yearsOfService: user?.yearsOfService || 0,
      stationAssigned: user?.stationAssigned || '',
      district: user?.district || '',
      state: user?.state || '',
      username: user?.username || '',
      role: user?.role || '',
      status: user?.status || 'Active',
      lastLogin: user?.lastLogin || now.toLocaleString(),
      officerPhotograph: user?.profilePhoto || user?.officerPhotograph || '',
      bio: user?.bio || 'Dedicated police officer committed to maintaining law and order with integrity and professionalism.'
    };
    // Load saved profile for this user
    const saved = loadProfile('legal', userEmail);
    if (saved && Object.keys(saved).length > 0) {
      return saved;
    }
    return defaultData;
  });

  // Auto-calculate years of service
  useEffect(() => {
    if (formData.joiningDate) {
      const join = new Date(formData.joiningDate);
      const now = new Date();
      let years = now.getFullYear() - join.getFullYear();
      const m = now.getMonth() - join.getMonth();
      if (m < 0 || (m === 0 && now.getDate() < join.getDate())) years--;
      setFormData(prev => ({ ...prev, yearsOfService: years }));
    }
  }, [formData.joiningDate]);

  // Persist to localStorage (user‑specific)
  useEffect(() => {
    saveProfile('legal', userEmail, formData);
  }, [formData, userEmail]);

  // Stable change handler
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  }, []);

  const handleFileUpload = useCallback(async (e) => {
    const file = e.target.files[0];
    if (!file) {
      console.log('No file selected');
      return;
    }
    try {
      const compressed = await compressImage(file);
      setFormData(prev => ({ ...prev, officerPhotograph: compressed }));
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
    setMessage({ type: 'success', text: 'Police profile saved successfully!' });
    setIsEditing(false);
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  }, [formData, updateUser]);

  const handleCancel = useCallback(() => {
    // Reload from saved profile
    const saved = loadProfile('legal', userEmail);
    if (saved && Object.keys(saved).length > 0) {
      setFormData(saved);
    } else {
      // If nothing saved, fallback to default (user data)
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      setFormData({
        policeId: user?.policeId || generatePoliceId(),
        officerName: user?.name || user?.full_name || '',
        rank: user?.rank || '',
        badgeNumber: user?.badgeNumber || '',
        department: user?.department || '',
        policeStation: user?.policeStation || '',
        mobileNumber: user?.phone || user?.mobileNumber || '',
        officialEmail: user?.email || user?.officialEmail || '',
        policeStationContact: user?.policeStationContact || '',
        officeAddress: user?.address || user?.officeAddress || '',
        joiningDate: user?.joiningDate || today,
        yearsOfService: user?.yearsOfService || 0,
        stationAssigned: user?.stationAssigned || '',
        district: user?.district || '',
        state: user?.state || '',
        username: user?.username || '',
        role: user?.role || '',
        status: user?.status || 'Active',
        lastLogin: user?.lastLogin || now.toLocaleString(),
        officerPhotograph: user?.profilePhoto || user?.officerPhotograph || '',
        bio: user?.bio || 'Dedicated police officer committed to maintaining law and order with integrity and professionalism.'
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
      { label: 'Police ID', name: 'policeId', type: 'text', icon: null, readOnly: false },
      { label: 'Officer Name', name: 'officerName', type: 'text', icon: User },
      { label: 'Rank / Designation', name: 'rank', type: 'select', icon: Briefcase, options: RANK_OPTIONS },
      { label: 'Badge Number', name: 'badgeNumber', type: 'text', icon: Shield },
      { label: 'Department', name: 'department', type: 'text', icon: Building },
      { label: 'Police Station', name: 'policeStation', type: 'text', icon: MapPin }
    ],
    contact: [
      { label: 'Mobile Number', name: 'mobileNumber', type: 'tel', icon: Phone },
      { label: 'Official Email', name: 'officialEmail', type: 'email', icon: Mail },
      { label: 'Police Station Contact', name: 'policeStationContact', type: 'tel', icon: Phone },
      { label: 'Office Address', name: 'officeAddress', type: 'text', icon: MapPin }
    ],
    service: [
      { label: 'Joining Date', name: 'joiningDate', type: 'date', icon: Calendar },
      { label: 'Years of Service', name: 'yearsOfService', type: 'number', icon: null, readOnly: true },
      { label: 'Station Assigned', name: 'stationAssigned', type: 'text', icon: MapPin },
      { label: 'District', name: 'district', type: 'text', icon: MapPin },
      { label: 'State', name: 'state', type: 'text', icon: MapPin }
    ],
    account: [
      { label: 'Username', name: 'username', type: 'text', icon: User },
      { label: 'Role', name: 'role', type: 'select', icon: Users, options: RANK_OPTIONS },
      { label: 'Status', name: 'status', type: 'select', icon: Activity, options: STATUS_OPTIONS },
      { label: 'Last Login', name: 'lastLogin', type: 'text', icon: Clock, readOnly: true }
    ]
  };

  return (
    <div className="min-h-screen py-8 px-4 md:px-8 bg-gradient-to-br from-violet-100 via-purple-100 to-violet-100">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header with Back Button */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate('/legal')}
            className="p-2 rounded-lg hover:bg-white/50 transition-colors"
            aria-label="Back to Dashboard"
          >
            <ChevronLeft className="h-6 w-6 text-gray-700" />
          </button>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-violet-700">Police Workspace</p>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800">Police Officer Profile</h1>
            <p className="text-gray-600 mt-1">Manage your service details and professional information</p>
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
          {/* Left Card – Avatar & Bio (compact) */}
          <Card className="border-0 shadow-xl bg-white rounded-2xl overflow-hidden">
            <div className="relative h-24 bg-gradient-to-r from-violet-700 to-purple-700">
              <div className="absolute -bottom-10 left-1/2 transform -translate-x-1/2">
                <div className="w-20 h-20 rounded-full bg-white p-1 shadow-lg relative">
                  <div className="w-full h-full rounded-full bg-gradient-to-br from-violet-700 to-purple-700 flex items-center justify-center text-white text-2xl font-bold">
                    {formData.officerPhotograph ? (
                      <img 
                        src={formData.officerPhotograph} 
                        alt="Officer" 
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      formData.officerName?.charAt(0) || 'P'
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
              <h2 className="text-lg font-bold text-gray-800">{formData.officerName || 'Officer'}</h2>
              <p className="text-xs text-gray-500 capitalize mt-0.5">{formData.rank || 'Constable'}</p>
              <div className="mt-2 flex justify-center">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                  formData.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  <CheckCircle className="h-3 w-3 mr-1" /> {formData.status || 'Active'}
                </span>
              </div>
              <div className="mt-3 pt-2 border-t">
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

          {/* Right Card – Detailed Info */}
          <Card className="lg:col-span-2 border-0 shadow-xl bg-white rounded-2xl">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 border-b pb-4 mb-5">
                <BadgeCheck className="h-6 w-6 text-violet-600" />
                <h3 className="text-lg font-semibold text-gray-800">Police Service Details</h3>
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

                <Section title="Service Information" icon={Clock}>
                  {fieldGroups.service.map(field => (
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

        {/* Additional Info Card */}
        <Card className="border-0 shadow-lg bg-white rounded-2xl">
          <CardContent className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-violet-100 rounded-full">
                <Shield className="h-5 w-5 text-violet-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">Law Enforcement</p>
                <p className="text-xs text-gray-500">Committed to public safety and justice</p>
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

export default LegalProfile;