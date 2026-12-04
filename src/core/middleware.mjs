import fs from 'node:fs';
import path from 'node:path';
import { resolveModelInfo, estimateCostUsd } from './pricing.mjs';

/**
 * 中日韓與英文混合文字的 Token 估算器
 * （當底層宿主尚未暴露精確 API Token 數值時作為降級估算用）
 * @param {string} text
 * @returns {number}
 */
export function estimateTokensFromText(text) {
  if (!text || typeof text !== 'string') return 0;
  let cjkChars = 0;
  let otherChars = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (
      (code >= 0x4e00 && code <= 0x9fff) ||
      (code >= 0x3400 && code <= 0x4dbf) ||
      (code >= 0x3040 && code <= 0x30ff) ||
      (code >= 0xac00 && code <= 0xd7af)
    ) {
      cjkChars++;
    } else {
      otherChars++;
    }
  }
  // CJK 約 1.5 字元/token，拉丁文字與程式碼約 4 字元/token
  return Math.max(1, Math.round(cjkChars / 1.5 + otherChars / 4));
}

/**
 * 從 Antigravity Hook Payload 擷取專案名稱
 * @param {object} payload
 */
export function extractProjectName(payload) {
  const ws = Array.isArray(payload?.workspacePaths) && payload.workspacePaths[0];
  const candidate = ws || payload?.cwd || '';
  if (!candidate) return '未指定工作區';
  const base = path.basename(candidate.replace(/[\\/]+$/, ''));
  return base || '未指定工作區';
}

/**
 * Usage Logger Middleware（資料攔截器／紀錄器中介層）
 *
 * 介面規範：
 * - 支援註冊 `beforeRecord(event)` 與 `afterRecord(savedEvent)` 攔截器管線
 * - 支援高階包裝 `wrapModelCall(context, asyncFn)` 自動計時並攔截模型呼叫結果
 * - 支援 Antigravity Lifecycle Hooks (`handlePreInvocation` / `handlePostInvocation`)
 * - 支援透過外部 API / MCP Tool 直接寫入精確用量 (`recordUsage`)
 */
export class UsageLoggerMiddleware {
  /**
   * @param {import('./storage.mjs').UsageStore} store
   * @param {object} [options]
   */
  constructor(store, options = {}) {
    this.store = store;
    this.beforeHooks = [];
    this.afterHooks = [];
    this.defaultSource = options.defaultSource || 'live';
  }

  /**
   * 註冊前置攔截器（可用於欄位補全、敏資遮罩，回傳 null/false 可略過該筆紀錄）
   * @param {(event: object) => object | null | false | Promise<object | null | false>} interceptor
   */
  useBefore(interceptor) {
    if (typeof interceptor === 'function') this.beforeHooks.push(interceptor);
    return this;
  }

  /**
   * 註冊後置攔截器（可用於預算告警、即時推送等副作用）
   * @param {(saved: object) => void | Promise<void>} interceptor
   */
  useAfter(interceptor) {
    if (typeof interceptor === 'function') this.afterHooks.push(interceptor);
    return this;
  }

  /**
   * 紀錄一筆模型呼叫用量（完整經過中介層管線）
   * @param {object} rawEvent
   */
  async recordUsage(rawEvent) {
    const info = resolveModelInfo(rawEvent.modelId || rawEvent.modelName || rawEvent.model);
    const inputTokens = Math.max(0, Math.round(Number(rawEvent.inputTokens) || 0));
    const outputTokens = Math.max(0, Math.round(Number(rawEvent.outputTokens) || 0));

    let event = {
      id: rawEvent.id,
      timestamp: rawEvent.timestamp || Date.now(),
      modelId: info.id,
      modelDisplayName: rawEvent.modelDisplayName || info.displayName,
      provider: rawEvent.provider || info.provider,
      projectName: rawEvent.projectName || '預設工作區',
      taskName: rawEvent.taskName || '模型推理呼叫',
      conversationId: rawEvent.conversationId || '',
      inputTokens,
      outputTokens,
      latencyMs: Math.max(0, Math.round(Number(rawEvent.latencyMs) || 0)),
      estimatedCostUsd:
        rawEvent.estimatedCostUsd !== undefined
          ? Number(rawEvent.estimatedCostUsd)
          : estimateCostUsd(info.id, inputTokens, outputTokens),
      status: rawEvent.status || 'success',
      source: rawEvent.source || this.defaultSource,
      metadata: rawEvent.metadata || {},
    };

    for (const hook of this.beforeHooks) {
      const next = await hook(event);
      if (next === null || next === false) return null;
      if (next && typeof next === 'object') event = next;
    }

    const saved = this.store.insertEvent(event);

    for (const hook of this.afterHooks) {
      try {
        await hook(saved);
      } catch {
        // 後置攔截器不中斷主流程
      }
    }

    return saved;
  }

