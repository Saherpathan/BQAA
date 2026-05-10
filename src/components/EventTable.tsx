import React from 'react';
import { EventLog } from '../types';
import { format } from 'date-fns';
import { Activity, AlertCircle, CheckCircle2 } from 'lucide-react';

interface EventTableProps {
  logs: EventLog[];
  loading: boolean;
}

export function EventTable({ logs, loading }: EventTableProps) {
  return (
    <div className="flex-1 overflow-hidden flex flex-col border border-slate-800 rounded-xl bg-slate-900">
      <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-sans">Live Event Trace</h3>
        <div className="flex gap-2">
          <span className="px-2 py-1 bg-slate-950 text-[9px] rounded border border-slate-800 font-mono text-slate-500 uppercase tracking-tighter">Filter: ALL_EVENTS</span>
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead className="sticky top-0 bg-slate-900 text-[11px] uppercase text-slate-500 font-bold border-b border-slate-800 z-10">
            <tr>
              <th className="py-3 px-4 font-sans">Timestamp</th>
              <th className="py-3 px-4 font-sans">Event Type</th>
              <th className="py-3 px-4 font-sans">Agent</th>
              <th className="py-3 px-4 font-sans">Session ID</th>
              <th className="py-3 px-4 font-sans text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50 font-mono">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-20 text-center text-slate-600 uppercase tracking-[0.3em] text-[10px] animate-pulse">
                  Initializing Connection...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-20 text-center text-slate-600 italic text-[11px]">
                  No telemetry detected 
                </td>
              </tr>
            ) : (
              logs.map((log, i) => (
                <tr key={i} className="hover:bg-slate-800/40 transition-colors group">
                  <td className="py-2 px-4 text-slate-400 text-[10px]">
                    {format(new Date(log.timestamp.value), 'HH:mm:ss.SSS')}
                  </td>
                  <td className="py-2 px-4">
                    <div className="flex items-center gap-2">
                      <Activity className="w-3 h-3 text-cyan-400/50" />
                      <span className="text-cyan-400 text-[11px] font-bold">{log.event_type}</span>
                    </div>
                  </td>
                  <td className="py-2 px-4 text-slate-300 text-[11px]">{log.agent || 'SYSTEM'}</td>
                  <td className="py-2 px-4 text-slate-500 group-hover:text-slate-400 text-[10px] max-w-[150px] truncate">
                    {log.session_id}
                  </td>
                  <td className="py-2 px-4 text-right">
                    {log.status === 'ERROR' ? (
                      <span className="text-rose-500 text-[9px] px-1.5 py-0.5 border border-rose-500/30 rounded bg-rose-500/5 inline-flex items-center gap-1 font-bold">
                        <AlertCircle className="w-2.5 h-2.5" /> ERROR
                      </span>
                    ) : (
                      <span className="text-emerald-500 text-[9px] px-1.5 py-0.5 border border-emerald-500/30 rounded bg-emerald-500/5 inline-flex items-center gap-1 font-bold">
                        <CheckCircle2 className="w-2.5 h-2.5" /> OK
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
