import { Outlet } from 'react-router-dom';
import PublicFooter from './PublicFooter';
import PublicNavbar from './PublicNavbar';

const PublicLayout = () => (
  <div className="min-h-screen bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-white">
    <PublicNavbar />
    <main className="pt-16">
      <Outlet />
    </main>
    <PublicFooter />
  </div>
);

export default PublicLayout;
