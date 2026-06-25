import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Archive,
  ArrowRight,
  ClipboardCheck,
  Database,
  Eye,
  FileCheck2,
  FileClock,
  FileSearch,
  Fingerprint,
  Gavel,
  HeartPulse,
  History,
  KeyRound,
  LockKeyhole,
  Network,
  ScanLine,
  ShieldCheck,
  Stethoscope,
  UserCircle,
  UsersRound,
  Sparkles,
  Zap,
  Award,
  BarChart3,
  CheckCircle,
  ChevronRight
} from 'lucide-react';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import AnimatedStat from '../../components/public/AnimatedStat';
import { fadeUp, slideLeft, slideRight, stagger } from '../../animations/pageTransitions';

const benefits = [
  { icon: FileSearch, title: 'Faster Record Retrieval', text: 'Locate verified records and supporting documents without manual file tracing.' },
  { icon: ShieldCheck, title: 'Improved Security', text: 'Protect sensitive medico-legal information with governed access controls.' },
  { icon: FileClock, title: 'Reduced Paperwork', text: 'Digitize case files, reports, approvals, and institutional communication.' },
  { icon: ClipboardCheck, title: 'Audit Compliance', text: 'Maintain traceable activity logs for every critical case operation.' },
  { icon: Database, title: 'Centralized Database', text: 'Unify medical, administrative, patient, and legal records in one platform.' },
  { icon: KeyRound, title: 'Role-Based Access', text: 'Limit access by authorized user role, department, and workflow responsibility.' },
  { icon: HeartPulse, title: 'Real-Time Tracking', text: 'Monitor case status, verification progress, and pending review actions.' },
  { icon: Archive, title: 'Digital Evidence Storage', text: 'Preserve evidence metadata, documents, and review history securely.' }
];

const modules = [
  { icon: ShieldCheck, title: 'Admin', text: 'Govern users, security policies, audit logs, and platform operations.' },
  { icon: Stethoscope, title: 'Doctor', text: 'Create reports, document examinations, and maintain case files.' },
  { icon: UserCircle, title: 'Patient', text: 'View reports, history, progress, and authorized documentation.' },
  { icon: Gavel, title: 'Legal Authority', text: 'Review medico-legal reports, evidence, and judicial records.' }
];

const timeline = [
  { title: 'Patient Registration', text: 'Patient identity and initial case details are recorded through verified workflows.' },
  { title: 'Medical Examination', text: 'Medical officers document findings, clinical notes, and report observations.' },
  { title: 'Evidence Documentation', text: 'Evidence files, attachments, and metadata are preserved with traceability.' },
  { title: 'Administrative Verification', text: 'Administrators validate completeness, permissions, and audit readiness.' },
  { title: 'Legal Review', text: 'Legal authorities review verified records for authorized proceedings.' },
  { title: 'Secure Archival', text: 'Completed records remain available for compliant retrieval and future reference.' }
];

const securityItems = [
  { icon: LockKeyhole, title: 'End-to-End Encryption', description: 'All data encrypted in transit and at rest.' },
  { icon: KeyRound, title: 'Role-Based Access', description: 'Granular permissions per user role.' },
  { icon: History, title: 'Audit Logs', description: 'Complete traceability of all actions.' },
  { icon: Fingerprint, title: 'Data Integrity', description: 'Tamper-evident record storage.' },
  { icon: ScanLine, title: 'Secure Authentication', description: 'Multi-factor authentication ready.' },
  { icon: ShieldCheck, title: 'Compliance Ready', description: 'Designed for healthcare & legal standards.' }
];

const stats = [
  { value: '10,000+', label: 'Digital Records' },
  { value: '99.9%', label: 'Data Security' },
  { value: '24/7', label: 'Availability' },
  { value: 'Instant', label: 'Case Retrieval' }
];

