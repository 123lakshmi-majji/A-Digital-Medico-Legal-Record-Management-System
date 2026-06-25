import React from 'react';
import { Link } from 'react-router-dom';

export default function LabSidebar() {
  return (
    <aside className="w-56 border-r p-4">
      <h3 className="mb-3 text-lg font-bold">Lab Specialist</h3>
      <nav className="flex flex-col gap-2 text-sm">
        <Link to="/lab" className="text-slate-700">Dashboard</Link>
        <Link to="/lab/test-requests" className="text-slate-700">Test Requests</Link>
        <Link to="/lab/results" className="text-slate-700">Lab Results</Link>
        <Link to="/lab/generate-reports" className="text-slate-700">Generate Reports</Link>
        <Link to="/lab/upload-reports" className="text-slate-700">Upload Reports</Link>
        <Link to="/lab/settings" className="text-slate-700">Settings</Link>
      </nav>
    </aside>
  );
}
