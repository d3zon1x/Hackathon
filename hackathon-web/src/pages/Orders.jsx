import React, { useState, useEffect } from 'react';
import { RefreshCw, Search } from 'lucide-react';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: 'all',
    dateRange: 'all'
  });

  // TODO: Implement logic to fetch orders from API
  const fetchOrders = async () => {
    setLoading(true);
    try {
      // TODO: Replace with actual API call
      // const response = await api.get(API_ENDPOINTS.ORDERS);
      // setOrders(response.data);
      console.log('Fetching orders...');
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [filters]);

  const handleRefresh = () => {
    fetchOrders();
  };

  const handleSearch = (value) => {
    setSearchTerm(value);
    // TODO: Implement search logic
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text">Orders</h1>
          <p className="text-slate-400 mt-1">Manage and analyze your orders</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-medium hover:shadow-lg hover:shadow-indigo-900/40 disabled:opacity-50 transition"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filters and Search */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900/50 border border-indigo-500/20 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="px-4 py-2 rounded-xl bg-slate-900/50 border border-indigo-500/20 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={filters.dateRange}
          onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}
          className="px-4 py-2 rounded-xl bg-slate-900/50 border border-indigo-500/20 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="border border-indigo-500/20 rounded-xl bg-slate-900/30 backdrop-blur-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-r-transparent"></div>
              <p className="text-slate-400 mt-4">Loading orders...</p>
            </div>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-slate-400 text-lg">No orders found</p>
              <p className="text-slate-500 text-sm mt-1">Orders will appear here once you have data</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-slate-300">
              <thead className="border-b border-indigo-500/20 bg-slate-900/50">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Order ID</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Customer</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Date</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Amount</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Status</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Items</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-500/10">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-900/50 transition">
                    <td className="px-6 py-4 font-medium">{order.id}</td>
                    <td className="px-6 py-4">{order.customer}</td>
                    <td className="px-6 py-4">{order.date}</td>
                    <td className="px-6 py-4 font-medium">${order.amount}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        order.status === 'completed' ? 'bg-green-500/10 text-green-200 border border-green-500/20' :
                        order.status === 'pending' ? 'bg-yellow-500/10 text-yellow-200 border border-yellow-500/20' :
                        'bg-rose-500/10 text-rose-200 border border-rose-500/20'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">{order.items}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination - TODO: Implement if needed */}
      {orders.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-400">Showing {orders.length} orders</p>
          <div className="flex gap-2">
            {/* TODO: Add pagination buttons */}
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
