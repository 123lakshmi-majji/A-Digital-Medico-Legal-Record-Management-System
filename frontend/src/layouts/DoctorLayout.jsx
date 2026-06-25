import { Outlet } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';
import { portalRoles } from '../utils/publicContent';

const DoctorLayout = () => {
  const navItems = [
    { path: '/doctor', label: 'Dashboard', icon: 'Dashboard' },
    { path: '/doctor/patients', label: 'Patient Records', icon: 'Users' },
    { path: '/doctor/upload', label: 'Upload Report', icon: 'Upload' },
    { path: '/settings', label: 'Settings', icon: 'Settings' },
  ];

  // Sidebar color for doctor role exactly #077cae
  const doctorSidebarColor = '#046893';
  // Background color for doctor module
  const doctorBg = '#e2f4fc';

  return (
    <div className="flex h-screen" style={{ backgroundColor: doctorBg }}>
      <Sidebar
        items={navItems}
        role="doctor"
        baseColor={doctorSidebarColor}   // Sidebar turns #077cae for doctor
      />
      {/* Margin-left to push content right of sidebar (w-72) */}
      <div className="flex-1 flex flex-col ml-0 md:ml-72 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 mt-16 md:mt-20">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DoctorLayout;
