import React from 'react';

const Export = () => {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text">Export</h1>
        <p className="text-sm text-slate-400 mt-1">Export your data in multiple formats</p>
      </div>

      <section className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
        <h2 className="text-lg font-semibold text-slate-200 mb-4">Export Data</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Select format</label>
            <select className="w-full px-4 py-2 rounded-xl bg-white/5 border border-indigo-500/20 text-slate-200 focus:outline-none focus:border-indigo-500/40 focus:ring-2 focus:ring-indigo-500/10 transition">
              <option value="csv">CSV</option>
              <option value="excel">Excel</option>
              <option value="json">JSON</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Date range</label>
            <div className="flex gap-3">
              <input 
                type="date" 
                className="flex-1 px-4 py-2 rounded-xl bg-white/5 border border-indigo-500/20 text-slate-200 focus:outline-none focus:border-indigo-500/40 focus:ring-2 focus:ring-indigo-500/10 transition"
              />
              <input 
                type="date" 
                className="flex-1 px-4 py-2 rounded-xl bg-white/5 border border-indigo-500/20 text-slate-200 focus:outline-none focus:border-indigo-500/40 focus:ring-2 focus:ring-indigo-500/10 transition"
              />
            </div>
          </div>
          <button className="relative group overflow-hidden px-6 py-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-semibold shadow-lg shadow-indigo-900/40 transition hover:shadow-indigo-900/50 active:opacity-90">
            <span className="relative z-10">Export</span>
            <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-indigo-500 to-purple-500 opacity-0 group-hover:opacity-100 transition" />
          </button>
        </div>
      </section>
    </div>
  );
};

export default Export;
