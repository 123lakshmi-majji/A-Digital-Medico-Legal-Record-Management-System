import { Routes, Route } from 'react-router-dom';
import PrivateRoute from './PrivateRoute';

// Auth
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import RoleLogin from '../pages/auth/RoleLogin';
import Unauthorized from '../pages/auth/Unauthorized';

// Public pages
import PublicLayout from '../components/public/PublicLayout';
import Home from '../pages/public/Home';
import About from '../pages/public/About';
import Contact from '../pages/public/Contact';
import RoleSelection from '../pages/public/RoleSelection';

// Layouts
import AdminLayout from '../layouts/AdminLayout';
import DoctorLayout from '../layouts/DoctorLayout';
import PatientLayout from '../layouts/PatientLayout';
import LegalLayout from '../layouts/LegalAuthorityLayout';
import LabLayout from '../layouts/LabLayout';
import ForensicLayout from '../layouts/ForensicLayout';
import CourtLayout from '../layouts/CourtLayout';

// Admin pages
import AdminDashboard from '../pages/admin/Dashboard';
import UserManagement from '../pages/admin/UserManagement';
import RolesPermissions from '../pages/admin/RolesPermissions';
import CaseManagement from '../pages/admin/CaseManagement';
import EvidenceManagement from '../pages/admin/EvidenceManagement';
import ReportManagement from '../pages/admin/ReportManagement';
import AuditLogs from '../pages/admin/AuditLogs';
import NotificationsCenter from '../pages/admin/NotificationsCenter';
import BackupRecovery from '../pages/admin/BackupRecovery';
import SecurityCenter from '../pages/admin/SecurityCenter';

// Doctor pages
import DoctorDashboard from '../pages/doctor/Dashboard';
import MyPatients from '../pages/doctor/MyPatients';
import UploadReport from '../pages/doctor/UploadReport';
import DoctorReports from '../pages/doctor/Reports';
import DoctorCases from '../pages/doctor/Cases';
import MedicalRecords from '../pages/doctor/MedicalRecords';
import DoctorView from '../pages/doctor/View';
import DoctorAppointment from '../pages/doctor/Appointment';

// Patient pages
import PatientDashboard from '../pages/patient/Dashboard';
import MyCases from '../pages/patient/MyCases';
import Documents from '../pages/patient/Documents';
import PatientRecordsPage from '../pages/patient/Records';
import PatientReports from '../pages/patient/Reports';
import PatientNotifications from '../pages/patient/Notifications';
import Appointment from '../pages/patient/Appointment';
import Upload from '../pages/patient/Upload';
import CaseReports from '../pages/patient/CaseReports';

// Legal pages
import LegalDashboard from '../pages/legalAuthority/InvestigationDashboard';
import TotalCases from '../pages/legalAuthority/TotalCases';
import Verifications from '../pages/legalAuthority/Verifications';
import ActiveInvestigations from '../pages/legalAuthority/ActiveInvestigations';
import EvidenceSubmitted from '../pages/legalAuthority/EvidenceSubmitted';
import CourtDocuments from '../pages/legalAuthority/CourtDocuments';
import Uploads from '../pages/legalAuthority/Uploads';
import ClosedCases from '../pages/legalAuthority/ClosedCases';
import CasesNearDeadline from '../pages/legalAuthority/CasesNearDeadline';
import LegalCaseDetails from '../pages/legalAuthority/LegalCaseDetails';

// Forensic pages
import ForensicDashboard from '../pages/forensic/ForensicDashboard';
import EvidenceExamination from '../pages/forensic/EvidenceExamination';
import SampleCollection from '../pages/forensic/SampleCollection';
import LaboratoryAnalysis from '../pages/forensic/LaboratoryAnalysis';
import ChainOfCustody from '../pages/forensic/ChainOfCustody';
import ForensicReports from '../pages/forensic/ForensicReports';
import ReportVerification from '../pages/forensic/ReportVerification';
import ForensicUpload from '../pages/forensic/ForensicUpload';

// Court pages
import CourtDashboard from '../pages/court/CourtDashboard';
import CourtCases from '../pages/court/CourtCases';
import CaseDetails from '../pages/court/CaseDetails';
import HearingSchedule from '../pages/court/HearingSchedule';
import CourtOrders from '../pages/court/CourtOrders';
import JudgmentRecords from '../pages/court/JudgmentRecords';
import CourtUpload from '../pages/court/CourtUpload';

// Lab pages
import LabDashboard from '../pages/lab/Dashboard';
import TestRequests from '../pages/lab/TestRequests';
import LabResultsPage from '../pages/lab/LabResults';
import GenerateReports from '../pages/lab/GenerateReports';
import UploadReports from '../pages/lab/UploadReports';
import LabSettings from '../pages/lab/Settings';

