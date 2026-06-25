export const ALL_MENU_ITEMS = {
  patient: [
    { label: 'Dashboard', icon: 'LayoutDashboard', path: '/patient', permissionId: 'view_dashboard' },
    { label: 'My Cases', icon: 'FolderKanban', path: '/patient/cases', permissionId: 'view_cases' },
    { label: 'Appointments', icon: 'Calendar', path: '/patient/appointments', permissionId: 'view_appointments' },
    { label: 'Medical Records', icon: 'Files', path: '/patient/records', permissionId: 'view_records' },
    { label: 'Case Reports', icon: 'FileText', path: '/patient/reports', permissionId: 'view_reports' },
    { label: 'Upload Documents', icon: 'Upload', path: '/patient/upload', permissionId: 'upload_documents' },
  ],
  doctor: [
    { label: 'Dashboard', icon: 'LayoutDashboard', path: '/doctor', permissionId: 'view_dashboard' },
    { label: 'My Patients', icon: 'Users', path: '/doctor/patients', permissionId: 'view_patients' },
    { label: 'Appointments', icon: 'Calendar', path: '/doctor/appointments', permissionId: 'view_appointments' },
    { label: 'Medical Records', icon: 'Files', path: '/doctor/records', permissionId: 'view_records' },
    { label: 'Cases', icon: 'FolderKanban', path: '/doctor/cases', permissionId: 'view_cases' },
    { label: 'View', icon: 'Eye', path: '/doctor/view', permissionId: 'view_cases' },
    { label: 'Uploads', icon: 'Upload', path: '/doctor/upload', permissionId: 'upload_documents' },
  ],
  admin: [
    { label: 'Dashboard', icon: 'LayoutDashboard', path: '/admin', permissionId: 'view_dashboard' },
    { label: 'User Management', icon: 'Users', path: '/admin/users', permissionId: 'view_users' },
    { label: 'Roles & Permissions', icon: 'Shield', path: '/admin/roles', permissionId: 'view_roles' },
    { label: 'Evidence Management', icon: 'Database', path: '/admin/evidence', permissionId: 'view_evidence' },
    { label: 'Records Management', icon: 'FileText', path: '/admin/reports', permissionId: 'view_records' },
  ],
  legal_authority: [
    { label: 'Dashboard', icon: 'LayoutDashboard', path: '/legal', permissionId: 'view_dashboard' },
    { label: 'Total Cases', icon: 'FolderKanban', path: '/legal/total-cases', permissionId: 'view_cases' },
    { label: 'Verifications', icon: 'Shield', path: '/legal/verifications', permissionId: 'verify_evidence' },
    { label: 'Evidence Submitted', icon: 'Database', path: '/legal/evidence-submitted', permissionId: 'view_evidence' },
    { label: 'Uploads', icon: 'Upload', path: '/legal/uploads', permissionId: 'upload_documents' },
    { label: 'Cases Near Deadline', icon: 'Clock', path: '/legal/cases-near-deadline', permissionId: 'view_cases' },
  ],
  lab_specialist: [
    { label: 'Dashboard', icon: 'LayoutDashboard', path: '/lab', permissionId: 'view_dashboard' },
    { label: 'Test Requests', icon: 'Clipboard', path: '/lab/test-requests', permissionId: 'view_test_requests' },
    { label: 'Lab Results', icon: 'Microscope', path: '/lab/results', permissionId: 'view_results' },
    { label: 'Generate Reports', icon: 'FileText', path: '/lab/generate-reports', permissionId: 'generate_reports' },
    { label: 'Upload Reports', icon: 'Upload', path: '/lab/upload-reports', permissionId: 'upload_documents' },
  ],
  forensic: [
    { label: 'Dashboard', icon: 'LayoutDashboard', path: '/forensic', permissionId: 'view_dashboard' },
    { label: 'Evidence Examination', icon: 'Microscope', path: '/forensic/examination', permissionId: 'view_evidence' },
    { label: 'Sample Collection', icon: 'Database', path: '/forensic/samples', permissionId: 'view_evidence' },
    { label: 'Upload Evidence', icon: 'Upload', path: '/forensic/upload', permissionId: 'upload_evidence' },
    { label: 'Reports', icon: 'FileText', path: '/forensic/reports', permissionId: 'view_reports' },
  ],
  court: [
    { label: 'Dashboard', icon: 'LayoutDashboard', path: '/court', permissionId: 'view_dashboard' },
    { label: 'Cases', icon: 'FolderKanban', path: '/court/cases', permissionId: 'view_cases' },
    { label: 'Hearing Schedule', icon: 'Calendar', path: '/court/hearings', permissionId: 'view_hearings' },
    { label: 'Judgment Records', icon: 'FileBadge', path: '/court/judgments', permissionId: 'view_records' },
    { label: 'Upload Documents', icon: 'Upload', path: '/court/upload', permissionId: 'upload_documents' },
  ],
};

export const getMenuItemsForRole = (role) => ALL_MENU_ITEMS[role] || [];