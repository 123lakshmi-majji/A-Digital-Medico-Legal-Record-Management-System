import {
  Activity,
  BadgeCheck,
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  Cloud,
  Database,
  FileCheck2,
  FileClock,
  FileText,
  Gavel,
  HeartPulse,
  LockKeyhole,
  MonitorCheck,
  Scale,
  ShieldCheck,
  Stethoscope,
  UserCircle,
  UsersRound
} from 'lucide-react';

export const features = [
  {
    icon: ShieldCheck,
    title: 'Secure Case Management',
    description: 'Create, classify, assign, and monitor medico-legal cases with auditable controls.'
  },
  {
    icon: Database,
    title: 'Digital Medical Record Storage',
    description: 'Store structured reports, supporting documents, and clinical evidence in one place.'
  },
  {
    icon: FileCheck2,
    title: 'Evidence Documentation',
    description: 'Capture evidence records with verification status, ownership, and chain-of-custody details.'
  },
  {
    icon: Gavel,
    title: 'Legal Case Tracking',
    description: 'Track case movement from hospital registration to investigation and legal processing.'
  },
  {
    icon: Activity,
    title: 'Real-Time Status Monitoring',
    description: 'View case progress, pending reviews, evidence state, and priority alerts instantly.'
  },
  {
    icon: LockKeyhole,
    title: 'Role-Based Access Control',
    description: 'Restrict access by stakeholder role to protect sensitive medical and legal information.'
  },
  {
    icon: ClipboardCheck,
    title: 'Automated Report Generation',
    description: 'Prepare official summaries, verification notes, and operational records faster.'
  },
  {
    icon: Cloud,
    title: 'Cloud-Based Record Retrieval',
    description: 'Retrieve authorized records securely across institutions and departments.'
  }
];

export const stakeholderRoles = [
  {
    icon: ShieldCheck,
    title: 'Admin',
    description: 'Govern users, permissions, audit logs, platform monitoring, and institutional security controls.'
  },
  {
    icon: Stethoscope,
    title: 'Doctor',
    description: 'Prepare medical reports, review case histories, and support forensic documentation.'
  },
  {
    icon: UserCircle,
    title: 'Patient',
    description: 'Access personal case records, reports, document history, and case progress.'
  },
  {
    icon: Scale,
    title: 'Legal Authority',
    description: 'Review verified reports, legal records, evidence documents, and judicial summaries.'
  }
];

export const stats = [
  { value: '10,000+', label: 'Records Managed' },
  { value: '99.9%', label: 'Data Security' },
  { value: '24/7', label: 'Availability' },
  { value: 'Instant', label: 'Record Retrieval' }
];

export const testimonials = [
  {
    name: 'Dr. Meera Nair',
    role: 'Senior Doctor',
    quote: 'The platform gives clinical teams a dependable way to preserve medico-legal records and respond to official requests with confidence.'
  },
  {
    name: 'Anita Rao',
    role: 'Hospital Systems Administrator',
    quote: 'Role-secured access, monitoring, and audit visibility help our institution operate with stronger control over sensitive records.'
  },
  {
    name: 'Adv. Kavita Menon',
    role: 'Legal Officer',
    quote: 'The audit trail, document verification, and controlled access model support legal processing with better accountability.'
  }
];

