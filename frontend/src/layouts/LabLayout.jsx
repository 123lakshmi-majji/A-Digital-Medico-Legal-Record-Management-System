import { Outlet } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';

const LabLayout = () => {
  return (
    <div className="flex h-screen bg-[#ceebf7]">
      <Sidebar role="lab_specialist" />
      {/* Main content – pushed right by sidebar width (w-72 = 288px) */}
      <div className="flex-1 flex flex-col ml-0 md:ml-72 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 mt-16 md:mt-20">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default LabLayout;
