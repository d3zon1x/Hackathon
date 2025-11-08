import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useOrders } from '../hooks/api/useOrders';
import { useSalesAnalytics } from '../hooks/api/useAnalytics';
import { useWebSocket } from '../hooks/useWebSocket';
import { adaptBackendOrder } from '../adapters/orderAdapter';
import { features } from '../config/features';

const DEFAULT_STATS = {
    revenue: 45231,
    orders: 1254,
    products: 342,
    customers: 1842,
};

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';

const Dashboard = () => {
    const [stats, setStats] = useState(DEFAULT_STATS);
    const [recentOrders, setRecentOrders] = useState([]);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);

    const queryClient = useQueryClient();

    const shouldUseBackendOrders = features.useBackendOrders;
    const shouldUseBackendAnalytics = features.useBackendAnalytics;
    const shouldUseRealtimeOrders = features.useWebSocket && features.useRealtimeOrders && shouldUseBackendOrders;
    const shouldUseRealtimeAnalytics = features.useWebSocket && features.useRealtimeAnalytics && shouldUseBackendAnalytics;
    const enableRealtime = shouldUseRealtimeOrders || shouldUseRealtimeAnalytics;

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

    const handleRealtimeMessage = useCallback((message) => {
        if (!message) return;

        const eventType = message.event ?? message.type ?? message.topic;
        if (!eventType) {
            return;
        }

        if (shouldUseRealtimeOrders && (/orders?/iu.test(eventType) || eventType.startsWith('order'))) {
            queryClient.invalidateQueries({ queryKey: ['orders'], exact: false });

            const payload = message.data ?? message.payload ?? message.order ?? null;
            if (payload) {
                const normalized = adaptBackendOrder(payload);
                if (normalized?.id) {
                    setRecentOrders((prev) => {
                        const withoutDuplicate = prev.filter((order) => order.id !== normalized.id);
                        return [normalized, ...withoutDuplicate].slice(0, 5);
                    });
                }
            }
        }

        if (shouldUseRealtimeAnalytics && eventType.startsWith('analytics')) {
            queryClient.invalidateQueries({
                predicate: (query) => Array.isArray(query.queryKey) && query.queryKey[0] === 'analytics',
            });

            const metrics = message.metrics ?? message.data ?? null;
            const totalRevenue = metrics?.total_revenue ?? metrics?.totalRevenue;
            const orderCount = metrics?.order_count ?? metrics?.orderCount;
            if (totalRevenue != null || orderCount != null) {
                setStats((prev) => ({
                    ...prev,
                    revenue: totalRevenue ?? prev.revenue,
                    orders: orderCount ?? prev.orders,
                }));
            }
        }
    }, [queryClient, shouldUseRealtimeAnalytics, shouldUseRealtimeOrders]);

    const { isConnected: websocketConnected } = useWebSocket(enableRealtime ? WS_URL : null, handleRealtimeMessage);

    useEffect(() => {
        if (!enableRealtime) {
            setIsRealtimeConnected(false);
            return;
        }
        setIsRealtimeConnected(websocketConnected);
    }, [enableRealtime, websocketConnected]);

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
        setIsSyncing(ordersLoading || analyticsLoading);
    }, [ordersLoading, analyticsLoading]);

    useEffect(() => {
        if (!shouldUseBackendOrders) {
            setRecentOrders([]);
            return;
        }
        if (ordersData?.orders?.length) {
            setRecentOrders(ordersData.orders.slice(0, 5));
            setStats((prev) => ({
                ...prev,
                orders: ordersData.orders.length,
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

    const formatCurrency = (amount) => {
        const value = typeof amount === 'number' ? amount : Number.parseFloat(amount ?? 0);
        if (Number.isNaN(value)) {
            return '$0.00';
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
    };

    const formatDate = (value) => {
        if (!value) return '—';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return value;
        }
        return date.toISOString().slice(0, 10);
    };

    const formatStatus = (status) => {
        if (!status) return 'processing';
        return String(status).toLowerCase();
    };

    return (
        <div className="p-6 space-y-6">
            <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text">Dashboard</h1>
                <p className="text-sm text-slate-400 mt-1">Monitor your app performance and activity</p>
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

            {enableRealtime && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                    {isRealtimeConnected ? 'Live updates enabled — new activity will appear automatically.' : 'Connecting to live updates…'}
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
                                    <td className="px-4 py-3">2025-11-08</td>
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
