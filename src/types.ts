export interface BQConfig {
  projectId: string;
  datasetId: string;
  tableId: string;
}

export interface MetricSummary {
  total_events: number;
  total_sessions: number;
  total_users: number;
  total_traces: number;
  total_errors: number;
  total_tokens: number;
  avg_latency: number;
}

export interface ChartData {
  time_bucket: string;
  value: number;
}

export interface LatencyStats {
  p50: number;
  p90: number;
  p99: number;
}

export interface NamedValue {
  name: string;
  value: number;
}

export interface TraceSpan {
  timestamp: string;
  event_type: string;
  agent: string;
  status: string;
  latency_ms: number | null;
  span_id: string;
  parent_span_id: string | null;
  invocation_id: string | null;
  error_message: string;
}

export interface EventLog {
  timestamp: { value: string };
  event_type: string;
  agent: string;
  session_id: string;
  status: string;
  error_message?: string;
}
