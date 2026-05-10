import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartData } from '../types';
import { formatNumber } from '../lib/utils';

interface TrendChartProps {
  data: ChartData[];
  title: string;
  color?: string;
  loading?: boolean;
}

export function TrendChart({ data, title, color = "#22d3ee", loading }: TrendChartProps) {
  if (loading) {
    return <div className="h-[200px] bg-slate-900 animate-pulse rounded-lg" />;
  }

  return (
    <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col gap-4">
      <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{title}</h3>
      <div className="h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id={`gradient-${title}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={color} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis 
              dataKey="time_bucket" 
              stroke="#475569" 
              fontSize={9} 
              tickLine={false} 
              axisLine={false}
              tickFormatter={(t) => t.split(' ')[1] || t}
            />
            <YAxis 
              stroke="#475569" 
              fontSize={9} 
              tickLine={false} 
              axisLine={false}
              tickFormatter={formatNumber}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '4px' }}
              labelStyle={{ fontSize: '10px', fontFamily: 'monospace', color: '#94a3b8' }}
              itemStyle={{ fontSize: '10px', fontFamily: 'monospace' }}
            />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke={color} 
              fillOpacity={1} 
              fill={`url(#gradient-${title})`} 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
