import { useAuth } from '../hooks/useAuth';
import PatientProfile from './profiles/PatientProfile';
import DoctorProfile from './profiles/DoctorProfile';
import AdminProfile from './profiles/AdminProfile';
import LegalProfile from './profiles/LegalProfile';
import LabProfile from './profiles/LabProfile';
import ForensicProfile from './profiles/ForensicProfile';   // ADDED
import CourtProfile from './profiles/CourtProfile';         // ADDED

const Profile = () => {
  const { user } = useAuth();
  
  if (!user) {
    return <div className="p-8 text-center">Please log in to view your profile.</div>;
  }

  switch (user.role) {
    case 'patient':
      return <PatientProfile />;
    case 'doctor':
      return <DoctorProfile />;
    case 'admin':
      return <AdminProfile />;
    case 'legal_authority':
      return <LegalProfile />;
    case 'lab_specialist':
      return <LabProfile />;
    case 'forensic':
      return <ForensicProfile />;    // ADDED
    case 'court':
      return <CourtProfile />;       // ADDED
    default:
      return <PatientProfile />;
  }
};

export default Profile;
