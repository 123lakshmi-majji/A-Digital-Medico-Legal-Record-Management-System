import React, { createContext, useState, useCallback } from 'react';
import { useToast } from '../components/ui/use-toast';

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const { toast } = useToast();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback((title, description, type = 'info') => {
    const newNotif = { id: Date.now(), title, description, type, read: false, createdAt: new Date() };
    setNotifications(prev => [newNotif, ...prev]);
    setUnreadCount(prev => prev + 1);
    toast({ title, description });
  }, [toast]);

  const markAsRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    setUnreadCount(prev => prev - 1);
  };

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, addNotification, markAsRead }}>
      {children}
    </NotificationContext.Provider>
  );
};
