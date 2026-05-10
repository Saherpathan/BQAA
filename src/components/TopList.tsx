import React from 'react';
import { NamedValue } from '../types';
import { formatNumber } from '../lib/utils';
import { motion } from 'motion/react';

interface TopListProps {
  title: string;
  data: NamedValue[];
  loading?: boolean;
}

export function TopList({ title, data, loading }: TopListProps) {
  if (loading) {
    return <div className="h-[200px] bg-slate-900 animate-pulse rounded-lg" />;
  }

  const max = Math.max(...data.map(d => d.value), 1);

  return (
    <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
      <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-4">{title}</h3>
      <div className="space-y-3">
        {data.map((item, i) => (
          <div key={i} className="space-y-1">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-slate-300 truncate w-3/4">{item.name || 'Anonymous'}</span>
              <span className="text-cyan-400 font-bold">{formatNumber(item.value)}</span>
            </div>
            <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(item.value / max) * 100}%` }}
                className="h-full bg-cyan-500/50 transition-all duration-1000"
              />
            </div>
          </div>
        ))}
        {data.length === 0 && (
          <div className="text-xs text-slate-600 italic py-4">No data available</div>
        )}
      </div>
    </div>
  );
}
