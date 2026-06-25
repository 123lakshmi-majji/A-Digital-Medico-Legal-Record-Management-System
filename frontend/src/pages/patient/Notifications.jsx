// Notifications.jsx
import { Bell, AlertCircle, FileCheck2, Mail, Clock } from 'lucide-react';

const Notifications = () => {
  const notifications = [
    { icon: AlertCircle, title: 'Case Alerts', text: 'Updates related to case status and document verification.', status: '3 unread', color: 'rose' },
    { icon: FileCheck2, title: 'Report Updates', text: 'Notifications for newly available reports.', status: '2 new', color: 'emerald' },
    { icon: Mail, title: 'Account Messages', text: 'Security and profile-related notifications.', status: 'All clear', color: 'blue' },
  ];

  return (
    <div className="p-6 md:p-8 bg-gradient-to-br from-slate-50 via-white to-rose-50/30 min-h-screen">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-600 bg-rose-50 inline-block px-3 py-1 rounded-full">
          Patient access
        </p>
        <h2 className="text-3xl font-bold text-slate-800 mt-2">🔔 Notifications</h2>
        <p className="text-slate-500 mt-1">Review case alerts, document updates, and account notifications.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {notifications.map((item, idx) => (
          <div key={idx} className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-5 border-t-4 border-t-rose-400 group">
            <div className="flex items-start justify-between">
              <div className={`p-2 rounded-lg bg-${item.color}-50`}>
                <item.icon className={`h-5 w-5 text-${item.color}-600`} />
              </div>
              <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                item.status.includes('unread') || item.status.includes('new') ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
              }`}>
                {item.status}
              </span>
            </div>
            <h3 className="font-bold text-slate-800 mt-3">{item.title}</h3>
            <p className="text-sm text-slate-500 mt-1 leading-relaxed">{item.text}</p>
            <button className="mt-4 text-sm text-slate-600 hover:text-slate-900 font-medium flex items-center gap-1">
              View all <Clock className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Notifications;
