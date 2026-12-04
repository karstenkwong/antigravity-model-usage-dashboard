import { estimateCostUsd } from './pricing.mjs';

/**
 * 確定性偽隨機數產生器（Mulberry32），確保模擬數據逼真且可重現
 */
function createRng(seed = 20261204) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MOCK_MODELS = [
  {
    id: 'gemini-3-pro',
    displayName: 'Gemini 3 Pro',
    provider: 'Google',
    weight: 0.28,
    inRange: [2400, 18500],
    outRange: [650, 4200],
    latRange: [1100, 3900],
  },
  {
    id: 'gemini-3-flash',
    displayName: 'Gemini 3 Flash',
    provider: 'Google',
    weight: 0.27,
    inRange: [900, 9200],
    outRange: [280, 2100],
    latRange: [320, 1250],
  },
  {
    id: 'claude-sonnet-4.5',
    displayName: 'Claude Sonnet 4.5',
    provider: 'Anthropic',
    weight: 0.19,
    inRange: [2800, 21000],
    outRange: [800, 4800],
    latRange: [1300, 4400],
  },
  {
    id: 'claude-opus-4.6',
    displayName: 'Claude Opus 4.6',
    provider: 'Anthropic',
    weight: 0.08,
    inRange: [4200, 26000],
    outRange: [1200, 5600],
    latRange: [2400, 7200],
  },
  {
    id: 'gpt-5.2',
    displayName: 'GPT-5.2',
    provider: 'OpenAI',
    weight: 0.11,
    inRange: [1800, 15000],
    outRange: [550, 3600],
    latRange: [1150, 4100],
  },
  {
    id: 'gpt-4.1-mini',
    displayName: 'GPT-4.1 mini',
    provider: 'OpenAI',
    weight: 0.07,
    inRange: [600, 6200],
    outRange: [220, 1600],
    latRange: [280, 1050],
  },
];

const MOCK_TASKS = [
  { project: 'antigravity-console', task: 'Dashboard responsive grid & dark mode refactor' },
  { project: 'antigravity-console', task: 'MCP App message bridge debugging & profiling' },
  { project: 'order-gateway', task: 'OAuth2 token auto-refresh implementation' },
  { project: 'order-gateway', task: 'API rate-limiter middleware unit test coverage' },
  { project: 'analytics-pipeline', task: 'SQLite WAL concurrent query index tuning' },
  { project: 'analytics-pipeline', task: 'Daily CSV export UTF-8 BOM encoding fix' },
  { project: 'design-system', task: 'Typography & chart color palette standardization' },
  { project: 'mobile-companion', task: 'Push notification state machine edge-case fix' },
  { project: 'docs-hub', task: 'Plugin developer guide & SDK code examples' },
  { project: 'billing-engine', task: 'Multi-model token pricing reconciliation script' },
  { project: 'search-indexer', task: 'Semantic vector chunking strategy evaluation' },
  { project: 'devops-toolkit', task: 'CI/CD build cache optimization & script review' },
];

function pickWeighted(rng, items) {
  const total = items.reduce((sum, it) => sum + it.weight, 0);
  let r = rng() * total;
  for (const it of items) {
    r -= it.weight;
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

function randInt(rng, min, max) {
  return Math.round(min + rng() * (max - min));
}

/**
 * 產生過去 N 天逼真的多模型用量模擬數據（含今日各小時分佈）
 * @param {object} [options]
 * @param {number} [options.days=30]
 * @param {number} [options.nowMs]
 */
export function generateMockUsageEvents({ days = 30, nowMs = Date.now() } = {}) {
  const rng = createRng(20261204);
  const events = [];
  const now = new Date(nowMs);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  let seq = 1;

  for (let dayOffset = days - 1; dayOffset >= 0; dayOffset--) {
    const dayBase = todayStart - dayOffset * msPerDay;
    const dateObj = new Date(dayBase);
    const dayOfWeek = dateObj.getDay(); // 0=Sun, 6=Sat
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // 平日請求量較高，且越接近近期略有成長趨勢
    const trendBoost = 1 + ((days - dayOffset) / days) * 0.25;
    const baseCount = isWeekend ? randInt(rng, 4, 8) : randInt(rng, 9, 16);
    const count = dayOffset === 0
      ? Math.max(12, Math.round(baseCount * 1.1))
      : Math.round(baseCount * trendBoost);

    for (let i = 0; i < count; i++) {
      let ts;
      if (dayOffset === 0) {
        // 今日：均勻且帶波峰地分佈在今天 00:00 到現在之間
        const elapsedMs = Math.max(60 * 60 * 1000, nowMs - todayStart);
        const fraction = Math.pow(rng(), 0.85);
        ts = todayStart + Math.floor(fraction * elapsedMs);
      } else {
        // 歷史日期：偏向台灣工作時間 09:00 ~ 22:00
        const hour = rng() < 0.82 ? randInt(rng, 9, 21) : randInt(rng, 0, 23);
        const minute = randInt(rng, 0, 59);
        const second = randInt(rng, 0, 59);
        ts = dayBase + (hour * 3600 + minute * 60 + second) * 1000;
      }

      if (ts > nowMs) ts = nowMs - randInt(rng, 10_000, 300_000);

      const m = pickWeighted(rng, MOCK_MODELS);
      const taskInfo = MOCK_TASKS[Math.floor(rng() * MOCK_TASKS.length)];
      const inputTokens = randInt(rng, m.inRange[0], m.inRange[1]);
      const outputTokens = randInt(rng, m.outRange[0], m.outRange[1]);
      const latencyMs = randInt(rng, m.latRange[0], m.latRange[1]);
      const statusRoll = rng();
      const status = statusRoll < 0.965 ? 'success' : statusRoll < 0.985 ? 'cancelled' : 'error';

      events.push({
        id: `mock_${String(seq++).padStart(4, '0')}`,
        timestamp: ts,
        modelId: m.id,
        modelDisplayName: m.displayName,
        provider: m.provider,
        projectName: taskInfo.project,
        taskName: taskInfo.task,
        conversationId: `conv_mock_${dayOffset}_${Math.floor(i / 2)}`,
        inputTokens,
        outputTokens: status === 'error' ? Math.round(outputTokens * 0.15) : outputTokens,
        latencyMs,
        estimatedCostUsd: estimateCostUsd(
          m.id,
          inputTokens,
          status === 'error' ? Math.round(outputTokens * 0.15) : outputTokens
        ),
        status,
        source: 'mock',
        metadata: { simulated: true },
      });
    }
  }

  return events;
}

/**
 * 若資料庫尚未初始化模擬資料，則自動植入一組供首次開啟儀表板即時預覽
 * @param {import('./storage.mjs').UsageStore} store
 */
export function ensureMockDataSeeded(store) {
  const alreadySeeded = store.getMeta('mock_seeded');
  if (alreadySeeded === 'true') return 0;
  const existingTotal = store.countEvents('all');
  if (existingTotal > 0) {
    store.setMeta('mock_seeded', 'true');
    return 0;
  }
  const mockEvents = generateMockUsageEvents({ days: 30 });
  const inserted = store.insertBatch(mockEvents);
  store.setMeta('mock_seeded', 'true');
  store.setMeta('mock_seeded_at', new Date().toISOString());
  return inserted;
}
