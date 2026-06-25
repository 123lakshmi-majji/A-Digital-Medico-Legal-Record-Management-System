import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { 
  Bell, Send, Trash2, CheckCircle, Clock, Users, 
  UserCheck, AlertCircle, Filter, Eye, EyeOff
} from 'lucide-react';
import { getNotifications, sendNotification, addAuditLog } from '../../services/adminStorageService';

const NotificationsCenter = () => {
  const [notifications, setNotifications] = useState([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [recipient, setRecipient] = useState('all');
  const [category, setCategory] = useState('general');
  const [filterRecipient, setFilterRecipient] = useState('all');
  const [showSendForm, setShowSendForm] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = () => {
    setNotifications(getNotifications());
  };

  const handleSendNotification = () => {
    if (!title.trim() || !message.trim()) {
      alert('Please fill in both title and message');
      return;
    }

    setSending(true);
    // Simulate async send
    setTimeout(() => {
      const newNotification = {
        title: title.trim(),
        message: message.trim(),
        recipient: recipient,
        category: category,
        readBy: []
      };
      sendNotification(newNotification);
      setTitle('');
      setMessage('');
      loadNotifications();
      setSending(false);
      addAuditLog({ action: 'SEND_NOTIFICATION', details: `Notification sent to ${recipient}: ${title}` });
    }, 500);
  };

  const handleDeleteNotification = (id) => {
    if (window.confirm('Delete this notification permanently?')) {
      const updated = notifications.filter(n => n.id !== id);
      localStorage.setItem('admin_notifications', JSON.stringify(updated));
      setNotifications(updated);
      addAuditLog({ action: 'DELETE_NOTIFICATION', details: `Deleted notification ID ${id}` });
    }
  };

  const handleMarkAsRead = (id) => {
    const updated = notifications.map(n => {
      if (n.id === id && !n.readBy?.includes('admin')) {
        return { ...n, readBy: [...(n.readBy || []), 'admin'] };
      }
      return n;
    });
    localStorage.setItem('admin_notifications', JSON.stringify(updated));
    setNotifications(updated);
  };

  const filteredNotifications = notifications.filter(n => {
    if (filterRecipient === 'all') return true;
    return n.recipient === filterRecipient;
  });

  const getRecipientLabel = (recipient) => {
    const labels = { all: 'All Users', doctors: 'Doctors', patients: 'Patients', legal: 'Legal Authority', admin: 'Admins' };
    return labels[recipient] || recipient;
  };

  const getCategoryColor = (cat) => {
    const colors = { general: 'bg-blue-100 text-blue-700', alert: 'bg-red-100 text-red-700', reminder: 'bg-amber-100 text-amber-700', update: 'bg-emerald-100 text-emerald-700' };
    return colors[cat] || colors.general;
  };

  return (
    <div className="bg-blue-50 min-h-screen p-6 space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Communication</p>
        <h1 className="text-2xl font-bold text-gray-800">Notifications Center</h1>
        <p className="text-sm text-gray-500 mt-1">Send alerts and manage system notifications</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Send Notification Form */}
        <Card className="border-0 shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Send className="h-5 w-5 text-blue-600" />
              Compose Notification
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Notification Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <textarea
                placeholder="Message content..."
                rows="4"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium mb-1">Recipient</label>
                  <select
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="all">All Users</option>
                    <option value="doctors">Doctors</option>
                    <option value="patients">Patients</option>
                    <option value="legal">Legal Authority</option>
                    <option value="admin">Admins</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="general">General</option>
                    <option value="alert">Alert</option>
                    <option value="reminder">Reminder</option>
                    <option value="update">Update</option>
                  </select>
                </div>
              </div>
              <button
                onClick={handleSendNotification}
                disabled={sending}
                className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {sending ? <Clock className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
                {sending ? 'Sending...' : 'Send Notification'}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card className="border-0 shadow-md bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              Notification Stats
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 grid-cols-2">
              <div className="p-3 bg-blue-50 rounded-lg text-center">
                <p className="text-2xl font-bold text-blue-700">{notifications.length}</p>
                <p className="text-xs text-gray-600">Total Sent</p>
              </div>
              <div className="p-3 bg-emerald-50 rounded-lg text-center">
                <p className="text-2xl font-bold text-emerald-700">
                  {notifications.filter(n => n.readBy?.includes('admin')).length}
                </p>
                <p className="text-xs text-gray-600">Read by Admin</p>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t">
              <p className="text-sm text-gray-600 mb-2">Quick Tip:</p>
              <p className="text-xs text-gray-500">Notifications appear in the user's dashboard bell icon. Use categories to help users prioritize.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Notification History */}
      <Card className="border-0 shadow-md bg-white">
        <CardHeader className="pb-2">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-600" />
              Notification History
            </CardTitle>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <select
                value={filterRecipient}
                onChange={(e) => setFilterRecipient(e.target.value)}
                className="text-sm border rounded-lg p-1.5"
              >
                <option value="all">All Recipients</option>
                <option value="all">All Users</option>
                <option value="doctors">Doctors</option>
                <option value="patients">Patients</option>
                <option value="legal">Legal Authority</option>
                <option value="admin">Admins</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredNotifications.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Bell className="h-12 w-12 mx-auto text-gray-300 mb-3" />
              <p>No notifications sent yet</p>
              <p className="text-xs">Compose and send your first notification above</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredNotifications.map(notif => (
                <div key={notif.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border rounded-lg hover:bg-gray-50 transition">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-800">{notif.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${getCategoryColor(notif.category)}`}>
                        {notif.category}
                      </span>
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                        {getRecipientLabel(notif.recipient)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{notif.message}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-gray-400">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(notif.date).toLocaleString()}</span>
                      <span className="flex items-center gap-1"><UserCheck className="h-3 w-3" /> Read by: {notif.readBy?.length || 0} user(s)</span>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3 sm:mt-0">
                    {!notif.readBy?.includes('admin') && (
                      <button onClick={() => handleMarkAsRead(notif.id)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Mark as read">
                        <CheckCircle className="h-4 w-4" />
                      </button>
                    )}
                    <button onClick={() => handleDeleteNotification(notif.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>


    </div>
  );
};

export default NotificationsCenter;
