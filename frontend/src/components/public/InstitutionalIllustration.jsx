import { motion } from 'framer-motion';
import { Database, FileText, Scale, ShieldCheck, Stethoscope, UserCircle } from 'lucide-react';

const items = [
  { icon: ShieldCheck, label: 'Admin', className: 'left-4 top-8 bg-blue-700' },
  { icon: Stethoscope, label: 'Doctor', className: 'right-8 top-16 bg-teal-600' },
  { icon: UserCircle, label: 'Patient', className: 'left-10 bottom-16 bg-emerald-700' },
  { icon: Scale, label: 'Legal', className: 'right-6 bottom-20 bg-violet-700' },
  { icon: Database, label: 'Database', className: 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-cyan-600' },
  { icon: FileText, label: 'Records', className: 'left-1/2 bottom-4 -translate-x-1/2 bg-amber-600' }
];

const InstitutionalIllustration = ({ compact = false }) => (
  <div className={`relative mx-auto ${compact ? 'h-72 max-w-md' : 'h-[420px] max-w-xl'}`}>
    <div className="absolute inset-6 rounded-[2rem] border border-white/50 bg-white/70 shadow-2xl shadow-blue-950/10 backdrop-blur-xl dark:border-white/10 dark:bg-white/10" />
    <div className="absolute inset-x-16 top-12 h-48 rounded-t-2xl bg-gradient-to-br from-slate-900 via-blue-900 to-teal-700 shadow-xl">
      <div className="grid h-full grid-cols-5 gap-2 p-5">
        {[...Array(15)].map((_, index) => (
          <span key={index} className="rounded bg-white/15" />
        ))}
      </div>
    </div>
    <div className="absolute bottom-16 left-20 right-20 h-28 rounded-xl border border-slate-200 bg-white shadow-xl dark:border-white/10 dark:bg-slate-900">
      <div className="flex h-full items-center justify-center gap-3 px-4">
        <div className="h-16 w-12 rounded bg-blue-100 dark:bg-blue-400/20" />
        <div className="grid flex-1 gap-2">
          <span className="h-3 rounded bg-slate-200 dark:bg-white/15" />
          <span className="h-3 w-4/5 rounded bg-slate-200 dark:bg-white/15" />
          <span className="h-3 w-2/3 rounded bg-teal-200 dark:bg-teal-400/25" />
        </div>
      </div>
    </div>

    {items.map(({ icon: Icon, label, className }, index) => (
      <motion.div
        key={label}
        className={`absolute flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-white shadow-xl ${className}`}
        animate={{ y: [0, index % 2 ? 10 : -10, 0] }}
        transition={{ duration: 4 + index * 0.3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Icon className="h-4 w-4" />
        <span>{label}</span>
      </motion.div>
    ))}
  </div>
);

export default InstitutionalIllustration;
