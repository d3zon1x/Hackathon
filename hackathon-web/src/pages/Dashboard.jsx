import React, { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import RefreshButton from '../components/RefreshButton';
import RevenueTrendChart from '../components/charts/RevenueTrendChart';
import OrderStatusChart from '../components/charts/OrderStatusChart';
import { useOrders } from '../hooks/api/useOrders';
import { useSalesAnalytics } from '../hooks/api/useAnalytics';
import { features } from '../config/features';
import { useLoading } from '../context/LoadingContext';
import { QUERY_KEYS } from '../constants';
import orderService from '../api/services/orderService';
import { formatCurrency, formatDate, formatDateTime, formatStatus } from '../utils/formatters';

const DEFAULT_STATS = {
    revenue: 45231,
    orders: 1254,
    products: 342,
    customers: 1842,
};

const Dashboard = () => {
    const queryClient = useQueryClient();
    const { setIsGlobalLoading, setLoadingMessage } = useLoading();
    const [stats, setStats] = useState(DEFAULT_STATS);
    const [recentOrders, setRecentOrders] = useState([]);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const shouldUseBackendOrders = features.useBackendOrders;
    const shouldUseBackendAnalytics = features.useBackendAnalytics;

    const {
        data: ordersData,
        isLoading: ordersLoading,
        isError: ordersError,
        error: ordersErrorDetail,
    } = useOrders(shouldUseBackendOrders ? { limit: 10 } : {}, { enabled: shouldUseBackendOrders });

    const {
        data: salesAnalytics,
        isLoading: analyticsLoading,
        isError: analyticsError,
        error: analyticsErrorDetail,
    } = useSalesAnalytics(30, { enabled: shouldUseBackendAnalytics });

    const ordersErrorMessage = useMemo(() => {
        if (!ordersError) return null;
        return (
            ordersErrorDetail?.message ||
            ordersErrorDetail?.response?.data?.detail ||
            'Failed to load orders from the backend'
        );
    }, [ordersError, ordersErrorDetail]);

    const analyticsErrorMessage = useMemo(() => {
        if (!analyticsError) return null;
        return (
            analyticsErrorDetail?.message ||
            analyticsErrorDetail?.response?.data?.detail ||
            'Failed to load analytics from the backend'
        );
    }, [analyticsError, analyticsErrorDetail]);

    useEffect(() => {
        const loading = ordersLoading || analyticsLoading;
        setIsSyncing(loading);
        setIsGlobalLoading(loading);
        if (loading) {
            setLoadingMessage(isRefreshing ? 'Refreshing dashboard data...' : 'Loading dashboard data...');
        }
    }, [ordersLoading, analyticsLoading, isRefreshing, setIsGlobalLoading, setLoadingMessage]);

    useEffect(() => () => setIsGlobalLoading(false), [setIsGlobalLoading]);

    useEffect(() => {
        if (!shouldUseBackendOrders) {
            setRecentOrders([]);
            return;
        }
        if (ordersData?.orders?.length) {
            setRecentOrders(ordersData.orders.slice(0, 5));
            setStats((prev) => ({
                ...prev,
                orders: ordersData.total ?? ordersData.orders.length,
            }));
        }
    }, [ordersData, shouldUseBackendOrders]);

    useEffect(() => {
        if (!shouldUseBackendAnalytics) {
            setStats((prev) => ({
                ...prev,
                revenue: DEFAULT_STATS.revenue,
                orders: DEFAULT_STATS.orders,
            }));
            return;
        }
        if (salesAnalytics) {
            setStats((prev) => ({
                ...prev,
                revenue: salesAnalytics.totalRevenue || prev.revenue,
                orders: salesAnalytics.orderCount ?? prev.orders,
            }));
        }
    }, [salesAnalytics, shouldUseBackendAnalytics]);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        setLoadingMessage('Refreshing dashboard data...');
        setIsGlobalLoading(true);
        try {
            try {
                await orderService.syncOrders();
            } catch (syncError) {
                // eslint-disable-next-line no-console
                console.error('Failed to sync orders', syncError);
            }
                await Promise.all([
                    queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.ORDERS] }),
                    queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.ANALYTICS] }),
                ]);
        } finally {
            setTimeout(() => {
                setIsRefreshing(false);
                setIsGlobalLoading(false);
            }, 500);
        }
    };

    const canRefresh = shouldUseBackendOrders || shouldUseBackendAnalytics;
    const fallbackOrderDate = formatDate(new Date().toISOString());
    const refreshMessage = canRefresh
        ? 'Data syncs on refresh (Real-time updates coming soon)'
        : 'Manual refresh unavailable (backend disabled)';
    const lastOrdersSyncedAt = ordersData?.syncedAt ?? null;

    return (
        <div className="p-6 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text">Dashboard</h1>
                    <p className="text-sm text-slate-400 mt-1">Monitor your app performance and activity</p>
                </div>
                <div className="flex items-end gap-4">
                    <RefreshButton
                        onRefresh={handleRefresh}
                        isRefreshing={isRefreshing || isSyncing}
                        disabled={!canRefresh}
                    />
                    <div className="flex flex-col text-xs text-slate-400 italic gap-1">
                        <span>{refreshMessage}</span>
                        {lastOrdersSyncedAt && (
                            <span className="text-slate-500 not-italic">
                                Orders last sync: {formatDateTime(lastOrdersSyncedAt)}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {isSyncing && (
                <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-sm text-slate-300">
                    Syncing latest data from the backend...
                </div>
            )}

            {(ordersErrorMessage || analyticsErrorMessage) && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
                    {ordersErrorMessage && <div>{ordersErrorMessage}</div>}
                    {analyticsErrorMessage && <div>{analyticsErrorMessage}</div>}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <div className="text-sm text-slate-400">Total Revenue</div>
                    <div className="text-2xl font-bold text-slate-200 mt-2">{formatCurrency(stats.revenue)}</div>
                </div>
                <div
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <div className="text-sm text-slate-400">Orders</div>
                    <div className="text-2xl font-bold text-slate-200 mt-2">{stats.orders.toLocaleString()}</div>
                </div>
                <div
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <div className="text-sm text-slate-400">Products</div>
                    <div className="text-2xl font-bold text-slate-200 mt-2">{stats.products.toLocaleString()}</div>
                </div>
                <div
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <div className="text-sm text-slate-400">Customers</div>
                    <div className="text-2xl font-bold text-slate-200 mt-2">{stats.customers.toLocaleString()}</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <h2 className="text-lg font-semibold text-slate-200 mb-4">Revenue Trend</h2>
                    <RevenueTrendChart />
                </section>

                <section
                    className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
                    <h2 className="text-lg font-semibold text-slate-200 mb-4">Order Status</h2>
                    <OrderStatusChart />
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
                            {recentOrders.map((order) => (
                                <tr key={order.id ?? order.orderNumber}
                                        className="border-b border-indigo-500/20 text-slate-300">
                                    <td className="px-4 py-3 font-mono">{order.orderNumber}</td>
                                    <td className="px-4 py-3">{order.customerName}</td>
                                    <td className="px-4 py-3">{formatDate(order.createdAt)}</td>
                                    <td className="px-4 py-3 font-medium">{formatCurrency(order.total)}</td>
                                    <td className="px-4 py-3">
                                        <span className="px-2 py-1 rounded-md text-xs font-medium bg-indigo-500/20 text-indigo-300">
                                            {formatStatus(order.fulfillmentStatus ?? order.status ?? order.financialStatus)}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {!recentOrders.length && (
                                <tr className="border-b border-indigo-500/20 text-slate-300">
                                    <td className="px-4 py-3 font-mono">ORD-1234</td>
                                    <td className="px-4 py-3">John Doe</td>
                                    <td className="px-4 py-3">{fallbackOrderDate}</td>
                                    <td className="px-4 py-3 font-medium">$125.50</td>
                                    <td className="px-4 py-3">
                                        <span className="px-2 py-1 rounded-md text-xs font-medium bg-indigo-500/20 text-indigo-300">
                                            processing
                                        </span>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};

export default Dashboard;