  /**
   * 高階函式包裝器：攔截任意非同步模型呼叫並自動記錄延遲與 Token
   * @template T
   * @param {object} context - { model, projectName, taskName, conversationId, promptText, extractUsage }
   * @param {() => Promise<T>} fn
   * @returns {Promise<T>}
   */
  async wrapModelCall(context, fn) {
    const startedAt = Date.now();
    let status = 'success';
    let result;
    let thrownError = null;

    try {
      result = await fn();
      return result;
    } catch (err) {
      status = 'error';
      thrownError = err;
      throw err;
    } finally {
      const latencyMs = Date.now() - startedAt;
      const extracted =
        typeof context.extractUsage === 'function' && result
          ? context.extractUsage(result)
          : result?.usage || {};

      const inputTokens =
        Number(extracted.inputTokens ?? extracted.promptTokens ?? extracted.prompt_tokens) ||
        estimateTokensFromText(context.promptText || '');
      const outputTokens =
        Number(extracted.outputTokens ?? extracted.completionTokens ?? extracted.completion_tokens) ||
        estimateTokensFromText(typeof result === 'string' ? result : JSON.stringify(result || ''));

      await this.recordUsage({
        model: context.model,
        projectName: context.projectName,
        taskName: context.taskName,
        conversationId: context.conversationId,
        inputTokens,
        outputTokens,
        latencyMs,
        status,
        source: context.source || 'api',
        metadata: {
          exactUsage: Boolean(extracted.inputTokens || extracted.promptTokens || extracted.prompt_tokens),
          error: thrownError ? String(thrownError.message || thrownError) : undefined,
        },
      });
    }
  }

  /**
   * Antigravity PreInvocation Hook 處理函式：紀錄開始時間與對話紀錄檔大小基準
   * @param {object} payload
   */
  handlePreInvocation(payload) {
    const conversationId = payload?.conversationId || 'default-session';
    let transcriptSize = 0;
    if (payload?.transcriptPath && fs.existsSync(payload.transcriptPath)) {
      try {
        transcriptSize = fs.statSync(payload.transcriptPath).size;
      } catch {}
    }
    this.store.recordInvocationStart({
      conversationId,
      startedAt: Date.now(),
      modelName: payload?.modelName || 'auto',
      projectName: extractProjectName(payload),
      lastUserInput: payload?.lastUserInput || '',
      transcriptSize,
    });
  }

  /**
   * Antigravity PostInvocation / Stop Hook 處理函式：計算延遲與估算增量 Token 並寫入 SQLite
   * @param {object} payload
   */
  async handlePostInvocation(payload) {
    const conversationId = payload?.conversationId || 'default-session';
    const pending = this.store.consumeInvocationStart(conversationId);
    const now = Date.now();
    const latencyMs = pending ? Math.max(80, now - pending.started_at) : 650;

    let currentSize = 0;
    let deltaText = '';
    if (payload?.transcriptPath && fs.existsSync(payload.transcriptPath)) {
      try {
        const stat = fs.statSync(payload.transcriptPath);
        currentSize = stat.size;
        const startOffset = pending ? Math.min(pending.transcript_size, currentSize) : Math.max(0, currentSize - 4096);
        const bytesToRead = Math.min(32768, Math.max(0, currentSize - startOffset));
        if (bytesToRead > 0) {
          const fd = fs.openSync(payload.transcriptPath, 'r');
          try {
            const buf = Buffer.alloc(bytesToRead);
            fs.readSync(fd, buf, 0, bytesToRead, startOffset);
            deltaText = buf.toString('utf8');
          } finally {
            fs.closeSync(fd);
          }
        }
      } catch {}
    }

    const userInput = payload?.lastUserInput || pending?.last_user_input || '';
    // 若尚未取得原生 API 精確計數，依對話紀錄增量與輸入長度估算 Input / Output Token
    // 註：transcript.jsonl 包含大量 JSON 結構與快取前綴，避免每回合重複累加膨脹，採合理上限估算增量上下文
    const baseContextTokens = Math.min(18000, Math.max(250, Math.round((pending?.transcript_size || 1200) / 16)));
    const inputTokens = baseContextTokens + estimateTokensFromText(userInput);
    const outputTokens = Math.max(64, Math.round(estimateTokensFromText(deltaText) * 0.55) || 180);

    const status =
      payload?.terminationReason === 'ERROR' || payload?.error
        ? 'error'
        : payload?.terminationReason === 'USER_CANCELED'
          ? 'cancelled'
          : 'success';

    const taskLabel = userInput
      ? userInput.replace(/\s+/g, ' ').trim().slice(0, 48)
      : `對話回合 #${payload?.invocationNum || payload?.executionNum || 1}`;

    return this.recordUsage({
      timestamp: now,
      model: payload?.modelName || pending?.model_name || 'auto',
      projectName: extractProjectName(payload) || pending?.project_name || '預設工作區',
      taskName: taskLabel,
      conversationId,
      inputTokens,
      outputTokens,
      latencyMs,
      status,
      source: 'live',
      metadata: {
        hookEvent: payload?.hookEventName || 'PostInvocation',
        estimated: true,
        terminationReason: payload?.terminationReason || '',
      },
    });
  }
}
