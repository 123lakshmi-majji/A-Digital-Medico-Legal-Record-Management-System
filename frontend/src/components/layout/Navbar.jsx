// components/common/Navbar.jsx
import { useState } from 'react';
import { Bell, Globe, Sun, Moon } from 'lucide-react';
import ThemeToggle from '../ThemeToggle';
import LanguageSwitcher from '../LanguageSwitcher';

const Navbar = () => {
  const [notificationCount, setNotificationCount] = useState(3); // TODO: connect to real data

  const handleNotificationClick = () => {
    alert('🔔 You have 3 new notifications');
  };

  return (
    <nav className="fixed top-0 left-0 w-full z-50 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Title */}
          <div className="flex items-center flex-shrink-0">
            <div className="text-xl md:text-2xl font-extrabold tracking-tight">
              <span className="bg-gradient-to-r from-blue-700 to-cyan-600 bg-clip-text text-transparent">
                MediLex
              </span>
              <span className="text-slate-600 dark:text-slate-300 text-sm md:text-base font-medium ml-1">
                – Where Medical Meets Legal
              </span>
            </div>
          </div>

          {/* Right icons */}
          <div className="flex items-center gap-3 md:gap-4">
            <button
              onClick={handleNotificationClick}
              className="relative p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <Bell className="h-5 w-5 text-slate-700 dark:text-slate-200" />
              {notificationCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full"></span>
              )}
            </button>
            <LanguageSwitcher />
            <ThemeToggle />
            <div className="hidden md:block w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500"></div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
