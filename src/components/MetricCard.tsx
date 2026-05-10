import React from 'react';
import { cn } from '../lib/utils';
import { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  progress?: number;
  statusColor?: 'cyan' | 'emerald' | 'indigo' | 'rose';
  className?: string;
}

export function MetricCard({ label, value, icon: Icon, trend, progress, statusColor = 'cyan', className }: MetricCardProps) {
  const colorMap = {
    cyan: 'bg-cyan-500',
    emerald: 'bg-emerald-500',
    indigo: 'bg-indigo-500',
    rose: 'bg-rose-500'
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "bg-slate-900 p-4 border border-slate-800 rounded-xl flex flex-col gap-1",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider font-sans">{label}</span>
        <Icon className="w-3.5 h-3.5 text-slate-600" />
      </div>
      <div className="flex items-baseline gap-2">
        <h2 className="text-3xl font-bold text-white tracking-tight">{value}</h2>
        {trend && (
           <span className={cn(
            "text-[10px] font-medium font-mono",
            trend.startsWith('+') || trend.includes('Stable') || trend.includes('↑') ? "text-emerald-400" : "text-rose-400"
          )}>
            {trend}
          </span>
        )}
      </div>
      
      {progress !== undefined && (
        <div className="w-full bg-slate-800 h-1 mt-4 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className={cn("h-full", colorMap[statusColor])}
          />
        </div>
      )}
    </motion.div>
  );
}
