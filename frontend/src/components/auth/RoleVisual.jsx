import {
  Activity,
  BadgeCheck,
  BookOpen,
  Building2,
  CircleUserRound,
  ClipboardList,
  Database,
  FileCheck2,
  FileText,
  Gavel,
  HeartPulse,
  MonitorCheck,
  Scale,
  ShieldCheck,
  Stethoscope,
  UserRound
} from 'lucide-react';

const range = (count) => Array.from({ length: count }, (_, index) => index);

const DashboardScreens = ({ accent = 'bg-cyan-300' }) => (
  <div className="absolute inset-x-6 top-7 grid grid-cols-3 gap-3">
    {range(3).map((item) => (
      <div key={item} className="h-24 rounded-md border border-white/15 bg-slate-950/70 p-3 shadow-2xl shadow-black/30">
        <div className="mb-3 h-2 w-14 rounded-full bg-white/35" />
        <div className="grid grid-cols-5 gap-1.5">
          {range(15).map((bar) => (
            <span
              key={bar}
              className={`rounded-full ${bar % 4 === 0 ? accent : 'bg-white/20'}`}
              style={{ height: bar % 3 === 0 ? '1.25rem' : '0.75rem' }}
            />
          ))}
        </div>
      </div>
    ))}
  </div>
);

const AdminScene = ({ compact = false }) => (
  <div className="relative h-full min-h-[18rem] overflow-hidden rounded-md border border-white/10 bg-[linear-gradient(135deg,#07111f,#0f2f67_48%,#172033)]">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(96,165,250,0.35),transparent_28%),radial-gradient(circle_at_80%_0%,rgba(226,232,240,0.22),transparent_24%)]" />
    <DashboardScreens accent="bg-blue-300" />
    <div className="absolute bottom-8 left-7 right-7 h-28 rounded-md border border-blue-200/20 bg-slate-950/65 p-4 shadow-2xl backdrop-blur">
      <div className="flex items-center justify-between">
        <ShieldCheck className="h-10 w-10 text-blue-200" />
        <Database className="h-9 w-9 text-slate-200" />
        <MonitorCheck className="h-10 w-10 text-cyan-200" />
      </div>
      <div className="mt-5 grid grid-cols-4 gap-2">
        {range(compact ? 8 : 12).map((item) => (
          <span key={item} className="h-2 rounded-full bg-blue-100/35" />
        ))}
      </div>
    </div>
  </div>
);

const DoctorScene = ({ compact = false }) => (
  <div className="relative h-full min-h-[18rem] overflow-hidden rounded-md border border-white/20 bg-[linear-gradient(135deg,#eaf9ff,#d8f3ff_42%,#0ea5e9)]">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_74%_20%,rgba(255,255,255,0.85),transparent_22%),radial-gradient(circle_at_18%_0%,rgba(6,182,212,0.28),transparent_30%)]" />
    <div className="absolute left-8 top-8 h-40 w-32 rounded-t-full bg-white shadow-2xl">
      <div className="mx-auto mt-7 h-12 w-12 rounded-full bg-slate-200" />
      <div className="mx-auto mt-4 h-24 w-20 rounded-t-3xl bg-sky-600" />
      <Stethoscope className="absolute bottom-8 left-8 h-12 w-12 text-slate-800" />
    </div>
    <div className="absolute right-6 top-8 h-48 w-48 rounded-md border border-sky-200 bg-white/85 p-4 shadow-2xl backdrop-blur">
      <HeartPulse className="h-9 w-9 text-cyan-600" />
      <div className="mt-5 space-y-2">
        {range(compact ? 5 : 7).map((item) => (
          <div key={item} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-cyan-500" />
            <span className="h-2 flex-1 rounded-full bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
    <div className="absolute bottom-7 left-10 right-10 h-16 rounded-md bg-white/70 shadow-xl backdrop-blur">
      <div className="grid h-full grid-cols-5 items-end gap-2 px-5 pb-4">
        {range(5).map((item) => (
          <span key={item} className="rounded-t bg-cyan-500/65" style={{ height: `${26 + item * 7}px` }} />
        ))}
      </div>
    </div>
  </div>
);

const PatientScene = ({ compact = false }) => (
  <div className="relative h-full min-h-[18rem] overflow-hidden rounded-md border border-white/20 bg-[linear-gradient(135deg,#f0fdf4,#dff7ff_48%,#10b981)]">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_24%_16%,rgba(255,255,255,0.9),transparent_25%),radial-gradient(circle_at_88%_25%,rgba(14,165,233,0.3),transparent_26%)]" />
    <div className="absolute bottom-8 left-8 flex items-end gap-5">
      <div className="relative h-36 w-28 rounded-t-full bg-white shadow-2xl">
        <div className="mx-auto mt-7 h-12 w-12 rounded-full bg-emerald-100" />
        <div className="mx-auto mt-4 h-16 w-20 rounded-t-3xl bg-emerald-500" />
        <UserRound className="absolute bottom-7 left-9 h-9 w-9 text-white" />
      </div>
      <div className="relative h-44 w-32 rounded-t-full bg-white/95 shadow-2xl">
        <div className="mx-auto mt-7 h-12 w-12 rounded-full bg-slate-200" />
        <div className="mx-auto mt-4 h-24 w-20 rounded-t-3xl bg-sky-500" />
        <Stethoscope className="absolute bottom-9 left-8 h-11 w-11 text-slate-800" />
      </div>
    </div>
    <div className="absolute right-7 top-8 h-52 w-44 rounded-md border border-emerald-200 bg-white/85 p-4 shadow-2xl backdrop-blur">
      <CircleUserRound className="h-9 w-9 text-emerald-600" />
      <div className="mt-5 space-y-3">
        {range(compact ? 4 : 6).map((item) => (
          <span key={item} className="block h-2 rounded-full bg-slate-200" />
        ))}
      </div>
      <div className="mt-5 h-14 rounded-md bg-emerald-100" />
    </div>
  </div>
);

