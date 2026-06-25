// components/layout/Layout.jsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { useAuth } from '../../hooks/useAuth';

const Layout = ({ children, role }) => {
  const { user } = useAuth();
  const actualRole = role || user?.role;

  const navItems = {
    admin: [
      { path: '/admin', label: 'Dashboard', icon: 'LayoutDashboard' },
      { path: '/admin/users', label: 'User Management', icon: 'Users' },
      { path: '/admin/audit', label: 'Audit Logs', icon: 'FileText' },
      { path: '/settings', label: 'Settings', icon: 'Settings' },
    ],
    doctor: [
      { path: '/doctor', label: 'Dashboard', icon: 'LayoutDashboard' },
      { path: '/doctor/patients', label: 'Patient Records', icon: 'Users' },
      { path: '/doctor/upload', label: 'Upload Report', icon: 'Upload' },
      { path: '/settings', label: 'Settings', icon: 'Settings' },
    ],
    patient: [
      { path: '/patient', label: 'Dashboard', icon: 'LayoutDashboard' },
      { path: '/patient/cases', label: 'My Cases', icon: 'FolderKanban' },
      { path: '/patient/documents', label: 'Documents', icon: 'FileText' },
      { path: '/settings', label: 'Settings', icon: 'Settings' },
    ],
    legal_authority: [
      { path: '/legal', label: 'Dashboard', icon: 'LayoutDashboard' },
      { path: '/legal/cases', label: 'Case Management', icon: 'FolderKanban' },
      { path: '/legal/evidence', label: 'Evidence Repository', icon: 'Database' },
      { path: '/legal/verify', label: 'Verification', icon: 'ShieldCheck' },
      { path: '/legal/reports', label: 'Reports', icon: 'BarChart' },
      { path: '/settings', label: 'Settings', icon: 'Settings' },
    ],
    lab_specialist: [
      { path: '/lab', label: 'Dashboard', icon: 'LayoutDashboard' },
      { path: '/lab/test-requests', label: 'Test Requests', icon: 'Clipboard' },
      { path: '/lab/results', label: 'Lab Results', icon: 'Microscope' },
      { path: '/lab/generate-reports', label: 'Generate Reports', icon: 'FileText' },
      { path: '/lab/upload-reports', label: 'Upload Reports', icon: 'Upload' },
      { path: '/settings', label: 'Settings', icon: 'Settings' },
    ],
    // 🔬 Forensic Module
    forensic: [
      { path: '/forensic', label: 'Dashboard', icon: 'LayoutDashboard' },
      { path: '/forensic/requests', label: 'Forensic Requests', icon: 'ClipboardList' },
      { path: '/forensic/examination', label: 'Evidence Examination', icon: 'Microscope' },
      { path: '/forensic/samples', label: 'Sample Collection', icon: 'Syringe' },
      { path: '/forensic/analysis', label: 'Laboratory Analysis', icon: 'FlaskConical' },
      { path: '/forensic/custody', label: 'Chain of Custody', icon: 'Link' },
      { path: '/forensic/reports', label: 'Forensic Reports', icon: 'FileText' },
      { path: '/forensic/verify', label: 'Report Verification', icon: 'ShieldCheck' },
      { path: '/settings', label: 'Settings', icon: 'Settings' },
    ],
    // ⚖️ Court Module
    court: [
      { path: '/court', label: 'Dashboard', icon: 'LayoutDashboard' },
      { path: '/court/cases', label: 'Court Cases', icon: 'FolderKanban' },
      { path: '/court/case-details', label: 'Case Details', icon: 'FileText' },
      { path: '/court/hearings', label: 'Hearing Schedule', icon: 'Calendar' },
      { path: '/court/orders', label: 'Court Orders', icon: 'Scale' },
      { path: '/court/judgments', label: 'Judgment Records', icon: 'Gavel' },
      { path: '/settings', label: 'Settings', icon: 'Settings' },
    ],
  };
  const items = navItems[actualRole] || [];

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900">
      <Sidebar items={items} role={actualRole} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar />
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex-1 overflow-y-auto p-4 md:p-6 mt-16 md:mt-20"
          >
            {children}
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Layout;
