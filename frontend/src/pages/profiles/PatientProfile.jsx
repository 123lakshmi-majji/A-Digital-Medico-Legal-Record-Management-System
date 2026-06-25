import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Mail, Phone, MapPin, Heart, Shield, FileText, Briefcase,
  Calendar, Activity, Camera, Scale, ChevronLeft, Edit2, Save, X
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { loadProfile, saveProfile } from '../../utils/profileStorage';

// ----- Constants -----
const GENDER_OPTIONS = [
  { value: 'Male', label: 'Male' },
  { value: 'Female', label: 'Female' },
  { value: 'Other', label: 'Other' }
];
const BLOOD_OPTIONS = [
  { value: 'A+', label: 'A+' },
  { value: 'A-', label: 'A-' },
  { value: 'B+', label: 'B+' },
  { value: 'B-', label: 'B-' },
  { value: 'AB+', label: 'AB+' },
  { value: 'AB-', label: 'AB-' },
  { value: 'O+', label: 'O+' },
  { value: 'O-', label: 'O-' }
];
const CASE_OPTIONS = [
  { value: 'Road Traffic Accident', label: 'Road Traffic Accident' },
  { value: 'Assault', label: 'Assault' },
  { value: 'Poisoning', label: 'Poisoning' },
  { value: 'Burn Injury', label: 'Burn Injury' },
  { value: 'Sexual Assault', label: 'Sexual Assault' },
  { value: 'Unknown Injury', label: 'Unknown Injury' },
  { value: 'Other', label: 'Other' }
];
const STATUS_OPTIONS = [
  { value: 'Alive', label: 'Alive' },
  { value: 'Deceased', label: 'Deceased' },
  { value: 'Under Treatment', label: 'Under Treatment' }
];
const PROFILE_STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' }
];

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

