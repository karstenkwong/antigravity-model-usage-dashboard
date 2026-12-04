import { getModelColor } from './pricing.mjs';
import { computeUsageLimits } from './limits.mjs';

const MS_HOUR = 60 * 60 * 1000;
const MS_DAY = 24 * MS_HOUR;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatLocalDayKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatLocalDayLabel(ms) {
  const d = new Date(ms);
  return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`;
}

function formatLocalHourKey(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:00`;
}

function formatLocalHourLabel(ms, includeDate) {
  const d = new Date(ms);
  if (includeDate) return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())} ${pad2(d.getHours())}:00`;
  return `${pad2(d.getHours())}:00`;
}

/**
 * 解析時間區間（today / 7d / 30d / custom）
 */
export function resolveTimeRange({ range = '7d', startDate, endDate, nowMs = Date.now() } = {}) {
  const now = new Date(nowMs);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();

  if (range === 'today') {
    return {
      range: 'today',
      startMs: startOfToday,
      endMs: Math.max(nowMs, startOfToday + MS_HOUR),
      prevStartMs: startOfToday - MS_DAY,
      prevEndMs: startOfToday - 1,
    };
  }

  if (range === '30d') {
    const startMs = startOfToday - 29 * MS_DAY;
    return {
      range: '30d',
      startMs,
      endMs: endOfToday,
      prevStartMs: startMs - 30 * MS_DAY,
      prevEndMs: startMs - 1,
    };
  }

  if (range === 'custom' && startDate && endDate) {
    const parsedStart = parseLocalDateBoundary(startDate, false);
    const parsedEnd = parseLocalDateBoundary(endDate, true);
    if (Number.isFinite(parsedStart) && Number.isFinite(parsedEnd)) {
      const startMs = Math.min(parsedStart, parsedEnd);
      const endMs = Math.max(parsedStart, parsedEnd);
      const span = Math.max(MS_DAY, endMs - startMs + 1);
      return {
        range: 'custom',
        startMs,
        endMs,
        prevStartMs: startMs - span,
        prevEndMs: startMs - 1,
      };
    }
  }

  // 預設：過去 7 天
  const startMs = startOfToday - 6 * MS_DAY;
  return {
    range: '7d',
    startMs,
    endMs: endOfToday,
    prevStartMs: startMs - 7 * MS_DAY,
    prevEndMs: startMs - 1,
  };
}

function parseLocalDateBoundary(dateStr, isEnd) {
  const m = String(dateStr).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const [, y, mo, d] = m;
    return isEnd
      ? new Date(Number(y), Number(mo) - 1, Number(d), 23, 59, 59, 999).getTime()
      : new Date(Number(y), Number(mo) - 1, Number(d), 0, 0, 0, 0).getTime();
  }
  return Date.parse(dateStr);
}

function summarizeEvents(events) {
  let inputTokens = 0;
  let outputTokens = 0;
  let estimatedCostUsd = 0;
  let latencySum = 0;
  let successCount = 0;
  const modelSet = new Set();

  for (const e of events) {
    inputTokens += e.inputTokens;
    outputTokens += e.outputTokens;
    estimatedCostUsd += e.estimatedCostUsd;
    latencySum += e.latencyMs;
    if (e.status === 'success') successCount++;
    modelSet.add(e.modelId);
  }

  const totalRequests = events.length;
  return {
    totalRequests,
    successRate: totalRequests ? Number(((successCount / totalRequests) * 100).toFixed(1)) : 100,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    estimatedCostUsd: Number(estimatedCostUsd.toFixed(4)),
    avgLatencyMs: totalRequests ? Math.round(latencySum / totalRequests) : 0,
    activeModelsCount: modelSet.size,
  };
}

function calcDeltaPct(current, previous) {
  if (!previous) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

/**
 * 計算完整儀表板統計結果
 * @param {import('./storage.mjs').UsageStore} store
 * @param {object} options
 */
export function computeDashboardPayload(store, options = {}) {
  const {
    range = '7d',
    startDate = '',
    endDate = '',
    source = 'all',
    models = [],
    search = '',
    sortBy = 'timestamp',
    sortDir = 'desc',
    page = 1,
    pageSize = 15,
    granularity = 'auto',
    nowMs = Date.now(),
  } = options;

  const windowInfo = resolveTimeRange({ range, startDate, endDate, nowMs });

  // 取得該時間與來源範圍內所有模型的事件（用來建立完整可勾選模型清單）
  const allRangeEvents = store.queryEvents({
    startMs: windowInfo.startMs,
    endMs: windowInfo.endMs,
    source,
  });

  const modelCatalogMap = new Map();
  for (const e of allRangeEvents) {
    if (!modelCatalogMap.has(e.modelId)) {
      modelCatalogMap.set(e.modelId, {
        modelId: e.modelId,
        modelName: e.modelName,
        provider: e.provider,
        color: getModelColor(e.modelId),
        requests: 0,
        totalTokens: 0,
      });
    }
    const item = modelCatalogMap.get(e.modelId);
    item.requests += 1;
    item.totalTokens += e.totalTokens;
  }
  const availableModels = Array.from(modelCatalogMap.values()).sort((a, b) => b.totalTokens - a.totalTokens);

  // 套用模型篩選
  const selectedSet = new Set(Array.isArray(models) ? models.filter(Boolean) : []);
  const filteredEvents = selectedSet.size > 0
    ? allRangeEvents.filter((e) => selectedSet.has(e.modelId))
    : allRangeEvents;

  // 前一對照區間統計（計算成長／變化百分比）
  const prevEvents = store.queryEvents({
    startMs: windowInfo.prevStartMs,
    endMs: windowInfo.prevEndMs,
    source,
    models: Array.from(selectedSet),
  });

  const summary = summarizeEvents(filteredEvents);
  const prevSummary = summarizeEvents(prevEvents);
  const deltas = {
    totalRequestsPct: calcDeltaPct(summary.totalRequests, prevSummary.totalRequests),
    totalTokensPct: calcDeltaPct(summary.totalTokens, prevSummary.totalTokens),
    estimatedCostPct: calcDeltaPct(summary.estimatedCostUsd, prevSummary.estimatedCostUsd),
    avgLatencyPct: calcDeltaPct(summary.avgLatencyMs, prevSummary.avgLatencyMs),
  };

  // 各模型用量分佈統計
  const breakdownMap = new Map();
  for (const e of filteredEvents) {
    if (!breakdownMap.has(e.modelId)) {
      breakdownMap.set(e.modelId, {
        modelId: e.modelId,
        modelName: e.modelName,
        provider: e.provider,
        color: getModelColor(e.modelId),
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        estimatedCostUsd: 0,
        latencySum: 0,
      });
    }
    const b = breakdownMap.get(e.modelId);
    b.requests += 1;
    b.inputTokens += e.inputTokens;
    b.outputTokens += e.outputTokens;
    b.totalTokens += e.totalTokens;
    b.estimatedCostUsd += e.estimatedCostUsd;
    b.latencySum += e.latencyMs;
  }

  const modelBreakdown = Array.from(breakdownMap.values())
    .map((b) => ({
      modelId: b.modelId,
      modelName: b.modelName,
      provider: b.provider,
      color: b.color,
      requests: b.requests,
      requestSharePct: summary.totalRequests ? Number(((b.requests / summary.totalRequests) * 100).toFixed(1)) : 0,
      inputTokens: b.inputTokens,
      outputTokens: b.outputTokens,
      totalTokens: b.totalTokens,
      tokenSharePct: summary.totalTokens ? Number(((b.totalTokens / summary.totalTokens) * 100).toFixed(1)) : 0,
      estimatedCostUsd: Number(b.estimatedCostUsd.toFixed(4)),
      avgLatencyMs: b.requests ? Math.round(b.latencySum / b.requests) : 0,
    }))
    .sort((a, b) => b.totalTokens - a.totalTokens);

  // 時間趨勢圖聚合（依每小時或每日）
  const spanDays = (windowInfo.endMs - windowInfo.startMs) / MS_DAY;
  let effectiveGranularity = granularity;
  if (effectiveGranularity === 'auto') {
    effectiveGranularity = spanDays <= 2 ? 'hour' : 'day';
  }
  // 避免區間過大時每小時產生過多點位（超過 7 天自動保護為按日，除非小於等於 7 天）
  if (effectiveGranularity === 'hour' && spanDays > 7.5) {
    effectiveGranularity = 'day';
  }

  const trend = buildTimeSeries(filteredEvents, {
    startMs: windowInfo.startMs,
    endMs: windowInfo.endMs,
    granularity: effectiveGranularity,
    models: modelBreakdown,
  });

  // 明細表搜尋、排序與分頁
  const q = String(search || '').trim().toLowerCase();
  let tableRows = q
    ? filteredEvents.filter((e) =>
        e.modelName.toLowerCase().includes(q) ||
        e.modelId.toLowerCase().includes(q) ||
        e.projectName.toLowerCase().includes(q) ||
        e.taskName.toLowerCase().includes(q) ||
        e.provider.toLowerCase().includes(q) ||
        e.status.toLowerCase().includes(q) ||
        e.source.toLowerCase().includes(q)
      )
    : [...filteredEvents];

  const dir = sortDir === 'asc' ? 1 : -1;
  const sorters = {
    timestamp: (a, b) => (a.timestamp - b.timestamp) * dir,
    modelName: (a, b) => a.modelName.localeCompare(b.modelName, 'zh-Hant') * dir,
    projectName: (a, b) => `${a.projectName} ${a.taskName}`.localeCompare(`${b.projectName} ${b.taskName}`, 'zh-Hant') * dir,
    inputTokens: (a, b) => (a.inputTokens - b.inputTokens) * dir,
    outputTokens: (a, b) => (a.outputTokens - b.outputTokens) * dir,
    totalTokens: (a, b) => (a.totalTokens - b.totalTokens) * dir,
    latencyMs: (a, b) => (a.latencyMs - b.latencyMs) * dir,
    estimatedCostUsd: (a, b) => (a.estimatedCostUsd - b.estimatedCostUsd) * dir,
  };
  tableRows.sort(sorters[sortBy] || sorters.timestamp);

  const safePageSize = Math.min(100, Math.max(5, Number(pageSize) || 15));
  const totalFiltered = tableRows.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / safePageSize));
  const safePage = Math.min(totalPages, Math.max(1, Number(page) || 1));
  const offset = (safePage - 1) * safePageSize;
  const pagedRows = tableRows.slice(offset, offset + safePageSize);

  const limits = computeUsageLimits(store, {
    models: Array.from(selectedSet),
    nowMs,
  });

  return {
    summary: { ...summary, deltas },
    limits,
    availableModels,
    modelBreakdown,
    trend,
    logs: {
      total: totalFiltered,
      page: safePage,
      pageSize: safePageSize,
      totalPages,
      rows: pagedRows,
    },
    meta: {
      range: windowInfo.range,
      startDate: formatLocalDayKey(windowInfo.startMs),
      endDate: formatLocalDayKey(windowInfo.endMs),
      startIso: new Date(windowInfo.startMs).toISOString(),
      endIso: new Date(windowInfo.endMs).toISOString(),
      source,
      granularity: effectiveGranularity,
      requestedGranularity: granularity,
      liveCount: store.countEvents('live'),
      mockCount: store.countEvents('mock'),
      dbPath: store.dbPath,
      language: store.getMeta('ui_language') || 'en',
      generatedAt: new Date(nowMs).toISOString(),
    },
  };
}

function buildTimeSeries(events, { startMs, endMs, granularity, models }) {
  const buckets = [];
  const bucketIndex = new Map();
  const includeDateInHour = endMs - startMs > MS_DAY * 1.1;

  if (granularity === 'hour') {
    const startDate = new Date(startMs);
    startDate.setMinutes(0, 0, 0);
    let cursor = startDate.getTime();
    while (cursor <= endMs) {
      const key = formatLocalHourKey(cursor);
      bucketIndex.set(key, buckets.length);
      buckets.push({
        key,
        label: formatLocalHourLabel(cursor, includeDateInHour),
        timestamp: cursor,
      });
      cursor += MS_HOUR;
    }
  } else {
    const startDate = new Date(startMs);
    startDate.setHours(0, 0, 0, 0);
    let cursor = startDate.getTime();
    while (cursor <= endMs) {
      const key = formatLocalDayKey(cursor);
      bucketIndex.set(key, buckets.length);
      buckets.push({
        key,
        label: formatLocalDayLabel(cursor),
        timestamp: cursor,
      });
      cursor += MS_DAY;
    }
  }

  const len = buckets.length;
  const totalSeries = {
    tokens: new Array(len).fill(0),
    inputTokens: new Array(len).fill(0),
    outputTokens: new Array(len).fill(0),
    requests: new Array(len).fill(0),
    costUsd: new Array(len).fill(0),
  };

  const byModel = {};
  for (const m of models) {
    byModel[m.modelId] = {
      modelId: m.modelId,
      modelName: m.modelName,
      color: m.color,
      tokens: new Array(len).fill(0),
      requests: new Array(len).fill(0),
    };
  }

  for (const e of events) {
    const key = granularity === 'hour' ? formatLocalHourKey(e.timestamp) : formatLocalDayKey(e.timestamp);
    const idx = bucketIndex.get(key);
    if (idx === undefined) continue;

    totalSeries.tokens[idx] += e.totalTokens;
    totalSeries.inputTokens[idx] += e.inputTokens;
    totalSeries.outputTokens[idx] += e.outputTokens;
    totalSeries.requests[idx] += 1;
    totalSeries.costUsd[idx] = Number((totalSeries.costUsd[idx] + e.estimatedCostUsd).toFixed(6));

    if (byModel[e.modelId]) {
      byModel[e.modelId].tokens[idx] += e.totalTokens;
      byModel[e.modelId].requests[idx] += 1;
    }
  }

  return {
    granularity,
    labels: buckets.map((b) => b.label),
    keys: buckets.map((b) => b.key),
    totalSeries,
    byModel,
  };
}

/**
 * 查詢完整未分頁明細供匯出（CSV / JSON）
 */
export function getExportRows(store, options = {}) {
  const { range = '7d', startDate = '', endDate = '', source = 'all', models = [], search = '', nowMs = Date.now() } = options;
  const windowInfo = resolveTimeRange({ range, startDate, endDate, nowMs });
  let rows = store.queryEvents({
    startMs: windowInfo.startMs,
    endMs: windowInfo.endMs,
    source,
    models: Array.isArray(models) ? models.filter(Boolean) : [],
  });
  const q = String(search || '').trim().toLowerCase();
  if (q) {
    rows = rows.filter((e) =>
      e.modelName.toLowerCase().includes(q) ||
      e.projectName.toLowerCase().includes(q) ||
      e.taskName.toLowerCase().includes(q) ||
      e.status.toLowerCase().includes(q)
    );
  }
  return { rows, windowInfo };
}

function escapeCsvCell(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * 將紀錄序列化為含 UTF-8 BOM 的 CSV（確保 Windows Excel 正常顯示繁體中文）
 */
export function serializeToCsv(rows) {
  const headers = [
    '紀錄編號',
    '時間戳記 (ISO)',
    '模型名稱',
    '模型識別碼',
    '供應商',
    '專案名稱',
    '任務名稱',
    'Input Tokens',
    'Output Tokens',
    'Total Tokens',
    '延遲時間 (ms)',
    '預估費用 (USD)',
    '狀態',
    '資料來源',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.id,
        r.isoTime,
        r.modelName,
        r.modelId,
        r.provider,
        r.projectName,
        r.taskName,
        r.inputTokens,
        r.outputTokens,
        r.totalTokens,
        r.latencyMs,
        r.estimatedCostUsd.toFixed(6),
        r.status,
        r.source,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return '\uFEFF' + lines.join('\r\n');
}

export function serializeToJson(rows, meta = {}) {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      count: rows.length,
      meta,
      records: rows,
    },
    null,
    2
  );
}
