import { useState, useEffect, useCallback, useRef } from 'react';
import { Calendar, Clock, Stethoscope, CheckCircle, X, User, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import FooterMarquee from '../../components/FooterMarquee';
import { useAuth } from '../../hooks/useAuth';
import { clinicService, getDisplayName, getStableUserId } from '../../services/clinicService';
import { useNavigate, useLocation } from 'react-router-dom';
import { addNotification } from '../../services/notificationService';
import { onDataChange, offDataChange, getLocalData } from '../../services/eventDispatcher';
import { getUsers } from '../../services/adminStorageService';

const Appointment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [myAppointments, setMyAppointments] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [majorIssue, setMajorIssue] = useState(user?.health_condition || '');
  const patientId = getStableUserId(user);
  const refreshTimeout = useRef(null);
  const isForCase = location.search.includes('forCase=true');

  // ---- Force read from localStorage ----
  const forceReadAppointments = useCallback(() => {
    const raw = getLocalData('medilex_appointments') || [];
    console.log('📦 Raw appointments from localStorage (all):', raw);
    if (patientId) {
      const filtered = raw.filter(apt => String(apt.patientId) === String(patientId));
      console.log(`📦 Appointments for patient ${patientId}:`, filtered);
      return filtered;
    }
    return [];
  }, [patientId]);

  // ---- Load doctors directly from localStorage (fallback) ----
  const loadDoctorsFromLocalStorage = useCallback(() => {
    try {
      const users = getLocalData('medilex_users') || [];
      const doctorUsers = users.filter(u => u.role === 'doctor');
      const doctorList = doctorUsers.map(user => ({
        id: user.id,
        name: user.full_name || user.name || 'Dr. Unknown',
        specialty: user.specialty || 'General Medicine',
        consultationFee: user.consultationFee || '$150',
        slots: generateSlots(),
      }));
      console.log('📋 Doctors from localStorage:', doctorList);
      return doctorList;
    } catch (e) {
      console.error('Failed to load doctors from localStorage:', e);
      return [];
    }
  }, []);

  // ---- Generate slots (helper) ----
  const generateSlots = () => {
    const slots = [];
    const now = new Date();
    for (let day = 0; day < 3; day++) {
      const date = new Date(now);
      date.setDate(date.getDate() + day);
      const dateStr = date.toISOString().slice(0, 10);
      slots.push({ date: dateStr, time: '09:00 AM' });
      slots.push({ date: dateStr, time: '11:00 AM' });
      slots.push({ date: dateStr, time: '02:00 PM' });
    }
    return slots;
  };

  // ---- Refresh data (doctors + my appointments) ----
  const refreshAllData = useCallback(async () => {
    if (!patientId) {
      console.warn('⚠️ Patient ID not available');
      return;
    }
    setIsLoading(true);
    try {
      console.log('🔄 Refreshing data for patientId:', patientId);

      // 1. Load doctors (try backend first, fallback to localStorage)
      let doctorData = [];
      try {
        doctorData = await clinicService.getDoctors();
        console.log('📋 Doctors from clinicService:', doctorData);
      } catch (e) {
        console.warn('⚠️ clinicService.getDoctors failed, using localStorage fallback', e);
      }
      if (!doctorData || doctorData.length === 0) {
        doctorData = loadDoctorsFromLocalStorage();
        console.log('📋 Doctors from localStorage (fallback):', doctorData);
      }
      setDoctors(doctorData);

      // 2. Load my appointments
      const myApts = forceReadAppointments();
      setMyAppointments(myApts);
      console.log('📋 My appointments set to:', myApts);
    } catch (error) {
      console.error('Failed to refresh data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId, forceReadAppointments, loadDoctorsFromLocalStorage]);

  // ---- Debounced refresh ----
  const debouncedRefresh = useCallback(() => {
    if (refreshTimeout.current) {
      clearTimeout(refreshTimeout.current);
    }
    refreshTimeout.current = setTimeout(() => {
      refreshAllData();
      refreshTimeout.current = null;
    }, 300);
  }, [refreshAllData]);

  // ---- Initial load + event listeners ----
  useEffect(() => {
    refreshAllData();

    const handleAppointmentChange = () => {
      console.log('📡 appointmentsUpdated event received – debouncing refresh');
      debouncedRefresh();
    };
    onDataChange('appointmentsUpdated', handleAppointmentChange);

    const handleStorageChange = (e) => {
      if (e.key === 'medilex_appointments') {
        console.log('📡 Storage event detected – debouncing refresh');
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
  }, [refreshAllData, debouncedRefresh]);

  // ---- Force refresh when user changes ----
  useEffect(() => {
    if (user) {
      console.log('👤 User changed – refreshing appointments');
      refreshAllData();
    }
  }, [user, refreshAllData]);

  // ---- Check if slot is booked ----
  const isSlotBooked = useCallback((doctorId, date, time) => {
    const all = getLocalData('medilex_appointments') || [];
    return all.some(
      apt =>
        String(apt.doctorId) === String(doctorId) &&
        apt.date === date &&
        apt.time === time &&
        apt.status !== 'Cancelled'
    );
  }, []);

  // ---- Book slot ----
  const handleBookSlot = (doctor, slot) => {
    if (isSlotBooked(doctor.id, slot.date, slot.time)) {
      alert('This slot is already booked. Please select another.');
      return;
    }
    setSelectedDoctor(doctor);
    setSelectedSlot(slot);
    setMajorIssue(user?.health_condition || '');
    setShowBookingModal(true);
  };

  // ---- Confirm booking ----
  const confirmBooking = async () => {
    if (isSlotBooked(selectedDoctor.id, selectedSlot.date, selectedSlot.time)) {
      alert('This slot was just booked by someone else.');
      setShowBookingModal(false);
      return;
    }
    try {
      const bookingData = {
        doctorId: selectedDoctor.id,
        patientId,
        date: selectedSlot.date,
        time: selectedSlot.time,
        healthCondition: majorIssue,
        majorIssue,
        patientName: getDisplayName(user),
        patientPhone: user?.phone || user?.phone_number || '',
        patientEmail: user?.email || '',
      };
      console.log('📦 Booking data:', bookingData);
      const appointment = await clinicService.bookAppointment(bookingData);
      console.log('✅ Appointment booked:', appointment);

      // ---- Handle case assignment ----
      if (isForCase) {
        const pending = sessionStorage.getItem('pendingAppointmentForCase');
        if (pending) {
          const { caseId, patientId: casePatientId } = JSON.parse(pending);
          if (casePatientId === patientId) {
            const allCases = JSON.parse(localStorage.getItem('patient_cases') || '[]');
            const updated = allCases.map(c =>
              c.id === caseId && c.patientId === patientId
                ? { ...c, doctorId: selectedDoctor.id, doctorName: selectedDoctor.name, lastUpdate: new Date().toISOString() }
                : c
            );
            localStorage.setItem('patient_cases', JSON.stringify(updated));
            window.dispatchEvent(new CustomEvent('caseDoctorAssigned'));
            sessionStorage.removeItem('pendingAppointmentForCase');
          }
        }
      }

      // ---- Notifications ----
      addNotification(patientId, {
        title: 'Appointment Booked',
        message: `You booked an appointment with Dr. ${selectedDoctor.name} on ${selectedSlot.date} at ${selectedSlot.time}`,
        type: 'success',
        link: '/patient/appointments'
      });

      addNotification(selectedDoctor.id, {
        title: 'New Appointment',
        message: `Patient ${getDisplayName(user)} booked an appointment with you on ${selectedSlot.date} at ${selectedSlot.time}`,
        type: 'info',
        link: '/doctor/appointments'
      });

      setBookingSuccess({ doctor: selectedDoctor.name, date: selectedSlot.date, time: selectedSlot.time });
      setShowBookingModal(false);
      await refreshAllData();

      if (isForCase) {
        setTimeout(() => navigate('/patient/cases'), 2000);
      } else {
        setTimeout(() => setBookingSuccess(null), 3000);
      }
    } catch (error) {
      console.error('Booking failed:', error);
      alert('Failed to book appointment. Please try again.');
    }
  };

  // ---- Render slot button ----
  const renderSlotButton = (doctor, slot) => {
    const booked = isSlotBooked(doctor.id, slot.date, slot.time);
    return (
      <button
        key={`${slot.date}-${slot.time}`}
        onClick={() => handleBookSlot(doctor, slot)}
        disabled={booked}
        className={`px-3 py-1.5 text-sm rounded-lg transition ${
          booked
            ? 'bg-gray-200 text-gray-400 cursor-not-allowed line-through'
            : 'bg-gray-100 hover:bg-teal-100 text-gray-700 hover:text-teal-700'
        }`}
      >
        {slot.date} {slot.time} {booked && '🔒 Booked'}
      </button>
    );
  };

  // ---- Render ----
  return (
    <div className="ml-0 md:ml-64 min-h-screen bg-green-100">
      <div className="p-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Book Appointment</h1>
            <p className="text-sm text-gray-600 mt-1">
              Schedule consultation with registered doctors
              {isForCase && ' – This appointment will assign a doctor to your case'}
            </p>
          </div>
          <button onClick={refreshAllData} disabled={isLoading} className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm hover:shadow-md transition disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 text-gray-600 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="text-sm text-gray-700">Refresh</span>
          </button>
        </div>

        {bookingSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="font-medium text-emerald-800">Appointment Booked Successfully</p>
              <p className="text-sm text-emerald-600">with Dr. {bookingSuccess.doctor} on {bookingSuccess.date} at {bookingSuccess.time}</p>
              {isForCase && <p className="text-sm text-emerald-600 mt-1">✓ Doctor assigned to your case. Redirecting...</p>}
            </div>
          </div>
        )}

        <div>
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-teal-600" />
            My Appointments
          </h2>
          {myAppointments.length === 0 ? (
            <div className="bg-white rounded-xl p-6 text-center text-gray-500">No appointments yet</div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {myAppointments.map(apt => (
                <div key={apt.id} className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-teal-500">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-gray-800">Dr. {apt.doctorName}</p>
                      <p className="text-sm text-gray-500">{apt.doctorSpecialty}</p>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {apt.date}</span>
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {apt.time}</span>
                      </div>
                      <p className="text-sm text-gray-500 mt-2">{apt.majorIssue || apt.healthCondition}</p>
                    </div>
                    <span className="px-2 py-1 bg-teal-100 text-teal-700 text-xs rounded-full">{apt.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-teal-600" />
            Available Doctors
          </h2>
          {doctors.length === 0 ? (
            <div className="bg-white rounded-xl p-6 text-center text-gray-500">No doctors are registered yet</div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {doctors.map(doctor => (
                <Card key={doctor.id} className="border-0 shadow-md rounded-2xl bg-white">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      <div className="p-2 bg-teal-100 rounded-full"><User className="h-5 w-5 text-teal-600" /></div>
                      <div>
                        <span className="text-lg font-bold text-gray-800">Dr. {doctor.name}</span>
                        <p className="text-sm text-gray-500">{doctor.specialty || 'General Medicine'}</p>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 mb-3">Consultation fee: {doctor.consultationFee || 'Not specified'}</p>
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-700">Available Slots:</p>
                      <div className="flex flex-wrap gap-2">
                        {doctor.slots?.length ? (
                          doctor.slots.map(slot => renderSlotButton(doctor, slot))
                        ) : (
                          <span className="text-sm text-gray-500">No free slots available</span>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <FooterMarquee />
      </div>

      {/* Booking Modal – unchanged */}
      {showBookingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">Confirm Appointment</h3>
              <button onClick={() => setShowBookingModal(false)} className="p-1 hover:bg-gray-100 rounded-full"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-3">
              <div className="bg-teal-50 p-3 rounded-lg">
                <p className="font-medium">Dr. {selectedDoctor?.name}</p>
                <p className="text-sm text-gray-600">{selectedDoctor?.specialty}</p>
              </div>
              <div className="flex items-center gap-2 text-gray-600"><Calendar className="h-4 w-4" /><span>{selectedSlot?.date} at {selectedSlot?.time}</span></div>
              <div className="border-t pt-3 mt-3">
                <p className="text-sm text-gray-500">Patient Details:</p>
                <p className="font-medium">{getDisplayName(user)}</p>
                <p className="text-sm text-gray-500">{user?.phone_number || user?.phone || ''} {user?.email ? `| ${user.email}` : ''}</p>
              </div>
              <textarea value={majorIssue} onChange={(e) => setMajorIssue(e.target.value)} rows="3" placeholder="Describe your major health issue" className="w-full p-2 border rounded-lg text-sm" />
              <button onClick={confirmBooking} disabled={!majorIssue.trim()} className="w-full mt-4 py-2 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition disabled:opacity-50">Confirm Booking</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Appointment;