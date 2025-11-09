import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { AlertTriangle, Calendar, Package, RefreshCw, TrendingUp, ExternalLink } from 'lucide-react';
import {
  useActionRecommendation,
  useGenerateRecommendations,
  useRecommendations,
} from '../hooks/api/useRecommendations';
import { useLoading } from '../context/LoadingContext';
import { STATUS_COLORS } from '../constants';
import { openShopifyProduct } from '../utils/shopify';

const iconByType = {
  urgent_restock: <AlertTriangle className="h-5 w-5" />,
  trending: <TrendingUp className="h-5 w-5" />,
  slow_mover: <Package className="h-5 w-5" />,
  seasonal: <Calendar className="h-5 w-5" />,
};

const getIcon = (type) => iconByType[type] ?? <Package className="h-5 w-5" />;

const MLSuggestions = () => {
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [generationStatus, setGenerationStatus] = useState(null);
  const [statusPollingInterval, setStatusPollingInterval] = useState(null);
  const { setIsGlobalLoading, setLoadingMessage } = useLoading();

  const {
    data: recommendationsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useRecommendations({
    priority: selectedPriority === 'all' ? undefined : selectedPriority,
  });

  const generateMutation = useGenerateRecommendations();
  const actionMutation = useActionRecommendation();

  const isGenerating = generateMutation.status === 'pending' || generationStatus?.is_running;
  const isActing = actionMutation.status === 'pending';

  // Check generation status from API
  const checkStatus = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:8000/api/v1/recommendations/status');
      if (!response.ok) return;
      const status = await response.json();
      setGenerationStatus(status);

      // If generation completed, stop polling and refresh recommendations
      if (!status.is_running && statusPollingInterval) {
        clearInterval(statusPollingInterval);
        setStatusPollingInterval(null);
        if (status.last_run) {
          await refetch();
        }
      }
    } catch (err) {
      console.error('Failed to fetch generation status:', err);
    }
  }, [statusPollingInterval, refetch]);

  useEffect(() => {
    const loading = (isLoading || isGenerating || isActing) && !isError;
    setIsGlobalLoading(loading);
    if (loading) {
      if (isGenerating) {
        setLoadingMessage('AI is analyzing your inventory, forecasting demand, and detecting trends...');
      } else {
        setLoadingMessage('Preparing AI-powered recommendations...');
      }
    } else {
      setLoadingMessage('');
    }
  }, [isLoading, isGenerating, isActing, isError, setIsGlobalLoading, setLoadingMessage]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      setIsGlobalLoading(false);
      if (statusPollingInterval) {
        clearInterval(statusPollingInterval);
      }
    };
  }, [setIsGlobalLoading, statusPollingInterval]);

  // Check status on mount
  useEffect(() => {
    checkStatus();
  }, []);

  const recommendations = useMemo(() => {
    if (!recommendationsData) return [];
    if (Array.isArray(recommendationsData)) {
      return recommendationsData;
    }
    if (Array.isArray(recommendationsData?.recommendations)) {
      return recommendationsData.recommendations;
    }
    return [];
  }, [recommendationsData]);

  const recommendationsErrorMessage = useMemo(() => {
    if (!isError) return '';
    if (error?.response?.data?.detail) return error.response.data.detail;
    if (error?.message) return error.message;
    return 'Unable to load recommendations.';
  }, [isError, error]);

  const handleGenerateRecommendations = async () => {
    try {
      await generateMutation.mutateAsync();

      // Start polling for status every 2 seconds
      const interval = setInterval(checkStatus, 2000);
      setStatusPollingInterval(interval);

      // Also do an immediate status check
      await checkStatus();
    } catch (err) {
      console.error('Failed to generate recommendations:', err);
      // errors handled via toast layer elsewhere
    }
  };

  const handleAction = async (recommendationId, action) => {
    try {
      await actionMutation.mutateAsync({
        recommendationId,
        actionData: { action },
      });
      await refetch();
    } catch {
      // no-op; errors handled through hooks layer
    }
  };

  const priorities = ['all', 'critical', 'high', 'medium', 'low'];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-300 via-sky-200 to-pink-300 text-transparent bg-clip-text">
            ML Suggestions
          </h1>
          <p className="text-sm text-slate-400 mt-1">AI-powered inventory recommendations</p>
          {generationStatus && generationStatus.last_run && (
            <p className="text-xs text-slate-500 mt-1">
              Last generated: {new Date(generationStatus.last_run * 1000).toLocaleString()}
              {' '}({generationStatus.last_run_count} recommendations in {generationStatus.last_run_duration?.toFixed(2)}s)
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleGenerateRecommendations}
          disabled={isGenerating}
          className="group relative overflow-hidden px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white font-semibold shadow-lg shadow-indigo-900/40 flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`} />
          <span>{isGenerating ? 'Analyzing...' : 'Generate New'}</span>
          <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-indigo-500 to-purple-500 opacity-0 group-hover:opacity-100 transition" />
        </button>
      </div>

       <div className="flex flex-wrap gap-2">
         {priorities.map((priority) => (
           <button
             key={priority}
             type="button"
             onClick={() => setSelectedPriority(priority)}
             className={`px-4 py-2 rounded-xl font-medium transition ${
               selectedPriority === priority
                 ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white'
                 : 'bg-white/5 border border-indigo-500/20 text-slate-300 hover:bg-white/10'
             }`}
           >
             {priority.charAt(0).toUpperCase() + priority.slice(1)}
           </button>
         ))}
       </div>

       <div className="grid gap-4">
         {isError ? (
           <div className="text-center py-12 space-y-4 text-rose-300">
             <div>{recommendationsErrorMessage}</div>
             <button
               type="button"
               onClick={() => refetch()}
               className="text-indigo-300 hover:text-indigo-200 underline"
             >
               Try again
             </button>
           </div>
         ) : isLoading ? (
           <div className="text-center py-12 text-slate-400">Loading recommendations...</div>
         ) : recommendations.length > 0 ? (
           recommendations.map((rec) => {
             const priorityKey = rec.priority ? rec.priority.toUpperCase() : 'MEDIUM';
             const priorityBubbleColor =
               rec.priority === 'critical'
                 ? 'bg-rose-500/20'
                 : rec.priority === 'high'
                 ? 'bg-amber-500/20'
                 : rec.priority === 'medium'
                 ? 'bg-indigo-500/20'
                 : 'bg-slate-500/20';

             return (
               <div
                 key={rec.id}
                 className={`border rounded-xl p-6 backdrop-blur-xl ${STATUS_COLORS[priorityKey] || STATUS_COLORS.MEDIUM}`}
               >
                 <div className="flex items-start justify-between gap-4">
                   <div className="flex-1 space-y-4">
                     <div className="flex items-center gap-3">
                       {getIcon(rec.type)}
                       <h3 className="text-lg font-semibold">{rec.product_name ?? rec.productName ?? 'Product'}</h3>
                       <span className={`px-2 py-1 rounded-lg text-xs font-medium ${priorityBubbleColor}`}>
                         {(rec.priority || 'medium').toUpperCase()}
                       </span>
                     </div>
                     <p className="text-sm">{rec.message || rec.summary || 'No message provided.'}</p>
                     <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                       <div>
                         <div className="text-xs text-slate-400">Current Stock</div>
                         <div className="font-semibold">{rec.current_stock ?? rec.currentStock ?? 0} units</div>
                       </div>
                       {rec.suggested_quantity ?? rec.suggestedQuantity ? (
                         <div>
                           <div className="text-xs text-slate-400">Suggested Order</div>
                           <div className="font-semibold">{rec.suggested_quantity ?? rec.suggestedQuantity} units</div>
                         </div>
                       ) : null}
                       {rec.days_until_stockout ?? rec.daysUntilStockout ? (
                         <div>
                           <div className="text-xs text-slate-400">Days Until Stockout</div>
                           <div className="font-semibold">{Math.round(rec.days_until_stockout ?? rec.daysUntilStockout)}</div>
                         </div>
                       ) : null}
                       <div>
                         <div className="text-xs text-slate-400">Confidence</div>
                         <div className="font-semibold">{Math.round((rec.confidence ?? 0) * 100)}%</div>
                       </div>
                     </div>
                     {rec.reasoning && (
                       <details className="text-sm">
                         <summary className="text-xs text-slate-400 cursor-pointer hover:text-slate-300">
                           View Analysis Details
                         </summary>
                         <p className="mt-2 text-xs text-slate-300 bg-black/20 p-2 rounded">{rec.reasoning}</p>
                       </details>
                     )}
                   </div>
                   <div className="flex flex-col sm:flex-row gap-2">
                     <button
                       type="button"
                       onClick={() => openShopifyProduct({ id: rec.sku, gid: rec.sku, sku: rec.sku })}
                       className="px-3 py-1.5 rounded-lg bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 text-sm font-medium transition flex items-center gap-1.5 justify-center"
                       title="View product in Shopify admin"
                     >
                       <ExternalLink className="h-3.5 w-3.5" />
                       <span>View in Shopify</span>
                     </button>
                     <button
                       type="button"
                       onClick={() => handleAction(rec.id, 'dismissed')}
                       disabled={isActing}
                       className="px-3 py-1.5 rounded-lg bg-slate-500/20 text-slate-300 hover:bg-slate-500/30 text-sm font-medium transition disabled:opacity-50"
                     >
                       Dismiss
                     </button>
                   </div>
                 </div>
               </div>
             );
           })
         ) : (
           <div className="text-center py-12 space-y-4">
             <div className="text-slate-400">No recommendations available</div>
             <button
               type="button"
               onClick={handleGenerateRecommendations}
               className="text-indigo-300 hover:text-indigo-200 underline"
               disabled={isGenerating}
             >
               Generate recommendations now
             </button>
           </div>
         )}
       </div>
     </div>
   );
 };
 
 export default MLSuggestions;
