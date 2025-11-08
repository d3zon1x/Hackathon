import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useProducts } from '../hooks/api/useProducts';
import { useWebSocket } from '../hooks/useWebSocket';
import { adaptBackendProduct } from '../adapters/productAdapter';
import { features } from '../config/features';

const formatCurrency = (amount) => {
  const value = typeof amount === 'number' ? amount : Number.parseFloat(amount ?? 0);
  if (Number.isNaN(value)) {
    return '$0.00';
  }
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
};

const Products = () => {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);

  const shouldUseBackendProducts = features.useBackendProducts;
  const shouldUseRealtimeProducts = features.useWebSocket && features.useRealtimeProducts && shouldUseBackendProducts;

  const queryClient = useQueryClient();
  const realtimeUrl = shouldUseRealtimeProducts
    ? import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws'
    : null;

  const {
    data: backendProducts,
    isLoading,
    isError,
    error,
  } = useProducts({}, { enabled: shouldUseBackendProducts });

  const handleRealtimeMessage = useCallback((message) => {
    if (!shouldUseRealtimeProducts || !message) {
      return;
    }

    const eventType = message.event ?? message.type ?? message.topic;
    if (!eventType) {
      return;
    }

    const isInventoryEvent = /inventory|stock/iu.test(eventType);
    const isProductEvent = eventType.startsWith('product') || isInventoryEvent;
    if (!isProductEvent) {
      return;
    }

    queryClient.invalidateQueries({ queryKey: ['products'], exact: false });

    const payload = message.data ?? message.payload ?? message.product ?? message.resource ?? null;
    if (!payload) {
      return;
    }

    const normalized = adaptBackendProduct(payload);
    if (!normalized) {
      return;
    }

    setProducts((prev) => {
      const list = Array.isArray(prev) ? [...prev] : [];
      const matchIndex = list.findIndex((item) => item?.id === normalized.id || item?.sku === normalized.sku);
      if (matchIndex !== -1) {
        list[matchIndex] = { ...list[matchIndex], ...normalized };
        return list;
      }
      list.unshift(normalized);
      return list;
    });
  }, [queryClient, shouldUseRealtimeProducts]);

  const { isConnected: websocketConnected } = useWebSocket(realtimeUrl, handleRealtimeMessage);

  useEffect(() => {
    if (!shouldUseRealtimeProducts) {
      setIsRealtimeConnected(false);
      return;
    }
    setIsRealtimeConnected(websocketConnected);
  }, [shouldUseRealtimeProducts, websocketConnected]);

  useEffect(() => {
    if (!shouldUseBackendProducts) {
      setProducts([]);
      return;
    }
    if (backendProducts?.products?.length) {
      setProducts(backendProducts.products);
    }
  }, [backendProducts, shouldUseBackendProducts]);

  const filteredProducts = useMemo(() => {
    if (!products.length) return [];
    const term = searchTerm.trim().toLowerCase();
    if (!term) return products;
    return products.filter((product) => {
      const name = product.name?.toLowerCase() ?? '';
      const sku = product.sku?.toLowerCase() ?? '';
      const category = product.category?.toLowerCase() ?? '';
      return name.includes(term) || sku.includes(term) || category.includes(term);
    });
  }, [products, searchTerm]);

  const errorMessage = isError
    ? error?.message || error?.response?.data?.detail || 'Failed to load products from the backend'
    : null;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text">Products</h1>
        <p className="text-sm text-slate-400 mt-1">Manage your product catalog</p>
      </div>

      {isLoading && (
        <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-sm text-slate-300">
          Loading latest products...
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {errorMessage}
        </div>
      )}

      {shouldUseRealtimeProducts && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-100">
          {isRealtimeConnected ? 'Inventory changes will sync automatically.' : 'Connecting to live inventory updates…'}
        </div>
      )}

      <div className="border border-indigo-500/20 bg-indigo-500/10 backdrop-blur-xl p-6 rounded-xl shadow-lg shadow-indigo-900/10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1">
            <input
              type="search"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="w-full px-4 py-2 rounded-xl bg-white/5 border border-indigo-500/20 text-slate-200 placeholder-slate-400 focus:outline-none focus:border-indigo-500/40 focus:ring-2 focus:ring-indigo-500/10 transition"
            />
          </div>
          <button className="relative group overflow-hidden px-6 py-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-semibold shadow-lg shadow-indigo-900/40 transition hover:shadow-indigo-900/50 active:opacity-90">
            <span className="relative z-10">Add product</span>
            <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-indigo-500 to-purple-500 opacity-0 group-hover:opacity-100 transition" />
          </button>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-indigo-500/20">
                <th className="px-4 py-3 text-sm font-medium text-slate-400">SKU</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Name</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Category</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Stock</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Price</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id ?? product.sku} className="border-b border-indigo-500/20">
                  <td className="px-4 py-3 font-mono text-indigo-300">{product.sku || '—'}</td>
                  <td className="px-4 py-3 text-slate-200">{product.name}</td>
                  <td className="px-4 py-3 text-slate-400">{product.category}</td>
                  <td className="px-4 py-3 text-slate-200">{product.stock}</td>
                  <td className="px-4 py-3 font-medium text-slate-200">{formatCurrency(product.price)}</td>
                </tr>
              ))}
              {!filteredProducts.length && (
                <tr className="border-b border-indigo-500/20">
                  <td className="px-4 py-3 font-mono text-indigo-300">WH-001</td>
                  <td className="px-4 py-3 text-slate-200">Wireless Headphones</td>
                  <td className="px-4 py-3 text-slate-400">Electronics</td>
                  <td className="px-4 py-3 text-slate-200">45</td>
                  <td className="px-4 py-3 font-medium text-slate-200">$59.99</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Products;
