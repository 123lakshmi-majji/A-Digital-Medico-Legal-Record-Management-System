import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Bell, Shield, Globe, Key, Database,
  FileText, Microscope, Scale, Activity,
  Save, ArrowLeft, Clock, AlertCircle,
  Lock, Sliders, BookOpen, Briefcase,
  Users, FolderOpen, Stethoscope,
  Settings as SettingsIcon, CheckCircle,
  RefreshCw, Info, Zap, Target, Award, Calendar, File, Folder, UserCheck, UserCog, FileSearch, BarChart, Clipboard,
  LogOut
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

// ---- Role configuration with correct dashboard paths ----
const ROLE_CONFIG = {
  patient: {
    title: 'Patient Settings',
    icon: User,
    bgColor: '#078a4b',
    fontColor: '#ffffff',
    cardColor: '#dfede7',
    description: 'Your Personal Health Hub',
    extendedDescription: 'Take control of your healthcare journey. Manage your medical records, appointments, and communication preferences. Stay informed about your care progress and keep your sensitive health data secure. This module gives you full visibility into your health history, upcoming appointments, and case status updates. You can also adjust notification settings to receive alerts via email or SMS, ensuring you never miss an important update.',
    purpose: 'Empower patients with full visibility and control over their health information.',
    dashboardPath: '/patient',
    stats: ['Medical Records', 'Appointments', 'Privacy Controls'],
    settings: [
      {
        section: 'Notification Preferences',
        icon: Bell,
        description: 'Choose how you want to be alerted about your health updates.',
        items: [
          { id: 'patient_email', label: 'Email Notifications', type: 'toggle', default: true },
          { id: 'patient_sms', label: 'SMS Notifications', type: 'toggle', default: false },
          { id: 'patient_case_update', label: 'Case Update Alerts', type: 'toggle', default: true },
        ]
      },
      {
        section: 'Privacy & Security',
        icon: Lock,
        description: 'Control who can see your medical information and how it is shared.',
        items: [
          { id: 'patient_data_sharing', label: 'Allow Data Sharing', type: 'toggle', default: false },
          { id: 'patient_download_records', label: 'Download Records Permission', type: 'toggle', default: true },
          { id: 'patient_2fa', label: 'Two-Factor Authentication', type: 'toggle', default: false },
        ]
      },
      {
        section: 'Account Management',
        icon: User,
        description: 'Update your profile and language preferences.',
        items: [
          { id: 'patient_change_password', label: 'Change Password', type: 'button', text: 'Update Password' },
          { id: 'patient_language', label: 'Preferred Language', type: 'select', options: ['English', 'Spanish', 'French'], default: 'English' },
        ]
      }
    ]
  },
  doctor: {
    title: 'Doctor Settings',
    icon: Stethoscope,
    bgColor: '#0983c5',
    fontColor: '#ffffff',
    cardColor: '#cbddf1',
    description: 'Your Clinical Command Center',
    extendedDescription: 'Streamline patient care, manage your caseload, and customise your practice workflow. Stay ahead with real-time alerts and efficient case management tools. This module allows you to set preferences for automatic case acceptance, define your maximum active case load, and fine‑tune notification settings to keep you informed about new cases and patient updates.',
    purpose: 'Empower doctors to deliver exceptional care with optimised workflows.',
    dashboardPath: '/doctor',
    stats: ['Patient List', 'Case Management', 'Appointment Scheduling'],
    settings: [
      {
        section: 'Notifications & Alerts',
        icon: Bell,
        description: 'Stay updated on new cases and patient progress.',
        items: [
          { id: 'doctor_new_case', label: 'New Case Alert', type: 'toggle', default: true },
          { id: 'doctor_case_update', label: 'Case Update Alert', type: 'toggle', default: true },
          { id: 'doctor_report_reminder', label: 'Report Submission Reminder', type: 'toggle', default: true },
        ]
      },
      {
        section: 'Practice Preferences',
        icon: Briefcase,
        description: 'Define how you manage your caseload and patient interactions.',
        items: [
          { id: 'doctor_auto_accept', label: 'Auto Accept Cases', type: 'toggle', default: false },
          { id: 'doctor_max_cases', label: 'Maximum Active Cases', type: 'select', options: ['5', '10', '20', '50'], default: '10' },
        ]
      },
      {
        section: 'Security',
        icon: Shield,
        description: 'Protect your account and patient data with advanced security.',
        items: [
          { id: 'doctor_change_password', label: 'Change Password', type: 'button', text: 'Update Password' },
          { id: 'doctor_2fa', label: 'Two-Factor Authentication', type: 'toggle', default: false },
        ]
      }
    ]
  },
  legal_authority: {
    title: 'Legal Authority Settings',
    icon: Scale,
    bgColor: '#9877e3',
    fontColor: '#ffffff',
    cardColor: '#e2e1e9',
    description: 'Judicial Oversight & Case Coordination',
    extendedDescription: 'Manage legal cases, verify evidence, and coordinate with forensic teams. Maintain the chain of custody and ensure justice is served efficiently. This module gives you control over case numbering, priority levels, and notification settings to keep you updated on new cases and upcoming court dates.',
    purpose: 'Streamline legal workflows and enhance judicial accountability.',
    dashboardPath: '/legal',
    stats: ['Case Tracking', 'Evidence Management', 'Court Scheduling'],
    settings: [
      {
        section: 'Legal Notifications',
        icon: Bell,
        description: 'Get alerts for new cases and upcoming court dates.',
        items: [
          { id: 'legal_new_case', label: 'New Case Alert', type: 'toggle', default: true },
          { id: 'legal_court_date', label: 'Court Date Reminder', type: 'toggle', default: true },
        ]
      },
      {
        section: 'Case Management',
        icon: FolderOpen,
        description: 'Define case numbering and priority levels for efficient tracking.',
        items: [
          { id: 'legal_auto_case_number', label: 'Auto Case Numbering', type: 'toggle', default: true },
          { id: 'legal_priority', label: 'Default Case Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
        ]
      },
      {
        section: 'Security',
        icon: Shield,
        description: 'Secure sensitive case data with strong authentication.',
        items: [
          { id: 'legal_change_password', label: 'Change Password', type: 'button', text: 'Update Password' },
          { id: 'legal_session_timeout', label: 'Session Timeout (minutes)', type: 'select', options: ['15', '30', '60', '120'], default: '30' },
        ]
      }
    ]
  },
  lab_specialist: {
    title: 'Lab Specialist Settings',
    icon: Microscope,
    bgColor: '#066699',
    fontColor: '#ffffff',
    cardColor: '#cbddf1',
    description: 'Laboratory Operations Hub',
    extendedDescription: 'Manage sample analysis, report generation, and quality control. Ensure accurate and timely diagnostics with streamlined lab workflows. This module allows you to define default report templates, auto‑generate report numbers, and configure notifications for new samples and pending analyses.',
    purpose: 'Optimise laboratory performance and diagnostic accuracy.',
    dashboardPath: '/lab',
    stats: ['Sample Tracking', 'Report Generation', 'Quality Control'],
    settings: [
      {
        section: 'Lab Notifications',
        icon: Bell,
        description: 'Stay informed about new samples and pending analyses.',
        items: [
          { id: 'lab_new_sample', label: 'New Sample Alert', type: 'toggle', default: true },
          { id: 'lab_pending_analysis', label: 'Pending Analysis Reminder', type: 'toggle', default: true },
        ]
      },
      {
        section: 'Report & Analysis',
        icon: FileText,
        description: 'Define report formats and result approval rules.',
        items: [
          { id: 'lab_default_template', label: 'Default Report Template', type: 'select', options: ['Standard', 'Detailed', 'Concise'], default: 'Standard' },
          { id: 'lab_auto_report_number', label: 'Auto Generate Report Number', type: 'toggle', default: true },
        ]
      },
      {
        section: 'Security',
        icon: Shield,
        description: 'Secure lab data and control access to sensitive results.',
        items: [
          { id: 'lab_change_password', label: 'Change Password', type: 'button', text: 'Update Password' },
          { id: 'lab_session_timeout', label: 'Session Timeout (minutes)', type: 'select', options: ['15', '30', '60', '120'], default: '30' },
        ]
      }
    ]
  },
  forensic: {
    title: 'Forensic Settings',
    icon: Activity,
    bgColor: '#9b7ee0',
    fontColor: '#ffffff',
    cardColor: '#e7e5ed',
    description: 'Forensic Analysis & Evidence Management',
    extendedDescription: 'Control evidence analysis, reporting, and court testimony workflows. Maintain the highest standards of forensic science and integrity. This module enables you to define report formats, automate report numbering, and configure notifications for new evidence assignments and court testimony reminders.',
    purpose: 'Enhance forensic accuracy and streamline evidence processing.',
    dashboardPath: '/forensic',
    stats: ['Evidence Tracking', 'Analysis Reports', 'Testimony Support'],
    settings: [
      {
        section: 'Forensic Alerts',
        icon: Bell,
        description: 'Get notified about new evidence assignments and deadlines.',
        items: [
          { id: 'forensic_new_evidence', label: 'New Evidence Assignment', type: 'toggle', default: true },
          { id: 'forensic_deadline_reminder', label: 'Analysis Deadline Reminder', type: 'toggle', default: true },
          { id: 'forensic_testimony_reminder', label: 'Court Testimony Reminder', type: 'toggle', default: true },
        ]
      },
      {
        section: 'Analysis & Reporting',
        icon: FileText,
        description: 'Define report styles and automate report numbering.',
        items: [
          { id: 'forensic_default_format', label: 'Default Report Format', type: 'select', options: ['Detailed', 'Concise', 'Technical'], default: 'Detailed' },
          { id: 'forensic_auto_report_number', label: 'Auto Report Number Generation', type: 'toggle', default: true },
        ]
      },
      {
        section: 'Security',
        icon: Shield,
        description: 'Protect sensitive forensic data with strong authentication.',
        items: [
          { id: 'forensic_change_password', label: 'Change Password', type: 'button', text: 'Update Password' },
          { id: 'forensic_session_timeout', label: 'Session Timeout (minutes)', type: 'select', options: ['15', '30', '60', '120'], default: '30' },
        ]
      }
    ]
  },
  court: {
    title: 'Court Settings',
    icon: Scale,
    bgColor: '#9b467fd1',
    fontColor: '#ffffff',
    cardColor: '#f0e5ef',
    description: 'Judicial Management & Document Control',
    extendedDescription: 'Manage court hearings, document filing, and judgment records. Ensure judicial efficiency, transparency, and access to justice. This module gives you control over hearing reminders, judgment templates, PDF export formats, and security settings for court documents.',
    purpose: 'Streamline court operations and improve case management.',
    dashboardPath: '/court',
    stats: ['Hearing Schedules', 'Judgment Records', 'Document Filing'],
    settings: [
      {
        section: 'Court Notifications',
        icon: Bell,
        description: 'Get reminders for upcoming hearings and new evidence submissions.',
        items: [
          { id: 'court_hearing_reminder', label: 'Hearing Reminder', type: 'toggle', default: true },
          { id: 'court_new_evidence', label: 'New Evidence Submission Alert', type: 'toggle', default: true },
        ]
      },
      {
        section: 'Document & Filing',
        icon: FileText,
        description: 'Define judgment templates and PDF export standards.',
        items: [
          { id: 'court_default_judgment', label: 'Default Judgment Template', type: 'select', options: ['Standard', 'Detailed'], default: 'Standard' },
          { id: 'court_pdf_format', label: 'PDF Export Format', type: 'select', options: ['PDF/A', 'PDF/X', 'Standard PDF'], default: 'PDF/A' },
        ]
      },
      {
        section: 'Security',
        icon: Shield,
        description: 'Secure court documents and sensitive case information.',
        items: [
          { id: 'court_change_password', label: 'Change Password', type: 'button', text: 'Update Password' },
          { id: 'court_session_timeout', label: 'Session Timeout (minutes)', type: 'select', options: ['15', '30', '60', '120'], default: '30' },
        ]
      }
    ]
  },
  admin: {
    title: 'Administrator Settings',
    icon: Shield,
    bgColor: '#688fe2',
    fontColor: '#ffffff',
    cardColor: '#f5f6fa',
    description: 'Global System Governance',
    extendedDescription: 'Full oversight of the platform. Manage system preferences, user roles, and security policies. Ensure smooth operations and data integrity across all modules. This module allows you to set maintenance mode, default language, self‑registration, default roles for new users, and enforce security policies like two‑factor authentication and session timeouts.',
    purpose: 'Maintain platform health and enforce governance standards.',
    dashboardPath: '/admin',
    stats: ['User Management', 'System Config', 'Security Policies'],
    settings: [
      {
        section: 'System Preferences',
        icon: SettingsIcon,
        description: 'Define global platform behaviour and localisation.',
        items: [
          { id: 'admin_maintenance_mode', label: 'Maintenance Mode', type: 'toggle', default: false },
          { id: 'admin_default_language', label: 'Default Language', type: 'select', options: ['en', 'es', 'fr', 'de'], default: 'en' },
        ]
      },
      {
        section: 'User Management',
        icon: Users,
        description: 'Control user registration and default roles.',
        items: [
          { id: 'admin_self_registration', label: 'Allow Self Registration', type: 'toggle', default: true },
          { id: 'admin_default_role', label: 'Default Role for New Users', type: 'select', options: ['patient', 'doctor', 'lab', 'legal_authority'], default: 'patient' },
        ]
      },
      {
        section: 'Security',
        icon: Key,
        description: 'Enforce strong security policies across the platform.',
        items: [
          { id: 'admin_change_password', label: 'Change Password', type: 'button', text: 'Update Password' },
          { id: 'admin_2fa', label: 'Two-Factor Authentication', type: 'toggle', default: true },
          { id: 'admin_session_timeout', label: 'Session Timeout (minutes)', type: 'select', options: ['15', '30', '60', '120'], default: '30' },
        ]
      }
    ]
  }
};

const Settings = ({ userRole: propRole }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth(); // <-- get logout from useAuth

  const effectiveRole = propRole || user?.role || 'patient';
  const normalizedRole = effectiveRole.toLowerCase().replace(/ /g, '_');

  const config = ROLE_CONFIG[normalizedRole];

  if (!config) {
    console.warn(`No settings config for role "${normalizedRole}", using patient fallback`);
    return <SettingsWithConfig config={ROLE_CONFIG.patient} role="patient" navigate={navigate} logout={logout} />;
  }

  return <SettingsWithConfig config={config} role={normalizedRole} navigate={navigate} logout={logout} />;
};

// ---- Main Settings renderer ----
const SettingsWithConfig = ({ config, role, navigate, logout }) => {
  const [settingsState, setSettingsState] = useState({});
  const [saved, setSaved] = useState(false);
  const [showReset, setShowReset] = useState(false);

  useEffect(() => {
    const initial = {};
    config.settings.forEach(section => {
      section.items.forEach(item => {
        if (item.type === 'toggle' || item.type === 'select') {
          initial[item.id] = item.default;
        }
      });
    });
    setSettingsState(initial);
  }, [config]);

  useEffect(() => {
    const savedData = localStorage.getItem(`settings_${role}`);
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        setSettingsState(prev => ({ ...prev, ...parsed }));
      } catch (e) { /* ignore */ }
    }
  }, [role]);

  const handleToggle = (id) => {
    setSettingsState(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSelectChange = (id, value) => {
    setSettingsState(prev => ({ ...prev, [id]: value }));
  };

  const handleButtonClick = (label) => {
    alert(`🔐 ${label} – this will open a secure dialog.`);
  };

  const handleSave = () => {
    localStorage.setItem(`settings_${role}`, JSON.stringify(settingsState));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
    window.dispatchEvent(new CustomEvent('settingsUpdated', { 
      detail: { role, settings: settingsState }
    }));
    console.log('✅ Settings saved for', role, settingsState);
  };

  const handleReset = () => {
    if (window.confirm('Reset all settings to default values?')) {
      const initial = {};
      config.settings.forEach(section => {
        section.items.forEach(item => {
          if (item.type === 'toggle' || item.type === 'select') {
            initial[item.id] = item.default;
          }
        });
      });
      setSettingsState(initial);
      localStorage.removeItem(`settings_${role}`);
      setShowReset(false);
      alert('Settings have been reset to defaults.');
    }
  };

  // ---- Logout handler ----
  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
      navigate('/login');
    }
  };

  const IconComponent = config.icon;
  const bgColor = config.bgColor;
  const fontColor = config.fontColor;
  const cardColor = config.cardColor;

  const activeCount = Object.values(settingsState).filter(v => v === true).length;
  const totalSettings = Object.keys(settingsState).length;

  const heroTextColor = bgColor;

  // Map stat labels to icons (optional)
  const statIcons = {
    'Medical Records': FileText,
    'Appointments': Calendar,
    'Privacy Controls': Lock,
    'Patient List': Users,
    'Case Management': Folder,
    'Appointment Scheduling': Clock,
    'Case Tracking': FolderOpen,
    'Evidence Management': Database,
    'Court Scheduling': Calendar,
    'Sample Tracking': Microscope,
    'Report Generation': FileText,
    'Quality Control': CheckCircle,
    'Evidence Tracking': FileSearch,
    'Analysis Reports': BarChart,
    'Testimony Support': Shield,
    'Hearing Schedules': Calendar,
    'Judgment Records': FileText,
    'Document Filing': FolderOpen,
    'User Management': Users,
    'System Config': SettingsIcon,
    'Security Policies': Shield,
  };

  const renderStatIcon = (stat) => {
    const Icon = statIcons[stat] || Award;
    return <Icon className="h-4 w-4 inline mr-1" />;
  };

  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: bgColor }}>
      <div className="max-w-6xl mx-auto">
        {/* ---- Header: Back button & Logout button ---- */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <button
            onClick={() => navigate(config.dashboardPath)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-all"
            style={{ color: fontColor }}
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Back to Dashboard</span>
          </button>

          {/* Logout button */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-all"
            style={{ color: fontColor }}
          >
            <LogOut className="h-5 w-5" />
            <span>Logout</span>
          </button>
        </div>

        {/* ---- Hero Section – uses cardColor ---- */}
        <div className="rounded-3xl p-8 mb-8 text-center" style={{ backgroundColor: cardColor }}>
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 rounded-full bg-white shadow-lg" style={{ color: bgColor }}>
              <IconComponent className="h-12 w-12" />
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold drop-shadow-lg" style={{ color: heroTextColor }}>
              {config.title}
            </h1>
            <p className="text-2xl font-medium" style={{ color: heroTextColor }}>
              {config.description}
            </p>
            <div className="max-w-3xl mx-auto mt-2">
              <p className="text-base leading-relaxed" style={{ color: heroTextColor }}>
                {config.extendedDescription}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 mt-4">
              {config.stats && config.stats.map((stat, i) => (
                <span key={i} className="px-3 py-1 rounded-full bg-white/20 text-sm font-medium flex items-center gap-1" style={{ color: heroTextColor }}>
                  {renderStatIcon(stat)} {stat}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 mt-2 text-sm" style={{ color: heroTextColor }}>
              <span>Target: <strong>{config.purpose}</strong></span>
              <span>•</span>
              <span>Settings: {totalSettings}</span>
              <span>•</span>
              <span>Active: {activeCount}</span>
            </div>
          </div>
        </div>

        {/* ---- Settings Card ---- */}
        <div className="rounded-3xl shadow-2xl p-8 space-y-8" style={{ backgroundColor: cardColor }}>
          {config.settings.map((section, idx) => {
            const SectionIcon = section.icon || Sliders;
            return (
              <div key={idx} className="space-y-4">
                <div className="flex items-start gap-3 border-b pb-2" style={{ borderColor: bgColor + '40' }}>
                  <SectionIcon className="h-6 w-6 mt-1" style={{ color: bgColor }} />
                  <div>
                    <h2 className="text-xl font-bold" style={{ color: bgColor }}>{section.section}</h2>
                    {section.description && (
                      <p className="text-sm opacity-70" style={{ color: bgColor }}>{section.description}</p>
                    )}
                  </div>
                </div>
                <div className="space-y-3 pl-6">
                  {section.items.map((item) => (
                    <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between py-1">
                      <span className="text-sm sm:text-base" style={{ color: bgColor }}>{item.label}</span>
                      <div className="mt-2 sm:mt-0">
                        {item.type === 'toggle' && (
                          <button
                            onClick={() => handleToggle(item.id)}
                            className={`relative w-12 h-6 rounded-full transition-colors ${settingsState[item.id] ? 'bg-blue-600' : 'bg-gray-300'}`}
                          >
                            <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${settingsState[item.id] ? 'translate-x-6' : ''}`} />
                          </button>
                        )}
                        {item.type === 'select' && (
                          <select
                            value={settingsState[item.id] || ''}
                            onChange={(e) => handleSelectChange(item.id, e.target.value)}
                            className="border rounded-lg p-1.5 text-sm bg-white min-w-[120px]"
                            style={{ borderColor: bgColor + '60' }}
                          >
                            {item.options.map(opt => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        )}
                        {item.type === 'button' && (
                          <button
                            onClick={() => handleButtonClick(item.label)}
                            className="px-4 py-1.5 text-sm rounded-lg text-white transition hover:opacity-90 shadow-sm"
                            style={{ backgroundColor: bgColor }}
                          >
                            {item.text || 'Update'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Action Buttons */}
          <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setShowReset(!showReset)}
              className="px-4 py-2 rounded-lg text-sm font-medium border transition hover:bg-gray-50"
              style={{ borderColor: bgColor, color: bgColor }}
            >
              <RefreshCw className="h-4 w-4 inline mr-1" />
              Reset Defaults
            </button>
            {showReset && (
              <button
                onClick={handleReset}
                className="px-4 py-2 rounded-lg text-sm font-medium text-white transition hover:opacity-90"
                style={{ backgroundColor: '#ef4444' }}
              >
                Confirm Reset
              </button>
            )}
            <button
              onClick={handleSave}
              className="px-6 py-2.5 rounded-lg text-white font-semibold flex items-center gap-2 transition hover:opacity-90 shadow-md"
              style={{ backgroundColor: bgColor }}
            >
              <Save className="h-4 w-4" />
              {saved ? '✓ Saved!' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 text-center text-white/50 text-xs">
          <p>Settings are saved locally and applied instantly. Changes persist across sessions.</p>
        </div>
      </div>
    </div>
  );
};

export default Settings;