import { Outlet } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';
import { portalRoles } from '../utils/publicContent';

const AdminLayout = () => {
  const navItems = [
    { path: '/admin', label: 'Dashboard', icon: 'Dashboard' },
    { path: '/admin/users', label: 'User Management', icon: 'Users' },
    { path: '/admin/roles', label: 'Roles & Permissions', icon: 'Shield' },
    { path: '/admin/cases', label: 'Case Management', icon: 'Folder' },
    { path: '/admin/evidence', label: 'Evidence Management', icon: 'Database' },
    { path: '/admin/reports', label: 'Report Management', icon: 'FileText' },
    { path: '/admin/audit', label: 'Audit Logs', icon: 'FileText' },
    { path: '/admin/notifications', label: 'Notifications', icon: 'Bell' },
    { path: '/admin/analytics', label: 'Analytics', icon: 'BarChart' },
    { path: '/admin/security', label: 'Security Center', icon: 'Lock' },
    { path: '/admin/ai-insights', label: 'AI Insights', icon: 'Brain' },
    { path: '/settings', label: 'System Settings', icon: 'Settings' },
    { path: '/admin/backup', label: 'Backup & Recovery', icon: 'Database' },
  ];

  return (
    <div className="min-h-screen bg-blue-100">
      {/* Fixed Sidebar - width: w-72 (18rem = 288px) */}
      <Sidebar
        items={navItems}
        role="admin"
        baseColor={portalRoles.admin.accentHex}
      />
      
      {/* Main content - pushed right by sidebar width */}
      <div className="ml-0 md:ml-72 flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 mt-16 md:mt-20">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
