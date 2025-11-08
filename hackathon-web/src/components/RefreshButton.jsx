import React from 'react';
import { RotateCw } from 'lucide-react';

const RefreshButton = ({ onRefresh, isRefreshing, label = 'Refresh', disabled = false }) => {
  const isDisabled = isRefreshing || disabled;
  return (
    <button
      onClick={onRefresh}
      disabled={isDisabled}
      className="group relative overflow-hidden px-4 py-2 rounded-xl border border-indigo-500/30 bg-white/5 text-indigo-200 hover:text-white hover:border-indigo-400 backdrop-blur-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
      title="Click to refresh data"
    >
      <RotateCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
      <span className="text-sm font-medium">{isRefreshing ? 'Refreshing...' : label}</span>
      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-xs text-slate-200 px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition pointer-events-none whitespace-nowrap">
        Manual refresh (WebSocket disabled)
      </div>
    </button>
  );
};

export default RefreshButton;