// ----- Main Component -----
const PatientProfile = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('medical');
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Get user email (used as unique identifier)
  const userEmail = user?.email || 'patient@default.com';

  // Initialise with user data or localStorage (user‑specific)
  const [formData, setFormData] = useState(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const defaultData = {
      patientId: user?.patientId || user?.patient_id || '',
      fullName: user?.name || user?.full_name || '',
      gender: user?.gender || '',
      dateOfBirth: user?.dateOfBirth || '',
      age: '',
      bloodGroup: user?.bloodGroup || '',
      photograph: user?.photograph || user?.profilePhoto || '',
      nationality: user?.nationality || '',
      mobileNumber: user?.phone || user?.mobileNumber || '',
      alternateMobileNumber: user?.alternateMobileNumber || '',
      emailAddress: user?.email || '',
      permanentAddress: user?.permanentAddress || '',
      currentAddress: user?.currentAddress || user?.address || '',
      emergencyContactName: user?.emergencyContactName || '',
      emergencyContactNumber: user?.emergencyContactNumber || '',
      relationshipToPatient: user?.relationshipToPatient || '',
      aadhaarNumber: user?.aadhaarNumber || '',
      otherGovernmentId: user?.otherGovernmentId || '',
      identificationMarks: user?.identificationMarks || '',
      mlcNumber: user?.mlcNumber || '',
      caseType: user?.caseType || '',
      mlcRegistrationDate: user?.mlcRegistrationDate || '',
      broughtBy: user?.broughtBy || '',
      patientStatus: user?.patientStatus || '',
      policeIntimationStatus: user?.policeIntimationStatus || false,
      registrationDate: user?.registrationDate || today,
      registeredHospital: user?.registeredHospital || '',
      department: user?.department || '',
      attendingDoctor: user?.attendingDoctor || '',
      profileStatus: user?.profileStatus || 'Active'
    };
    // Load saved profile for this user
    const saved = loadProfile('patient', userEmail);
    if (saved && Object.keys(saved).length > 0) {
      return saved;
    }
    return defaultData;
  });

  // Auto-calculate age
  useEffect(() => {
    if (formData.dateOfBirth) {
      const birth = new Date(formData.dateOfBirth);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
      setFormData(prev => ({ ...prev, age: age.toString() }));
    }
  }, [formData.dateOfBirth]);

  // Persist to localStorage (user‑specific)
  useEffect(() => {
    saveProfile('patient', userEmail, formData);
  }, [formData, userEmail]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleFileUpload = async (e) => {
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
  };

  const handleSave = (e) => {
    e.preventDefault();
    // Update user context if available
    if (updateUser) {
      updateUser(formData);
    }
    // Save to user‑specific key already done by useEffect
    setMessage({ type: 'success', text: 'Profile saved successfully!' });
    setIsEditing(false);
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleCancel = () => {
    // Reload from saved profile
    const saved = loadProfile('patient', userEmail);
    if (saved && Object.keys(saved).length > 0) {
      setFormData(saved);
    } else {
      // Fallback to default (user data)
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      setFormData({
        patientId: user?.patientId || user?.patient_id || '',
        fullName: user?.name || user?.full_name || '',
        gender: user?.gender || '',
        dateOfBirth: user?.dateOfBirth || '',
        age: '',
        bloodGroup: user?.bloodGroup || '',
        photograph: user?.photograph || user?.profilePhoto || '',
        nationality: user?.nationality || '',
        mobileNumber: user?.phone || user?.mobileNumber || '',
        alternateMobileNumber: user?.alternateMobileNumber || '',
        emailAddress: user?.email || '',
        permanentAddress: user?.permanentAddress || '',
        currentAddress: user?.currentAddress || user?.address || '',
        emergencyContactName: user?.emergencyContactName || '',
        emergencyContactNumber: user?.emergencyContactNumber || '',
        relationshipToPatient: user?.relationshipToPatient || '',
        aadhaarNumber: user?.aadhaarNumber || '',
        otherGovernmentId: user?.otherGovernmentId || '',
        identificationMarks: user?.identificationMarks || '',
        mlcNumber: user?.mlcNumber || '',
        caseType: user?.caseType || '',
        mlcRegistrationDate: user?.mlcRegistrationDate || '',
        broughtBy: user?.broughtBy || '',
        patientStatus: user?.patientStatus || '',
        policeIntimationStatus: user?.policeIntimationStatus || false,
        registrationDate: user?.registrationDate || today,
        registeredHospital: user?.registeredHospital || '',
        department: user?.department || '',
        attendingDoctor: user?.attendingDoctor || '',
        profileStatus: user?.profileStatus || 'Active'
      });
    }
    setIsEditing(false);
    setMessage({ type: '', text: '' });
  };

  // ----- Render field (display or edit) -----
  const renderField = (label, name, type = 'text', icon: Icon, options = null, placeholder = '') => {
    const value = formData[name] ?? '';

    if (!isEditing) {
      let displayValue = value;
      if (type === 'checkbox') displayValue = value ? 'Yes' : 'No';
      else if (type === 'select' && options) {
        const opt = options.find(o => o.value === value);
        displayValue = opt ? opt.label : value;
      } else if (type === 'file') {
        displayValue = value ? 'Photo uploaded' : 'No photo';
      }
      return (
        <div key={name} className="mb-4">
          <label className="block text-sm font-medium text-gray-600">{label}</label>
          <p className="text-gray-800 text-base break-words mt-1 p-2 bg-gray-50 rounded border border-gray-200">
            {displayValue || '—'}
          </p>
        </div>
      );
    }

    // File upload (handled in header)
    if (type === 'file') return null;

    if (type === 'checkbox') {
      return (
        <div key={name} className="mb-4 flex items-center">
          <input
            type="checkbox"
            name={name}
            checked={!!value}
            onChange={handleChange}
            className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
          />
          <label className="ml-2 block text-sm font-medium text-gray-700">{label}</label>
        </div>
      );
    }

    if (type === 'select' && options) {
      return (
        <div key={name} className="mb-4">
          <label className="block text-sm font-medium mb-1">{label}</label>
          <div className="relative">
            {icon && <icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />}
            <select
              name={name}
              value={value}
              onChange={handleChange}
              className={`w-full pl-10 pr-3 py-2 border rounded-lg bg-white ${!icon ? 'pl-3' : ''}`}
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

    return (
      <div key={name} className="mb-4">
        <label className="block text-sm font-medium mb-1">{label}</label>
        <div className="relative">
          {icon && <icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />}
          <input
            type={type}
            name={name}
            value={value}
            onChange={handleChange}
            placeholder={placeholder}
            className={`w-full pl-10 pr-3 py-2 border rounded-lg ${!icon ? 'pl-3' : ''}`}
            required={name === 'fullName' || name === 'patientId'}
          />
        </div>
      </div>
    );
  };

  // Field definitions
  const medicalFields = [
    { label: 'Patient ID', name: 'patientId', type: 'text', icon: User },
    { label: 'Full Name', name: 'fullName', type: 'text', icon: User },
    { label: 'Gender', name: 'gender', type: 'select', icon: User, options: GENDER_OPTIONS },
    { label: 'Date of Birth', name: 'dateOfBirth', type: 'date', icon: Calendar },
    { label: 'Age (auto)', name: 'age', type: 'text', icon: null, placeholder: 'Auto-calculated' },
    { label: 'Blood Group', name: 'bloodGroup', type: 'select', icon: Activity, options: BLOOD_OPTIONS },
    { label: 'Nationality', name: 'nationality', type: 'text', icon: User },
    { label: 'Mobile Number', name: 'mobileNumber', type: 'tel', icon: Phone },
    { label: 'Alternate Mobile', name: 'alternateMobileNumber', type: 'tel', icon: Phone },
    { label: 'Email Address', name: 'emailAddress', type: 'email', icon: Mail },
    { label: 'Permanent Address', name: 'permanentAddress', type: 'text', icon: MapPin },
    { label: 'Current Address', name: 'currentAddress', type: 'text', icon: MapPin },
    { label: 'Emergency Contact Name', name: 'emergencyContactName', type: 'text', icon: User },
    { label: 'Emergency Contact Number', name: 'emergencyContactNumber', type: 'tel', icon: Phone },
    { label: 'Relationship to Patient', name: 'relationshipToPatient', type: 'text', icon: User },
    { label: 'Aadhaar Number', name: 'aadhaarNumber', type: 'text', icon: Shield },
    { label: 'Other Government ID', name: 'otherGovernmentId', type: 'text', icon: Shield },
    { label: 'Identification Marks', name: 'identificationMarks', type: 'text', icon: Shield },
    { label: 'Registration Date', name: 'registrationDate', type: 'date', icon: Calendar },
    { label: 'Registered Hospital', name: 'registeredHospital', type: 'text', icon: Briefcase },
    { label: 'Department', name: 'department', type: 'text', icon: Briefcase },
    { label: 'Attending Doctor', name: 'attendingDoctor', type: 'text', icon: User },
    { label: 'Profile Status', name: 'profileStatus', type: 'select', icon: Activity, options: PROFILE_STATUS_OPTIONS },
  ];

  const legalFields = [
    { label: 'MLC ID', name: 'mlcNumber', type: 'text', icon: FileText },
    { label: 'Case Type', name: 'caseType', type: 'select', icon: FileText, options: CASE_OPTIONS },
    { label: 'MLC Registration Date', name: 'mlcRegistrationDate', type: 'date', icon: Calendar },
    { label: 'Brought By', name: 'broughtBy', type: 'text', icon: User },
    { label: 'Patient Status', name: 'patientStatus', type: 'select', icon: Activity, options: STATUS_OPTIONS },
    { label: 'Police Intimation', name: 'policeIntimationStatus', type: 'checkbox', icon: null },
  ];

  const currentFields = activeTab === 'medical' ? medicalFields : legalFields;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-green-700 to-emerald-600 rounded-2xl p-6 text-white mb-6 shadow-lg">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              {/* Back Button – now goes to patient dashboard */}
              <button
                onClick={() => navigate('/patient')}
                className="hover:bg-white/20 p-2 rounded-lg transition-colors"
                aria-label="Back to Dashboard"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>

              {/* Profile Photo */}
              <div className="relative">
                <div className="h-16 w-16 rounded-full border-4 border-white shadow-lg overflow-hidden bg-gray-200 flex items-center justify-center">
                  {formData.photograph ? (
                    <img src={formData.photograph} alt="Patient" className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-8 w-8 text-gray-400" />
                  )}
                </div>
                {isEditing && (
                  <label
                    htmlFor="headerPhotoUpload"
                    className="absolute bottom-0 right-0 bg-white rounded-full p-1 cursor-pointer shadow-md hover:bg-gray-100 transition"
                  >
                    <Camera className="h-4 w-4 text-green-700" />
                    <input
                      id="headerPhotoUpload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </label>
                )}
              </div>

              <div>
                <h1 className="text-2xl font-bold flex items-center gap-2">
                  <Heart className="h-6 w-6" /> Patient Profile
                </h1>
                <p className="opacity-90 text-sm">
                  {formData.patientId ? `ID: ${formData.patientId}` : 'No ID set yet'}
                  {formData.age ? `  •  Age: ${formData.age}` : ''}
                </p>
              </div>
            </div>

            {/* Edit / Cancel / Save */}
            <div className="flex gap-2">
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="bg-white text-green-700 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-100 transition shadow-md text-sm font-semibold"
                >
                  <Edit2 className="h-4 w-4" /> Edit
                </button>
              ) : (
                <>
                  <button
                    onClick={handleCancel}
                    className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-300 transition shadow-md text-sm font-semibold"
                  >
                    <X className="h-4 w-4" /> Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="bg-white text-green-700 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-100 transition shadow-md text-sm font-semibold"
                  >
                    <Save className="h-4 w-4" /> Save
                  </button>
                </>
              )}
            </div>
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

        {/* Tabs */}
        <div className="flex bg-gray-100 rounded-lg p-1 mb-6 max-w-xs">
          <button
            onClick={() => setActiveTab('medical')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition ${
              activeTab === 'medical'
                ? 'bg-white shadow text-green-700'
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              <Activity className="h-4 w-4" /> Medical
            </span>
          </button>
          <button
            onClick={() => setActiveTab('legal')}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition ${
              activeTab === 'legal'
                ? 'bg-white shadow text-green-700'
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              <Scale className="h-4 w-4" /> Legal
            </span>
          </button>
        </div>

        {/* Form */}
        <div className="bg-white shadow-lg rounded-xl p-6">
          <div className="grid md:grid-cols-2 gap-4">
            {currentFields.map(field => renderField(
              field.label,
              field.name,
              field.type,
              field.icon,
              field.options,
              field.placeholder || ''
            ))}
          </div>
          {isEditing && (
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-6 py-2 bg-green-700 text-white rounded-lg hover:bg-green-800 transition"
              >
                Save Changes
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PatientProfile;