export const portalRoles = {
  admin: {
    label: 'System Administrator',
    backendRole: 'admin',
    icon: ShieldCheck,
    theme: 'from-blue-900 via-blue-800 to-slate-900',
    accent: 'text-blue-700',
    accentHex: '#3a46ca',
    ring: 'ring-blue-200',
    bg: 'from-slate-950 via-blue-950 to-slate-900',
    glow: 'shadow-blue-500/25',
    border: 'from-blue-300 via-slate-200 to-blue-700',
    image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=85',
    loginImage: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=2200&q=85',
    demoEmail: 'admin@medicolegal.com',
    description: 'Manage users, permissions, audit logs, security policies, and platform operations.',
    shortDescription: 'Manage users, permissions, audit logs, security policies, and platform operations.',
    extraField: 'Employee/Admin ID',
    environment: 'Security Operations Center',
    welcome: 'Administrative Control Center',
    visualNotes: ['Monitoring dashboards', 'Secure server infrastructure', 'Cybersecurity analytics']
  },
  doctor: {
    label: 'Medical Officer',
    backendRole: 'doctor',
    icon: Stethoscope,
    theme: 'from-sky-600 via-blue-500 to-cyan-500',
    accent: 'text-sky-600',
    accentHex: '#115d86',
    ring: 'ring-sky-200',
    bg: 'from-sky-950 via-sky-800 to-cyan-700',
    glow: 'shadow-cyan-500/25',
    border: 'from-cyan-200 via-white to-sky-500',
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=85',
    loginImage: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=2200&q=85',
    demoEmail: 'doctor@medicolegal.com',
    description: 'Create reports, maintain medico-legal records, upload evidence, and manage patient case files.',
    shortDescription: 'Create reports, maintain medico-legal records, upload evidence, and manage patient case files.',
    extraField: 'Medical Registration Number',
    environment: 'Modern Hospital Environment',
    welcome: 'Medical Officer Access Portal',
    visualNotes: ['Digital patient records', 'Clinical workstation', 'Medical dashboard screens']
  },
  lab_specialist: {
    label: 'Lab Specialist',
    backendRole: 'lab_specialist',
    icon: Stethoscope,
    theme: 'from-violet-600 via-fuchsia-500 to-pink-500',
    accent: 'text-violet-600',
    accentHex: '#8B5CF6',
    ring: 'ring-violet-200',
    bg: 'from-violet-950 via-violet-800 to-pink-700',
    glow: 'shadow-fuchsia-500/25',
    border: 'from-fuchsia-200 via-white to-violet-500',
    image: 'https://images.unsplash.com/photo-1581091870626-1c2a9ee90222?auto=format&fit=crop&w=1200&q=85',
    loginImage: 'https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=2200&q=85',
    demoEmail: 'lab_specialist@medicolegal.com',
    description: 'Process lab requests, upload test results, generate lab reports, and manage specialist workflows.',
    shortDescription: 'Process lab requests, upload test results, generate reports, and access lab-specific workflows.',
    extraField: 'Employee ID',
    environment: 'Laboratory Environment',
    welcome: 'Lab Specialist Access Portal',
    visualNotes: ['Lab instruments', 'Test result dashboards', 'Analytical workflows']
  },
  patient: {
    label: 'Patient Portal',
    backendRole: 'patient',
    icon: UserCircle,
    theme: 'from-emerald-600 via-teal-500 to-sky-500',
    accent: 'text-emerald-600',
    accentHex: '#047154',
    ring: 'ring-emerald-200',
    bg: 'from-emerald-950 via-emerald-800 to-teal-700',
    glow: 'shadow-emerald-500/25',
    border: 'from-emerald-200 via-white to-sky-300',
    image: 'https://images.unsplash.com/photo-1581056771107-24ca5f033842?auto=format&fit=crop&w=1200&q=85',
    loginImage: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=2200&q=85',
    demoEmail: 'patient@medicolegal.com',
    description: 'View reports, medical history, case progress, and legal documentation.',
    shortDescription: 'View reports, medical history, case progress, and legal documentation.',
    extraField: 'Patient ID',
    environment: 'Healthcare Consultation Environment',
    welcome: 'Patient Access Portal',
    visualNotes: ['Medical consultation', 'Electronic medical records', 'Hospital support services']
  },
  forensic: {
    label: 'Forensic Specialist',
    backendRole: 'forensic',
    icon: ShieldCheck,
    theme: 'from-cyan-600 via-sky-500 to-teal-500',
    accent: 'text-cyan-700',
    accentHex: '#0EA5E9',
    ring: 'ring-cyan-200',
    bg: 'from-cyan-950 via-slate-950 to-sky-700',
    glow: 'shadow-cyan-500/25',
    border: 'from-sky-200 via-white to-cyan-500',
    image: 'https://images.unsplash.com/photo-1564865870258-77cf6d30746f?auto=format&fit=crop&w=1200&q=85',
    loginImage: 'https://images.unsplash.com/photo-1555648515-6c9f9302e05f?auto=format&fit=crop&w=2200&q=85',
    demoEmail: 'forensic@medicolegal.com',
    description: 'Review forensic evidence, manage lab workflows, and collaborate with investigative teams.',
    shortDescription: 'Analyze samples, review reports, and manage forensic laboratory cases.',
    extraField: 'Forensic ID / Lab Registration No.',
    environment: 'Forensic Laboratory Environment',
    welcome: 'Forensic Specialist Portal',
    visualNotes: ['Evidence lab', 'Forensic analytics', 'Case review']
  },
  court: {
    label: 'Court / Judiciary',
    backendRole: 'court',
    icon: Scale,
    theme: 'from-rose-600 via-fuchsia-500 to-slate-900',
    accent: 'text-rose-700',
    accentHex: '#DB2777',
    ring: 'ring-rose-200',
    bg: 'from-rose-950 via-slate-950 to-fuchsia-700',
    glow: 'shadow-rose-500/25',
    border: 'from-fuchsia-200 via-white to-rose-500',
    image: 'https://images.unsplash.com/photo-1515253833620-3b5aee99b9e6?auto=format&fit=crop&w=1200&q=85',
    loginImage: 'https://images.unsplash.com/photo-1516859822655-3a25c1b5e1a5?auto=format&fit=crop&w=2200&q=85',
    demoEmail: 'court@medicolegal.com',
    description: 'Manage hearings, review case files, and track judicial records from a secure court portal.',
    shortDescription: 'Access court cases, schedules, orders, and judgment records in one workspace.',
    extraField: 'Bar Council ID / Judge ID',
    environment: 'Judicial Courtroom Environment',
    welcome: 'Court / Judiciary Portal',
    visualNotes: ['Court hearings', 'Judicial workflow', 'Case management']
  },
 legal: {
  label: 'Legal Authority',
  backendRole: 'legal_authority',
  icon: Scale,
  theme: 'from-violet-950 via-violet-800 to-amber-600',
  accent: 'text-violet-700',
  accentHex: '#6D28D9',
  ring: 'ring-violet-200',
  bg: 'from-violet-950 via-slate-950 to-amber-800',
  glow: 'shadow-amber-500/20',
  border: 'from-violet-300 via-amber-200 to-zinc-500',
  image: 'https://images.unsplash.com/photo-1589994965851-a8f479c573a9?auto=format&fit=crop&w=1200&q=85',
  loginImage: 'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=2200&q=85',
  demoEmail: 'legal@medicolegal.com',

  description:
    'Access judicial records, medico-legal reports, evidence documentation, and legal proceedings.',

  shortDescription:
    'Review investigations, verify evidence, manage legal records, and monitor case progress.',

  extraField: 'Authority Registration ID',
  environment: 'Modern Judicial Environment',
  welcome: 'Judicial Access Portal',
visualNotes: [
  'Courtroom workspace',
  'Legal documentation',
  'Digital case review system'
]
 }
};

