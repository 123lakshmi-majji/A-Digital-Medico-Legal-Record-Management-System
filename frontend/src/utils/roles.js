export const ROLE_CONFIG = {
  admin: {
    label: 'Administrator',
    home: '/admin',
    tone: 'bg-indigo-50 text-indigo-700 ring-indigo-200'
  },
  doctor: {
    label: 'Doctor',
    home: '/doctor',
    tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200'
  },
  lab_specialist: {
    label: 'Lab Specialist',
    home: '/lab',
    tone: 'bg-violet-50 text-violet-700 ring-violet-200'
  },
  patient: {
    label: 'Patient',
    home: '/patient',
    tone: 'bg-sky-50 text-sky-700 ring-sky-200'
  },
  legal_authority: {
    label: 'Legal Authority',
    home: '/legal',
    tone: 'bg-amber-50 text-amber-700 ring-amber-200'
  },
  forensic: {
    label: 'Forensic Specialist',
    home: '/forensic',
    tone: 'bg-cyan-50 text-cyan-700 ring-cyan-200'
  },
  court: {
    label: 'Court / Judiciary',
    home: '/court',
    tone: 'bg-rose-50 text-rose-700 ring-rose-200'
  }
};

export const getRoleLabel = (role) => ROLE_CONFIG[role]?.label || 'Unknown Role';

export const getRoleHome = (role) => ROLE_CONFIG[role]?.home || '/login';

export const getRoleTone = (role) =>
  ROLE_CONFIG[role]?.tone || 'bg-slate-50 text-slate-700 ring-slate-200';

export const hasAllowedRole = (user, allowedRoles = []) => {
  if (!allowedRoles.length) return Boolean(user);
  return allowedRoles.includes(user?.role);
};
