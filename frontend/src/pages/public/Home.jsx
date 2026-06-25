import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight, CheckCircle2, LockKeyhole, Quote, ShieldCheck,
  ChevronLeft, ChevronRight, Users, Stethoscope, Scale, Microscope, Activity,
  User, UserCog, Settings, BookOpen, Briefcase, FolderKanban,
  Star, Sparkles, Zap, HeartHandshake
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import AnimatedStat from '../../components/public/AnimatedStat';
import InstitutionalIllustration from '../../components/public/InstitutionalIllustration';
import { fadeUp, slideLeft, slideRight, stagger } from '../../animations/pageTransitions';
import { features, stakeholderRoles, stats, testimonials } from '../../utils/publicContent';

// ---- Helper: role to login path mapping ----
const roleLoginMap = {
  patient: '/login?role=patient',
  doctor: '/login?role=doctor',
  admin: '/login?role=admin',
  legal_authority: '/login?role=legal_authority',
  lab_specialist: '/login?role=lab_specialist',
  forensic: '/login?role=forensic',
  court: '/login?role=court',
};

const SectionTitle = ({ eyebrow, title, description, light = false }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.6 }}
    className="mx-auto max-w-3xl text-center"
  >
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
  </motion.div>
);

// ---- Testimonial Carousel (light theme) ----
const TestimonialCarousel = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const total = testimonials.length;
  const timerRef = useRef(null);

  const next = () => {
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  const prev = () => {
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  useEffect(() => {
    timerRef.current = setInterval(next, 6000);
    return () => clearInterval(timerRef.current);
  }, []);

  const handleDotClick = (index) => {
    setDirection(index > currentIndex ? 1 : -1);
    setCurrentIndex(index);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(next, 6000);
  };

  const variants = {
    enter: (dir) => ({
      x: dir > 0 ? 300 : -300,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 300, damping: 30 },
    },
    exit: (dir) => ({
      x: dir > 0 ? -300 : 300,
      opacity: 0,
      transition: { duration: 0.3 },
    }),
  };

  return (
    <div className="relative mx-auto max-w-4xl overflow-hidden">
      <AnimatePresence custom={direction} initial={false}>
        <motion.div
          key={currentIndex}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100"
        >
          <Quote className="h-8 w-8 text-blue-500 mb-4" />
          <p className="text-lg leading-8 text-slate-700">{testimonials[currentIndex].quote}</p>
          <div className="mt-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-white font-bold shadow-md">
              {testimonials[currentIndex].name.charAt(0)}
            </div>
            <div>
              <p className="font-semibold text-slate-800">{testimonials[currentIndex].name}</p>
              <p className="text-sm text-slate-500">{testimonials[currentIndex].role}</p>
            </div>
          </div>
          {/* Rating stars */}
          <div className="mt-4 flex gap-1 text-amber-400">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-4 w-4 fill-amber-400" />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation arrows */}
      <button
        onClick={prev}
        className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-slate-600 shadow-md hover:bg-white hover:shadow-lg transition"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        onClick={next}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-slate-600 shadow-md hover:bg-white hover:shadow-lg transition"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      {/* Dots */}
      <div className="mt-6 flex justify-center gap-2">
        {testimonials.map((_, idx) => (
          <button
            key={idx}
            onClick={() => handleDotClick(idx)}
            className={`h-2 rounded-full transition ${idx === currentIndex ? 'w-6 bg-blue-600' : 'w-2 bg-slate-300 hover:bg-slate-400'}`}
          />
        ))}
      </div>
    </div>
  );
};

// ---- Interactive Role Cards ----
const InteractiveRoleCard = ({ role, icon: Icon, title, description, color }) => {
  const loginPath = roleLoginMap[role] || '/login';
  const colorMap = {
    emerald: 'emerald',
    sky: 'sky',
    violet: 'violet',
    cyan: 'cyan',
    purple: 'purple',
    pink: 'pink',
    blue: 'blue',
  };
  const bgColor = colorMap[color] || 'blue';

  return (
    <motion.div
      whileHover={{ y: -8, scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-6 shadow-md transition hover:shadow-xl cursor-pointer"
      onClick={() => window.location.href = loginPath}
    >
      <div className={`absolute inset-0 bg-gradient-to-br from-${bgColor}-50/0 via-${bgColor}-50/0 to-${bgColor}-50/30 opacity-0 group-hover:opacity-100 transition`} />
      <div className={`rounded-lg bg-${bgColor}-50 p-3 inline-block text-${bgColor}-600`}>
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
      <div className="mt-4 flex items-center text-sm font-medium text-blue-600">
        Access Portal <ArrowRight className="ml-1 h-4 w-4" />
      </div>
    </motion.div>
  );
};

// ---- Main Home Component ----
const Home = () => {
  const roleCardData = [
    { role: 'patient', icon: User, title: 'Patients', description: 'Access medical records, track cases, and manage appointments.', color: 'emerald' },
    { role: 'doctor', icon: Stethoscope, title: 'Medical Officers', description: 'Manage patient records, submit reports, and coordinate care.', color: 'sky' },
    { role: 'legal_authority', icon: Scale, title: 'Legal Authority', description: 'Oversee cases, verify evidence, and ensure justice.', color: 'violet' },
    { role: 'lab_specialist', icon: Microscope, title: 'Lab Specialists', description: 'Process tests, generate reports, and quality control.', color: 'cyan' },
    { role: 'forensic', icon: Activity, title: 'Forensic Experts', description: 'Analyse evidence, prepare reports, and court testimony.', color: 'purple' },
    { role: 'court', icon: BookOpen, title: 'Court Officials', description: 'Manage hearings, judgments, and case documentation.', color: 'pink' },
    { role: 'admin', icon: Settings, title: 'Administrators', description: 'Govern the platform, manage users, and system settings.', color: 'blue' },
  ];

  return (
    <motion.div initial="hidden" animate="visible" variants={stagger}>
      {/* Language Switcher */}
      <div className="fixed top-6 right-6 z-50">
        <LanguageSwitcher />
      </div>

      {/* ========== HERO ========== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-cyan-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8">
          <motion.div variants={slideRight}>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-4 py-2 text-sm font-semibold text-blue-800 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/10 dark:text-cyan-200">
              <ShieldCheck className="h-4 w-4" />
              Trusted digital records infrastructure
            </div>
            <h1 className="mt-6 max-w-2xl text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl dark:text-white">
              Digital Medico-Legal Record Management System
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">
              Securely manage, track, and access medico-legal records through a centralized digital platform designed for administrators, medical officers, patients, and legal authorities.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-gradient-to-r from-blue-700 to-teal-500 px-6 text-sm font-semibold text-white shadow-xl shadow-blue-700/25 transition hover:-translate-y-0.5 hover:shadow-blue-700/35"
              >
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/about"
                className="inline-flex h-12 items-center justify-center rounded-md border border-slate-300 bg-white/80 px-6 text-sm font-semibold text-slate-800 shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-blue-300 dark:border-white/10 dark:bg-white/5 dark:text-white"
              >
                Learn More
              </Link>
            </div>
            <div className="mt-8 grid gap-3 text-sm text-slate-600 sm:grid-cols-3 dark:text-slate-300">
              {['Audit-ready records', 'Encrypted workflow', 'Role-secured portals'].map((item) => (
                <span key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600" /> {item}
                </span>
              ))}
            </div>
          </motion.div>
          <motion.div variants={slideLeft}>
            <InstitutionalIllustration />
          </motion.div>
        </div>
      </section>

      {/* ========== ROLE SELECTOR ========== */}
      <section className="px-4 py-20 sm:px-6 lg:px-8 bg-white dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl">
          <SectionTitle
            eyebrow="Your Role, Your Portal"
            title="Select Your Access Role"
            description="Choose your role below to be directed to the appropriate secure portal with tailored permissions and workflows."
          />
          <motion.div
            variants={stagger}
            className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {roleCardData.map((card) => (
              <motion.div key={card.role} variants={fadeUp}>
                <InteractiveRoleCard {...card} />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ========== CORE CAPABILITIES ========== */}
      <section className="px-4 py-20 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-900">
        <SectionTitle
          eyebrow="Core Capabilities"
          title="Key Platform Capabilities"
          description="Purpose-built modules for secure record management, evidence handling, legal coordination, and operational oversight."
        />
        <motion.div variants={stagger} className="mx-auto mt-12 grid max-w-7xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description }) => (
            <motion.div
              key={title}
              variants={fadeUp}
              whileHover={{ y: -8, scale: 1.01 }}
              className="group rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-xl transition dark:border-white/10 dark:bg-white/5 cursor-pointer"
            >
              <div className="grid h-12 w-12 place-items-center rounded-lg bg-blue-50 text-blue-700 group-hover:bg-blue-100 transition dark:bg-cyan-400/10 dark:text-cyan-300">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-base font-semibold text-slate-950 dark:text-white">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p>
              <div className="mt-4 flex items-center text-sm font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition">
                Learn more <ArrowRight className="ml-1 h-4 w-4" />
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ========== STAKEHOLDER ROLES ========== */}
      <section className="px-4 py-20 sm:px-6 lg:px-8 bg-white dark:bg-slate-900/50">
        <SectionTitle eyebrow="Access Model" title="Designed for Every Stakeholder" />
        <div className="mx-auto mt-12 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stakeholderRoles.map(({ icon: Icon, title, description }) => (
            <motion.div
              key={title}
              whileHover={{ y: -8 }}
              className="rounded-xl border border-slate-200 bg-slate-50 p-6 shadow-sm hover:shadow-md transition dark:border-white/10 dark:bg-slate-950/60"
            >
              <Icon className="h-9 w-9 text-teal-600 dark:text-cyan-300" />
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ========== STATS ========== */}
      <section className="px-4 py-20 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-800">
        <SectionTitle
          eyebrow="Operational Trust"
          title="Why Institutions Choose MediLegal Secure"
        />
        <div className="mx-auto mt-12 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <AnimatedStat key={stat.label} {...stat} />
          ))}
        </div>
      </section>

      {/* ========== TESTIMONIALS – WHITE BACKGROUND ========== */}
      <section className="px-4 py-20 sm:px-6 lg:px-8 bg-white">
        <SectionTitle
          eyebrow="Institutional Feedback"
          title="Trusted by Critical Public Workflows"
          light={true}
        />
        <div className="mx-auto mt-12 max-w-6xl">
          <TestimonialCarousel />
        </div>
      </section>

      {/* ========== CTA ========== */}
      <section className="px-4 py-16 sm:px-6 lg:px-8 bg-white dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 rounded-2xl bg-gradient-to-r from-blue-700 to-teal-500 p-8 text-white shadow-2xl shadow-blue-700/20 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-cyan-100">
              <LockKeyhole className="h-4 w-4" /> Secure portal access
            </div>
            <h2 className="mt-3 text-2xl font-bold">Start from your authorized role portal.</h2>
          </div>
          <Link
            to="/login"
            className="inline-flex h-11 items-center rounded-md bg-white px-5 text-sm font-semibold text-blue-800 transition hover:bg-cyan-50 hover:shadow-lg"
          >
            Select Access Portal
          </Link>
        </div>
      </section>
    </motion.div>
  );
};

export default Home;