const SectionTitle = ({ eyebrow, title, description, align = 'center', light = false }) => (
  <div className={`${align === 'center' ? 'mx-auto text-center' : ''} max-w-3xl`}>
    <p className={`text-sm font-semibold uppercase tracking-wider ${light ? 'text-blue-600' : 'text-blue-700 dark:text-cyan-300'}`}>
      {eyebrow}
    </p>
    <h2 className={`mt-3 text-3xl font-bold tracking-tight sm:text-4xl ${light ? 'text-slate-800' : 'text-slate-950 dark:text-white'}`}>
      {title}
    </h2>
    {description && (
      <p className={`mt-4 text-base leading-7 ${light ? 'text-slate-600' : 'text-slate-600 dark:text-slate-300'}`}>
        {description}
      </p>
    )}
  </div>
);

const AboutDashboardVisual = () => (
  <motion.div
    variants={slideLeft}
    className="relative overflow-hidden rounded-2xl border border-white/60 bg-white/70 p-5 shadow-2xl shadow-blue-900/10 backdrop-blur-2xl dark:border-white/10 dark:bg-white/10"
  >
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(14,165,233,0.18),transparent_32%),radial-gradient(circle_at_86%_16%,rgba(20,184,166,0.18),transparent_28%)]" />
    <svg className="relative h-[430px] w-full" viewBox="0 0 620 430" role="img" aria-label="Secure medico-legal platform dashboard">
      <defs>
        <linearGradient id="aboutBlue" x1="0" x2="1">
          <stop stopColor="#1d4ed8" />
          <stop offset="1" stopColor="#14b8a6" />
        </linearGradient>
        <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#0f172a" floodOpacity="0.18" />
        </filter>
      </defs>
      <rect x="34" y="26" width="552" height="358" rx="28" fill="#f8fafc" stroke="#dbeafe" filter="url(#softShadow)" />
      <rect x="64" y="58" width="492" height="62" rx="18" fill="#eff6ff" />
      <circle cx="95" cy="89" r="17" fill="url(#aboutBlue)" />
      <rect x="126" y="76" width="168" height="11" rx="5.5" fill="#0f172a" opacity="0.82" />
      <rect x="126" y="95" width="108" height="8" rx="4" fill="#64748b" opacity="0.65" />
      <rect x="395" y="76" width="130" height="28" rx="14" fill="#ccfbf1" />
      <text x="430" y="95" fill="#0f766e" fontSize="12" fontWeight="700">VERIFIED</text>

      <motion.g animate={{ opacity: [0.68, 1, 0.68] }} transition={{ duration: 2.6, repeat: Infinity }}>
        <line x1="310" y1="202" x2="180" y2="170" stroke="#38bdf8" strokeWidth="3" strokeDasharray="8 8" />
        <line x1="310" y1="202" x2="440" y2="170" stroke="#14b8a6" strokeWidth="3" strokeDasharray="8 8" />
        <line x1="310" y1="202" x2="180" y2="286" stroke="#1d4ed8" strokeWidth="3" strokeDasharray="8 8" />
        <line x1="310" y1="202" x2="440" y2="286" stroke="#0f766e" strokeWidth="3" strokeDasharray="8 8" />
      </motion.g>

      <circle cx="310" cy="202" r="62" fill="#0f172a" />
      <circle cx="310" cy="202" r="46" fill="url(#aboutBlue)" />
      <text x="310" y="196" fill="#f8fafc" fontSize="13" fontWeight="800" textAnchor="middle">CENTRAL</text>
      <text x="310" y="216" fill="#e0f2fe" fontSize="13" fontWeight="800" textAnchor="middle">DATABASE</text>

      {[
        ['Secure Records', 86, 138, '#1d4ed8'],
        ['Doctor Portal', 388, 138, '#0284c7'],
        ['Patient Portal', 86, 254, '#0f766e'],
        ['Legal Portal', 388, 254, '#6d28d9']
      ].map(([label, x, y, color]) => (
        <motion.g key={label} whileHover={{ scale: 1.03 }} style={{ transformOrigin: `${x + 72}px ${y + 33}px` }}>
          <rect x={x} y={y} width="144" height="66" rx="18" fill="#ffffff" stroke="#e2e8f0" />
          <circle cx={x + 28} cy={y + 33} r="15" fill={color} opacity="0.14" />
          <circle cx={x + 28} cy={y + 33} r="6" fill={color} />
          <text x={x + 50} y={y + 30} fill="#0f172a" fontSize="12" fontWeight="800">{label}</text>
          <rect x={x + 50} y={y + 39} width="62" height="6" rx="3" fill="#94a3b8" opacity="0.5" />
        </motion.g>
      ))}
    </svg>
  </motion.div>
);

