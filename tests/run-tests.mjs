#!/usr/bin/env node
/**
 * 模型用量監控儀表板 - 自動化驗證測試套件
 * 驗證項目：
 * 1. 核心定價與模型名稱正規化
 * 2. SQLite 儲存層讀寫與交易批次寫入
 * 3. UsageLoggerMiddleware 攔截器管線、wrapModelCall 與 Hook 生命週期（不重複計數）
 * 4. 模擬數據生成與統計引擎（今日/7天/30天/自訂區間、每小時/每日趨勢、搜尋排序分頁、CSV/JSON 匯出）
 * 5. dist/app.html 單檔建置產物大小與內嵌 JavaScript 語法檢查
 * 6. MCP App Stdio Server 端對端 JSON-RPC 2.0 協定測試
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { resolveModelInfo, estimateCostUsd } from '../src/core/pricing.mjs';
import { UsageStore } from '../src/core/storage.mjs';
import { UsageLoggerMiddleware, estimateTokensFromText } from '../src/core/middleware.mjs';
import { generateMockUsageEvents, ensureMockDataSeeded } from '../src/core/mock-data.mjs';
import { computeDashboardPayload, getExportRows, serializeToCsv, serializeToJson } from '../src/core/analytics.mjs';
import { computeUsageLimits, getLimitConfig, saveLimitConfig, saveLimitCalibration, formatResetCountdown, MS_5H, MS_WEEK } from '../src/core/limits.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, '..');

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

async function runAll() {
  console.log('開始執行 Antigravity 模型用量監控儀表板測試套件...\n');

  await test('定價模組：精確識別常見模型與估算 USD 費用', () => {
    const gPro = resolveModelInfo('gemini-3-pro');
    assert.equal(gPro.displayName, 'Gemini 3 Pro');
    assert.equal(gPro.provider, 'Google');

    const cost = estimateCostUsd('gemini-3-pro', 1_000_000, 500_000);
    assert.equal(cost, 6.25);

    const custom = resolveModelInfo('deepseek-r2-custom');
    assert.equal(custom.provider, 'Open Weights');
    assert.ok(custom.color.startsWith('#'));
  });

  await test('Token 估算器：中英文混合文字估算合理', () => {
    const tok = estimateTokensFromText('請幫我重構這個 TypeScript 元件並加上單元測試');
    assert.ok(tok >= 10 && tok <= 40, `預期 10~40，實得 ${tok}`);
  });

  await test('SQLite 儲存層與模擬資料植入：30 天資料與冪等初始化', () => {
    const dir = makeTempDir('mud-store-');
    const store = new UsageStore(dir);
    try {
      const seeded = ensureMockDataSeeded(store);
      assert.ok(seeded > 200, `模擬資料應超過 200 筆，實得 ${seeded}`);
      assert.equal(ensureMockDataSeeded(store), 0, '重複呼叫不應重複植入');

      const all = store.queryEvents({});
      assert.equal(all.length, seeded);
    } finally {
      store.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  await test('UsageLoggerMiddleware：before/after 攔截器、wrapModelCall 與 Hook 防重複', async () => {
    const dir = makeTempDir('mud-mw-');
    const store = new UsageStore(dir);
    try {
      const mw = new UsageLoggerMiddleware(store, { defaultSource: 'live' });
      let afterCount = 0;
      mw.useBefore((evt) => {
        if (evt.taskName === 'SKIP_ME') return null;
        return { ...evt, projectName: `tagged:${evt.projectName}` };
      });
      mw.useAfter(() => {
        afterCount++;
      });

      const skipped = await mw.recordUsage({ model: 'gpt-5.2', taskName: 'SKIP_ME', inputTokens: 100, outputTokens: 50 });
      assert.equal(skipped, null);

      const wrapped = await mw.wrapModelCall(
        { model: 'claude-sonnet-4.5', projectName: 'demo', taskName: '包裝呼叫測試' },
        async () => ({ text: 'ok', usage: { inputTokens: 1200, outputTokens: 350 } })
      );
      assert.equal(wrapped.text, 'ok');
      assert.equal(afterCount, 1);

      const rows = store.queryEvents({ source: 'live' });
      assert.equal(rows.length, 1);
      assert.equal(rows[0].projectName, 'tagged:demo');
      assert.equal(rows[0].inputTokens, 1200);
      assert.equal(rows[0].outputTokens, 350);

      // 測試 PreInvocation -> PostInvocation -> Stop
      mw.handlePreInvocation({
        conversationId: 'conv-hook-1',
        modelName: 'gemini-3-flash',
        workspacePaths: ['C:\\projects\\antigravity-app'],
        lastUserInput: '檢查 API 效能瓶頸',
      });
      const logged = await mw.handlePostInvocation({
        conversationId: 'conv-hook-1',
        hookEventName: 'PostInvocation',
        modelName: 'gemini-3-flash',
        workspacePaths: ['C:\\projects\\antigravity-app'],
        lastUserInput: '檢查 API 效能瓶頸',
      });
      assert.equal(logged.modelId, 'gemini-3-flash');
      assert.ok(logged.latencyMs >= 80);
      // pending 應已被消耗
      const remaining = store.consumeInvocationStart('conv-hook-1');
      assert.equal(remaining, null);
    } finally {
      store.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  await test('統計與分析引擎：區間篩選、每小時/每日趨勢、搜尋排序與 CSV/JSON 匯出', () => {
    const dir = makeTempDir('mud-ana-');
    const store = new UsageStore(dir);
    try {
      const nowMs = Date.now();
      store.insertBatch(generateMockUsageEvents({ days: 30, nowMs }));

      const todayData = computeDashboardPayload(store, { range: 'today', nowMs });
      assert.equal(todayData.trend.granularity, 'hour');
      assert.ok(todayData.summary.totalRequests > 0);
      assert.ok(todayData.modelBreakdown.length >= 2);

      const sevenDay = computeDashboardPayload(store, {
        range: '7d',
        search: 'Gemini',
        sortBy: 'outputTokens',
        sortDir: 'desc',
        page: 1,
        pageSize: 10,
        nowMs,
      });
      assert.equal(sevenDay.trend.granularity, 'day');
      assert.equal(sevenDay.trend.labels.length, 7);
      assert.ok(sevenDay.logs.rows.every((r) => r.modelName.includes('Gemini')));
      for (let i = 1; i < sevenDay.logs.rows.length; i++) {
        assert.ok(sevenDay.logs.rows[i - 1].outputTokens >= sevenDay.logs.rows[i].outputTokens);
      }

      const { rows } = getExportRows(store, { range: '7d', nowMs });
      const csv = serializeToCsv(rows);
      assert.ok(csv.startsWith('\uFEFF'), 'CSV 應包含 UTF-8 BOM 以支援 Windows Excel 繁體中文');
      assert.ok(csv.includes('模型名稱'));

      const jsonText = serializeToJson(rows);
      const parsed = JSON.parse(jsonText);
      assert.equal(parsed.count, rows.length);
    } finally {
      store.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  await test('雙模型池（Gemini / Claude & GPT）5 小時與每週限額：僅計 Live、快照校準、增量扣減與過期自動重置', () => {
    const dir = makeTempDir('mud-limits-');
    const store = new UsageStore(dir);
    try {
      const nowMs = Date.parse('2026-12-04T12:00:00.000Z');
      const hour = 60 * 60 * 1000;
      const day = 24 * hour;

      // 寫入 live 與 mock 事件：mock 事件不應污染任何模型池的限額計算
      store.insertBatch([
        {
          id: 'live_gem_1',
          timestamp: nowMs - 2 * hour,
          modelId: 'gemini-4-neon-high',
          inputTokens: 200_000,
          outputTokens: 100_000,
          estimatedCostUsd: 1.5,
          source: 'live',
        },
        {
          id: 'live_gem_2',
          timestamp: nowMs - 2 * day,
          modelId: 'gemini-3-pro',
          inputTokens: 500_000,
          outputTokens: 100_000,
          estimatedCostUsd: 2.0,
          source: 'live',
        },
        {
          id: 'mock_claude_should_ignore',
          timestamp: nowMs - 1 * hour,
          modelId: 'claude-sonnet-4.5',
          inputTokens: 900_000,
          outputTokens: 100_000,
          estimatedCostUsd: 12.0,
          source: 'mock',
        },
        {
          id: 'live_old_gem_ignored',
          timestamp: nowMs - 8 * day,
          modelId: 'gemini-3-pro',
          inputTokens: 5_000_000,
          outputTokens: 1_000_000,
          estimatedCostUsd: 25.0,
          source: 'live',
        },
      ]);

      // 1) 未校準狀態：Claude & GPT 應忽略 mock 資料並維持 100% left；Gemini 僅計入 live 事件
      const liveEst = computeUsageLimits(store, { nowMs });
      assert.equal(liveEst.source, 'live');
      assert.equal(liveEst.anyCalibrated, false);
      assert.equal(liveEst.pools.claudeGpt.weekly.leftPct, 100);
      assert.equal(liveEst.pools.claudeGpt.fiveHour.leftPct, 100);
      assert.equal(liveEst.pools.claudeGpt.weekly.requests, 0);

      assert.equal(liveEst.pools.gemini.fiveHour.totalTokens, 300_000);
      assert.equal(liveEst.pools.gemini.fiveHour.leftPct, 80); // 300k / 1.5M = 20% used -> 80% left
      assert.equal(liveEst.pools.gemini.weekly.totalTokens, 900_000);
      assert.equal(liveEst.pools.gemini.fiveHour.resetsAtMs, nowMs - 2 * hour + MS_5H);
      assert.equal(liveEst.pools.gemini.weekly.resetsAtMs, nowMs - 2 * day + MS_WEEK);

      // 2) 套用 Antigravity 校準快照（例如 Gemini Weekly 72% left / 5d 18h，5h 80% left / 51m）
      saveLimitCalibration(
        store,
        {
          geminiWeeklyLeftPct: 72,
          geminiWeeklyResetDays: 5,
          geminiWeeklyResetHours: 18,
          gemini5hLeftPct: 80,
          gemini5hResetHours: 0,
          gemini5hResetMinutes: 51,
          claudeGptWeeklyLeftPct: 100,
          claudeGpt5hLeftPct: 100,
        },
        nowMs
      );

      const calibrated = computeUsageLimits(store, { nowMs });
      assert.equal(calibrated.anyCalibrated, true);
      assert.equal(calibrated.pools.gemini.weekly.calibrated, true);
      assert.equal(calibrated.pools.gemini.weekly.leftPct, 72);
      assert.equal(formatResetCountdown(calibrated.pools.gemini.weekly.resetInMs, 'en'), '5d 18h');
      assert.equal(calibrated.pools.gemini.fiveHour.leftPct, 80);
      assert.equal(formatResetCountdown(calibrated.pools.gemini.fiveHour.resetInMs, 'en'), '51m');

      // 3) 校準後新增 live 事件，應平滑扣減剩餘百分比（反推容量：300k / 20% = 1.5M -> 新增 150k 應扣 10% -> 70% left）
      const laterMs = nowMs + 10 * 60 * 1000;
      store.insertEvent({
        id: 'live_gem_post_calib',
        timestamp: laterMs - 60_000,
        modelId: 'gemini-4-neon-high',
        inputTokens: 120_000,
        outputTokens: 30_000,
        source: 'live',
      });
      const afterPostEvent = computeUsageLimits(store, { nowMs: laterMs });
      assert.equal(afterPostEvent.pools.gemini.fiveHour.leftPct, 70);
      assert.equal(afterPostEvent.pools.gemini.fiveHour.deltaRequests, 1);
      assert.equal(formatResetCountdown(afterPostEvent.pools.gemini.fiveHour.resetInMs, 'en'), '41m');

      // 4) 超過 5h 重置時間後，自動重置為 100% left
      const afterResetMs = nowMs + 55 * 60 * 1000;
      const postReset = computeUsageLimits(store, { nowMs: afterResetMs });
      assert.equal(postReset.pools.gemini.fiveHour.calibrationExpired, true);
      assert.equal(postReset.pools.gemini.fiveHour.leftPct, 100);

      // 5) 驗證容量儲存與重設
      const savedCfg = saveLimitConfig(store, {
        metric: 'requests',
        geminiFiveHourRequests: 200,
        claudeGptWeeklyRequests: 300,
      });
      assert.equal(savedCfg.metric, 'requests');
      assert.equal(getLimitConfig(store).pools.gemini.fiveHour.requests, 200);
      assert.equal(getLimitConfig(store).pools.claudeGpt.weekly.requests, 300);

      const resetCfg = saveLimitConfig(store, { resetDefaults: true });
      assert.equal(resetCfg.metric, 'tokens');
      assert.equal(resetCfg.pools.gemini.fiveHour.tokens, 1_500_000);
    } finally {
      store.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  await test('單檔 UI 建置產物 dist/app.html 結構與內嵌腳本語法檢查', () => {
    const htmlPath = path.join(PLUGIN_ROOT, 'dist', 'app.html');
    assert.ok(fs.existsSync(htmlPath), 'dist/app.html 必須存在');
    const html = fs.readFileSync(htmlPath, 'utf8');
    const bytes = Buffer.byteLength(html, 'utf8');
    assert.ok(bytes > 200_000 && bytes < 10 * 1024 * 1024, `HTML 大小應介於 200KB ~ 10MB，實得 ${bytes}`);
    assert.ok(!html.includes('/*__INLINE_'), '不應殘留任何未替換的建置佔位符');
    assert.ok(html.includes('<html lang="en">'), '預設語言應為英文 (en)');
    assert.ok(html.includes('Model Usage Dashboard'));
    assert.ok(html.includes('模型用量監控儀表板'), '應包含繁體中文切換語系');
    assert.ok(html.includes('data-lang="zh-TW"'), '應包含切換繁體中文按鈕');
    assert.ok(html.includes('Gemini Models'), '應包含 Gemini Models 池卡片');
    assert.ok(html.includes('Claude and GPT models'), '應包含 Claude and GPT models 池卡片');
    assert.ok(html.includes('Weekly limit'), '應包含 Weekly limit 列');
    assert.ok(html.includes('5h limit'), '應包含 5h limit 列');
    assert.ok(html.includes('Calibrate'), '應包含同步校準按鈕');
    assert.ok(html.includes('同步校準'), '應包含繁中同步校準語系');

    // 驗證 module script 沒有語法錯誤
    const modMatch = html.match(/<script type="module">([\s\S]*?)<\/script>/);
    assert.ok(modMatch, '應包含 module script 區塊');
    // 使用 vm.Script 檢查語法（因所有 export 已被 build-ui 轉為 const __MCP_SDK__）
    new vm.Script(modMatch[1], { filename: 'dist/app.html#module' });
  });

  await test('MCP App Stdio Server 端對端 JSON-RPC 2.0 協定測試', async () => {
    const dir = makeTempDir('mud-mcp-');
    const serverPath = path.join(PLUGIN_ROOT, 'src', 'server', 'mcp-server.mjs');
    const child = spawn(process.execPath, [serverPath, `--data-dir=${dir}`], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    });

    const pending = new Map();
    let buffer = '';
    child.stdout.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      let nl;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        const msg = JSON.parse(line);
        if (pending.has(msg.id)) {
          pending.get(msg.id)(msg);
          pending.delete(msg.id);
        }
      }
    });

    let nextId = 1;
    function rpc(method, params = {}) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`RPC 逾時：${method}`)), 8000);
        pending.set(id, (msg) => {
          clearTimeout(timer);
          resolve(msg);
        });
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      });
    }

    try {
      const init = await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } });
      assert.equal(init.result.serverInfo.name, 'model-usage-dashboard');
      assert.ok(init.result.capabilities.resources);
      assert.ok(init.result.capabilities.tools);

      const resList = await rpc('resources/list');
      assert.equal(resList.result.resources.length, 1);
      assert.equal(resList.result.resources[0].uri, 'ui://model-usage-dashboard/app.html');
      assert.equal(resList.result.resources[0].mimeType, 'text/html;profile=mcp-app');

      const resRead = await rpc('resources/read', { uri: 'ui://model-usage-dashboard/app.html' });
      assert.equal(resRead.result.contents[0].mimeType, 'text/html;profile=mcp-app');
      assert.ok(resRead.result.contents[0].text.includes('<!DOCTYPE html>'));

      const toolsList = await rpc('tools/list');
      const openTool = toolsList.result.tools.find((t) => t.name === 'open_usage_dashboard');
      assert.ok(openTool, '應暴露 open_usage_dashboard 工具');
      assert.equal(openTool._meta.ui.resourceUri, 'ui://model-usage-dashboard/app.html');
      const epTypes = openTool._meta['com.google.antigravity/ui'].entrypoints.map((e) => e.type);
      assert.deepEqual(epTypes, ['aux_pane', 'global']);

      const appOnlyTool = toolsList.result.tools.find((t) => t.name === 'app_get_dashboard_data');
      assert.deepEqual(appOnlyTool._meta.ui.visibility, ['app']);

      // 空參數呼叫（模擬側邊欄 / 全頁入口開啟）
      const opened = await rpc('tools/call', { name: 'open_usage_dashboard', arguments: {} });
      assert.ok(!opened.result.isError);
      assert.ok(opened.result.structuredContent.summary.totalRequests > 0);
      assert.equal(opened.result.structuredContent.meta.language, 'en');
      assert.ok(opened.result.structuredContent.limits?.pools?.gemini, '應包含 Gemini 模型池限額');
      assert.ok(opened.result.structuredContent.limits?.pools?.claudeGpt, '應包含 Claude & GPT 模型池限額');
      // 僅有模擬資料時，Live-only 限額應為 100% left
      assert.equal(opened.result.structuredContent.limits.pools.claudeGpt.weekly.leftPct, 100);
      assert.equal(opened.result.structuredContent.limits.pools.claudeGpt.fiveHour.leftPct, 100);
      assert.ok(opened.result.content[0].text.includes('Gemini Models'), '摘要文字應包含 Gemini Models');
      assert.ok(opened.result.content[0].text.includes('Claude and GPT models'), '摘要文字應包含 Claude and GPT models');

      // 驗證 calibrate_usage_limits 工具同步 Antigravity 快照
      const calibratedRpc = await rpc('tools/call', {
        name: 'calibrate_usage_limits',
        arguments: {
          geminiWeeklyLeftPct: 72,
          geminiWeeklyResetDays: 5,
          geminiWeeklyResetHours: 18,
          gemini5hLeftPct: 80,
          gemini5hResetMinutes: 51,
        },
      });
      assert.ok(!calibratedRpc.result.isError);
      assert.equal(calibratedRpc.result.structuredContent.limits.pools.gemini.weekly.leftPct, 72);
      assert.equal(calibratedRpc.result.structuredContent.limits.pools.gemini.fiveHour.leftPct, 80);

      // 驗證 set_usage_limits 工具設定並持久化容量門檻
      const updatedLimits = await rpc('tools/call', {
        name: 'set_usage_limits',
        arguments: {
          metric: 'requests',
          geminiFiveHourRequests: 150,
          claudeGptWeeklyRequests: 350,
        },
      });
      assert.ok(!updatedLimits.result.isError);
      assert.equal(updatedLimits.result.structuredContent.config.metric, 'requests');
      assert.equal(updatedLimits.result.structuredContent.config.pools.gemini.fiveHour.requests, 150);
      assert.equal(updatedLimits.result.structuredContent.config.pools.claudeGpt.weekly.requests, 350);

      const summaryAfterLimit = await rpc('tools/call', { name: 'get_usage_summary', arguments: {} });
      assert.ok(!summaryAfterLimit.result.isError);
      assert.equal(summaryAfterLimit.result.structuredContent.limits.metric, 'requests');
      assert.equal(summaryAfterLimit.result.structuredContent.limits.pools.gemini.weekly.leftPct, 72);

      // 切換語系至繁體中文並驗證持久化
      const switched = await rpc('tools/call', { name: 'app_set_language', arguments: { language: 'zh-TW' } });
      assert.ok(!switched.result.isError);
      assert.equal(switched.result.structuredContent.language, 'zh-TW');
      const reopened = await rpc('tools/call', { name: 'app_get_dashboard_data', arguments: {} });
      assert.equal(reopened.result.structuredContent.meta.language, 'zh-TW');

      // 透過工具寫入新事件
      const logged = await rpc('tools/call', {
        name: 'log_model_usage',
        arguments: {
          model: 'gemini-3-pro',
          projectName: 'e2e-project',
          taskName: '端對端驗證寫入',
          inputTokens: 2500,
          outputTokens: 750,
          latencyMs: 920,
        },
      });
      assert.ok(!logged.result.isError);
      assert.equal(logged.result.structuredContent.totalTokens, 3250);

      // 匯出 CSV 與 JSON
      const expCsv = await rpc('tools/call', { name: 'app_export_usage', arguments: { format: 'csv', range: '7d' } });
      assert.ok(fs.existsSync(expCsv.result.structuredContent.filePath));
      const expJson = await rpc('tools/call', { name: 'app_export_usage', arguments: { format: 'json', range: '7d' } });
      assert.ok(fs.existsSync(expJson.result.structuredContent.filePath));
    } finally {
      await new Promise((resolve) => {
        if (child.exitCode !== null || child.killed) return resolve();
        child.once('exit', resolve);
        child.stdin.end();
        setTimeout(() => {
          try {
            child.kill();
          } catch {}
        }, 400);
      });
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  console.log(`\n測試完成：共通過 ${passed} 項測試。`);
}

runAll();
