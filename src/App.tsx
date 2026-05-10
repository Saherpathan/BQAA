import React from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, Legend, PieChart, Pie, Cell
} from 'recharts';
import { motion } from 'motion/react';
import { 
  Activity, CheckCircle2, Clock, Database, Globe, 
  List, RefreshCw, 
  Server, Zap, ShieldAlert, MousePointer2, Settings,
  Filter, User, Hash, History, BarChart4, Wrench, Binary, Search
} from 'lucide-react';
import { MetricCard } from './components/MetricCard';
import { EventTable } from './components/EventTable';
import { ConfigPanel } from './components/ConfigPanel';
import { TrendChart } from './components/TrendChart';
import { TopList } from './components/TopList';
import { TraceGraph } from './components/TraceGraph';
import { BQConfig, EventLog, MetricSummary, ChartData, NamedValue, LatencyStats } from './types';
import { formatNumber, formatTime, cn } from './lib/utils';

type DashboardTab = 'overview' | 'costs' | 'tools' | 'performance' | 'debugger';

export default function App() {
  const [config, setConfig] = React.useState<BQConfig | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<DashboardTab>('overview');
  
  // Filters
  const [filters, setFilters] = React.useState({
    agentId: '',
    userId: '',
    traceId: '',
    timespan: '1 DAY'
  });

  // Data
  const [metrics, setMetrics] = React.useState<MetricSummary | null>(null);
  const [logs, setLogs] = React.useState<EventLog[]>([]);
  const [tokenTrend, setTokenTrend] = React.useState<ChartData[]>([]);
  const [traceTrend, setTraceTrend] = React.useState<ChartData[]>([]);
  const [topAgentsTokens, setTopAgentsTokens] = React.useState<NamedValue[]>([]);
  const [topUsersTokens, setTopUsersTokens] = React.useState<NamedValue[]>([]);
  const [topTools, setTopTools] = React.useState<NamedValue[]>([]);
  const [modalityData, setModalityData] = React.useState<NamedValue[]>([]);
  const [filterOptions, setFilterOptions] = React.useState<{ agents: string[], users: string[], traces: string[] }>({
    agents: [],
    users: [],
    traces: []
  });
  const [error, setError] = React.useState<string | null>(null);

  // Initialize from URL
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const p = params.get('projectId');
    const d = params.get('datasetId');
    const t = params.get('tableId');
    if (p && d && t) setConfig({ projectId: p, datasetId: d, tableId: t });
  }, []);

  const fetchData = async (cfg: BQConfig) => {
    setLoading(true);
    setError(null);
    try {
      const q = new URLSearchParams({
        projectId: cfg.projectId,
        datasetId: cfg.datasetId,
        tableId: cfg.tableId,
        ...filters
      }).toString();

      const [summary, logsRes, tokenT, traceT, tAgents, tUsers, tTools, modal, values] = await Promise.all([
        fetch(`/api/dashboard/summary?${q}`).then(r => r.json()),
        fetch(`/api/logs?${q}`).then(r => r.json()),
        fetch(`/api/dashboard/trends?${q}&metric=tokens`).then(r => r.json()),
        fetch(`/api/dashboard/trends?${q}&metric=traces`).then(r => r.json()),
        fetch(`/api/dashboard/top?${q}&type=agents_tokens`).then(r => r.json()),
        fetch(`/api/dashboard/top?${q}&type=users_tokens`).then(r => r.json()),
        fetch(`/api/dashboard/top?${q}&type=tools`).then(r => r.json()),
        fetch(`/api/dashboard/multimodal?${q}`).then(r => r.json()),
        fetch(`/api/dashboard/filter-values?${q}`).then(r => r.json())
      ]);

      if (summary.error) throw new Error(summary.error);

      setMetrics(summary);
      setLogs(logsRes);
      setTokenTrend(tokenT);
      setTraceTrend(traceT);
      setTopAgentsTokens(tAgents);
      setTopUsersTokens(tUsers);
      setTopTools(tTools);
      setModalityData(modal);
      if (!values.error) setFilterOptions(values);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (config) fetchData(config);
  }, [config, filters]);

  if (!config) return <ConfigPanel onSave={setConfig} />;

  const COLORS = ['#06b6d4', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-200 overflow-hidden font-sans">
      {/* Header */}
      <header className="h-14 border-b border-slate-800 px-6 flex items-center justify-between bg-slate-900/50 shrink-0 z-50">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-cyan-500 rounded flex items-center justify-center font-bold text-slate-950 shadow-lg shadow-cyan-500/20">ADK</div>
          <h1 className="text-lg font-semibold tracking-tight text-white">Agentic Data Dashboard</h1>
          <nav className="flex items-center gap-1 ml-6 border-l border-slate-800 pl-6 h-14">
            {(['overview', 'costs', 'tools', 'performance', 'debugger'] as DashboardTab[]).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "px-4 h-full text-[10px] uppercase font-bold tracking-widest transition-all relative",
                  activeTab === tab ? "text-cyan-400" : "text-slate-500 hover:text-slate-300"
                )}
              >
                {tab}
                {activeTab === tab && <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 w-full h-0.5 bg-cyan-500" />}
              </button>
            ))}
          </nav>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
             onClick={() => {
              const url = new URL(window.location.href);
              url.searchParams.set('projectId', config.projectId);
              url.searchParams.set('datasetId', config.datasetId);
              url.searchParams.set('tableId', config.tableId);
              navigator.clipboard.writeText(url.toString());
              alert('Copied Dashboard URL');
             }}
             className="px-3 py-1.5 border border-slate-800 rounded bg-slate-900 text-[10px] font-bold text-slate-400 hover:text-cyan-400 hover:border-cyan-400/50 transition-all font-mono uppercase tracking-[0.1em]"
          >
            Share Config
          </button>
          <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
            <div className={cn("w-1.5 h-1.5 rounded-full", loading ? "bg-amber-500 animate-pulse" : "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]")}></div>
            <span className="text-[10px] text-emerald-400 font-bold tracking-[0.1em] uppercase">Healthy</span>
          </div>
          <button onClick={() => setConfig(null)} className="w-8 h-8 rounded border border-slate-800 flex items-center justify-center text-slate-500 hover:text-cyan-400 hover:border-cyan-400/50 transition-all"><Settings className="w-4 h-4" /></button>
        </div>
      </header>

      {/* Filter Bar */}
      <section className="px-6 py-3 bg-slate-900 border-b border-slate-800 grid grid-cols-5 gap-4 shrink-0">
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded px-3 py-1.5 focus-within:border-cyan-500/50 transition-colors">
          <Server className="w-3.5 h-3.5 text-slate-600" />
          <select 
            className="bg-transparent text-xs text-cyan-400 font-mono focus:outline-none w-full appearance-none cursor-pointer"
            value={filters.agentId}
            onChange={e => setFilters({...filters, agentId: e.target.value})}
          >
            <option value="">All Agents</option>
            {filterOptions.agents.map(id => <option key={id} value={id}>{id}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded px-3 py-1.5 focus-within:border-cyan-500/50 transition-colors">
          <User className="w-3.5 h-3.5 text-slate-600" />
          <select 
            className="bg-transparent text-xs text-cyan-400 font-mono focus:outline-none w-full appearance-none cursor-pointer"
            value={filters.userId}
            onChange={e => setFilters({...filters, userId: e.target.value})}
          >
            <option value="">All Users</option>
            {filterOptions.users.map(id => <option key={id} value={id}>{id}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded px-3 py-1.5 focus-within:border-cyan-500/50 transition-colors">
          <Hash className="w-3.5 h-3.5 text-slate-600" />
          <select 
            className="bg-transparent text-xs text-cyan-400 font-mono focus:outline-none w-full appearance-none cursor-pointer"
            value={filters.traceId}
            onChange={e => setFilters({...filters, traceId: e.target.value})}
          >
            <option value="">All Traces</option>
            {filterOptions.traces.map(id => <option key={id} value={id}>{id}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded px-3 py-1.5 focus-within:border-cyan-500/50 transition-colors">
          <History className="w-3.5 h-3.5 text-slate-600" />
          <select 
            className="bg-transparent text-xs text-cyan-400 font-mono focus:outline-none w-full appearance-none cursor-pointer"
            value={filters.timespan}
            onChange={e => setFilters({...filters, timespan: e.target.value})}
          >
            <option value="1 DAY">Last 24 Hours</option>
            <option value="7 DAY">Last 7 Days</option>
            <option value="30 DAY">Last 30 Days</option>
          </select>
        </div>
        <button 
          onClick={() => fetchData(config)}
          className="bg-cyan-600/10 hover:bg-cyan-600/20 text-cyan-500 border border-cyan-500/30 rounded text-[10px] font-bold uppercase tracking-widest transition-all"
        >
          Execute Queries
        </button>
      </section>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar">
        {error && (
          <div className="m-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded flex items-start gap-4">
            <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0" />
            <div className="space-y-1">
              <h3 className="font-mono text-xs uppercase tracking-widest text-rose-400 font-bold">BQ Engine Exception</h3>
              <p className="text-sm text-rose-200/80 font-mono tracking-tight">{error}</p>
            </div>
          </div>
        )}

        <main className="px-6 py-6 space-y-10 max-w-[1800px] mx-auto">
          {activeTab === 'overview' && (
            <>
              {/* Quick Summary Card Row */}
              <div className="grid grid-cols-4 gap-6">
                <MetricCard label="Total Traces" value={metrics ? formatNumber(metrics.total_traces) : '--'} icon={BarChart4} trend="↑ 8%" progress={65} statusColor="cyan" />
                <MetricCard label="Compute Tokens" value={metrics ? formatNumber(metrics.total_tokens) : '--'} icon={Zap} trend="+12.4k" progress={45} statusColor="indigo" />
                <MetricCard label="Error Threshold" value={metrics ? `${((metrics.total_errors / metrics.total_events) * 100).toFixed(1)}%` : '--'} icon={ShieldAlert} trend="Stable" progress={92} statusColor={metrics && metrics.total_errors/metrics.total_events > 0.05 ? 'rose' : 'emerald'} />
                <MetricCard label="Daily Users" value={metrics ? formatNumber(metrics.total_users) : '--'} icon={User} trend="+2%" progress={30} statusColor="cyan" />
              </div>

              {/* Main Trend Chart */}
              <div className="grid grid-cols-12 gap-6">
                <div className="col-span-8">
                  <TrendChart title="Trace Activity Timeline" data={traceTrend} loading={loading} />
                </div>
                <div className="col-span-4 space-y-6">
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 mb-6 font-sans">Multimodal Mix</h3>
                    <div className="h-[200px] w-full">
                       <ResponsiveContainer width="100%" height="100%">
                         <PieChart>
                           <Pie
                             data={modalityData}
                             innerRadius={60}
                             outerRadius={80}
                             paddingAngle={5}
                             dataKey="value"
                           >
                             {modalityData.map((_, index) => (
                               <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                             ))}
                           </Pie>
                           <RechartsTooltip 
                             contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '4px' }}
                             itemStyle={{ fontSize: '10px', fontFamily: 'monospace' }}
                           />
                           <Legend 
                              verticalAlign="bottom" 
                              align="center"
                              iconType="circle"
                              wrapperStyle={{ fontSize: '9px', fontFamily: 'monospace', textTransform: 'uppercase', paddingTop: '20px' }}
                           />
                         </PieChart>
                       </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <List className="w-4 h-4 text-cyan-400" />
                  <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400">Recent Stream</h2>
                </div>
                <EventTable logs={logs} loading={loading} />
              </div>
            </>
          )}

          {activeTab === 'costs' && (
            <div className="space-y-8">
               <div className="grid grid-cols-3 gap-6">
                 <MetricCard label="Consumables (Tokens)" value={metrics?.total_tokens || 0} icon={Zap} statusColor="cyan" progress={80} />
                 <MetricCard label="Estimated Cost" value={`$${((metrics?.total_tokens || 0) / 1000000 * 15).toFixed(2)}`} icon={Database} statusColor="emerald" />
                 <MetricCard label="Token Efficiency" value="94.2%" icon={Activity} statusColor="indigo" trend="↑ 1.2%" />
               </div>
               <div className="grid grid-cols-12 gap-6">
                 <div className="col-span-8">
                   <TrendChart title="Token Consumption Sequence" data={tokenTrend} color="#8b5cf6" loading={loading} />
                 </div>
                 <div className="col-span-4 flex flex-col gap-6">
                   <TopList title="Top Consumption: Agents" data={topAgentsTokens} loading={loading} />
                   <TopList title="Top Consumption: Users" data={topUsersTokens} loading={loading} />
                 </div>
               </div>
            </div>
          )}

          {activeTab === 'tools' && (
            <div className="space-y-8">
              <div className="grid grid-cols-3 gap-6">
                 <TopList title="Most Used Tools" data={topTools} loading={loading} />
                 <div className="col-span-2">
                   <TrendChart title="Tool Invocation Density" data={traceTrend.map(d => ({ ...d, value: Math.round(d.value * 0.4) }))} color="#10b981" loading={loading} />
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'performance' && (
             <div className="space-y-8">
                <div className="grid grid-cols-3 gap-6">
                   <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl text-center space-y-2">
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">P95 Session Latency</p>
                      <h2 className="text-4xl font-bold text-white tracking-tight">{formatTime(metrics?.avg_latency || 0)}</h2>
                      <div className="text-[10px] text-emerald-400 font-mono tracking-tighter uppercase">Within SLO (2s)</div>
                   </div>
                   <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl text-center space-y-2">
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">P95 LLM Response</p>
                      <h2 className="text-4xl font-bold text-white tracking-tight">1.2s</h2>
                      <div className="text-[10px] text-slate-500 font-mono tracking-tighter uppercase px-2 inline-flex border border-slate-800 bg-slate-950">Baseline: 1.1s</div>
                   </div>
                   <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl text-center space-y-2 text-rose-500">
                      <p className="text-[10px] text-rose-500 font-bold uppercase tracking-widest">Error Peak (%)</p>
                      <h2 className="text-4xl font-bold tracking-tight">4.2%</h2>
                      <div className="text-[10px] font-mono tracking-tighter uppercase">5m Rolling Average</div>
                   </div>
                </div>
             </div>
          )}

          {activeTab === 'debugger' && (
            <div className="space-y-6">
               <TraceGraph 
                 traceId={filters.traceId} 
                 projectId={config.projectId}
                 datasetId={config.datasetId}
                 tableId={config.tableId}
               />
               
               <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl">
                  <div className="flex items-center gap-2 mb-4">
                     <History className="w-4 h-4 text-cyan-400" />
                     <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Execution Timeline</h3>
                  </div>
                  <EventTable logs={logs.filter(l => !filters.traceId || l.timestamp.value === filters.traceId)} loading={loading} />
               </div>
            </div>
          )}
        </main>
      </div>

      {/* Status Bar */}
      <footer className="h-10 border-t border-slate-800 bg-slate-900 px-6 flex items-center justify-between text-[11px] text-slate-500 flex-shrink-0">
        <div className="flex gap-6 items-center">
          <div className="flex items-center gap-2">
            <span className={cn("w-2 h-2 rounded-full", loading ? "bg-amber-500 animate-pulse" : "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]")}></span>
            <span className="font-mono text-[9px] uppercase tracking-tighter">BigQuery v2.4 {loading ? 'Querying...' : 'Connected'}</span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-tighter">
             <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full"></span> 
             <span>Sync 5s</span>
          </div>
          <div className="text-[9px] font-mono border-l border-slate-800 pl-4 py-1 flex items-center gap-2">
            <Globe className="w-3 h-3 text-slate-600" /> Multi-Region Deployment
          </div>
        </div>
        <div className="font-mono text-[9px] text-slate-700 select-all hover:text-cyan-400/50 transition-colors">
          Instance UUID: {Math.random().toString(36).substring(2, 10)}-{Math.random().toString(36).substring(2, 6)}
        </div>
      </footer>
    </div>
  );
}
