import { Link } from 'react-router-dom';
import { Globe2, Mail, MapPin, Phone, Radio, Share2, ShieldCheck } from 'lucide-react';

const PublicFooter = () => (
  <footer className="border-t border-slate-200 bg-slate-950 text-white dark:border-white/10">
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
      <div className="md:col-span-1">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-teal-400">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="font-bold">MediLegal Secure</span>
        </div>
        <p className="mt-4 text-sm leading-6 text-slate-300">
          Enterprise-grade medico-legal record coordination for administrators, healthcare teams, patients, and legal institutions.
        </p>
      </div>

      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-200">Quick Links</h3>
        <div className="mt-4 grid gap-3 text-sm text-slate-300">
          <Link to="/" className="hover:text-white">Home</Link>
          <Link to="/about" className="hover:text-white">About</Link>
          <Link to="/contact" className="hover:text-white">Contact</Link>
          <Link to="/login" className="hover:text-white">Login</Link>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-200">Contact Information</h3>
        <div className="mt-4 grid gap-3 text-sm text-slate-300">
          <span className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 text-teal-300" /> support@medilegalsecure.gov</span>
          <span className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 text-teal-300" /> +91 1800 204 1122</span>
          <span className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 text-teal-300" /> Digital Records Division, Health Justice Complex</span>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-200">Social Media</h3>
        <div className="mt-4 flex gap-3">
          {[Globe2, Radio, Share2].map((Icon, index) => (
            <a
              key={index}
              href="/"
              className="grid h-10 w-10 place-items-center rounded-md border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10 hover:text-white"
              aria-label="Social media"
            >
              <Icon className="h-4 w-4" />
            </a>
          ))}
        </div>
      </div>
    </div>
    <div className="border-t border-white/10 px-4 py-5 text-center text-sm text-slate-400">
      Copyright 2026 MediLegal Secure. All rights reserved.
    </div>
  </footer>
);

export default PublicFooter;
