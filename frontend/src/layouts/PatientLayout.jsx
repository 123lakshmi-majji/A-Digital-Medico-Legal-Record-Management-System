import { Outlet } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';
import { portalRoles } from '../utils/publicContent';

const PatientLayout = () => {
  const navItems = [
    { path: '/patient', label: 'Dashboard', icon: 'Dashboard' },
    { path: '/patient/cases', label: 'My Cases', icon: 'Cases' },
    { path: '/patient/records', label: 'Records', icon: 'Records' },
    { path: '/patient/reports', label: 'Reports', icon: 'Reports' },
    { path: '/patient/notifications', label: 'Notifications', icon: 'Notifications' },
    { path: '/patient/documents', label: 'Documents', icon: 'Documents' },
    { path: '/settings', label: 'Settings', icon: 'Settings' },
  ];

  return (
    <div className="flex h-screen bg-emerald-50 dark:bg-gray-900">
      <Sidebar
        items={navItems}
        role="patient"
        baseColor={portalRoles.patient.accentHex}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 mt-16 md:mt-20">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PatientLayout;
