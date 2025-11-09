import React, { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import RefreshButton from '../components/RefreshButton';
import { useProducts } from '../hooks/api/useProducts';
import { features } from '../config/features';
import { useLoading } from '../context/LoadingContext';
import { QUERY_KEYS } from '../constants';
import productService from '../api/services/productService';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const Products = () => {
  const queryClient = useQueryClient();
  const { setIsGlobalLoading, setLoadingMessage } = useLoading();
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const shouldUseBackendProducts = features.useBackendProducts;

  const {
    data: backendProducts,
    isLoading,
    isError,
    error,
  } = useProducts({}, { enabled: shouldUseBackendProducts });

  useEffect(() => {
    if (!shouldUseBackendProducts) {
      setProducts([]);
      return;
    }
    if (backendProducts) {
      setProducts(backendProducts.products ?? []);
    }
  }, [backendProducts, shouldUseBackendProducts]);

  useEffect(() => {
    if (isLoading) {
      setLoadingMessage(isRefreshing ? 'Refreshing product catalog...' : 'Loading product catalog...');
    }
    setIsGlobalLoading(isLoading);
  }, [isLoading, isRefreshing, setIsGlobalLoading, setLoadingMessage]);

  useEffect(() => () => setIsGlobalLoading(false), [setIsGlobalLoading]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setLoadingMessage('Syncing Shopify product catalog...');
    setIsGlobalLoading(true);
    try {
      try {
        await productService.syncProducts();
      } catch (syncError) {
        // eslint-disable-next-line no-console
        console.error('Failed to sync products', syncError);
      }
      await queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PRODUCTS] });
    } catch (syncError) {
      // eslint-disable-next-line no-console
      console.error('Failed to sync products', syncError);
    } finally {
      setTimeout(() => {
        setIsRefreshing(false);
        setIsGlobalLoading(false);
      }, 500);
    }
  };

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

  const canRefresh = shouldUseBackendProducts;
  const refreshMessage = canRefresh
    ? 'Data syncs on refresh (Real-time updates coming soon)'
    : 'Manual refresh unavailable (backend disabled)';

  const lastSyncedAt = backendProducts?.syncedAt ?? null;
  const productCount = backendProducts?.total ?? products.length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text">Products</h1>
          <p className="text-sm text-slate-400 mt-1">Manage your product catalog</p>
        </div>
        <div className="flex items-end gap-4">
          <RefreshButton
            onRefresh={handleRefresh}
            isRefreshing={isRefreshing || isLoading}
            disabled={!canRefresh}
          />
          <div className="flex flex-col text-xs text-slate-400 italic gap-1">
            <span>{refreshMessage}</span>
            {lastSyncedAt && (
              <span className="text-slate-500 not-italic">Last sync: {formatDateTime(lastSyncedAt)}</span>
            )}
            <span className="text-slate-500 not-italic">Products tracked: {productCount}</span>
          </div>
        </div>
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
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-indigo-500/20">
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Product ID</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Name</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Category</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Stock</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Price</th>
                <th className="px-4 py-3 text-sm font-medium text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id ?? product.sku} className="border-b border-indigo-500/20">
                  <td className="px-4 py-3 font-mono text-indigo-300">{product.id || '—'}</td>
                  <td className="px-4 py-3 text-slate-200">{product.name}</td>
                  <td className="px-4 py-3 text-slate-400">{product.category}</td>
                  <td className="px-4 py-3 text-slate-200">{product.stock}</td>
                  <td className="px-4 py-3 font-medium text-slate-200">{formatCurrency(product.price)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => window.open(`https://admin.shopify.com/store/${product.shop || 'your-store'}/products/${product.id}`, '_blank')}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 hover:border-indigo-500/50 transition-colors"
                      title={`Open product ${product.id}`}
                    >
                      Open
                    </button>
                  </td>
                </tr>
              ))}
              {!filteredProducts.length && !isLoading && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    No products found. Trigger a sync to pull your Shopify catalog.
                  </td>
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
