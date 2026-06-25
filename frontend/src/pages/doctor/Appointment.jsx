import { useCallback, useEffect, useRef, useState } from 'react';
import { Calendar, User, Phone, Mail, X } from 'lucide-react';
import { clinicService, getStableUserId, getDisplayName } from '../../services/clinicService';
import { useAuth } from '../../hooks/useAuth';
import { addNotification } from '../../services/notificationService';
import { onDataChange, offDataChange, getLocalData } from '../../services/eventDispatcher';

const Appointment = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const doctorId = getStableUserId(user);
  const doctorName = getDisplayName(user);
  const isLoading = useRef(false);
  const refreshTimeout = useRef(null);

  // ---- Force read from localStorage for this doctor ----
  const forceReadAppointments = useCallback(() => {
    if (!doctorId) return [];
    const raw = getLocalData('medilex_appointments') || [];
    console.log('📦 Raw appointments from localStorage (all):', raw);
    const filtered = raw.filter(apt => String(apt.doctorId) === String(doctorId));
    console.log(`📦 Appointments for doctor ${doctorId}:`, filtered);
    return filtered;
  }, [doctorId]);

  // ---- Load appointments (direct from localStorage) ----
  const loadAppointments = useCallback(async () => {
    if (!doctorId) {
      console.warn('⚠️ Doctor ID not available');
      return;
    }
    if (isLoading.current) {
      console.log('⏳ Already loading appointments, skipping...');
      return;
    }
    isLoading.current = true;
    console.log('🔄 Doctor Appointments: fetching for doctorId =', doctorId);
    try {
      const data = forceReadAppointments();
      console.log('📋 Appointments loaded:', data.length);
      setAppointments(data);
    } catch (error) {
      console.error('Failed to load appointments:', error);
    } finally {
      isLoading.current = false;
    }
  }, [doctorId, forceReadAppointments]);

  // ---- Debounced refresh ----
  const debouncedRefresh = useCallback(() => {
    if (refreshTimeout.current) {
      clearTimeout(refreshTimeout.current);
    }
    refreshTimeout.current = setTimeout(() => {
      loadAppointments();
      refreshTimeout.current = null;
    }, 300);
  }, [loadAppointments]);

  // ---- Load initial data + event listeners ----
  useEffect(() => {
    loadAppointments();

    const handleAppointmentChange = () => {
      console.log('📡 appointmentsUpdated event received – refreshing doctor list');
      debouncedRefresh();
    };
    onDataChange('appointmentsUpdated', handleAppointmentChange);

    const handleStorageChange = (e) => {
      if (e.key === 'medilex_appointments') {
        console.log('📡 Storage event detected – refreshing doctor list');
        debouncedRefresh();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      offDataChange('appointmentsUpdated', handleAppointmentChange);
      window.removeEventListener('storage', handleStorageChange);
      if (refreshTimeout.current) {
        clearTimeout(refreshTimeout.current);
      }
    };
  }, [loadAppointments, debouncedRefresh]);

  // ---- Refresh when user changes ----
  useEffect(() => {
    if (user) {
      console.log('👤 Doctor user changed – refreshing appointments');
      loadAppointments();
    }
  }, [user, loadAppointments]);

  // ---- Update appointment status ----
  const updateStatus = async (id, status) => {
    const appointment = appointments.find(apt => apt.id === id);
    if (!appointment) return;

    await clinicService.updateAppointment(id, { status });
    await loadAppointments();

    const patientId = appointment.patientId;
    const patientName = appointment.patientName || 'Patient';

    if (patientId) {
      addNotification(patientId, {
        title: 'Appointment Status Updated',
        message: `Your appointment with Dr. ${doctorName} on ${appointment.date} at ${appointment.time} is now ${status}.`,
        type: status === 'Confirmed' ? 'success' : status === 'Completed' ? 'success' : 'info',
        link: '/patient/appointments'
      });
    }

    addNotification(doctorId, {
      title: 'Appointment Status Changed',
      message: `You updated the appointment with ${patientName} to ${status}.`,
      type: 'info',
      link: '/doctor/appointments'
    });
  };

  const getStatusBadge = (status) => {
    const styles = {
      Confirmed: 'bg-green-100 text-green-700',
      Pending: 'bg-yellow-100 text-yellow-700',
      Completed: 'bg-blue-100 text-blue-700',
      Cancelled: 'bg-red-100 text-red-700',
    };
    return styles[status] || 'bg-gray-100 text-gray-700';
  };

  const filtered = appointments.filter(apt => filterStatus === 'all' || apt.status === filterStatus);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Doctor Workspace</p>
        <h1 className="text-2xl font-bold text-gray-800">Appointments</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your patient appointments and schedule</p>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-3">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 border rounded-lg bg-white text-sm"
        >
          <option value="all">All Status</option>
          <option value="Pending">Pending</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Completed">Completed</option>
        </select>
        <button
          onClick={loadAppointments}
          className="px-4 py-2 bg-[#077cae] text-white rounded-lg text-sm hover:bg-[#066b99] transition"
        >
          Refresh
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-md overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left py-3 px-4 font-semibold text-gray-600">Patient</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-600">Patient ID</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-600">Date & Time</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-600">Health Condition</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-600">Status</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((apt) => (
              <tr key={apt.id} className="border-b hover:bg-gray-50 transition">
                <td className="py-3 px-4 font-medium text-gray-800">{apt.patientName}</td>
                <td className="py-3 px-4 text-gray-500 text-sm">{apt.patientId}</td>
                <td className="py-3 px-4 text-gray-600">{apt.date} at {apt.time}</td>
                <td className="py-3 px-4 text-gray-600">{apt.majorIssue || apt.healthCondition || 'Not provided'}</td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(apt.status)}`}>
                    {apt.status}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={apt.status}
                      onChange={(e) => updateStatus(apt.id, e.target.value)}
                      className="px-2 py-1 border rounded text-xs"
                    >
                      <option>Pending</option>
                      <option>Confirmed</option>
                      <option>Completed</option>
                    </select>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan="6" className="text-center py-8 text-gray-500">No appointments yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Appointment;