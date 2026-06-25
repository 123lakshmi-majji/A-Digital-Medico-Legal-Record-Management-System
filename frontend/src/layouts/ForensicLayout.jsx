import { Outlet } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';

const ForensicLayout = () => {
  // Forensic module background – same as legal authority layout
  const mainBackground = '#d2b7f3';   // Light purple/lavender

  return (
    <div className="flex h-screen" style={{ backgroundColor: mainBackground }}>
      <Sidebar role="forensic" />
      <div className="flex-1 flex flex-col ml-72 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 mt-16 md:mt-20" style={{ backgroundColor: mainBackground }}>
          <Outlet />
        </main>
      </div>

      {/* Floating AI Assistant – same as legal layout */}

    </div>
  );
};

export default ForensicLayout;
