import express from 'express';
import { createServer as createViteServer } from 'vite';
import { BigQuery } from '@google-cloud/bigquery';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // BigQuery Client Helper
  const getBigQueryClient = (projectId?: string) => {
    const options: any = {};
    if (process.env.BIGQUERY_CREDENTIALS_JSON) {
      try {
        options.credentials = JSON.parse(process.env.BIGQUERY_CREDENTIALS_JSON);
      } catch (e) {
        console.error("Failed to parse BIGQUERY_CREDENTIALS_JSON", e);
      }
    }
    if (projectId) {
      options.projectId = projectId;
    }
    return new BigQuery(options);
  };

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'ok', 
      hasCredentials: !!process.env.BIGQUERY_CREDENTIALS_JSON,
      timestamp: new Date().toISOString() 
    });
  });

  const buildFilterClause = (filters: any) => {
    let clauses = ['1=1'];
    if (filters.agentId) clauses.push(`agent = '${filters.agentId}'`);
    if (filters.userId) clauses.push(`user_id = '${filters.userId}'`);
    if (filters.traceId) clauses.push(`trace_id = '${filters.traceId}'`);
    if (filters.session_id) clauses.push(`session_id = '${filters.session_id}'`);
    
    const timespan = filters.timespan || '1 DAY';
    clauses.push(`timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL ${timespan})`);
    
    return clauses.join(' AND ');
  };

  app.get('/api/dashboard/summary', async (req, res) => {
    const { projectId, datasetId, tableId, ...filters } = req.query;
    if (!projectId || !datasetId || !tableId) return res.status(400).json({ error: 'Missing params' });
    if (!process.env.BIGQUERY_CREDENTIALS_JSON) return res.status(401).json({ error: 'Auth required' });

    const bq = getBigQueryClient(projectId as string);
    const table = `\`${projectId}.${datasetId}.${tableId}\``;
    const where = buildFilterClause(filters);

    const query = `
      SELECT 
        COUNT(*) as total_events,
        COUNT(DISTINCT session_id) as total_sessions,
        COUNT(DISTINCT user_id) as total_users,
        COUNT(DISTINCT trace_id) as total_traces,
        COUNTIF(status = 'ERROR') as total_errors,
        SUM(SAFE_CAST(JSON_VALUE(attributes, '$.usage_metadata.total_token_count') AS INT64)) as total_tokens,
        AVG(SAFE_CAST(JSON_VALUE(latency_ms, '$.total_ms') AS FLOAT64)) as avg_latency
      FROM ${table}
      WHERE ${where}
    `;

    try {
      const [rows] = await bq.query({ query });
      res.json(rows[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/dashboard/top', async (req, res) => {
    const { projectId, datasetId, tableId, type, ...filters } = req.query;
    const bq = getBigQueryClient(projectId as string);
    const table = `\`${projectId}.${datasetId}.${tableId}\``;
    const where = buildFilterClause(filters);

    let query = '';
    if (type === 'agents_tokens') {
      query = `SELECT agent as name, SUM(SAFE_CAST(JSON_VALUE(attributes, '$.usage_metadata.total_token_count') AS INT64)) as value FROM ${table} WHERE ${where} AND event_type = 'LLM_RESPONSE' GROUP BY 1 ORDER BY 2 DESC LIMIT 5`;
    } else if (type === 'users_tokens') {
      query = `SELECT user_id as name, SUM(SAFE_CAST(JSON_VALUE(attributes, '$.usage_metadata.total_token_count') AS INT64)) as value FROM ${table} WHERE ${where} AND event_type = 'LLM_RESPONSE' GROUP BY 1 ORDER BY 2 DESC LIMIT 5`;
    } else if (type === 'tools') {
      query = `SELECT JSON_VALUE(content, '$.tool') as name, COUNT(*) as value FROM ${table} WHERE ${where} AND event_type LIKE '%TOOL%' AND JSON_VALUE(content, '$.tool') IS NOT NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 5`;
    } else if (type === 'agents_traces') {
      query = `SELECT agent as name, COUNT(DISTINCT trace_id) as value FROM ${table} WHERE ${where} GROUP BY 1 ORDER BY 2 DESC LIMIT 5`;
    }

    try {
      const [rows] = await bq.query({ query });
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/dashboard/trends', async (req, res) => {
    const { projectId, datasetId, tableId, metric, ...filters } = req.query;
    const bq = getBigQueryClient(projectId as string);
    const table = `\`${projectId}.${datasetId}.${tableId}\``;
    const where = buildFilterClause(filters);
    
    let selectVal = 'COUNT(*)';
    if (metric === 'tokens') selectVal = 'SUM(SAFE_CAST(JSON_VALUE(attributes, "$.usage_metadata.total_token_count") AS INT64))';
    if (metric === 'sessions') selectVal = 'COUNT(DISTINCT session_id)';

    const query = `
      SELECT 
        FORMAT_TIMESTAMP('%Y-%m-%d %H:%M', timestamp) as time_bucket,
        ${selectVal} as value
      FROM ${table}
      WHERE ${where}
      GROUP BY 1
      ORDER BY 1 ASC
    `;

    try {
      const [rows] = await bq.query({ query });
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/dashboard/latency', async (req, res) => {
    const { projectId, datasetId, tableId, type, ...filters } = req.query;
    const bq = getBigQueryClient(projectId as string);
    const table = `\`${projectId}.${datasetId}.${tableId}\``;
    const where = buildFilterClause(filters);

    const query = `
      SELECT
        APPROX_QUANTILES(SAFE_CAST(JSON_VALUE(latency_ms, '$.total_ms') AS INT64), 100)[OFFSET(50)] as p50,
        APPROX_QUANTILES(SAFE_CAST(JSON_VALUE(latency_ms, '$.total_ms') AS INT64), 100)[OFFSET(90)] as p90,
        APPROX_QUANTILES(SAFE_CAST(JSON_VALUE(latency_ms, '$.total_ms') AS INT64), 100)[OFFSET(99)] as p99
      FROM ${table}
      WHERE ${where} AND event_type = '${type}'
    `;

    try {
      const [rows] = await bq.query({ query });
      res.json(rows[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/dashboard/multimodal', async (req, res) => {
    const { projectId, datasetId, tableId, ...filters } = req.query;
    const bq = getBigQueryClient(projectId as string);
    const table = `\`${projectId}.${datasetId}.${tableId}\``;
    const where = buildFilterClause(filters);

    const query = `
      SELECT 
        CASE 
          WHEN JSON_EXTRACT(content, '$.parts[0].inlineData') IS NOT NULL THEN 'Image'
          WHEN JSON_EXTRACT(content, '$.parts[0].fileData') IS NOT NULL THEN 'File/Audio'
          WHEN JSON_EXTRACT(content, '$.parts[0].text') IS NOT NULL THEN 'Text'
          ELSE 'Other' 
        END AS modality,
        COUNT(*) AS value
      FROM ${table}
      WHERE ${where} AND event_type = 'LLM_REQUEST'
      GROUP BY 1
    `;

    try {
      const [rows] = await bq.query({ query });
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/dashboard/trace-hierarchy', async (req, res) => {
    const { projectId, datasetId, tableId, traceId } = req.query;
    if (!projectId || !datasetId || !tableId || !traceId) return res.status(400).json({ error: 'Missing params' });

    const bq = getBigQueryClient(projectId as string);
    const table = `\`${projectId}.${datasetId}.${tableId}\``;

    const query = `
      SELECT 
        timestamp, 
        event_type, 
        agent, 
        status, 
        SAFE_CAST(JSON_VALUE(latency_ms, '$.total_ms') AS INT64) AS latency_ms, 
        span_id, 
        parent_span_id, 
        invocation_id,
        COALESCE(error_message, '') AS error_message
      FROM ${table}
      WHERE trace_id = '${traceId}'
      ORDER BY timestamp ASC
    `;

    try {
      const [rows] = await bq.query({ query });
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/dashboard/filter-values', async (req, res) => {
    const { projectId, datasetId, tableId } = req.query;
    if (!projectId || !datasetId || !tableId) return res.status(400).json({ error: 'Missing params' });

    const bq = getBigQueryClient(projectId as string);
    const table = `\`${projectId}.${datasetId}.${tableId}\``;

    const queries = {
      agents: `SELECT DISTINCT agent as value FROM ${table} WHERE agent IS NOT NULL ORDER BY 1 LIMIT 100`,
      users: `SELECT DISTINCT user_id as value FROM ${table} WHERE user_id IS NOT NULL ORDER BY 1 LIMIT 100`,
      traces: `SELECT DISTINCT trace_id as value FROM ${table} WHERE trace_id IS NOT NULL ORDER BY 1 LIMIT 100`
    };

    try {
      const [agents] = await bq.query({ query: queries.agents });
      const [users] = await bq.query({ query: queries.users });
      const [traces] = await bq.query({ query: queries.traces });
      
      res.json({
        agents: agents.map(r => r.value),
        users: users.map(r => r.value),
        traces: traces.map(r => r.value)
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/logs', async (req, res) => {
    const { projectId, datasetId, tableId, limit = 50 } = req.query;
    if (!projectId || !datasetId || !tableId) return res.status(400).json({ error: 'Missing params' });

    if (!process.env.BIGQUERY_CREDENTIALS_JSON) {
      return res.status(401).json({ error: 'BIGQUERY_CREDENTIALS_JSON secret is required.' });
    }

    const bq = getBigQueryClient(projectId as string);
    const fullTableId = `\`${projectId}.${datasetId}.${tableId}\``;

    const query = `
      SELECT timestamp, event_type, agent, session_id, status, error_message
      FROM ${fullTableId}
      ORDER BY timestamp DESC
      LIMIT ${Number(limit)}
    `;

    try {
      const [rows] = await bq.query({ query });
      res.json(rows);
    } catch (error: any) {
      let message = error.message;
      if (message.includes('BigQuery API has not been used')) {
        message = 'BigQuery API is disabled. Verify project configuration.';
      }
      res.status(500).json({ error: message });
    }
  });

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}

startServer();