export const aboutSections = [

  {
    icon: Building2,
    title: 'Organization Overview',
    description: 'MediLegal Secure is designed for public institutions that need dependable collaboration between administrators, hospitals, patients, and legal authorities.'
  },
  {
    icon: BadgeCheck,
    title: 'Mission Statement',
    description: 'To digitize medico-legal workflows with secure access, reliable records, and transparent accountability across every case lifecycle.'
  },
  {
    icon: MonitorCheck,
    title: 'Vision Statement',
    description: 'A connected, paper-light institutional ecosystem where critical records are available to authorized stakeholders when decisions matter.'
  },
  {
    icon: BookOpenCheck,
    title: 'Objectives',
    description: 'Reduce administrative delays, protect sensitive evidence, improve interdepartmental coordination, and maintain complete audit history.'
  },
  {
    icon: Building2,
    title: 'System Benefits',
    description: 'Faster retrieval, stronger verification, better status tracking, and clearer institutional accountability for every medico-legal record.'
  },
  {
    icon: LockKeyhole,
    title: 'Security Standards',
    description: 'Role-aware access, tokenized sessions, audit logging, encrypted transport readiness, and structured evidence controls.'
  },
  {
    icon: UsersRound,
    title: 'Team Information',
    description: 'Built for administrators, doctors, patients, and legal authorities who handle sensitive medico-legal records.'
  }
];

export const timelineSteps = ['Case Creation', 'Verification', 'Investigation', 'Legal Processing', 'Archival'];

export const contactCards = [
  { title: 'Support Team', detail: 'Case access, login assistance, and workflow support.', icon: UsersRound },
  { title: 'Technical Team', detail: 'Platform availability, integrations, and security operations.', icon: MonitorCheck },
  { title: 'Administration', detail: 'Institution onboarding, role approval, and governance.', icon: FileText }
];
