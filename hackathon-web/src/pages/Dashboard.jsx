import React from 'react';

const Dashboard = () => {
    return (
        <div className="p-6 space-y-6">
            <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text">Dashboard</h1>
                <p className="text-sm text-slate-400 mt-1">Monitor your app performance and activity</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <div className="text-sm text-slate-400">Total Revenue</div>
                    <div className="text-2xl font-bold text-slate-200 mt-2">$45,231</div>
                </div>
                <div
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <div className="text-sm text-slate-400">Orders</div>
                    <div className="text-2xl font-bold text-slate-200 mt-2">1,254</div>
                </div>
                <div
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <div className="text-sm text-slate-400">Products</div>
                    <div className="text-2xl font-bold text-slate-200 mt-2">342</div>
                </div>
                <div
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <div className="text-sm text-slate-400">Customers</div>
                    <div className="text-2xl font-bold text-slate-200 mt-2">1,842</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <h2 className="text-lg font-semibold text-slate-200 mb-4">Revenue Trend</h2>
                    <div className="h-48 flex items-center justify-center text-slate-400">[Chart placeholder]</div>
                </section>

                <section
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <h2 className="text-lg font-semibold text-slate-200 mb-4">Order Status</h2>
                    <div className="h-48 flex items-center justify-center text-slate-400">[Chart placeholder]</div>
                </section>
            </div>

            <section
                className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                <h2 className="text-lg font-semibold text-slate-200 mb-4">Recent Orders</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                        <tr className="text-sm text-slate-400 border-b border-indigo-500/20">
                            <th className="px-4 py-3">Order</th>
                            <th className="px-4 py-3">Customer</th>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Total</th>
                            <th className="px-4 py-3">Status</th>
                        </tr>
                        </thead>
                        <tbody>
                        <tr className="border-b border-indigo-500/20 text-slate-300">
                            <td className="px-4 py-3 font-mono">ORD-1234</td>
                            <td className="px-4 py-3">John Doe</td>
                            <td className="px-4 py-3">2025-11-08</td>
                            <td className="px-4 py-3 font-medium">$125.50</td>
                            <td className="px-4 py-3">
                  <span className="px-2 py-1 rounded-md text-xs font-medium bg-indigo-500/20 text-indigo-300">
                    processing
                  </span>
                            </td>
                        </tr>
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};

export default Dashboard;
