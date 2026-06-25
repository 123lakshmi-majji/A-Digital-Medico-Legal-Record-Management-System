import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FolderKanban, FileText, Settings,
  Bell, Library, LogOut, UserCircle,
  Calendar, FileBadge, Upload, Files, Scale, Users, Shield,
  Stethoscope, Activity, ClipboardList, PlusCircle, Search,
  Database, Lock, Brain, BarChart3, AlertCircle, RotateCcw,
  Microscope, Clipboard, Eye, CheckCircle, AlertTriangle, Gavel, Clock
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../hooks/useAuth';

const darkenColor = (hex, percent = 20) => {
  const R = parseInt(hex.slice(1, 3), 16);
  const G = parseInt(hex.slice(3, 5), 16);
  const B = parseInt(hex.slice(5, 7), 16);
  const darken = (c) => Math.max(0, c - (c * percent / 100));
  const newR = Math.floor(darken(R)).toString(16).padStart(2, '0');
  const newG = Math.floor(darken(G)).toString(16).padStart(2, '0');
  const newB = Math.floor(darken(B)).toString(16).padStart(2, '0');
  return `#${newR}${newG}${newB}`;
};

const Sidebar = ({ role: propRole, baseColor }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const effectiveRole = propRole || user?.role || 'patient';

  // ---- Read user permissions from localStorage ----
  let userPermissions = [];
  try {
    userPermissions = JSON.parse(localStorage.getItem('userPermissions') || '[]');
    if (!Array.isArray(userPermissions)) userPermissions = [];
  } catch (e) {
    userPermissions = [];
  }
  const hasAssignedPermissions = userPermissions.length > 0;

  // ---- Helper to check if permission is granted ----
  const hasPermission = (permissionId) => {
    if (!permissionId) return true;
    return userPermissions.includes(permissionId);
  };

  // ---- Menu definitions (all roles) ----
  const menuItems = {
    patient: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/patient', permissionId: 'view_dashboard' },
      { label: 'My Cases', icon: FolderKanban, path: '/patient/cases', permissionId: 'view_cases' },
      { label: 'Appointments', icon: Calendar, path: '/patient/appointments', permissionId: 'view_appointments' },
      { label: 'Medical Records', icon: Files, path: '/patient/records', permissionId: 'view_records' },
      { label: 'Case Reports', icon: FileText, path: '/patient/reports', permissionId: 'view_reports' },
      { label: 'Upload Documents', icon: Upload, path: '/patient/upload', permissionId: 'upload_documents' },
    ],
    doctor: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/doctor', permissionId: 'view_dashboard' },
      { label: 'My Patients', icon: Users, path: '/doctor/patients', permissionId: 'view_patients' },
      { label: 'Appointments', icon: Calendar, path: '/doctor/appointments', permissionId: 'view_appointments' },
      { label: 'Medical Records', icon: Files, path: '/doctor/records', permissionId: 'view_records' },
      { label: 'Cases', icon: FolderKanban, path: '/doctor/cases', permissionId: 'view_cases' },
      { label: 'View', icon: Eye, path: '/doctor/view', permissionId: 'view_cases' },
      { label: 'Uploads', icon: Upload, path: '/doctor/upload', permissionId: 'upload_documents' },
    ],
    admin: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/admin', permissionId: 'view_dashboard' },
      { label: 'User Management', icon: Users, path: '/admin/users', permissionId: 'view_users' },
      { label: 'Roles & Permissions', icon: Shield, path: '/admin/roles', permissionId: 'view_roles' },
      { label: 'Evidence Management', icon: Database, path: '/admin/evidence', permissionId: 'view_evidence' },
      { label: 'Records Management', icon: FileText, path: '/admin/reports', permissionId: 'view_records' },
    ],
    legal_authority: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/legal', permissionId: 'view_dashboard' },
      { label: 'Total Cases', icon: FolderKanban, path: '/legal/total-cases', permissionId: 'view_cases' },
      { label: 'Verifications', icon: Shield, path: '/legal/verifications', permissionId: 'verify_evidence' },
      { label: 'Evidence Submitted', icon: Database, path: '/legal/evidence-submitted', permissionId: 'view_evidence' },
      { label: 'Uploads', icon: Upload, path: '/legal/uploads', permissionId: 'upload_documents' },
      { label: 'Cases Near Deadline', icon: Clock, path: '/legal/cases-near-deadline', permissionId: 'view_cases' },
    ],
    lab_specialist: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/lab', permissionId: 'view_dashboard' },
      { label: 'Test Requests', icon: Clipboard, path: '/lab/test-requests', permissionId: 'view_test_requests' },
      { label: 'Lab Results', icon: Microscope, path: '/lab/results', permissionId: 'view_results' },
      { label: 'Generate Reports', icon: FileText, path: '/lab/generate-reports', permissionId: 'generate_reports' },
      { label: 'Upload Reports', icon: Upload, path: '/lab/upload-reports', permissionId: 'upload_documents' },
    ],
    forensic: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/forensic', permissionId: 'view_dashboard' },
      { label: 'Evidence Examination', icon: Microscope, path: '/forensic/examination', permissionId: 'view_evidence' },
      { label: 'Sample Collection', icon: Database, path: '/forensic/samples', permissionId: 'view_evidence' },
      { label: 'Upload Evidence', icon: Upload, path: '/forensic/upload', permissionId: 'upload_evidence' },
      { label: 'Reports', icon: FileText, path: '/forensic/reports', permissionId: 'view_reports' },
    ],
    court: [
      { label: 'Dashboard', icon: LayoutDashboard, path: '/court', permissionId: 'view_dashboard' },
      { label: 'Cases', icon: FolderKanban, path: '/court/cases', permissionId: 'view_cases' },
      { label: 'Hearing Schedule', icon: Calendar, path: '/court/hearings', permissionId: 'view_hearings' },
      { label: 'Judgment Records', icon: FileBadge, path: '/court/judgments', permissionId: 'view_records' },
      { label: 'Upload Documents', icon: Upload, path: '/court/upload', permissionId: 'upload_documents' },
    ],
  };

  // ---- Get all items for the role (fallback to patient) ----
  const allItems = menuItems[effectiveRole] || menuItems.patient;

  // ---- Filter items based on permissions ----
  // Admin always sees all; other roles: if permissions assigned, filter; else show all.
  const isAdmin = effectiveRole === 'admin';
  let filteredItems = isAdmin
    ? allItems
    : (hasAssignedPermissions ? allItems.filter(item => hasPermission(item.permissionId)) : allItems);

  // ---- GUARANTEE: If filteredItems is empty, show all items ----
  const finalItems = filteredItems.length > 0 ? filteredItems : allItems;

  // ---- Emergency fallback: if finalItems is STILL empty, hardcode some items ----
  const displayItems = finalItems.length > 0 ? finalItems : [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/', permissionId: '' },
    { label: 'Profile', icon: UserCircle, path: '/profile', permissionId: '' },
  ];

  // ---- Colors and styles (unchanged) ----
  const defaultColors = {
    patient: '#068e18',
    admin: '#2563EB',
    doctor: '#066699',
    legal_authority: '#ae5cf6',
    lab_specialist: '#066699',
    forensic: '#b65cf6',
    court: '#e142a1',
  };
  const mainColor = baseColor || defaultColors[effectiveRole] || '#3B82F6';
  const darkColor = darkenColor(mainColor, 15);
  const darkerActive = darkenColor(mainColor, 30);
  const borderColor = darkenColor(mainColor, 10);
  const profileBg = `${mainColor}30`;

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout error:', error);
      window.location.href = '/login';
    }
  };

  const handleProfileClick = () => {
    navigate('/profile');
  };

  const displayName = user?.name || user?.full_name || 'Guest';
  const patientId = user?.patientId || user?.id || 'N/A';

  let portalTitle = 'MediLex Portal';
  if (effectiveRole === 'patient') portalTitle = 'Patient Portal';
  else if (effectiveRole === 'admin') portalTitle = 'Admin Console';
  else if (effectiveRole === 'doctor') portalTitle = 'Doctor Portal';
  else if (effectiveRole === 'legal_authority') portalTitle = 'Police Portal';
  else if (effectiveRole === 'lab_specialist') portalTitle = 'Lab Specialist Portal';
  else if (effectiveRole === 'forensic') portalTitle = 'Forensic Portal';
  else if (effectiveRole === 'court') portalTitle = 'Court Portal';

  return (
    <aside
      className="fixed left-0 top-16 md:top-20 w-72 h-[calc(100vh-4rem)] md:h-[calc(100vh-5rem)] flex flex-col shadow-xl overflow-y-auto z-50"
      style={{ backgroundColor: mainColor, color: 'white' }}
    >
      <div 
        className="p-5 border-b" 
        style={{ borderColor: borderColor, backgroundColor: mainColor, flexShrink: 0 }}
      >
        <h2 
          className="text-xl font-bold tracking-tight break-words whitespace-normal" 
          style={{ color: 'white', margin: 0, lineHeight: 1.4 }}
        >
          {portalTitle}
        </h2>
        <p 
          className="text-xs mt-1 break-words" 
          style={{ color: 'rgba(255,255,255,0.7)', margin: 0 }}
        >
          MediLex Platform
        </p>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {displayItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all",
                  isActive ? "shadow-md" : "hover:bg-opacity-20"
                )
              }
              style={({ isActive }) => ({
                backgroundColor: isActive ? darkerActive : 'transparent',
                color: 'white'
              })}
              onMouseEnter={(e) => {
                if (!e.currentTarget.classList.contains('active')) {
                  e.currentTarget.style.backgroundColor = darkColor;
                }
              }}
              onMouseLeave={(e) => {
                if (!e.currentTarget.classList.contains('active')) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }
              }}
            >
              <Icon size={20} className="flex-shrink-0" />
              <span className="whitespace-normal break-words leading-tight">
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t mt-auto" style={{ borderColor: borderColor, flexShrink: 0 }}>
        <div className="rounded-xl p-3" style={{ backgroundColor: profileBg }}>
          <button
            onClick={handleProfileClick}
            className="w-full text-left flex items-center gap-3"
            style={{ color: 'white' }}
          >
            <UserCircle className="h-8 w-8 flex-shrink-0" />
            <div className="min-w-0">
              <p className="font-semibold break-words">{displayName}</p>
              <p className="text-xs opacity-80 break-words">
                {effectiveRole === 'patient' ? `ID: ${patientId}` : effectiveRole}
              </p>
            </div>
          </button>
          <button
            onClick={handleLogout}
            className="mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition"
            style={{ backgroundColor: 'rgba(244, 63, 94, 0.3)', color: 'white' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(244, 63, 94, 0.5)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(244, 63, 94, 0.3)'}
          >
            <LogOut className="h-4 w-4 flex-shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;