// Common
import Profile from '../pages/Profile';
import Settings from '../pages/common/Settings';
import DocumentViewer from '../pages/common/DocumentViewer';
import NotFound from '../pages/NotFound';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/role-selection" element={<RoleSelection />} />
      </Route>

      {/* Auth routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/login/:role" element={<RoleLogin />} />
      <Route path="/register" element={<Register />} />
      <Route path="/register/:role" element={<Register />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Admin portal */}
      <Route element={<PrivateRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="roles" element={<RolesPermissions />} />
          <Route path="cases" element={<CaseManagement />} />
          <Route path="evidence" element={<EvidenceManagement />} />
          <Route path="reports" element={<ReportManagement />} />
          <Route path="audit" element={<AuditLogs />} />
          <Route path="notifications" element={<NotificationsCenter />} />
          <Route path="backup" element={<BackupRecovery />} />
          <Route path="security" element={<SecurityCenter />} />
        </Route>
      </Route>

      {/* Doctor portal */}
      <Route element={<PrivateRoute allowedRoles={['doctor']} />}>
        <Route path="/doctor" element={<DoctorLayout />}>
          <Route index element={<DoctorDashboard />} />
          <Route path="patients" element={<MyPatients />} />
          <Route path="upload" element={<UploadReport />} />
          <Route path="reports" element={<DoctorReports />} />
          <Route path="cases" element={<DoctorCases />} />
          <Route path="records" element={<MedicalRecords />} />
          <Route path="view" element={<DoctorView />} />
          <Route path="appointments" element={<DoctorAppointment />} />
        </Route>
      </Route>

      {/* Patient portal */}
      <Route element={<PrivateRoute allowedRoles={['patient']} />}>
        <Route path="/patient" element={<PatientLayout />}>
          <Route index element={<PatientDashboard />} />
          <Route path="cases" element={<MyCases />} />
          <Route path="documents" element={<Documents />} />
          <Route path="records" element={<PatientRecordsPage />} />
          <Route path="reports" element={<PatientReports />} />
          <Route path="appointments" element={<Appointment />} />
          <Route path="upload" element={<Upload />} />
          <Route path="case-reports" element={<CaseReports />} />
          <Route path="notifications" element={<PatientNotifications />} />
        </Route>
      </Route>

      {/* Legal portal */}
      <Route element={<PrivateRoute allowedRoles={['legal_authority']} />}>
        <Route path="/legal" element={<LegalLayout />}>
          <Route index element={<LegalDashboard />} />
          <Route path="dashboard" element={<LegalDashboard />} />
          <Route path="total-cases" element={<TotalCases />} />
          <Route path="verifications" element={<Verifications />} />
          <Route path="active-investigations" element={<ActiveInvestigations />} />
          <Route path="evidence-submitted" element={<EvidenceSubmitted />} />
          <Route path="court-documents" element={<CourtDocuments />} />
          <Route path="uploads" element={<Uploads />} />
          <Route path="closed-cases" element={<ClosedCases />} />
          <Route path="cases-near-deadline" element={<CasesNearDeadline />} />
          <Route path="case-details" element={<LegalCaseDetails />} />
        </Route>
      </Route>

      {/* Forensic portal */}
      <Route element={<PrivateRoute allowedRoles={['forensic']} />}>
        <Route path="/forensic" element={<ForensicLayout />}>
          <Route index element={<ForensicDashboard />} />
          <Route path="dashboard" element={<ForensicDashboard />} />
          
          {/* Short aliases (existing) */}
          <Route path="examination" element={<EvidenceExamination />} />
          <Route path="samples" element={<SampleCollection />} />
          
          {/* Full‑path aliases for Quick Action buttons */}
          <Route path="evidence-examination" element={<EvidenceExamination />} />
          <Route path="sample-collection" element={<SampleCollection />} />
          
          <Route path="analysis" element={<LaboratoryAnalysis />} />
          <Route path="custody" element={<ChainOfCustody />} />
          <Route path="reports" element={<ForensicReports />} />
          <Route path="verify" element={<ReportVerification />} />
          <Route path="upload" element={<ForensicUpload />} />
        </Route>
      </Route>

      {/* Court portal – single block, no duplication */}
      <Route element={<PrivateRoute allowedRoles={['court']} />}>
        <Route path="/court" element={<CourtLayout />}>
          <Route index element={<CourtDashboard />} />
          <Route path="dashboard" element={<CourtDashboard />} />
          <Route path="cases" element={<CourtCases />} />
          <Route path="case-details/:id" element={<CaseDetails />} />
          <Route path="hearings" element={<HearingSchedule />} />
          <Route path="orders" element={<CourtOrders />} />
          <Route path="judgments" element={<JudgmentRecords />} />
          <Route path="upload" element={<CourtUpload />} />
        </Route>
      </Route>

      {/* Lab portal – TestRequests is the correct page */}
      <Route element={<PrivateRoute allowedRoles={['lab_specialist']} />}>
        <Route path="/lab" element={<LabLayout />}>
          <Route index element={<LabDashboard />} />
          <Route path="test-requests" element={<TestRequests />} />
          <Route path="results" element={<LabResultsPage />} />
          <Route path="generate-reports" element={<GenerateReports />} />
          <Route path="upload-reports" element={<UploadReports />} />
          <Route path="settings" element={<LabSettings />} />
        </Route>
      </Route>

      {/* Common protected routes */}
      <Route path="/profile" element={<Profile />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/viewer/:id" element={<DocumentViewer />} />

      {/* 404 – must be LAST */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;