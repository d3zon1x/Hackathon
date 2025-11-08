import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getToken } from '../api/auth';
import Logo from '../assets/Logo.svg';

const Home = () => {
  const navigate = useNavigate();
  const [authed, setAuthed] = useState(false);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const token = getToken && getToken();
    if (token) {
      setAuthed(true);
      try {
        const parts = token.split('.');
        if (parts.length === 3) {
          const base64 = parts[1].replace(/-/g,'+').replace(/_/g,'/');
          const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
          const json = atob(padded);
          const payload = JSON.parse(json);
          const name = payload?.name || payload?.username || payload?.sub || '';
          setUserName(name);
        }
      } catch {/* ignore */}
    }
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950">
      {/* Animated blobs */}
      <div className="absolute -top-40 -left-20 w-96 h-96 bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full mix-blend-screen filter blur-3xl opacity-50 animate-blob" />
      <div className="absolute top-1/2 -right-40 w-[28rem] h-[28rem] bg-gradient-to-tr from-cyan-500 via-teal-400 to-lime-300 rounded-full mix-blend-screen filter blur-3xl opacity-40 animate-blobSlow" />
      <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-gradient-to-tr from-fuchsia-500 via-rose-400 to-amber-300 rounded-full mix-blend-screen filter blur-3xl opacity-40 animate-blob" />

      {/* Header */}
      <header className="relative z-20 h-16 border-b border-indigo-500/20 bg-slate-950/50 backdrop-blur-xl px-6 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center" aria-label="Home">
          <img src={Logo} alt="CommerceHub logo" className="h-[50px] w-[50px]" />
        </Link>
        <nav className="flex items-center gap-3">
          {authed ? (
            <button
              onClick={() => navigate('/dashboard')}
              className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-5 py-2.5 font-semibold text-white shadow-md shadow-indigo-900/40 focus:outline-none focus:ring-2 focus:ring-pink-300/50 active:scale-[.98]"
            >
              <span className="relative z-10">Go to Dashboard{userName ? `, ${userName}` : ''}</span>
              <span className="absolute inset-0 bg-gradient-to-r from-pink-500 via-indigo-500 to-purple-500 opacity-0 group-hover:opacity-100 transition" />
            </button>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl border border-indigo-500/30 bg-white/5 text-indigo-200 hover:text-white hover:border-indigo-400 backdrop-blur-xl transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="relative overflow-hidden px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-md shadow-indigo-900/40 hover:shadow-indigo-900/60 transition"
              >
                <span className="relative z-10">Sign Up</span>
                <span className="absolute inset-0 bg-gradient-to-r from-pink-500 via-indigo-500 to-purple-500 opacity-0 hover:opacity-100 transition" />
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <main className="relative z-10 px-6 pt-14 pb-16">
        <section className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text mb-6">
            Unified Commerce Dashboard
          </h1>
          <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto mb-8">
            CommerceHub helps you monitor sales, manage products and understand customers in one beautiful, fast and secure interface.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {authed ? (
              <button
                onClick={() => navigate('/dashboard')}
                className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-8 py-3 font-semibold text-white shadow-lg shadow-indigo-900/40 focus:outline-none focus:ring-2 focus:ring-pink-300/50 active:scale-[.98]"
              >
                <span className="relative z-10">Go to Dashboard{userName ? `, ${userName}` : ''}</span>
                <span className="absolute inset-0 bg-gradient-to-r from-pink-500 via-indigo-500 to-purple-500 opacity-0 group-hover:opacity-100 transition" />
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-8 py-3 font-semibold text-white shadow-lg shadow-indigo-900/40 focus:outline-none focus:ring-2 focus:ring-pink-300/50 active:scale-[.98] text-center"
                >
                  <span className="relative z-10">Sign In</span>
                  <span className="absolute inset-0 bg-gradient-to-r from-pink-500 via-indigo-500 to-purple-500 opacity-0 group-hover:opacity-100 transition" />
                </Link>
                <Link
                  to="/register"
                  className="group relative overflow-hidden rounded-xl border border-indigo-500/30 bg-white/5 backdrop-blur-xl px-8 py-3 font-semibold text-indigo-200 hover:text-white hover:border-indigo-400 shadow-lg shadow-indigo-900/30 focus:outline-none focus:ring-2 focus:ring-indigo-300/40 active:scale-[.98] text-center"
                >
                  <span className="relative z-10">Create Account</span>
                </Link>
              </>
            )}
          </div>
        </section>

        {/* About / Features */}
        <section className="mt-16 max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 border border-white/20 bg-white/10 backdrop-blur-xl rounded-2xl p-6 shadow-2xl shadow-indigo-900/30">
            <h2 className="text-xl font-semibold text-slate-100 mb-3">About CommerceHub</h2>
            <p className="text-slate-300">
              We are a team focused on building delightful tools for e‑commerce. CommerceHub unifies your product management, order tracking,
              and analytics into a single, fast, and secure dashboard with a modern liquid glass design.
            </p>
            <p className="text-slate-300 mt-3">
              Our mission is to give teams clarity and speed — so you can spend less time switching tabs and more time growing your business.
            </p>
          </div>
          <div className="border border-white/20 bg-white/10 backdrop-blur-xl rounded-2xl p-6 shadow-2xl shadow-indigo-900/30">
            <h3 className="text-lg font-semibold text-slate-100 mb-3">Highlights</h3>
            <ul className="space-y-2 text-slate-300 list-disc list-inside">
              <li>Real‑time insights and metrics</li>
              <li>Powerful product and inventory tools</li>
              <li>Secure authentication and roles</li>
              <li>Modern, responsive UI</li>
            </ul>
          </div>
        </section>

        {!authed && (
          <p className="mt-12 text-center text-xs text-slate-400">
            By continuing you agree to our <span className="text-indigo-300">Terms</span> and <span className="text-indigo-300">Privacy Policy</span>.
          </p>
        )}
      </main>
    </div>
  );
};

export default Home;
