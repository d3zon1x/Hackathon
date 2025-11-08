function App() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 py-16 text-slate-100">
      <div className="max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.35em] text-sky-400">Hackathon Starter</p>
        <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">Build something amazing with React + Tailwind CSS</h1>
        <p className="mt-4 text-base text-slate-300">
          The tooling is ready. Start editing <code className="rounded bg-slate-900 px-2 py-1 font-mono text-sm">src/App.jsx</code> and save to see your changes.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <a
            className="inline-flex items-center justify-center rounded-full bg-sky-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-500/30 transition hover:bg-sky-400"
            href="https://tailwindcss.com/docs"
            target="_blank"
            rel="noreferrer"
          >
            Tailwind Docs
          </a>
          <a
            className="inline-flex items-center justify-center rounded-full border border-slate-500/60 px-5 py-2 text-sm font-semibold text-slate-100 transition hover:border-slate-400 hover:text-white"
            href="https://vitejs.dev/guide/"
            target="_blank"
            rel="noreferrer"
          >
            Vite Guide
          </a>
        </div>
      </div>
    </div>
  )
}

export default App
