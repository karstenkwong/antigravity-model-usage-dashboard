#!/usr/bin/env node
/**
 * Antigravity Lifecycle Hook - Usage Logger Middleware 攔截腳本
 *
 * 讀取 stdin JSON（camelCase），根據 hookEventName：
 * - PreInvocation：紀錄呼叫起點時間與對話紀錄檔位元組基準
 * - PostInvocation / Stop：計算實測延遲時間、估算增量 Token 並寫入本地 SQLite
 *
 * 設計原則：
 * - 必須極速完成且永不拋錯阻斷使用者對話（任何例外皆吞下並輸出 {}）
 */

import { UsageStore } from '../core/storage.mjs';
import { UsageLoggerMiddleware } from '../core/middleware.mjs';

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8').trim();
}

async function main() {
  let store = null;
  try {
    const raw = await readStdin();
    if (!raw) {
      process.stdout.write('{}\n');
      return;
    }

    const payload = JSON.parse(raw);
    const eventName = payload?.hookEventName || '';

    store = new UsageStore();
    const middleware = new UsageLoggerMiddleware(store, { defaultSource: 'live' });

    if (eventName === 'PreInvocation') {
      middleware.handlePreInvocation(payload);
    } else if (eventName === 'PostInvocation' || eventName === 'Stop') {
      // Stop 事件僅在仍有未結案的 pending invocation 時才寫入，避免與 PostInvocation 重複紀錄
      if (eventName === 'Stop') {
        const convId = payload?.conversationId || 'default-session';
        const row = store.db
          .prepare('SELECT conversation_id FROM pending_invocations WHERE conversation_id = ?')
          .get(String(convId));
        if (row) {
          await middleware.handlePostInvocation(payload);
        }
      } else {
        await middleware.handlePostInvocation(payload);
      }
    }
  } catch {
    // Hook 永不影響主代理執行流程
  } finally {
    try {
      store?.close();
    } catch {}
    process.stdout.write('{}\n');
  }
}

main();
