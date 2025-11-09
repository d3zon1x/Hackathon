import { useState, useMemo } from 'react';
import { RefreshCw, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useOrders } from '../hooks/api/useOrders';
import { QUERY_KEYS } from '../constants';

const ITEMS_PER_PAGE = 10;

const Orders = () => {
  const queryClient = useQueryClient();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch orders from API
  const { data, isLoading, isError, refetch, isFetching } = useOrders({
    page: currentPage,
    limit: ITEMS_PER_PAGE,
    search: searchTerm,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  }, {
    refetchOnWindowFocus: false,
    staleTime: 0,
  });

  const orders = data?.orders || [];
  const totalOrders = data?.total || 0;

  // Helper function to check if order is within date range
  const isWithinDateRange = (orderDate, range) => {
    if (!orderDate) return false;

    const now = new Date();
    const orderDateObj = new Date(orderDate);

    switch (range) {
      case 'today': {
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        return orderDateObj >= today;
      }
      case 'week': {
        const weekAgo = new Date(now);
        weekAgo.setDate(now.getDate() - 7);
        return orderDateObj >= weekAgo;
      }
      case 'month': {
        const monthAgo = new Date(now);
        monthAgo.setMonth(now.getMonth() - 1);
        return orderDateObj >= monthAgo;
      }
      default:
        return true;
    }
  };

  // Filter orders locally for search, status, and date
  const filteredOrders = useMemo(() => {
    let filtered = [...orders];

    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(order =>
        order.orderNumber?.toLowerCase().includes(searchLower) ||
        order.customerName?.toLowerCase().includes(searchLower) ||
        order.id?.toString().toLowerCase().includes(searchLower)
      );
    }

    // Status filter - улучшенная логика
    if (statusFilter !== 'all') {
      filtered = filtered.filter(order => {
        const fulfillment = (order.fulfillmentStatus || '').toLowerCase();
        const financial = (order.financialStatus || '').toLowerCase();
        const filterLower = statusFilter.toLowerCase();

        return fulfillment.includes(filterLower) || financial.includes(filterLower);
      });
    }

    // Date filter
    if (dateFilter !== 'all') {
      filtered = filtered.filter(order => isWithinDateRange(order.createdAt, dateFilter));
    }

    return filtered;
  }, [orders, searchTerm, statusFilter, dateFilter]);

  // Pagination
  const totalPages = Math.ceil(totalOrders / ITEMS_PER_PAGE);
  const hasNextPage = currentPage < totalPages;
  const hasPrevPage = currentPage > 1;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      // Invalidate the cache and refetch
      await queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.ORDERS] });
      await refetch();
    } finally {
      // Ensure button shows animation for at least 500ms
      setTimeout(() => {
        setIsRefreshing(false);
      }, 500);
    }
  };

  const handleSearch = (value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleStatusChange = (value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handleDateChange = (value) => {
    setDateFilter(value);
    setCurrentPage(1);
  };

  const handleNextPage = () => {
    if (hasNextPage) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const handlePrevPage = () => {
    if (hasPrevPage) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('ru-RU', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const getStatusColor = (status) => {
    const statusLower = (status || '').toLowerCase();
    if (statusLower.includes('fulfilled') || statusLower.includes('paid') || statusLower.includes('completed')) {
      return 'bg-green-500/10 text-green-200 border border-green-500/20';
    }
    if (statusLower.includes('pending') || statusLower.includes('unfulfilled')) {
      return 'bg-yellow-500/10 text-yellow-200 border border-yellow-500/20';
    }
    if (statusLower.includes('cancelled') || statusLower.includes('refunded')) {
      return 'bg-rose-500/10 text-rose-200 border border-rose-500/20';
    }
    return 'bg-slate-500/10 text-slate-200 border border-slate-500/20';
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
          disabled={isLoading || isFetching || isRefreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-medium hover:shadow-lg hover:shadow-indigo-900/40 disabled:opacity-50 transition-all active:scale-95"
        >
          <RefreshCw className={`h-4 w-4 transition-transform ${isLoading || isFetching || isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Filters and Search */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by order number, customer name, or ID..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900/50 border border-indigo-500/20 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="px-4 py-2 rounded-xl bg-slate-900/50 border border-indigo-500/20 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>

        <select
          value={dateFilter}
          onChange={(e) => handleDateChange(e.target.value)}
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
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-r-transparent"></div>
              <p className="text-slate-400 mt-4">Loading orders...</p>
            </div>
          </div>
        ) : isError ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-rose-400 text-lg">Failed to load orders</p>
              <p className="text-slate-500 text-sm mt-1">Please try refreshing the page</p>
              <button
                onClick={handleRefresh}
                className="mt-4 px-4 py-2 rounded-lg bg-indigo-500 text-white hover:bg-indigo-600 transition"
              >
                Retry
              </button>
            </div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-slate-400 text-lg">No orders found</p>
              <p className="text-slate-500 text-sm mt-1">
                {searchTerm || statusFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Orders will appear here once you have data'}
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-slate-300">
              <thead className="border-b border-indigo-500/20 bg-slate-900/50">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Order Number</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Customer</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Created At</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Amount</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Fulfillment</th>
                  <th className="px-6 py-3 text-left font-semibold text-slate-200">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-500/10">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-900/50 transition">
                    <td className="px-6 py-4 font-medium text-indigo-300">{order.orderNumber}</td>
                    <td className="px-6 py-4">{order.customerName}</td>
                    <td className="px-6 py-4 text-slate-400">{formatDate(order.createdAt)}</td>
                    <td className="px-6 py-4 font-medium">
                      {order.total.toFixed(2)} {order.currency}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.fulfillmentStatus)}`}>
                        {order.fulfillmentStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.financialStatus)}`}>
                        {order.financialStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {!isLoading && filteredOrders.length > 0 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-400">
            Showing <span className="font-medium text-slate-300">{filteredOrders.length}</span> of{' '}
            <span className="font-medium text-slate-300">{totalOrders}</span> orders
            {totalPages > 1 && (
              <span className="ml-2">
                (Page {currentPage} of {totalPages})
              </span>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex gap-2">
              <button
                onClick={handlePrevPage}
                disabled={!hasPrevPage}
                className="flex items-center gap-1 px-4 py-2 rounded-lg bg-slate-900/50 border border-indigo-500/20 text-slate-200 hover:bg-slate-800/50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-3 py-2 rounded-lg transition ${
                        currentPage === pageNum
                          ? 'bg-indigo-500 text-white'
                          : 'bg-slate-900/50 border border-indigo-500/20 text-slate-200 hover:bg-slate-800/50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={handleNextPage}
                disabled={!hasNextPage}
                className="flex items-center gap-1 px-4 py-2 rounded-lg bg-slate-900/50 border border-indigo-500/20 text-slate-200 hover:bg-slate-800/50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Orders;
