import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  FileOutput, 
  Settings,
  Moon,
  Bell,
  User
} from 'lucide-react';

const menuItems = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Products",
    url: "/products",
    icon: Package,
  },
  {
    title: "Export",
    url: "/export",
    icon: FileOutput,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
  },
];

const DashboardLayout = () => {
  return (
    <div className="relative min-h-screen bg-slate-950">
      {/* Animated background blobs */}
      <div className="fixed -top-40 -left-20 w-96 h-96 bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-full mix-blend-screen filter blur-3xl opacity-50 animate-blob" />
      <div className="fixed top-1/2 -right-40 w-[28rem] h-[28rem] bg-gradient-to-tr from-cyan-500 via-teal-400 to-lime-300 rounded-full mix-blend-screen filter blur-3xl opacity-40 animate-blobSlow" />
      <div className="fixed bottom-0 left-1/3 w-80 h-80 bg-gradient-to-tr from-fuchsia-500 via-rose-400 to-amber-300 rounded-full mix-blend-screen filter blur-3xl opacity-40 animate-blob" />

      {/* Layout */}
      <div className="relative z-10 flex min-h-screen">
        {/* Sidebar */}
        <aside className="fixed top-0 left-0 h-full w-64 border-r border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl">
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="p-6 border-b border-indigo-500/20">
              <h1 className="text-[22px] font-extrabold tracking-tight bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text">CommerceHub</h1>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4">
              <ul className="space-y-2">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.title}>
                      <NavLink
                        to={item.url}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2 rounded-xl transition-colors
                          ${isActive 
                            ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-indigo-900/40' 
                            : 'text-slate-200 hover:bg-indigo-500/10'
                          }`
                        }
                        data-testid={`link-${item.title.toLowerCase()}`}
                      >
                        <Icon className="h-5 w-5" />
                        <span className="font-medium">{item.title}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-indigo-500/20">
              <div className="flex items-center gap-2 p-2 rounded-xl hover:bg-indigo-500/10 cursor-pointer transition">
                <div className="h-8 w-8 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-900/40">
                  <User className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-200">John Doe</p>
                  <p className="text-xs text-slate-400">john@example.com</p>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 ml-64">
          {/* Header */}
          <header className="sticky top-0 z-20 h-16 border-b border-indigo-500/20 bg-slate-950/50 backdrop-blur-xl px-6 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-200">Welcome back, John</h2>
            <div className="flex items-center gap-2">
              <button className="p-2 text-slate-200 hover:bg-indigo-500/10 rounded-xl transition">
                <Bell className="h-5 w-5" />
              </button>
              <button className="p-2 text-slate-200 hover:bg-indigo-500/10 rounded-xl transition">
                <Moon className="h-5 w-5" />
              </button>
            </div>
          </header>

          {/* Page content */}
          <div className="p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
