// src/services/notificationService.js

const NOTIFICATIONS_KEY = 'medilex_notifications';

// Get notifications for the current user
export const getNotifications = (userId) => {
  if (!userId) return [];
  const key = `${NOTIFICATIONS_KEY}_${userId}`;
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
};

// Add a new notification
export const addNotification = (userId, { title, message, type = 'info', link = null }) => {
  if (!userId) return;
  const notifications = getNotifications(userId);
  const newNotification = {
    id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    title,
    message,
    type, // 'info', 'success', 'warning', 'error'
    link,
    read: false,
    timestamp: new Date().toISOString(),
  };
  notifications.unshift(newNotification); // newest first
  const key = `${NOTIFICATIONS_KEY}_${userId}`;
  localStorage.setItem(key, JSON.stringify(notifications));
  // Dispatch event for real‑time updates
  window.dispatchEvent(new CustomEvent('notificationUpdated', { detail: { userId, notifications } }));
};

// Mark a notification as read
export const markNotificationAsRead = (userId, notificationId) => {
  const notifications = getNotifications(userId);
  const updated = notifications.map(n =>
    n.id === notificationId ? { ...n, read: true } : n
  );
  const key = `${NOTIFICATIONS_KEY}_${userId}`;
  localStorage.setItem(key, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('notificationUpdated', { detail: { userId, notifications: updated } }));
  return updated;
};

// Mark all notifications as read
export const markAllNotificationsAsRead = (userId) => {
  const notifications = getNotifications(userId);
  const updated = notifications.map(n => ({ ...n, read: true }));
  const key = `${NOTIFICATIONS_KEY}_${userId}`;
  localStorage.setItem(key, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('notificationUpdated', { detail: { userId, notifications: updated } }));
  return updated;
};

// Get unread count
export const getUnreadCount = (userId) => {
  const notifications = getNotifications(userId);
  return notifications.filter(n => !n.read).length;
};

// Clear all notifications for a user (on logout)
export const clearNotifications = (userId) => {
  if (!userId) return;
  const key = `${NOTIFICATIONS_KEY}_${userId}`;
  localStorage.removeItem(key);
  window.dispatchEvent(new CustomEvent('notificationUpdated', { detail: { userId, notifications: [] } }));
};