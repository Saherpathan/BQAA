import React from 'react';
import { Database, Search, Settings, ShieldAlert } from 'lucide-react';
import { BQConfig } from '../types';

interface ConfigPanelProps {
  onSave: (config: BQConfig) => void;
  initial?: BQConfig;
}

export function ConfigPanel({ onSave, initial }: ConfigPanelProps) {
  const [formData, setFormData] = React.useState<BQConfig>(initial || {
    projectId: '',
    datasetId: '',
    tableId: ''
  });

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 p-6 font-sans">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl p-8 shadow-2xl">
        <div className="flex items-center gap-4 mb-10">
          <div className="w-10 h-10 bg-cyan-500 rounded flex items-center justify-center font-bold text-slate-950 shadow-lg shadow-cyan-500/20">
            ADK
          </div>
          <div>
            <h1 className="font-bold text-xl text-white tracking-tight leading-none">DataSource Config</h1>
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-[0.2em] mt-1.5">Telemetry Initialization</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-lg space-y-3">
             <h3 className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">Prerequisite: Authentication</h3>
             <p className="text-[10px] text-slate-400 font-mono leading-relaxed">
               The BigQuery API must be enabled in the project associated with your credentials. 
               To avoid using the sandbox defaults, you MUST set the <span className="text-white">BIGQUERY_CREDENTIALS_JSON</span> secret in AI Studio Settings.
             </p>
             <a 
               href="https://console.cloud.google.com/iam-admin/serviceaccounts" 
               target="_blank" 
               className="text-[9px] text-cyan-400 underline uppercase font-bold"
             >
               Generate SA Key (JSON) →
             </a>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-[0.1em] text-slate-400 font-mono">GCP Project ID</label>
            <input 
              className="w-full bg-slate-950 border border-slate-800 rounded px-4 py-3 text-cyan-400 font-mono text-sm focus:outline-none focus:border-cyan-500/50 transition-all placeholder:text-slate-800"
              placeholder="e.g. prod-agent-99"
              value={formData.projectId}
              onChange={e => setFormData({ ...formData, projectId: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-[0.1em] text-slate-400 font-mono">Dataset ID</label>
            <input 
              className="w-full bg-slate-950 border border-slate-800 rounded px-4 py-3 text-cyan-400 font-mono text-sm focus:outline-none focus:border-cyan-500/50 transition-all placeholder:text-slate-800"
              placeholder="e.g. telemetry_logs"
              value={formData.datasetId}
              onChange={e => setFormData({ ...formData, datasetId: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-[0.1em] text-slate-400 font-mono">Table ID</label>
            <input 
              className="w-full bg-slate-950 border border-slate-800 rounded px-4 py-3 text-cyan-400 font-mono text-sm focus:outline-none focus:border-cyan-500/50 transition-all placeholder:text-slate-800"
              placeholder="e.g. agent_events_v1"
              value={formData.tableId}
              onChange={e => setFormData({ ...formData, tableId: e.target.value })}
            />
          </div>

          <button 
            onClick={() => onSave(formData)}
            className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold uppercase text-[10px] tracking-[0.25em] py-4 rounded transition-all shadow-lg shadow-cyan-500/10 active:scale-[0.98] mt-4"
          >
            Authenticate & Connect
          </button>
        </div>

        <div className="mt-10 p-4 bg-emerald-500/5 border border-emerald-500/10 rounded flex gap-3 items-start">
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full mt-1.5 shrink-0 shadow-[0_0_8px_rgba(16,185,129,0.6)]"></div>
          <p className="text-[10px] text-slate-500 leading-relaxed font-mono uppercase tracking-tighter">
            Environment status: READY. Ensure IAM roles (BigQuery Data Viewer) are provisioned for your Service Account.
          </p>
        </div>
      </div>
    </div>
  );
}
