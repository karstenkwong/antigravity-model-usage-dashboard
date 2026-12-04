#!/usr/bin/env node
/**
 * Antigravity 模型用量監控儀表板 - MCP App Stdio Server
 *
 * 遵循 MCP (2025-03-26) 與 MCP Apps (SEP-1865) 協定：
 * - 透過 `ui://model-usage-dashboard/app.html` (`text/html;profile=mcp-app`) 提供單檔自包含儀表板 UI
 * - 透過 `com.google.antigravity/ui.entrypoints` 同時掛載於側邊欄分頁 (aux_pane) 與全頁側導覽列 (global)
 * - 提供 app-only 工具供前端即時查詢篩選、管理模擬資料、寫入測試事件與匯出 CSV/JSON
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

import { UsageStore, resolveDefaultDataDir } from '../core/storage.mjs';
import { UsageLoggerMiddleware } from '../core/middleware.mjs';
import { ensureMockDataSeeded, generateMockUsageEvents } from '../core/mock-data.mjs';
import { computeDashboardPayload, getExportRows, serializeToCsv, serializeToJson } from '../core/analytics.mjs';
import { computeUsageLimits, saveLimitConfig, saveLimitCalibration, formatResetCountdown } from '../core/limits.mjs';
import { MODEL_CATALOG } from '../core/pricing.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, '..', '..');

const APP_URI = 'ui://model-usage-dashboard/app.html';
const APP_MIME_TYPE = 'text/html;profile=mcp-app';

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--data-dir=')) {
      opts.dataDir = arg.slice('--data-dir='.length);
    } else if (arg === '--data-dir' && argv[i + 1]) {
      opts.dataDir = argv[++i];
    } else if (arg.startsWith('--html=')) {
      opts.htmlPath = arg.slice('--html='.length);
    }
  }
  return opts;
}

const cliOpts = parseArgs(process.argv.slice(2));
const DATA_DIR = cliOpts.dataDir || resolveDefaultDataDir();
const store = new UsageStore(DATA_DIR);
const middleware = new UsageLoggerMiddleware(store, { defaultSource: 'live' });

// 首次啟動自動植入一組 30 天模擬資料，確保開啟儀表板即可完整預覽
ensureMockDataSeeded(store);

function loadAppHtml() {
  const htmlPath = cliOpts.htmlPath || process.env.USAGE_DASHBOARD_HTML || path.join(PLUGIN_ROOT, 'dist', 'app.html');
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`找不到儀表板 HTML 建置產物：${htmlPath}，請先執行 agy-node scripts/build-ui.mjs`);
  }
  return fs.readFileSync(htmlPath, 'utf8');
}

const TOOLS = [
  {
    name: 'open_usage_dashboard',
    title: '模型用量儀表板',
    description:
      '開啟 Antigravity 模型用量監控儀表板（支援側邊欄分頁與全頁檢視），即時顯示 5 小時限額與每週限額（5h / Weekly Limit）進度，並分析各 AI 模型的請求次數、Input/Output Token 消耗、時間趨勢、延遲與預估花費。所有參數皆為選填。',
    inputSchema: {
      type: 'object',
      properties: {
        range: {
          type: 'string',
          enum: ['today', '7d', '30d', 'custom'],
          description: '時間範圍篩選：today（今日）、7d（過去 7 天）、30d（過去 30 天）、custom（自訂區間）',
        },
        startDate: {
          type: 'string',
          description: '自訂起始日期（YYYY-MM-DD），當 range 為 custom 時生效',
        },
        endDate: {
          type: 'string',
          description: '自訂結束日期（YYYY-MM-DD），當 range 為 custom 時生效',
        },
        source: {
          type: 'string',
          enum: ['all', 'live', 'mock'],
          description: '資料來源：all（全部）、live（僅即時攔截／API）、mock（僅模擬資料）',
        },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: {
        resourceUri: APP_URI,
        visibility: ['model', 'app'],
      },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: 'Model Usage Dashboard' },
          { type: 'global', title: 'Model Usage Dashboard' },
        ],
      },
    },
  },
  {
    name: 'get_usage_summary',
    title: '查詢模型用量摘要',
    description: '查詢指定時間範圍內各 AI 模型的請求次數、Token 消耗量、平均延遲、預估總費用摘要，以及 5 小時與每週限額（5h / Weekly Limit）使用狀態。',
    inputSchema: {
      type: 'object',
      properties: {
        range: { type: 'string', enum: ['today', '7d', '30d', 'custom'] },
        startDate: { type: 'string' },
        endDate: { type: 'string' },
        source: { type: 'string', enum: ['all', 'live', 'mock'] },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: { visibility: ['model', 'app'] },
    },
  },
  {
    name: 'log_model_usage',
    title: '記錄模型用量事件',
    description: '透過 UsageLoggerMiddleware 寫入一筆 AI 模型呼叫用量紀錄（可用於整合外部工具或手動測試）。',
    inputSchema: {
      type: 'object',
      required: ['model', 'inputTokens', 'outputTokens'],
      properties: {
        model: { type: 'string', description: '模型名稱或識別碼，例如 gemini-3-pro、claude-sonnet-4.5、gpt-5.2' },
        projectName: { type: 'string', description: '專案名稱' },
        taskName: { type: 'string', description: '任務或對話名稱' },
        inputTokens: { type: 'number', description: '輸入 Token 數' },
        outputTokens: { type: 'number', description: '輸出 Token 數' },
        latencyMs: { type: 'number', description: '延遲時間（毫秒）' },
        status: { type: 'string', enum: ['success', 'error', 'cancelled'] },
        source: { type: 'string', enum: ['live', 'api', 'mock'] },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: { visibility: ['model', 'app'] },
    },
  },
  {
    name: 'app_get_dashboard_data',
    title: '取得儀表板完整統計資料（App 專用）',
    description: '供前端儀表板即時篩選、排序、分頁與切換時間顆粒度使用。',
    inputSchema: {
      type: 'object',
      properties: {
        range: { type: 'string', enum: ['today', '7d', '30d', 'custom'] },
        startDate: { type: 'string' },
        endDate: { type: 'string' },
        source: { type: 'string', enum: ['all', 'live', 'mock'] },
        models: { type: 'array', items: { type: 'string' } },
        search: { type: 'string' },
        sortBy: { type: 'string' },
        sortDir: { type: 'string', enum: ['asc', 'desc'] },
        page: { type: 'number' },
        pageSize: { type: 'number' },
        granularity: { type: 'string', enum: ['auto', 'hour', 'day'] },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: { visibility: ['app'] },
    },
  },
  {
    name: 'app_export_usage',
    title: '匯出模型用量報表（App 專用）',
    description: '將目前篩選後的詳細紀錄匯出為 CSV 或 JSON，並同步寫入插件資料目錄 exports/。',
    inputSchema: {
      type: 'object',
      required: ['format'],
      properties: {
        format: { type: 'string', enum: ['csv', 'json'] },
        range: { type: 'string', enum: ['today', '7d', '30d', 'custom'] },
        startDate: { type: 'string' },
        endDate: { type: 'string' },
        source: { type: 'string', enum: ['all', 'live', 'mock'] },
        models: { type: 'array', items: { type: 'string' } },
        search: { type: 'string' },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: { visibility: ['app'] },
    },
  },
  {
    name: 'app_manage_mock_data',
    title: '管理模擬資料與測試事件（App 專用）',
    description: '重建模擬資料、清除模擬資料、或即時寫入一筆模擬即時攔截事件供測試。',
    inputSchema: {
      type: 'object',
      required: ['action'],
      properties: {
        action: { type: 'string', enum: ['reset_mock', 'clear_mock', 'clear_live', 'inject_sample'] },
        model: { type: 'string' },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: { visibility: ['app'] },
    },
  },
  {
    name: 'app_get_pricing_catalog',
    title: '取得模型費率參考表（App 專用）',
    description: '回傳內建模型每百萬 Token 計費標準。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    _meta: {
      ui: { visibility: ['app'] },
    },
  },
  {
    name: 'app_set_language',
    title: 'Set dashboard UI language (App Only)',
    description: 'Persists the user-selected dashboard UI language (en or zh-TW) in local SQLite metadata.',
    inputSchema: {
      type: 'object',
      required: ['language'],
      properties: {
        language: { type: 'string', enum: ['en', 'zh-TW'] },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: { visibility: ['app'] },
    },
  },
  {
    name: 'set_usage_limits',
    title: '設定 5 小時與每週限額容量',
    description:
      '設定或重設模型用量儀表板各模型池（Gemini Models / Claude & GPT）的 5 小時限額與每週限額本地容量門檻，支援切換計量單位（tokens / requests / cost）並持久化於本地 SQLite。',
    inputSchema: {
      type: 'object',
      properties: {
        metric: {
          type: 'string',
          enum: ['tokens', 'requests', 'cost'],
          description: '限額計量單位：tokens、requests 或 cost (USD)',
        },
        fiveHourTokens: { type: 'number', description: 'Gemini 5 小時 Token 容量' },
        fiveHourRequests: { type: 'number', description: 'Gemini 5 小時請求次數容量' },
        fiveHourCostUsd: { type: 'number', description: 'Gemini 5 小時費用容量（USD）' },
        weeklyTokens: { type: 'number', description: 'Gemini 每週（7 天）Token 容量' },
        weeklyRequests: { type: 'number', description: 'Gemini 每週（7 天）請求次數容量' },
        weeklyCostUsd: { type: 'number', description: 'Gemini 每週（7 天）費用容量（USD）' },
        geminiFiveHourTokens: { type: 'number', description: 'Gemini Models 5 小時 Token 容量' },
        geminiFiveHourRequests: { type: 'number', description: 'Gemini Models 5 小時請求次數容量' },
        geminiFiveHourCostUsd: { type: 'number', description: 'Gemini Models 5 小時費用容量（USD）' },
        geminiWeeklyTokens: { type: 'number', description: 'Gemini Models 每週 Token 容量' },
        geminiWeeklyRequests: { type: 'number', description: 'Gemini Models 每週請求次數容量' },
        geminiWeeklyCostUsd: { type: 'number', description: 'Gemini Models 每週費用容量（USD）' },
        claudeGptFiveHourTokens: { type: 'number', description: 'Claude & GPT 5 小時 Token 容量' },
        claudeGptFiveHourRequests: { type: 'number', description: 'Claude & GPT 5 小時請求次數容量' },
        claudeGptFiveHourCostUsd: { type: 'number', description: 'Claude & GPT 5 小時費用容量（USD）' },
        claudeGptWeeklyTokens: { type: 'number', description: 'Claude & GPT 每週 Token 容量' },
        claudeGptWeeklyRequests: { type: 'number', description: 'Claude & GPT 每週請求次數容量' },
        claudeGptWeeklyCostUsd: { type: 'number', description: 'Claude & GPT 每週費用容量（USD）' },
        resetDefaults: { type: 'boolean', description: '若為 true，重設為預設限額容量' },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: { visibility: ['model', 'app'] },
    },
  },
  {
    name: 'calibrate_usage_limits',
    title: '校準 Antigravity 限額快照',
    description:
      '將 Antigravity 原生 Usage 視窗顯示的剩餘百分比（% left）與重置倒數時間（如 Gemini Weekly 72% left, Resets in 5d 18h；5h 80% left, Resets in 51m）同步校準至儀表板，並自動依後續即時用量推算剩餘額度。',
    inputSchema: {
      type: 'object',
      properties: {
        geminiWeeklyLeftPct: { type: 'number', description: 'Gemini Models 每週限額剩餘百分比 (0-100)' },
        geminiWeeklyResetDays: { type: 'number', description: 'Gemini 每週限額重置倒數：天數' },
        geminiWeeklyResetHours: { type: 'number', description: 'Gemini 每週限額重置倒數：小時' },
        geminiWeeklyResetMinutes: { type: 'number', description: 'Gemini 每週限額重置倒數：分鐘' },
        gemini5hLeftPct: { type: 'number', description: 'Gemini Models 5 小時限額剩餘百分比 (0-100)' },
        gemini5hResetHours: { type: 'number', description: 'Gemini 5 小時限額重置倒數：小時' },
        gemini5hResetMinutes: { type: 'number', description: 'Gemini 5 小時限額重置倒數：分鐘' },
        claudeGptWeeklyLeftPct: { type: 'number', description: 'Claude & GPT 每週限額剩餘百分比 (0-100)' },
        claudeGptWeeklyResetDays: { type: 'number', description: 'Claude & GPT 每週限額重置倒數：天數' },
        claudeGptWeeklyResetHours: { type: 'number', description: 'Claude & GPT 每週限額重置倒數：小時' },
        claudeGptWeeklyResetMinutes: { type: 'number', description: 'Claude & GPT 每週限額重置倒數：分鐘' },
        claudeGpt5hLeftPct: { type: 'number', description: 'Claude & GPT 5 小時限額剩餘百分比 (0-100)' },
        claudeGpt5hResetHours: { type: 'number', description: 'Claude & GPT 5 小時限額重置倒數：小時' },
        claudeGpt5hResetMinutes: { type: 'number', description: 'Claude & GPT 5 小時限額重置倒數：分鐘' },
        clearCalibration: { type: 'boolean', description: '若為 true，清除所有校準快照並回復純本地即時估算' },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: { visibility: ['model', 'app'] },
    },
  },
];

function formatPoolWindowLine(label, win) {
  if (!win) return '';
  const resetStr = win.resetsAtMs
    ? `Resets in ${formatResetCountdown(win.resetInMs, 'en')}`
    : 'Full quota';
  const tag = win.calibrated ? 'Calibrated' : 'Live Est.';
  return `  - ${label}: ${win.leftPct}% left (${resetStr} | ${tag})`;
}

function formatTextSummary(payload) {
  const { summary, limits, modelBreakdown, meta } = payload;
  const topModels = modelBreakdown
    .slice(0, 4)
    .map(
      (m) =>
        `- ${m.modelName}：${m.requests} 次請求（${m.requestSharePct}%），Token ${m.totalTokens.toLocaleString('en-US')}（${m.tokenSharePct}%），預估 $${m.estimatedCostUsd.toFixed(4)}`
    )
    .join('\n');

  const limitLines = limits?.pools
    ? [
        '',
        '限額狀態（僅計入 Live 即時用量）：',
        '• Gemini Models：',
        formatPoolWindowLine('Weekly limit (每週限額)', limits.pools.gemini.weekly),
        formatPoolWindowLine('5h limit (5 小時限額)', limits.pools.gemini.fiveHour),
        '• Claude and GPT models：',
        formatPoolWindowLine('Weekly limit (每週限額)', limits.pools.claudeGpt.weekly),
        formatPoolWindowLine('5h limit (5 小時限額)', limits.pools.claudeGpt.fiveHour),
      ]
    : [];

  return [
    `模型用量摘要（${meta.startDate} ~ ${meta.endDate}｜來源：${meta.source}）`,
    `• 總請求次數：${summary.totalRequests.toLocaleString('en-US')} 次（成功率 ${summary.successRate}%）`,
    `• 總 Token 消耗：${summary.totalTokens.toLocaleString('en-US')}（Input: ${summary.inputTokens.toLocaleString('en-US')} / Output: ${summary.outputTokens.toLocaleString('en-US')}）`,
    `• 預估總費用：$${summary.estimatedCostUsd.toFixed(4)} USD`,
    `• 平均延遲：${summary.avgLatencyMs} ms`,
    ...limitLines,
    topModels ? `\n主要模型分佈：\n${topModels}` : '\n目前篩選條件下尚無模型紀錄。',
  ].join('\n');
}

async function handleToolCall(name, args = {}) {
  switch (name) {
    case 'open_usage_dashboard': {
      const payload = computeDashboardPayload(store, {
        range: args.range || '7d',
        startDate: args.startDate || '',
        endDate: args.endDate || '',
        source: args.source || 'all',
        page: 1,
        pageSize: 15,
      });
      return {
        content: [{ type: 'text', text: formatTextSummary(payload) }],
        structuredContent: payload,
      };
    }

    case 'get_usage_summary': {
      const payload = computeDashboardPayload(store, {
        range: args.range || '7d',
        startDate: args.startDate || '',
        endDate: args.endDate || '',
        source: args.source || 'all',
        page: 1,
        pageSize: 10,
      });
      return {
        content: [{ type: 'text', text: formatTextSummary(payload) }],
        structuredContent: {
          summary: payload.summary,
          limits: payload.limits,
          modelBreakdown: payload.modelBreakdown,
          meta: payload.meta,
        },
      };
    }

    case 'log_model_usage': {
      const saved = await middleware.recordUsage({
        model: args.model,
        projectName: args.projectName || 'Antigravity 工作區',
        taskName: args.taskName || '手動紀錄的模型呼叫',
        inputTokens: args.inputTokens,
        outputTokens: args.outputTokens,
        latencyMs: args.latencyMs ?? 850,
        status: args.status || 'success',
        source: args.source || 'api',
      });
      return {
        content: [
          {
            type: 'text',
            text: `已寫入模型用量紀錄：${saved.modelName}（Input ${saved.inputTokens} / Output ${saved.outputTokens} Tokens，預估費用 $${saved.estimatedCostUsd.toFixed(5)} USD）`,
          },
        ],
        structuredContent: saved,
      };
    }

    case 'app_get_dashboard_data': {
      const payload = computeDashboardPayload(store, args);
      return {
        content: [{ type: 'text', text: `已載入 ${payload.logs.total} 筆紀錄` }],
        structuredContent: payload,
      };
    }

    case 'app_export_usage': {
      const format = args.format === 'json' ? 'json' : 'csv';
      const { rows, windowInfo } = getExportRows(store, args);
      const exportDir = path.join(DATA_DIR, 'exports');
      fs.mkdirSync(exportDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = `antigravity-model-usage-${stamp}.${format}`;
      const filePath = path.join(exportDir, filename);

      const content =
        format === 'csv'
          ? serializeToCsv(rows)
          : serializeToJson(rows, {
              range: windowInfo.range,
              startIso: new Date(windowInfo.startMs).toISOString(),
              endIso: new Date(windowInfo.endMs).toISOString(),
              source: args.source || 'all',
            });

      fs.writeFileSync(filePath, content, 'utf8');

      // 避免超過回傳大小上限：若文字超過 512KB，僅回傳前段預覽並提供檔案路徑
      const maxInline = 512 * 1024;
      const truncated = content.length > maxInline;
      const resultData = {
        format,
        filename,
        filePath,
        mimeType: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8',
        count: rows.length,
        truncated,
        content: truncated ? content.slice(0, maxInline) : content,
      };
      return {
        content: [{ type: 'text', text: `已匯出 ${rows.length} 筆紀錄至 ${filePath}` }],
        structuredContent: resultData,
      };
    }

    case 'app_manage_mock_data': {
      const action = args.action;
      let message = '';
      if (action === 'reset_mock') {
        store.clearBySource('mock');
        const inserted = store.insertBatch(generateMockUsageEvents({ days: 30 }));
        store.setMeta('mock_seeded', 'true');
        message = `已重建 ${inserted} 筆過去 30 天模擬資料`;
      } else if (action === 'clear_mock') {
        const removed = store.clearBySource('mock');
        store.setMeta('mock_seeded', 'true');
        message = `已清除 ${removed} 筆模擬資料`;
      } else if (action === 'clear_live') {
        const removed = store.clearBySource('live');
        message = `已清除 ${removed} 筆即時紀錄`;
      } else if (action === 'inject_sample') {
        const models = ['gemini-3-pro', 'gemini-3-flash', 'claude-sonnet-4.5', 'gpt-5.2', 'claude-opus-4.6'];
        const picked = args.model || models[Math.floor(Math.random() * models.length)];
        const inTok = Math.round(1800 + Math.random() * 9500);
        const outTok = Math.round(450 + Math.random() * 2800);
        const lat = Math.round(420 + Math.random() * 2400);
        const saved = await middleware.recordUsage({
          model: picked,
          projectName: 'antigravity-live-demo',
          taskName: 'Live middleware test invocation (Usage Logger)',
          inputTokens: inTok,
          outputTokens: outTok,
          latencyMs: lat,
          status: 'success',
          source: 'live',
          metadata: { injectedFromDashboard: true },
        });
        message = `Logged live event: ${saved.modelName} (${saved.totalTokens.toLocaleString('en-US')} Tokens)`;
      } else {
        throw new Error(`不支援的操作：${action}`);
      }
      return {
        content: [{ type: 'text', text: message }],
        structuredContent: { ok: true, message },
      };
    }

    case 'app_get_pricing_catalog': {
      return {
        content: [{ type: 'text', text: `共 ${MODEL_CATALOG.length} 種預設模型費率` }],
        structuredContent: { models: MODEL_CATALOG },
      };
    }

    case 'app_set_language': {
      const lang = args.language === 'zh-TW' ? 'zh-TW' : 'en';
      store.setMeta('ui_language', lang);
      return {
        content: [{ type: 'text', text: `UI language updated to ${lang}` }],
        structuredContent: { ok: true, language: lang },
      };
    }

    case 'set_usage_limits': {
      const config = saveLimitConfig(store, args);
      const limits = computeUsageLimits(store, { config });
      return {
        content: [
          {
            type: 'text',
            text: [
              `Updated local usage limit capacities (metric: ${config.metric}):`,
              'Gemini Models:',
              formatPoolWindowLine('Weekly limit', limits.pools.gemini.weekly),
              formatPoolWindowLine('5h limit', limits.pools.gemini.fiveHour),
              'Claude and GPT models:',
              formatPoolWindowLine('Weekly limit', limits.pools.claudeGpt.weekly),
              formatPoolWindowLine('5h limit', limits.pools.claudeGpt.fiveHour),
            ].join('\n'),
          },
        ],
        structuredContent: { ok: true, config, limits },
      };
    }

    case 'calibrate_usage_limits': {
      const calibration = saveLimitCalibration(store, args);
      const limits = computeUsageLimits(store, { calibration });
      return {
        content: [
          {
            type: 'text',
            text: args.clearCalibration
              ? 'Cleared Antigravity quota calibration; reverted to live local estimates.'
              : [
                  'Calibrated Antigravity usage quota snapshot:',
                  'Gemini Models:',
                  formatPoolWindowLine('Weekly limit', limits.pools.gemini.weekly),
                  formatPoolWindowLine('5h limit', limits.pools.gemini.fiveHour),
                  'Claude and GPT models:',
                  formatPoolWindowLine('Weekly limit', limits.pools.claudeGpt.weekly),
                  formatPoolWindowLine('5h limit', limits.pools.claudeGpt.fiveHour),
                ].join('\n'),
          },
        ],
        structuredContent: { ok: true, calibration, limits },
      };
    }

    default:
      throw new Error(`未知的工具名稱：${name}`);
  }
}

function sendResponse(obj) {
  process.stdout.write(JSON.stringify(obj) + '\n');
}

function sendError(id, code, message, data) {
  sendResponse({
    jsonrpc: '2.0',
    id: id ?? null,
    error: data !== undefined ? { code, message, data } : { code, message },
  });
}

async function handleRequest(msg) {
  const { id, method, params } = msg;

  // 通知訊息（無 id）不回傳回應
  if (id === undefined || id === null) {
    return;
  }

  try {
    switch (method) {
      case 'initialize': {
        const requestedVersion = params?.protocolVersion || '2025-03-26';
        sendResponse({
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: requestedVersion,
            capabilities: {
              tools: { listChanged: false },
              resources: { listChanged: false },
            },
            serverInfo: {
              name: 'model-usage-dashboard',
              version: '1.0.0',
            },
          },
        });
        return;
      }

      case 'ping': {
        sendResponse({ jsonrpc: '2.0', id, result: {} });
        return;
      }

      case 'resources/list': {
        sendResponse({
          jsonrpc: '2.0',
          id,
          result: {
            resources: [
              {
                uri: APP_URI,
                name: '模型用量監控儀表板',
                description: 'Antigravity AI 模型用量監控與分析互動式儀表板 UI',
                mimeType: APP_MIME_TYPE,
                _meta: {
                  ui: {
                    prefersBorder: false,
                  },
                },
              },
            ],
          },
        });
        return;
      }

      case 'resources/templates/list': {
        sendResponse({ jsonrpc: '2.0', id, result: { resourceTemplates: [] } });
        return;
      }

      case 'resources/read': {
        const uri = params?.uri;
        if (uri !== APP_URI) {
          sendError(id, -32602, `找不到指定的資源 URI：${uri}`);
          return;
        }
        const html = loadAppHtml();
        sendResponse({
          jsonrpc: '2.0',
          id,
          result: {
            contents: [
              {
                uri: APP_URI,
                mimeType: APP_MIME_TYPE,
                text: html,
                _meta: {
                  ui: {
                    prefersBorder: false,
                  },
                },
              },
            ],
          },
        });
        return;
      }

      case 'tools/list': {
        sendResponse({
          jsonrpc: '2.0',
          id,
          result: { tools: TOOLS },
        });
        return;
      }

      case 'tools/call': {
        const toolName = params?.name;
        const toolArgs = params?.arguments || {};
        try {
          const result = await handleToolCall(toolName, toolArgs);
          sendResponse({ jsonrpc: '2.0', id, result });
        } catch (err) {
          sendResponse({
            jsonrpc: '2.0',
            id,
            result: {
              isError: true,
              content: [{ type: 'text', text: `工具執行失敗：${err.message || err}` }],
            },
          });
        }
        return;
      }

      default: {
        sendError(id, -32601, `不支援的方法：${method}`);
        return;
      }
    }
  } catch (err) {
    sendError(id, -32603, err.message || '內部伺服器錯誤');
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    sendError(null, -32700, `JSON 解析錯誤：${err.message}`);
    return;
  }
  handleRequest(parsed).catch((err) => {
    process.stderr.write(`[model-usage-dashboard] 未預期錯誤: ${err.stack || err}\n`);
  });
});

rl.on('close', () => {
  try {
    store.close();
  } catch {}
  process.exit(0);
});
