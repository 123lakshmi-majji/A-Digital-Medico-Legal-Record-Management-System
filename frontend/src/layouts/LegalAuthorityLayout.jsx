import { Outlet } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';

const LegalAuthorityLayout = () => {
  // 👇 CHANGE THIS HEX VALUE TO YOUR DESIRED BACKGROUND COLOUR
  const mainBackground = '#d2b7f3';   // Current: light gray (#f3f4f6)

  return (
    <div className="flex h-screen" style={{ backgroundColor: mainBackground }}>
      <Sidebar role="legal_authority" />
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

export default LegalAuthorityLayout;
