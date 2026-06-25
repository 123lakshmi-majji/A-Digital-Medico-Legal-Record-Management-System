import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  Clock3,
  Gavel,
  Headphones,
  Mail,
  MapPinned,
  PhoneCall,
  Send,
  ServerCog,
  ShieldCheck,
  Stethoscope,
  ArrowLeft,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import { Link } from 'react-router-dom';
import { fadeUp, stagger } from '../../animations/pageTransitions';

const contactTeams = [
  {
    icon: Headphones,
    title: 'Technical Support',
    phone: '+91 1800 204 1122',
    email: 'support@medilegalsecure.gov',
    response: 'Response within 2 business hours',
    color: 'blue'
  },
  {
    icon: ServerCog,
    title: 'System Administration',
    phone: '+91 1800 204 1133',
    email: 'admin@medilegalsecure.gov',
    response: 'Response within 1 business day',
    color: 'indigo'
  },
  {
    icon: Stethoscope,
    title: 'Medical Department',
    phone: '+91 1800 204 1144',
    email: 'medical@medilegalsecure.gov',
    response: 'Clinical workflow support',
    color: 'emerald'
  },
  {
    icon: Gavel,
    title: 'Legal Department',
    phone: '+91 1800 204 1155',
    email: 'legal@medilegalsecure.gov',
    response: 'Legal request coordination',
    color: 'violet'
  }
];

const officeInfo = [
  { icon: MapPinned, title: 'Address', text: 'Digital Records Division, Health Justice Complex, State Medical Secretariat' },
  { icon: Clock3, title: 'Working Hours', text: 'Monday to Saturday, 9:00 AM to 6:00 PM' },
  { icon: AlertTriangle, title: 'Emergency Contact', text: '+91 1800 204 1199 for urgent medico-legal coordination' },
  { icon: ShieldCheck, title: 'Support Availability', text: '24/7 portal monitoring with priority escalation' }
];

const faqs = [
  {
    question: 'How can I access my records?',
    answer: 'Use the Patient Portal with your verified credentials. Access is restricted to authorized records linked to your registered profile.'
  },
  {
    question: 'How secure is the platform?',
    answer: 'The system is designed around role-based access, secure authentication, audit logs, and controlled record retrieval for sensitive medico-legal data.'
  },
  {
    question: 'How can legal authorities retrieve records?',
    answer: 'Legal authorities sign in through the dedicated Legal Authority portal and can retrieve only verified records approved for official review.'
  },
  {
    question: 'Who can manage users?',
    answer: 'Only authorized System Administrators can manage users, permissions, audit visibility, and platform-level operational controls.'
  },
  {
    question: 'How do I reset my password?',
    answer: 'Use Forgot Password from the login page or contact Technical Support for identity verification and account recovery assistance.'
  }
];

const initialForm = {
  name: '',
  email: '',
  phone: '',
  department: '',
  subject: '',
  message: ''
};

const validate = (form) => {
  const errors = {};
  if (form.name.trim().length < 3) errors.name = 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'Enter a valid email address.';
  if (form.phone.trim().length < 8) errors.phone = 'Enter a valid phone number.';
  if (!form.department) errors.department = 'Select a department.';
  if (form.subject.trim().length < 4) errors.subject = 'Enter a clear subject.';
  if (form.message.trim().length < 12) errors.message = 'Please describe your request in more detail.';
  return errors;
};

const FloatingField = ({ id, label, value, onChange, error, type = 'text', children }) => (
  <div>
    <div className="group relative">
      {children || (
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder=" "
          aria-invalid={Boolean(error)}
          className="peer h-14 w-full rounded-xl border border-slate-200 bg-white/80 px-4 pb-2 pt-6 text-sm font-semibold text-slate-950 shadow-sm outline-none transition placeholder:text-transparent focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-slate-950/60 dark:text-white"
        />
      )}
      <label
        htmlFor={id}
        className="pointer-events-none absolute left-4 top-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-500 transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-sm peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-focus:top-2 peer-focus:text-xs peer-focus:font-bold peer-focus:uppercase peer-focus:tracking-[0.12em] peer-focus:text-blue-700 dark:text-slate-400 dark:peer-focus:text-cyan-300"
      >
        {label}
      </label>
    </div>
    {error && <p className="mt-2 text-sm font-semibold text-rose-700 dark:text-rose-300">{error}</p>}
  </div>
);

