import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { resolveModelInfo, estimateCostUsd } from './pricing.mjs';

export function resolveDefaultDataDir() {
  if (process.env.PLUGIN_DATA) return process.env.PLUGIN_DATA;
  return path.join(os.homedir(), '.gemini', 'config', 'plugin-data', 'model-usage-dashboard');
}

/**
 * 本地 SQLite 用量儲存層（採用 Node 24 內建 node:sqlite + WAL 模式）
 * 支援 Lifecycle Hooks 與 MCP Server 並發安全讀寫
 */
export class UsageStore {
  /**
   * @param {string} [dataDir]
   */
  constructor(dataDir = resolveDefaultDataDir()) {
    this.dataDir = dataDir;
    fs.mkdirSync(this.dataDir, { recursive: true });
    this.dbPath = path.join(this.dataDir, 'usage.sqlite');
    this.db = new DatabaseSync(this.dbPath);
    this._initSchema();
  }

  _initSchema() {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA busy_timeout = 5000;

      CREATE TABLE IF NOT EXISTS usage_events (
        id TEXT PRIMARY KEY,
        timestamp INTEGER NOT NULL,
        iso_time TEXT NOT NULL,
        model_id TEXT NOT NULL,
        model_name TEXT NOT NULL,
        provider TEXT NOT NULL,
        project_name TEXT NOT NULL,
        task_name TEXT NOT NULL,
        conversation_id TEXT DEFAULT '',
        input_tokens INTEGER NOT NULL DEFAULT 0,
        output_tokens INTEGER NOT NULL DEFAULT 0,
        total_tokens INTEGER NOT NULL DEFAULT 0,
        latency_ms INTEGER NOT NULL DEFAULT 0,
        estimated_cost_usd REAL NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'success',
        source TEXT NOT NULL DEFAULT 'live',
        metadata_json TEXT DEFAULT '{}'
      );

      CREATE INDEX IF NOT EXISTS idx_usage_timestamp ON usage_events(timestamp DESC);
      CREATE INDEX IF NOT EXISTS idx_usage_model_id ON usage_events(model_id);
      CREATE INDEX IF NOT EXISTS idx_usage_source ON usage_events(source);
      CREATE INDEX IF NOT EXISTS idx_usage_project ON usage_events(project_name);

      CREATE TABLE IF NOT EXISTS pending_invocations (
        conversation_id TEXT PRIMARY KEY,
        started_at INTEGER NOT NULL,
        model_name TEXT DEFAULT '',
        project_name TEXT DEFAULT '',
        last_user_input TEXT DEFAULT '',
        transcript_size INTEGER DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS plugin_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    this._insertStmt = this.db.prepare(`
      INSERT OR REPLACE INTO usage_events (
        id, timestamp, iso_time, model_id, model_name, provider,
        project_name, task_name, conversation_id,
        input_tokens, output_tokens, total_tokens,
        latency_ms, estimated_cost_usd, status, source, metadata_json
      ) VALUES (
        @id, @timestamp, @iso_time, @model_id, @model_name, @provider,
        @project_name, @task_name, @conversation_id,
        @input_tokens, @output_tokens, @total_tokens,
        @latency_ms, @estimated_cost_usd, @status, @source, @metadata_json
      )
    `);
  }

  /**
   * 正規化並寫入單筆用量紀錄
   * @param {object} event
   */
  insertEvent(event) {
    const normalized = this.normalizeEvent(event);
    this._insertStmt.run(normalized);
    return this._rowToRecord(normalized);
  }

  /**
   * 批次寫入多筆用量紀錄（使用交易加速）
   * @param {object[]} events
   */
  insertBatch(events) {
    if (!Array.isArray(events) || events.length === 0) return 0;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const evt of events) {
        this._insertStmt.run(this.normalizeEvent(evt));
      }
      this.db.exec('COMMIT');
      return events.length;
    } catch (err) {
      try {
        this.db.exec('ROLLBACK');
      } catch {}
      throw err;
    }
  }

  normalizeEvent(event) {
    const ts = Number.isFinite(Number(event.timestamp))
      ? Math.round(Number(event.timestamp))
      : event.isoTime
        ? Date.parse(event.isoTime) || Date.now()
        : Date.now();
    const info = resolveModelInfo(event.modelId || event.modelName || event.model);
    const inputTokens = Math.max(0, Math.round(Number(event.inputTokens) || 0));
    const outputTokens = Math.max(0, Math.round(Number(event.outputTokens) || 0));
    const totalTokens = inputTokens + outputTokens;
    const latencyMs = Math.max(0, Math.round(Number(event.latencyMs) || 0));
    const estimatedCostUsd =
      event.estimatedCostUsd !== undefined && Number.isFinite(Number(event.estimatedCostUsd))
        ? Number(Number(event.estimatedCostUsd).toFixed(6))
        : estimateCostUsd(info.id, inputTokens, outputTokens);

    return {
      id: String(event.id || `evt_${ts}_${crypto.randomBytes(4).toString('hex')}`),
      timestamp: ts,
      iso_time: new Date(ts).toISOString(),
      model_id: info.id,
      model_name: String(event.modelDisplayName || info.displayName),
      provider: String(event.provider || info.provider),
      project_name: String(event.projectName || '預設工作區').slice(0, 120),
      task_name: String(event.taskName || '一般對話任務').slice(0, 200),
      conversation_id: String(event.conversationId || ''),
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      total_tokens: totalTokens,
      latency_ms: latencyMs,
      estimated_cost_usd: estimatedCostUsd,
      status: ['success', 'error', 'cancelled'].includes(event.status) ? event.status : 'success',
      source: ['live', 'mock', 'api'].includes(event.source) ? event.source : 'live',
      metadata_json: typeof event.metadata === 'string'
        ? event.metadata
        : JSON.stringify(event.metadata || {}),
    };
  }

  _rowToRecord(row) {
    return {
      id: row.id,
      timestamp: row.timestamp,
      isoTime: row.iso_time,
      modelId: row.model_id,
      modelName: row.model_name,
      provider: row.provider,
      projectName: row.project_name,
      taskName: row.task_name,
      conversationId: row.conversation_id,
      inputTokens: row.input_tokens,
      outputTokens: row.output_tokens,
      totalTokens: row.total_tokens,
      latencyMs: row.latency_ms,
      estimatedCostUsd: row.estimated_cost_usd,
      status: row.status,
      source: row.source,
      metadata: safeParseJson(row.metadata_json),
    };
  }

  /**
   * 查詢指定條件的用量事件
   * @param {object} filter
   */
  queryEvents(filter = {}) {
    const where = [];
    const params = [];

    if (Number.isFinite(filter.startMs)) {
      where.push('timestamp >= ?');
      params.push(Math.round(filter.startMs));
    }
    if (Number.isFinite(filter.endMs)) {
      where.push('timestamp <= ?');
      params.push(Math.round(filter.endMs));
    }
    if (filter.source && filter.source !== 'all') {
      if (filter.source === 'live') {
        where.push("source IN ('live', 'api')");
      } else {
        where.push('source = ?');
        params.push(filter.source);
      }
    }
    if (Array.isArray(filter.models) && filter.models.length > 0) {
      const placeholders = filter.models.map(() => '?').join(', ');
      where.push(`model_id IN (${placeholders})`);
      params.push(...filter.models);
    }

    const sql = `
      SELECT * FROM usage_events
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY timestamp DESC
    `;
    const rows = this.db.prepare(sql).all(...params);
    return rows.map((r) => this._rowToRecord(r));
  }

  countEvents(source = 'all') {
    if (source === 'all') {
      return this.db.prepare('SELECT COUNT(*) AS cnt FROM usage_events').get().cnt;
    }
    if (source === 'live') {
      return this.db.prepare("SELECT COUNT(*) AS cnt FROM usage_events WHERE source IN ('live', 'api')").get().cnt;
    }
    return this.db.prepare('SELECT COUNT(*) AS cnt FROM usage_events WHERE source = ?').get(source).cnt;
  }

  clearBySource(source) {
    if (source === 'all') {
      return this.db.prepare('DELETE FROM usage_events').run().changes;
    }
    if (source === 'live') {
      return this.db.prepare("DELETE FROM usage_events WHERE source IN ('live', 'api')").run().changes;
    }
    return this.db.prepare('DELETE FROM usage_events WHERE source = ?').run(source).changes;
  }

  recordInvocationStart({ conversationId, startedAt, modelName, projectName, lastUserInput, transcriptSize }) {
    if (!conversationId) return;
    this.db.prepare(`
      INSERT OR REPLACE INTO pending_invocations (
        conversation_id, started_at, model_name, project_name, last_user_input, transcript_size
      ) VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      String(conversationId),
      Math.round(startedAt || Date.now()),
      String(modelName || ''),
      String(projectName || ''),
      String(lastUserInput || '').slice(0, 200),
      Math.max(0, Math.round(Number(transcriptSize) || 0))
    );
  }

  consumeInvocationStart(conversationId) {
    if (!conversationId) return null;
    const row = this.db.prepare('SELECT * FROM pending_invocations WHERE conversation_id = ?').get(String(conversationId));
    if (row) {
      this.db.prepare('DELETE FROM pending_invocations WHERE conversation_id = ?').run(String(conversationId));
    }
    return row || null;
  }

  getMeta(key) {
    const row = this.db.prepare('SELECT value FROM plugin_meta WHERE key = ?').get(String(key));
    return row ? row.value : null;
  }

  setMeta(key, value) {
    this.db.prepare('INSERT OR REPLACE INTO plugin_meta (key, value) VALUES (?, ?)').run(String(key), String(value));
  }

  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

function safeParseJson(str) {
  try {
    return JSON.parse(str || '{}');
  } catch {
    return {};
  }
}
