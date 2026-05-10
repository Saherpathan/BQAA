import React from 'react';
import ReactFlow, { 
  Background, 
  Controls, 
  Node, 
  Edge, 
  Position,
  MarkerType,
  useNodesState,
  useEdgesState
} from 'reactflow';
import 'reactflow/dist/style.css';
import dagre from 'dagre';
import { TraceSpan } from '../types';
import { cn, formatTime } from '../lib/utils';
import { ShieldAlert, CheckCircle2, Zap, Wrench, Play, Search } from 'lucide-react';

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const nodeWidth = 220;
const nodeHeight = 80;

const getLayoutedElements = (nodes: Node[], edges: Edge[]) => {
  dagreGraph.setGraph({ rankdir: 'LR' }); // Left to Right

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  nodes.forEach((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    node.position = {
      x: nodeWithPosition.x - nodeWidth / 2,
      y: nodeWithPosition.y - nodeHeight / 2,
    };
  });

  return { nodes, edges };
};

const CustomNode = ({ data }: { data: TraceSpan }) => {
  const Icon = data.event_type.includes('LLM') ? Zap : 
               data.event_type.includes('TOOL') ? Wrench : 
               data.event_type.includes('START') ? Play : Wrench;

  const isError = data.status === 'ERROR';

  return (
    <div className={cn(
      "w-[220px] p-3 rounded-lg border bg-slate-900 shadow-xl",
      isError ? "border-rose-500/50 shadow-rose-500/10" : "border-slate-800 shadow-cyan-500/5"
    )}>
      <div className="flex items-center justify-between mb-2">
        <div className={cn(
          "w-6 h-6 rounded flex items-center justify-center",
          isError ? "bg-rose-500/20 text-rose-400" : "bg-cyan-500/20 text-cyan-400"
        )}>
          <Icon className="w-3.5 h-3.5" />
        </div>
        <div className="text-[9px] font-mono text-slate-500">
           {data.latency_ms ? formatTime(data.latency_ms) : '--'}
        </div>
      </div>
      
      <div className="space-y-1">
        <h4 className="text-[10px] font-bold text-white truncate uppercase tracking-tighter">
          {data.event_type.replace(/_/g, ' ')}
        </h4>
        <p className="text-[9px] text-slate-400 font-mono truncate">
          {data.agent || 'System'}
        </p>
      </div>

      {isError && (
        <div className="mt-2 flex items-center gap-1 text-[8px] text-rose-400 uppercase font-bold">
           <ShieldAlert className="w-2.5 h-2.5" /> Error Detected
        </div>
      )}
      {!isError && data.status === 'OK' && (
        <div className="mt-2 flex items-center gap-1 text-[8px] text-emerald-500 uppercase font-bold">
           <CheckCircle2 className="w-2.5 h-2.5" /> Completed
        </div>
      )}
    </div>
  );
};

const nodeTypes = {
  custom: CustomNode,
};

interface TraceGraphProps {
  traceId: string;
  projectId: string;
  datasetId: string;
  tableId: string;
}

export function TraceGraph({ traceId, projectId, datasetId, tableId }: TraceGraphProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    const fetchTraceHierarchy = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/dashboard/trace-hierarchy?projectId=${projectId}&datasetId=${datasetId}&tableId=${tableId}&traceId=${traceId}`);
        const data: TraceSpan[] = await res.json();
        
        if (data.length === 0) return;

        const initialNodes: Node[] = data.map((span) => ({
          id: span.span_id,
          type: 'custom',
          data: span,
          position: { x: 0, y: 0 },
        }));

        const initialEdges: Edge[] = data
          .filter(span => span.parent_span_id)
          .map(span => ({
            id: `e-${span.parent_span_id}-${span.span_id}`,
            source: span.parent_span_id as string,
            target: span.span_id,
            animated: true,
            style: { stroke: '#334155', strokeWidth: 2 },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: '#334155',
            },
          }));

        const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(initialNodes, initialEdges);
        
        setNodes([...layoutedNodes]);
        setEdges([...layoutedEdges]);
      } catch (err) {
        console.error('Failed to fetch trace hierarchy', err);
      } finally {
        setLoading(false);
      }
    };

    if (traceId) {
      fetchTraceHierarchy();
    }
  }, [traceId, projectId, datasetId, tableId]);

  if (loading) {
    return (
      <div className="h-[600px] bg-slate-950 flex flex-col items-center justify-center gap-4 border border-slate-800 rounded-xl">
        <div className="w-12 h-12 border-2 border-slate-800 border-t-cyan-500 rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-mono animate-pulse">RECONSTRUCTING TRACE GRAPH...</p>
      </div>
    );
  }

  if (nodes.length === 0) {
    return (
      <div className="h-[600px] border border-dashed border-slate-800 rounded-xl bg-slate-900/10 flex flex-col items-center justify-center text-center p-10">
        <Search className="w-10 h-10 text-slate-800 mb-4" />
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">No Trace Selected</h3>
        <p className="text-xs text-slate-600 max-w-sm mt-2">
          Select a <span className="text-cyan-500 font-mono">trace_id</span> from the explorer to visualize the execution flow.
        </p>
      </div>
    );
  }

  return (
    <div className="h-[600px] bg-slate-950 border border-slate-800 rounded-xl overflow-hidden relative group">
      <div className="absolute top-4 left-4 z-10 space-y-1">
        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Trace Waterfall</h3>
        <p className="text-[14px] text-white font-mono font-bold">{traceId}</p>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        onConnect={() => {}} // Disabled
        nodesDraggable={true}
        nodesConnectable={false}
      >
        <Background gap={20} color="#1e293b" />
        <Controls />
      </ReactFlow>

      <div className="absolute bottom-4 right-4 z-10 bg-slate-900/80 backdrop-blur border border-slate-800 p-3 rounded-lg text-[9px] font-mono text-slate-400 space-y-1">
         <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded bg-cyan-500"></div> <span>LLM Request</span>
         </div>
         <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded bg-indigo-500"></div> <span>Tool Invocations</span>
         </div>
         <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded bg-rose-500"></div> <span>Error State</span>
         </div>
      </div>
    </div>
  );
}
