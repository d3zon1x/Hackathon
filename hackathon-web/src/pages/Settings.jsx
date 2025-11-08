import React from 'react';
import { useNavigate } from 'react-router-dom';
import { clearToken, logoutServer, getToken } from '../api/auth';

const Settings = () => {
  const navigate = useNavigate();
  const isAuthed = !!(getToken && getToken());

  const handleLogout = async () => {
    try { await logoutServer(); } catch { /* ignore */ }
    clearToken();
    navigate('/login', { replace: true });
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">Update your preferences</p>
      </div>

      <section className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
        <h2 className="text-lg font-semibold text-slate-200 mb-4">General</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Language</label>
            <select className="w-full px-4 py-2 rounded-xl bg-white/5 border border-indigo-500/20 text-slate-200 focus:outline-none focus:border-indigo-500/40 focus:ring-2 focus:ring-indigo-500/10 transition">
              <option>Русский</option>
              <option>English</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Theme</label>
            <select className="w-full px-4 py-2 rounded-xl bg-white/5 border border-indigo-500/20 text-slate-200 focus:outline-none focus:border-indigo-500/40 focus:ring-2 focus:ring-indigo-500/10 transition">
              <option>Light</option>
              <option>Dark</option>
              <option>System</option>
            </select>
          </div>
        </div>
      </section>

      <section className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
        <h2 className="text-lg font-semibold text-slate-200 mb-4">Notifications</h2>
        <div className="space-y-3">
          <label className="flex items-center gap-3 cursor-pointer group">
            <div className="relative flex items-center">
              <input type="checkbox" className="peer sr-only" />
              <div className="w-11 h-6 bg-white/5 border-2 border-indigo-500/20 peer-focus:border-indigo-500/40 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-slate-300 after:border after:border-slate-300 after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-indigo-500 peer-checked:to-purple-500" />
            </div>
            <span className="text-sm text-slate-300 group-hover:text-slate-200 transition-colors">Email notifications</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer group">
            <div className="relative flex items-center">
              <input type="checkbox" className="peer sr-only" />
              <div className="w-11 h-6 bg-white/5 border-2 border-indigo-500/20 peer-focus:border-indigo-500/40 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-slate-300 after:border after:border-slate-300 after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-indigo-500 peer-checked:to-purple-500" />
            </div>
            <span className="text-sm text-slate-300 group-hover:text-slate-200 transition-colors">Push notifications</span>
          </label>
        </div>
      </section>

      <div className="flex justify-between gap-4">
        <button className="relative group overflow-hidden px-6 py-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-semibold shadow-lg shadow-indigo-900/40 transition hover:shadow-indigo-900/50 active:opacity-90">
          <span className="relative z-10">Save changes</span>
          <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-indigo-500 to-purple-500 opacity-0 group-hover:opacity-100 transition" />
        </button>
        {isAuthed && (
          <button
            onClick={handleLogout}
            className="relative group overflow-hidden px-6 py-2 rounded-xl bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-500 text-white font-semibold shadow-lg shadow-rose-900/40 transition hover:shadow-rose-900/50 active:opacity-90"
          >
            <span className="relative z-10">Logout</span>
            <div className="absolute inset-0 bg-gradient-to-r from-fuchsia-500 via-rose-500 to-pink-600 opacity-0 group-hover:opacity-100 transition" />
          </button>
        )}
      </div>
    </div>
  );
};

export default Settings;