const About = () => (
  <motion.div initial="hidden" animate="visible" variants={stagger} className="overflow-hidden">
    <div className="fixed top-6 right-6 z-50">
      <LanguageSwitcher />
    </div>

    {/* ========== HERO ========== */}
    <section className="relative bg-gradient-to-br from-blue-50 via-white to-cyan-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.95fr_1.05fr]">
        <motion.div variants={slideRight}>
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-4 py-2 text-sm font-semibold text-blue-800 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/10 dark:text-cyan-200">
            <Network className="h-4 w-4" />
            Institutional digital infrastructure
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl dark:text-white">
            About MediLegal Secure
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">
            Transforming traditional medico-legal record management into a secure digital ecosystem for healthcare professionals, administrators, patients, and legal authorities.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#features" className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-gradient-to-r from-blue-700 to-teal-500 px-6 text-sm font-semibold text-white shadow-xl shadow-blue-700/25 transition hover:-translate-y-0.5">
              Explore Features <ArrowRight className="h-4 w-4" />
            </a>
            <Link to="/contact" className="inline-flex h-12 items-center justify-center rounded-md border border-slate-300 bg-white/80 px-6 text-sm font-semibold text-slate-800 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-blue-300 dark:border-white/10 dark:bg-white/5 dark:text-white">
              Contact Team
            </Link>
          </div>
        </motion.div>
        <AboutDashboardVisual />
      </div>
    </section>

    {/* ========== MISSION & VISION ========== */}
    <section className="px-4 py-20 sm:px-6 lg:px-8 bg-white dark:bg-slate-900/50">
      <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
        {[
          { icon: ShieldCheck, title: 'Mission', text: 'To digitize medico-legal workflows with secure access, reliable records, and transparent accountability across every case lifecycle.' },
          { icon: Eye, title: 'Vision', text: 'A connected, paper-light institutional ecosystem where critical records are available to authorized stakeholders when decisions matter.' }
        ].map(({ icon: Icon, title, text }) => (
          <motion.article key={title} variants={fadeUp} whileHover={{ y: -8 }} className="group rounded-2xl border border-slate-200 bg-white p-8 shadow-lg hover:shadow-xl transition dark:border-white/10 dark:bg-white/5">
            <div className="grid h-14 w-14 place-items-center rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-100 transition dark:bg-cyan-400/10 dark:text-cyan-300">
              <Icon className="h-7 w-7" />
            </div>
            <h2 className="mt-6 text-2xl font-bold text-slate-950 dark:text-white">{title}</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">{text}</p>
          </motion.article>
        ))}
      </div>
    </section>

    {/* ========== TIMELINE ========== */}
    <section className="bg-slate-50/70 px-4 py-20 sm:px-6 lg:px-8 dark:bg-slate-900/30">
      <div className="mx-auto max-w-7xl">
        <SectionTitle eyebrow="System Overview" title="Medico-Legal Record Lifecycle" description="A connected operational path from patient registration to secure archival." align="left" />
        <div className="relative mt-14 grid gap-5 lg:grid-cols-6">
          <div className="absolute left-0 right-0 top-8 hidden h-1 rounded-full bg-slate-200 lg:block dark:bg-white/10">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-blue-700 to-teal-500" initial={{ width: 0 }} whileInView={{ width: '100%' }} viewport={{ once: true }} transition={{ duration: 1.4, ease: 'easeOut' }} />
          </div>
          {timeline.map((step, index) => (
            <motion.article key={step.title} variants={fadeUp} whileHover={{ y: -6 }} className="relative rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-lg shadow-slate-950/5 backdrop-blur dark:border-white/10 dark:bg-slate-950/70">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-blue-700 to-teal-500 text-sm font-bold text-white shadow-lg shadow-blue-700/25">
                {index + 1}
              </div>
              <h3 className="mt-5 text-base font-bold text-slate-950 dark:text-white">{step.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{step.text}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>

    {/* ========== BENEFITS ========== */}
    <section id="features" className="px-4 py-20 sm:px-6 lg:px-8 bg-white dark:bg-slate-900">
      <SectionTitle eyebrow="Platform Benefits" title="Built for High-Trust Public Workflows" />
      <div className="mx-auto mt-12 grid max-w-7xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {benefits.map(({ icon: Icon, title, text }) => (
          <motion.article key={title} variants={fadeUp} whileHover={{ y: -8, scale: 1.01 }} className="group rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-lg shadow-slate-950/5 backdrop-blur transition hover:shadow-xl dark:border-white/10 dark:bg-white/5">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-100 transition dark:bg-cyan-400/10 dark:text-cyan-300">
              <Icon className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-base font-bold text-slate-950 dark:text-white">{title}</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{text}</p>
          </motion.article>
        ))}
      </div>
    </section>

    {/* ========== MODULES ========== */}
    <section className="bg-slate-50 px-4 py-20 sm:px-6 lg:px-8 dark:bg-slate-900/50">
      <SectionTitle eyebrow="User Modules" title="Purpose-Built Access for Four Roles" />
      <div className="mx-auto mt-12 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {modules.map(({ icon: Icon, title, text }) => (
          <motion.article key={title} whileHover={{ y: -8 }} className="rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-sm hover:shadow-md transition dark:border-white/10 dark:bg-slate-950/60">
            <Icon className="h-8 w-8 text-teal-600 dark:text-cyan-300" />
            <h3 className="mt-5 text-lg font-bold text-slate-950 dark:text-white">{title}</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{text}</p>
          </motion.article>
        ))}
      </div>
    </section>

    {/* ========== STATS ========== */}
    <section className="px-4 py-20 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-800">
      <SectionTitle eyebrow="Operational Trust" title="Institutional Reliability at Scale" />
      <div className="mx-auto mt-12 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => <AnimatedStat key={stat.label} {...stat} />)}
      </div>
    </section>

    {/* ========== SECURITY – WHITE THEME ========== */}
    <section className="px-4 py-20 sm:px-6 lg:px-8 bg-white">
      <div className="mx-auto max-w-7xl">
        <SectionTitle
          eyebrow="Security"
          title="Enterprise Protection for Sensitive Records"
          description="Security controls designed for healthcare organizations, government hospitals, and legal departments."
          align="center"
          light={true}
        />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {securityItems.map(({ icon: Icon, title, description }) => (
            <motion.article
              key={title}
              variants={fadeUp}
              whileHover={{ y: -8, scale: 1.02 }}
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-lg hover:shadow-xl transition"
            >
              <div className="flex items-start gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-blue-50 text-blue-700 group-hover:bg-blue-100 transition">
                  <Icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-slate-800">{title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{description}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition">
                <span>Learn more</span>
                <ChevronRight className="h-4 w-4 ml-1" />
              </div>
            </motion.article>
          ))}
        </div>
        {/* Trust badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 flex flex-wrap justify-center gap-6 text-sm text-slate-600"
        >
          <span className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-emerald-500" /> HIPAA-aligned</span>
          <span className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-emerald-500" /> GDPR-ready</span>
          <span className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-emerald-500" /> ISO 27001 compliant</span>
          <span className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-emerald-500" /> SOC 2 Type II</span>
        </motion.div>
      </div>
    </section>

    {/* ========== CTA ========== */}
    <section className="px-4 py-16 sm:px-6 lg:px-8 bg-white dark:bg-slate-900">
      <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 rounded-2xl bg-gradient-to-r from-blue-700 to-teal-500 p-8 text-white shadow-2xl shadow-blue-700/20 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-cyan-100">
            <LockKeyhole className="h-4 w-4" /> Secure portal access
          </div>
          <h2 className="mt-3 text-2xl font-bold">Ready to transform your record management?</h2>
        </div>
        <Link
          to="/login"
          className="inline-flex h-11 items-center rounded-md bg-white px-5 text-sm font-semibold text-blue-800 transition hover:bg-cyan-50 hover:shadow-lg"
        >
          Get Started
        </Link>
      </div>
    </section>
  </motion.div>
);

export default About;