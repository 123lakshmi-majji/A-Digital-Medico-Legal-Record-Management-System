import React from 'react';
import { Link } from 'react-router-dom';

const roles = [
  { key: 'admin', label: 'Administrator' },
  { key: 'doctor', label: 'Doctor' },
  { key: 'patient', label: 'Patient' },
  { key: 'legal', label: 'Legal Authority' },
  { key: 'lab_specialist', label: 'Lab Specialist' },
  { key: 'forensic', label: 'Forensic Specialist' },   // ADDED
  { key: 'court', label: 'Court / Judiciary' }          // ADDED
];

export default function RoleSelection() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="w-full max-w-3xl p-6">
        <h1 className="mb-6 text-2xl font-bold text-slate-900">Select your role</h1>
        <div className="grid gap-4 sm:grid-cols-2">
          {roles.map((r) => (
            <div key={r.key} className="flex items-center justify-between rounded-xl border p-4 shadow-sm">
              <div>
                <div className="text-lg font-semibold text-slate-800">{r.label}</div>
                <div className="text-sm text-slate-500">Use this portal for {r.label.toLowerCase()}</div>
              </div>
              <div className="flex flex-col gap-2">
                <Link to={`/login/${r.key}`} className="rounded-md bg-emerald-600 px-3 py-2 text-white text-sm font-semibold">Login</Link>
                <Link to={`/register/${r.key}`} className="rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold">Register</Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
