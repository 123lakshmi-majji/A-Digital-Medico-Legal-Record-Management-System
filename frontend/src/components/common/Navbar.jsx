import { useState, useEffect, useRef } from 'react';
import { Bell, Settings, Check, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import ThemeToggle from '../ThemeToggle';
import LanguageSwitcher from '../LanguageSwitcher';
import {
  getNotifications,
  getUnreadCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../../services/notificationService';

const Navbar = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const userId = user?.id || user?.email || 'guest';

  // ---- Notification state ----
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef(null);

  // ---- Load notifications ----
  const loadNotifications = () => {
    const notifs = getNotifications(userId);
    setNotifications(notifs);
    setUnreadCount(getUnreadCount(userId));
  };

  useEffect(() => {
    loadNotifications();
    const handleUpdate = () => loadNotifications();
    window.addEventListener('notificationUpdated', handleUpdate);
    return () => window.removeEventListener('notificationUpdated', handleUpdate);
  }, [userId]);

  // ---- Click outside to close dropdown ----
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ---- Handlers ----
  const handleBellClick = () => setShowNotifications(!showNotifications);

  const handleMarkAsRead = (id) => {
    markNotificationAsRead(userId, id);
    loadNotifications();
  };

  const handleMarkAllRead = () => {
    markAllNotificationsAsRead(userId);
    loadNotifications();
  };

  const handleNotificationClick = (notif) => {
    if (!notif.read) handleMarkAsRead(notif.id);
    if (notif.link) {
      navigate(notif.link);
      setShowNotifications(false);
    }
  };

  const handleSettingsClick = () => navigate('/settings');

  // ---- Format time ----
  const formatTime = (timestamp) => {
    const diff = Date.now() - new Date(timestamp).getTime();
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  // ---- Role → colour (used for bell border AND MediLex title) ----
  const roleColour = {
    admin: '#2563EB',
    doctor: '#0ba2c0ef',
    patient: '#036a27',
    legal_authority: '#8B5CF6',
    lab_specialist: '#0ba2c0ef',
    forensic: '#8B5CF6',
    court: '#dd186a',
  };
  const currentRole = user?.role || 'patient';
  const accentColour = roleColour[currentRole] || '#3B82F6';

  const getModuleName = () => {
    if (!user) return 'Portal';
    switch (user.role) {
      case 'admin': return 'Admin Console';
      case 'doctor': return 'Doctor Portal';
      case 'patient': return 'Patient Portal';
      case 'legal_authority': return 'Police Portal';
      case 'lab_specialist': return 'Lab Specialist Portal';
      case 'forensic': return 'Forensic Portal';
      case 'court': return 'Court Portal';
      default: return 'MediLex';
    }
  };

  // ---- Type colours for notification badges ----
  const getTypeColor = (type) => {
    switch (type) {
      case 'success': return 'text-emerald-500 bg-emerald-50';
      case 'warning': return 'text-amber-500 bg-amber-50';
      case 'error': return 'text-rose-500 bg-rose-50';
      default: return 'text-blue-500 bg-blue-50';
    }
  };

  return (
    <nav className="fixed top-0 left-0 w-full z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo + Title */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="relative flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900/40 dark:to-blue-800/40 flex items-center justify-center shadow-md transition-transform duration-300 hover:scale-105 border border-blue-200 dark:border-blue-700">
                <svg width="34" height="34" viewBox="0 0 34 34" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <g transform="translate(2, 2)">
                    <circle cx="8" cy="18" r="3.5" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5"/>
                    <circle cx="8" cy="18" r="1.5" fill="#2563EB"/>
                    <line x1="8" y1="14.5" x2="8" y2="12" stroke="#2563EB" strokeWidth="1.8" strokeLinecap="round"/>
                    <path d="M8 12 C10 12, 12 10, 12 7.5 C12 5.5, 11 4, 11 4" stroke="#2563EB" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
                    <path d="M12 7.5 C12 5.5, 13 4, 15 4" stroke="#2563EB" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
                    <path d="M11 4 C9 3, 6 3, 5 5" stroke="#2563EB" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
                    <circle cx="5" cy="5" r="1.8" fill="#60A5FA" stroke="#2563EB" strokeWidth="1.2"/>
                    <path d="M15 4 C17 3, 20 3, 21 5" stroke="#2563EB" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
                    <circle cx="21" cy="5" r="1.8" fill="#60A5FA" stroke="#2563EB" strokeWidth="1.2"/>
                    <circle cx="11.5" cy="6.5" r="1.2" fill="#93C5FD" stroke="#2563EB" strokeWidth="1"/>
                  </g>
                  <g transform="translate(18, 6)">
                    <line x1="8" y1="4" x2="8" y2="14" stroke="#D97706" strokeWidth="2" strokeLinecap="round"/>
                    <path d="M6 14 L10 14" stroke="#D97706" strokeWidth="2" strokeLinecap="round"/>
                    <line x1="2" y1="8" x2="14" y2="8" stroke="#D97706" strokeWidth="2" strokeLinecap="round"/>
                    <line x1="2" y1="8" x2="1" y2="11" stroke="#D97706" strokeWidth="1.5"/>
                    <line x1="2" y1="8" x2="3" y2="11" stroke="#D97706" strokeWidth="1.5"/>
                    <path d="M0 11 L4 11 L4 12.5 L0 12.5 Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1"/>
                    <line x1="14" y1="8" x2="13" y2="11" stroke="#D97706" strokeWidth="1.5"/>
                    <line x1="14" y1="8" x2="15" y2="11" stroke="#D97706" strokeWidth="1.5"/>
                    <path d="M12 11 L16 11 L16 12.5 L12 12.5 Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1"/>
                    <circle cx="8" cy="3" r="1.5" fill="#FBBF24" stroke="#D97706" strokeWidth="1"/>
                  </g>
                  <line x1="16" y1="14" x2="16" y2="20" stroke="#93C5FD" strokeWidth="1.5" strokeLinecap="round"/>
                  <line x1="13.5" y1="17" x2="18.5" y2="17" stroke="#93C5FD" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-amber-400 rounded-full animate-pulse"></div>
            </div>
            <div className="text-2xl md:text-3xl font-extrabold tracking-tight">
              <span className="bg-none bg-clip-text text-transparent" style={{ color: accentColour, background: 'none' }}>MediLex</span>
              <span className="hidden sm:inline ml-2 text-base md:text-lg font-semibold">
                <span className="bg-gradient-to-r from-amber-500 to-amber-700 bg-clip-text text-transparent">– Where Medical Meets Legal</span>
              </span>
            </div>
          </div>

          {/* Right section */}
          <div className="flex items-center gap-4">
            <div className="hidden md:block px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-500/10 to-purple-500/10 dark:from-indigo-500/20 dark:to-purple-500/20 border border-indigo-200 dark:border-indigo-800 shadow-sm">
              <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 tracking-wide">{getModuleName()}</span>
            </div>

            {/* Notifications */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={handleBellClick}
                className="relative p-2 transition-all duration-300 transform hover:scale-110 hover:rotate-12 rounded-full bg-white dark:bg-slate-800"
                style={{ border: `2px solid ${accentColour}`, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" fill="white" stroke={accentColour} strokeWidth="1.8" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 md:w-96 max-h-[70vh] bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden z-50">
                  <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-3 flex justify-between items-center">
                    <h3 className="font-semibold text-slate-800 dark:text-white">Notifications</h3>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                      >
                        <Check className="h-3 w-3" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-slate-500 dark:text-slate-400 text-sm">
                        <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                        No notifications
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-700">
                        {notifications.map((notif) => (
                          <div
                            key={notif.id}
                            className={`p-3 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer ${!notif.read ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
                            onClick={() => handleNotificationClick(notif)}
                          >
                            <div className="flex items-start gap-2">
                              <div className={`p-1 rounded-full shrink-0 ${getTypeColor(notif.type)}`}>
                                {notif.type === 'success' && <Check className="h-3 w-3" />}
                                {notif.type === 'warning' && <X className="h-3 w-3" />}
                                {notif.type === 'error' && <X className="h-3 w-3" />}
                                {notif.type === 'info' && <Bell className="h-3 w-3" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{notif.title}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 break-words">{notif.message}</p>
                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{formatTime(notif.timestamp)}</p>
                              </div>
                              {!notif.read && <span className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-1"></span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="sticky bottom-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 p-2 text-center">
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-xs text-slate-500 hover:underline"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>

            <LanguageSwitcher />
            <ThemeToggle />

            <button
              onClick={handleSettingsClick}
              className="p-2 transition-all duration-300 transform hover:scale-110 rounded-full"
              aria-label="Settings"
            >
              <Settings className="h-5 w-5" stroke={accentColour} strokeWidth="1.8" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;