const LegalScene = ({ compact = false }) => (
  <div className="relative h-full min-h-[18rem] overflow-hidden rounded-md border border-white/10 bg-[linear-gradient(135deg,#171221,#31204d_48%,#3f3f46)]">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_10%,rgba(251,191,36,0.28),transparent_28%),radial-gradient(circle_at_12%_0%,rgba(168,85,247,0.24),transparent_26%)]" />
    <div className="absolute left-8 top-9 h-44 w-36 rounded-md bg-amber-100/90 p-4 shadow-2xl">
      <Scale className="mx-auto h-16 w-16 text-violet-950" />
      <div className="mt-5 space-y-2">
        {range(compact ? 4 : 6).map((item) => (
          <span key={item} className="block h-2 rounded-full bg-violet-950/20" />
        ))}
      </div>
    </div>
    <div className="absolute right-7 top-8 h-44 w-48 rounded-md border border-amber-300/25 bg-slate-950/70 p-4 shadow-2xl backdrop-blur">
      <Gavel className="h-9 w-9 text-amber-300" />
      <div className="mt-5 grid grid-cols-3 gap-2">
        {range(12).map((item) => (
          <span key={item} className="h-5 rounded bg-white/15" />
        ))}
      </div>
    </div>
    <div className="absolute bottom-8 left-12 right-12 h-16 rounded-md bg-zinc-900 shadow-2xl">
      <div className="mx-auto h-4 w-40 rounded-b-md bg-amber-400/75" />
      <div className="mt-4 grid grid-cols-4 gap-2 px-6">
        {range(4).map((item) => (
          <span key={item} className="h-2 rounded-full bg-white/25" />
        ))}
      </div>
    </div>
  </div>
);

const sceneMap = {
  admin: AdminScene,
  doctor: DoctorScene,
  patient: PatientScene,
  legal: LegalScene
};

const iconMap = {
  admin: [ShieldCheck, MonitorCheck, Database, Activity],
  doctor: [Stethoscope, HeartPulse, FileCheck2, ClipboardList],
  patient: [CircleUserRound, HeartPulse, FileText, Building2],
  legal: [Scale, Gavel, BookOpen, FileCheck2]
};

export const RoleVisual = ({ roleKey, compact = false, className = '' }) => {
  const Scene = sceneMap[roleKey] || AdminScene;

  return (
    <div className={`relative ${className}`}>
      <Scene compact={compact} />
      <div className="pointer-events-none absolute inset-0 rounded-md ring-1 ring-inset ring-white/15" />
    </div>
  );
};

export const RoleIconStrip = ({ roleKey }) => {
  const icons = iconMap[roleKey] || iconMap.admin;

  return (
    <div className="grid grid-cols-4 gap-2">
      {icons.map((Icon, index) => (
        <span key={index} className="grid h-12 place-items-center rounded-md border border-white/10 bg-white/10 text-white shadow-lg backdrop-blur">
          <Icon className="h-5 w-5" />
        </span>
      ))}
    </div>
  );
};
