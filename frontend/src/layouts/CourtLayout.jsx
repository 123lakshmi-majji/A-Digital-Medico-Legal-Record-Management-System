import { Outlet } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';

const CourtLayout = () => {
  // Court module background – soft violet/purple (matching dashboard)
  const mainBackground = '#f4eaff';   // Soft violet/lavender

  return (
    <div className="flex h-screen" style={{ backgroundColor: mainBackground }}>
      <Sidebar role="court" />
      <div className="flex-1 flex flex-col ml-72 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 mt-16 md:mt-20" style={{ backgroundColor: mainBackground }}>
          <Outlet />
        </main>
      </div>
      {/* Floating AI Assistant – renders via portal to body */}

    </div>
  );
};

export default CourtLayout;