const Contact = () => {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const update = (field) => (event) => {
    setSubmitted(false);
    setForm((value) => ({ ...value, [field]: event.target.value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitted(true);
    console.log('Form submitted:', form);
    setTimeout(() => {
      setForm(initialForm);
      setSubmitted(false);
    }, 4000);
  };

  const getColorClasses = (color) => {
    const map = {
      blue: 'bg-blue-50 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300',
      indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300',
      emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300',
      violet: 'bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300'
    };
    return map[color] || map.blue;
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className="overflow-hidden">
      {/* Language Switcher */}
      <div className="fixed top-6 right-6 z-50">
        <LanguageSwitcher />
      </div>

      {/* ========== HERO with Background Image ========== */}
      <section className="relative overflow-hidden px-4 py-24 sm:px-6 lg:px-8">
        {/* Background image with dark overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `linear-gradient(110deg, rgba(2,6,23,0.85), rgba(15,23,42,0.65)), url('https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=2200&q=85')`
          }}
        />
        {/* Subtle gradient overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(14,165,233,0.15),transparent_30%),radial-gradient(circle_at_80%_22%,rgba(20,184,166,0.10),transparent_28%)]" />
        <div className="relative mx-auto max-w-5xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <div className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-2xl border border-white/15 bg-white/10 text-cyan-200 shadow-2xl backdrop-blur">
              <Mail className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold uppercase tracking-wider text-cyan-200">Institutional Support</p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-50 sm:text-5xl lg:text-6xl">Get In Touch</h1>
            <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-slate-200">
              Connect with our support team for technical assistance, platform guidance, and administrative inquiries.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white/20"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Home
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ========== CONTACT TEAMS ========== */}
      <section className="px-4 py-20 sm:px-6 lg:px-8 bg-white dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl">
          <motion.div variants={stagger} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {contactTeams.map(({ icon: Icon, title, phone, email, response, color }) => (
              <motion.article
                key={title}
                variants={fadeUp}
                whileHover={{ y: -8, scale: 1.02 }}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-lg hover:shadow-xl transition dark:border-white/10 dark:bg-white/5"
              >
                <div className={`grid h-12 w-12 place-items-center rounded-xl ${getColorClasses(color)}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h2 className="mt-5 text-lg font-bold text-slate-950 dark:text-white">{title}</h2>
                <div className="mt-4 grid gap-3 text-sm text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-2"><PhoneCall className="h-4 w-4 text-teal-600" /> {phone}</span>
                  <span className="flex items-center gap-2"><Mail className="h-4 w-4 text-teal-600" /> {email}</span>
                  <span className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-teal-600" /> {response}</span>
                </div>
                <div className="mt-4 flex items-center text-sm font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition">
                  <Sparkles className="h-4 w-4 mr-1" /> Contact now
                </div>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ========== FORM + OFFICE INFO ========== */}
      <section className="bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
            className="rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-2xl shadow-slate-950/5 backdrop-blur dark:border-white/10 dark:bg-white/5 sm:p-8"
          >
            <div className="mb-8 max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-cyan-300">Contact Form</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">Send a Secure Inquiry</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">Route technical, administrative, medical, or legal requests to the right team.</p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <FloatingField id="name" label="Full Name" value={form.name} onChange={update('name')} error={errors.name} />
              <FloatingField id="email" label="Email" type="email" value={form.email} onChange={update('email')} error={errors.email} />
              <FloatingField id="phone" label="Phone Number" value={form.phone} onChange={update('phone')} error={errors.phone} />
              <FloatingField id="department" label="Department" value={form.department} onChange={update('department')} error={errors.department}>
                <select
                  id="department"
                  value={form.department}
                  onChange={update('department')}
                  aria-invalid={Boolean(errors.department)}
                  className="peer h-14 w-full rounded-xl border border-slate-200 bg-white/80 px-4 pb-2 pt-6 text-sm font-semibold text-slate-950 shadow-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-slate-950/60 dark:text-white"
                >
                  <option value="">Select department</option>
                  <option>Technical Support</option>
                  <option>System Administration</option>
                  <option>Medical Department</option>
                  <option>Legal Department</option>
                </select>
              </FloatingField>
              <div className="md:col-span-2">
                <FloatingField id="subject" label="Subject" value={form.subject} onChange={update('subject')} error={errors.subject} />
              </div>
              <div className="md:col-span-2">
                <FloatingField id="message" label="Message" value={form.message} onChange={update('message')} error={errors.message}>
                  <textarea
                    id="message"
                    value={form.message}
                    onChange={update('message')}
                    placeholder=" "
                    rows={6}
                    aria-invalid={Boolean(errors.message)}
                    className="peer w-full resize-none rounded-xl border border-slate-200 bg-white/80 px-4 pb-3 pt-7 text-sm font-semibold text-slate-950 shadow-sm outline-none transition placeholder:text-transparent focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 dark:border-white/10 dark:bg-slate-950/60 dark:text-white"
                  />
                </FloatingField>
              </div>
            </div>

            <AnimatePresence>
              {submitted && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-5 overflow-hidden"
                >
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200">
                    <CheckCircle2 className="inline h-5 w-5 mr-2" /> Message sent successfully! The appropriate team will be notified.
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <Button
              type="submit"
              className="mt-6 h-12 w-full rounded-md bg-gradient-to-r from-blue-700 to-teal-500 px-7 text-white shadow-xl shadow-blue-700/25 hover:opacity-95 transition"
            >
              <Send className="h-4 w-4" /> Send Message
            </Button>
          </motion.form>

          <div className="grid gap-5">
            {officeInfo.map(({ icon: Icon, title, text }) => (
              <motion.article
                key={title}
                whileHover={{ y: -6 }}
                className="rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-lg hover:shadow-xl transition dark:border-white/10 dark:bg-white/5"
              >
                <div className="flex gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700 dark:bg-cyan-400/10 dark:text-cyan-300">
                    <Icon className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="font-bold text-slate-950 dark:text-white">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{text}</p>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* ========== MAP ========== */}
      <section className="px-4 py-20 sm:px-6 lg:px-8 bg-white dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-cyan-300">Location</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">Health Justice Coordination Center</h2>
            <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300">A centralized support point for healthcare, administrative, and legal record operations.</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-950/10 dark:border-white/10 dark:bg-white/5">
            <iframe
              title="MediLegal Secure office location map"
              src="https://www.openstreetmap.org/export/embed.html?bbox=77.568%2C12.944%2C77.638%2C13.014&layer=mapnik"
              className="h-[420px] w-full rounded-xl border-0"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* ========== FAQ ========== */}
      <section className="bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-800 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-cyan-300">FAQ</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">Common Access Questions</h2>
            <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300">Quick answers for patients, administrators, medical teams, and legal authorities.</p>
            <div className="mt-8 rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-white/10 dark:bg-white/5">
              <div className="flex gap-3">
                <Building2 className="h-6 w-6 text-teal-600 dark:text-cyan-300" />
                <div>
                  <h3 className="font-bold text-slate-950 dark:text-white">Need urgent help?</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Contact emergency coordination for time-sensitive medico-legal workflows.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <motion.article
                  key={faq.question}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white/80 shadow-sm hover:shadow-md transition dark:border-white/10 dark:bg-white/5"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left font-bold text-slate-950 transition hover:bg-white/70 dark:text-white dark:hover:bg-white/5"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown className={`h-5 w-5 text-blue-700 transition ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        <p className="border-t border-slate-200 px-5 py-5 text-sm leading-7 text-slate-600 dark:border-white/10 dark:text-slate-300">
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ========== CTA ========== */}
      <section className="px-4 py-16 sm:px-6 lg:px-8 bg-white dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-6 rounded-2xl bg-gradient-to-r from-blue-700 to-teal-500 p-8 text-white shadow-2xl shadow-blue-700/20 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-cyan-100">
              <ShieldCheck className="h-4 w-4" /> Secure & Private
            </div>
            <h2 className="mt-3 text-2xl font-bold">Ready to get started with secure record management?</h2>
          </div>
          <Link
            to="/login"
            className="inline-flex h-11 items-center rounded-md bg-white px-5 text-sm font-semibold text-blue-800 transition hover:bg-cyan-50 hover:shadow-lg"
          >
            Access Portal
          </Link>
        </div>
      </section>
    </motion.div>
  );
};

export default Contact;