import { getModelColor } from './pricing.mjs';

export const MS_MINUTE = 60 * 1000;
export const MS_HOUR = 60 * MS_MINUTE;
export const MS_5H = 5 * MS_HOUR;
export const MS_DAY = 24 * MS_HOUR;
export const MS_WEEK = 7 * MS_DAY;

export const VALID_LIMIT_METRICS = ['tokens', 'requests', 'cost'];

export const DEFAULT_LIMIT_CONFIG = {
  metric: 'tokens',
  // Pool-specific local capacities (used when uncalibrated or as fallback burn capacity)
  pools: {
    gemini: {
      fiveHour: {
        tokens: 1_500_000,
        requests: 120,
        costUsd: 15.0,
      },
      weekly: {
        tokens: 12_000_000,
        requests: 900,
        costUsd: 100.0,
      },
    },
    claudeGpt: {
      fiveHour: {
        tokens: 800_000,
        requests: 60,
        costUsd: 15.0,
      },
      weekly: {
        tokens: 6_000_000,
        requests: 450,
        costUsd: 100.0,
      },
    },
  },
  // Legacy top-level caps kept in sync for backwards compatibility
  fiveHour: {
    tokens: 1_500_000,
    requests: 120,
    costUsd: 15.0,
  },
  weekly: {
    tokens: 12_000_000,
    requests: 900,
    costUsd: 100.0,
  },
};

const CONFIG_META_KEY = 'usage_limits_config_v2';
const CALIBRATION_META_KEY = 'usage_limits_calibration_v1';

/**
 * Classify a usage event into Antigravity's two quota pools:
 * - 'gemini': Google / Gemini / Antigravity Auto models
 * - 'claudeGpt': Anthropic (Claude) & OpenAI (GPT / o-series) models
 * - 'other': Custom or local open-weight models
 */
export function classifyModelPool(event) {
  const provider = String(event?.provider || '').toLowerCase();
  const modelId = String(event?.modelId || event?.model_id || '').toLowerCase();
  const modelName = String(event?.modelName || event?.model_name || '').toLowerCase();
  const combined = `${provider} ${modelId} ${modelName}`;

  if (
    provider === 'google' ||
    provider === 'antigravity' ||
    /\b(gemini|gemma|palm|antigravity-auto)\b/.test(combined) ||
    modelId.startsWith('gemini')
  ) {
    return 'gemini';
  }
  if (
    provider === 'anthropic' ||
    provider === 'openai' ||
    /\b(claude|gpt|chatgpt|o1|o3|o4|sonnet|opus|haiku)\b/.test(combined) ||
    modelId.startsWith('claude') ||
    modelId.startsWith('gpt')
  ) {
    return 'claudeGpt';
  }
  return 'other';
}

function sanitizePositiveNumber(val, fallback, { decimals = 0 } = {}) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return decimals > 0 ? Number(n.toFixed(decimals)) : Math.round(n);
}

function sanitizePct(val, fallback = null) {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Number(Math.min(100, Math.max(0, n)).toFixed(1));
}

function normalizeWindowCaps(raw = {}, defaults) {
  return {
    tokens: sanitizePositiveNumber(raw?.tokens, defaults.tokens),
    requests: sanitizePositiveNumber(raw?.requests, defaults.requests),
    costUsd: sanitizePositiveNumber(raw?.costUsd, defaults.costUsd, { decimals: 2 }),
  };
}

export function normalizeLimitConfig(raw = {}) {
  const metric = VALID_LIMIT_METRICS.includes(raw?.metric)
    ? raw.metric
    : DEFAULT_LIMIT_CONFIG.metric;

  const rawGemini = raw?.pools?.gemini || {};
  const rawClaudeGpt = raw?.pools?.claudeGpt || {};

  // Support flat legacy fields (fiveHourTokens, etc.) by applying to Gemini/default pool
  const legacyFh = {
    tokens: raw?.fiveHourTokens ?? raw?.fiveHour?.tokens,
    requests: raw?.fiveHourRequests ?? raw?.fiveHour?.requests,
    costUsd: raw?.fiveHourCostUsd ?? raw?.fiveHour?.costUsd,
  };
  const legacyWk = {
    tokens: raw?.weeklyTokens ?? raw?.weekly?.tokens,
    requests: raw?.weeklyRequests ?? raw?.weekly?.requests,
    costUsd: raw?.weeklyCostUsd ?? raw?.weekly?.costUsd,
  };

  const geminiFh = normalizeWindowCaps(
    {
      tokens: rawGemini?.fiveHour?.tokens ?? legacyFh.tokens,
      requests: rawGemini?.fiveHour?.requests ?? legacyFh.requests,
      costUsd: rawGemini?.fiveHour?.costUsd ?? legacyFh.costUsd,
    },
    DEFAULT_LIMIT_CONFIG.pools.gemini.fiveHour
  );
  const geminiWk = normalizeWindowCaps(
    {
      tokens: rawGemini?.weekly?.tokens ?? legacyWk.tokens,
      requests: rawGemini?.weekly?.requests ?? legacyWk.requests,
      costUsd: rawGemini?.weekly?.costUsd ?? legacyWk.costUsd,
    },
    DEFAULT_LIMIT_CONFIG.pools.gemini.weekly
  );

  const claudeGptFh = normalizeWindowCaps(
    rawClaudeGpt?.fiveHour || {},
    DEFAULT_LIMIT_CONFIG.pools.claudeGpt.fiveHour
  );
  const claudeGptWk = normalizeWindowCaps(
    rawClaudeGpt?.weekly || {},
    DEFAULT_LIMIT_CONFIG.pools.claudeGpt.weekly
  );

  return {
    metric,
    pools: {
      gemini: { fiveHour: geminiFh, weekly: geminiWk },
      claudeGpt: { fiveHour: claudeGptFh, weekly: claudeGptWk },
    },
    fiveHour: { ...geminiFh },
    weekly: { ...geminiWk },
  };
}

export function getLimitConfig(store) {
  const raw = store.getMeta(CONFIG_META_KEY);
  if (!raw) {
    return normalizeLimitConfig(DEFAULT_LIMIT_CONFIG);
  }
  try {
    return normalizeLimitConfig(JSON.parse(raw));
  } catch {
    return normalizeLimitConfig(DEFAULT_LIMIT_CONFIG);
  }
}

export function saveLimitConfig(store, patch = {}) {
  if (patch?.resetDefaults) {
    const defaults = normalizeLimitConfig(DEFAULT_LIMIT_CONFIG);
    store.setMeta(CONFIG_META_KEY, JSON.stringify(defaults));
    return defaults;
  }

  const current = getLimitConfig(store);
  const nextGeminiFh = {
    tokens: patch.geminiFiveHourTokens ?? patch.pools?.gemini?.fiveHour?.tokens ?? patch.fiveHourTokens ?? patch.fiveHour?.tokens ?? current.pools.gemini.fiveHour.tokens,
    requests: patch.geminiFiveHourRequests ?? patch.pools?.gemini?.fiveHour?.requests ?? patch.fiveHourRequests ?? patch.fiveHour?.requests ?? current.pools.gemini.fiveHour.requests,
    costUsd: patch.geminiFiveHourCostUsd ?? patch.pools?.gemini?.fiveHour?.costUsd ?? patch.fiveHourCostUsd ?? patch.fiveHour?.costUsd ?? current.pools.gemini.fiveHour.costUsd,
  };
  const nextGeminiWk = {
    tokens: patch.geminiWeeklyTokens ?? patch.pools?.gemini?.weekly?.tokens ?? patch.weeklyTokens ?? patch.weekly?.tokens ?? current.pools.gemini.weekly.tokens,
    requests: patch.geminiWeeklyRequests ?? patch.pools?.gemini?.weekly?.requests ?? patch.weeklyRequests ?? patch.weekly?.requests ?? current.pools.gemini.weekly.requests,
    costUsd: patch.geminiWeeklyCostUsd ?? patch.pools?.gemini?.weekly?.costUsd ?? patch.weeklyCostUsd ?? patch.weekly?.costUsd ?? current.pools.gemini.weekly.costUsd,
  };
  const nextClaudeFh = {
    tokens: patch.claudeGptFiveHourTokens ?? patch.pools?.claudeGpt?.fiveHour?.tokens ?? current.pools.claudeGpt.fiveHour.tokens,
    requests: patch.claudeGptFiveHourRequests ?? patch.pools?.claudeGpt?.fiveHour?.requests ?? current.pools.claudeGpt.fiveHour.requests,
    costUsd: patch.claudeGptFiveHourCostUsd ?? patch.pools?.claudeGpt?.fiveHour?.costUsd ?? current.pools.claudeGpt.fiveHour.costUsd,
  };
  const nextClaudeWk = {
    tokens: patch.claudeGptWeeklyTokens ?? patch.pools?.claudeGpt?.weekly?.tokens ?? current.pools.claudeGpt.weekly.tokens,
    requests: patch.claudeGptWeeklyRequests ?? patch.pools?.claudeGpt?.weekly?.requests ?? current.pools.claudeGpt.weekly.requests,
    costUsd: patch.claudeGptWeeklyCostUsd ?? patch.pools?.claudeGpt?.weekly?.costUsd ?? current.pools.claudeGpt.weekly.costUsd,
  };

  const merged = normalizeLimitConfig({
    metric: patch.metric ?? current.metric,
    pools: {
      gemini: { fiveHour: nextGeminiFh, weekly: nextGeminiWk },
      claudeGpt: { fiveHour: nextClaudeFh, weekly: nextClaudeWk },
    },
  });

  store.setMeta(CONFIG_META_KEY, JSON.stringify(merged));
  return merged;
}

function emptyCalibration() {
  return {
    gemini: { weekly: null, fiveHour: null },
    claudeGpt: { weekly: null, fiveHour: null },
  };
}

function normalizeWindowCalibration(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const leftPct = sanitizePct(entry.leftPct, null);
  if (leftPct === null) return null;
  const calibratedAtMs = Number(entry.calibratedAtMs);
  if (!Number.isFinite(calibratedAtMs)) return null;
  const resetsAtMs =
    entry.resetsAtMs !== null && entry.resetsAtMs !== undefined && Number.isFinite(Number(entry.resetsAtMs))
      ? Math.round(Number(entry.resetsAtMs))
      : null;
  return {
    leftPct,
    resetsAtMs,
    calibratedAtMs: Math.round(calibratedAtMs),
  };
}

export function getLimitCalibration(store) {
  const raw = store.getMeta(CALIBRATION_META_KEY);
  if (!raw) return emptyCalibration();
  try {
    const parsed = JSON.parse(raw);
    return {
      gemini: {
        weekly: normalizeWindowCalibration(parsed?.gemini?.weekly),
        fiveHour: normalizeWindowCalibration(parsed?.gemini?.fiveHour),
      },
      claudeGpt: {
        weekly: normalizeWindowCalibration(parsed?.claudeGpt?.weekly),
        fiveHour: normalizeWindowCalibration(parsed?.claudeGpt?.fiveHour),
      },
    };
  } catch {
    return emptyCalibration();
  }
}

function computeResetMsFromOffset({ days = 0, hours = 0, minutes = 0, totalMinutes = null, resetsAtMs = null }, nowMs) {
  if (resetsAtMs !== null && resetsAtMs !== undefined && Number.isFinite(Number(resetsAtMs))) {
    return Math.round(Number(resetsAtMs));
  }
  if (totalMinutes !== null && totalMinutes !== undefined && Number.isFinite(Number(totalMinutes))) {
    const m = Math.max(0, Number(totalMinutes));
    return m > 0 ? Math.round(nowMs + m * MS_MINUTE) : null;
  }
  const d = Math.max(0, Number(days) || 0);
  const h = Math.max(0, Number(hours) || 0);
  const min = Math.max(0, Number(minutes) || 0);
  const offsetMs = d * MS_DAY + h * MS_HOUR + min * MS_MINUTE;
  return offsetMs > 0 ? Math.round(nowMs + offsetMs) : null;
}

/**
 * Save a user-provided Antigravity usage calibration snapshot into SQLite.
 * @param {import('./storage.mjs').UsageStore} store
 * @param {object} input
 * @param {number} [nowMs]
 */
export function saveLimitCalibration(store, input = {}, nowMs = Date.now()) {
  if (input?.clearCalibration) {
    const cleared = emptyCalibration();
    store.setMeta(CALIBRATION_META_KEY, JSON.stringify(cleared));
    return cleared;
  }

  const current = getLimitCalibration(store);
  const next = {
    gemini: { ...current.gemini },
    claudeGpt: { ...current.claudeGpt },
  };

  function applySlot(poolKey, winKey, directObj, flatLeftPct, flatReset) {
    if (directObj === null) {
      next[poolKey][winKey] = null;
      return;
    }
    const leftPctVal = directObj?.leftPct ?? flatLeftPct;
    if (leftPctVal === undefined || leftPctVal === '') return;
    const leftPct = sanitizePct(leftPctVal, null);
    if (leftPct === null) return;

    const resetsAtMs = computeResetMsFromOffset(
      {
        days: directObj?.resetDays ?? flatReset.days,
        hours: directObj?.resetHours ?? flatReset.hours,
        minutes: directObj?.resetMinutes ?? flatReset.minutes,
        totalMinutes: directObj?.resetTotalMinutes ?? flatReset.totalMinutes,
        resetsAtMs: directObj?.resetsAtMs,
      },
      nowMs
    );

    next[poolKey][winKey] = {
      leftPct,
      resetsAtMs,
      calibratedAtMs: Math.round(nowMs),
    };
  }

  applySlot(
    'gemini',
    'weekly',
    input?.gemini?.weekly,
    input.geminiWeeklyLeftPct,
    {
      days: input.geminiWeeklyResetDays,
      hours: input.geminiWeeklyResetHours,
      minutes: input.geminiWeeklyResetMinutes,
      totalMinutes: input.geminiWeeklyResetTotalMinutes,
    }
  );

  applySlot(
    'gemini',
    'fiveHour',
    input?.gemini?.fiveHour,
    input.gemini5hLeftPct,
    {
      days: 0,
      hours: input.gemini5hResetHours,
      minutes: input.gemini5hResetMinutes,
      totalMinutes: input.gemini5hResetTotalMinutes,
    }
  );

  applySlot(
    'claudeGpt',
    'weekly',
    input?.claudeGpt?.weekly,
    input.claudeGptWeeklyLeftPct,
    {
      days: input.claudeGptWeeklyResetDays,
      hours: input.claudeGptWeeklyResetHours,
      minutes: input.claudeGptWeeklyResetMinutes,
      totalMinutes: input.claudeGptWeeklyResetTotalMinutes,
    }
  );

  applySlot(
    'claudeGpt',
    'fiveHour',
    input?.claudeGpt?.fiveHour,
    input.claudeGpt5hLeftPct,
    {
      days: 0,
      hours: input.claudeGpt5hResetHours,
      minutes: input.claudeGpt5hResetMinutes,
      totalMinutes: input.claudeGpt5hResetTotalMinutes,
    }
  );

  store.setMeta(CALIBRATION_META_KEY, JSON.stringify(next));
  return next;
}

function resolveStatusFromLeftPct(leftPct) {
  if (leftPct <= 0) return 'exceeded';
  if (leftPct <= 10) return 'critical';
  if (leftPct <= 30) return 'warning';
  return 'ok';
}

function sumEventsMetric(events, metric) {
  let requests = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let estimatedCostUsd = 0;
  let oldestTs = Infinity;
  const modelMap = new Map();

  for (const e of events) {
    requests += 1;
    inputTokens += e.inputTokens;
    outputTokens += e.outputTokens;
    estimatedCostUsd += e.estimatedCostUsd;
    if (e.timestamp < oldestTs) oldestTs = e.timestamp;

    if (!modelMap.has(e.modelId)) {
      modelMap.set(e.modelId, {
        modelId: e.modelId,
        modelName: e.modelName,
        color: getModelColor(e.modelId),
        requests: 0,
        totalTokens: 0,
        estimatedCostUsd: 0,
      });
    }
    const m = modelMap.get(e.modelId);
    m.requests += 1;
    m.totalTokens += e.totalTokens;
    m.estimatedCostUsd += e.estimatedCostUsd;
  }

  const totalTokens = inputTokens + outputTokens;
  const costRounded = Number(estimatedCostUsd.toFixed(4));
  const used =
    metric === 'requests'
      ? requests
      : metric === 'cost'
        ? costRounded
        : totalTokens;

  const topModels = Array.from(modelMap.values())
    .map((m) => {
      const val =
        metric === 'requests'
          ? m.requests
          : metric === 'cost'
            ? Number(m.estimatedCostUsd.toFixed(4))
            : m.totalTokens;
      return {
        modelId: m.modelId,
        modelName: m.modelName,
        color: m.color,
        requests: m.requests,
        totalTokens: m.totalTokens,
        estimatedCostUsd: Number(m.estimatedCostUsd.toFixed(4)),
        sharePct: used > 0 ? Number(((val / used) * 100).toFixed(1)) : 0,
      };
    })
    .sort((a, b) => b.sharePct - a.sharePct || b.totalTokens - a.totalTokens)
    .slice(0, 3);

  return {
    requests,
    inputTokens,
    outputTokens,
    totalTokens,
    estimatedCostUsd: costRounded,
    used,
    oldestTs: requests > 0 && Number.isFinite(oldestTs) ? oldestTs : null,
    topModels,
  };
}

function buildPoolWindowUsage(eventsInWindow, { windowMs, caps, metric, calibration, nowMs }) {
  const configuredCap =
    metric === 'requests' ? caps.requests : metric === 'cost' ? caps.costUsd : caps.tokens;

  const allStats = sumEventsMetric(eventsInWindow, metric);

  let calibrated = false;
  let calibrationExpired = false;
  let leftPct;
  let usedPct;
  let resetsAtMs = null;
  let resetInMs = 0;
  let effectiveCap = configuredCap;
  let calibratedAtMs = null;
  let deltaRequests = 0;
  let deltaTokens = 0;
  let windowStats = allStats;

  if (calibration && Number.isFinite(calibration.leftPct)) {
    calibratedAtMs = calibration.calibratedAtMs;
    const hasResetDeadline = Number.isFinite(calibration.resetsAtMs);

    if (hasResetDeadline && nowMs >= calibration.resetsAtMs) {
      // The calibrated window already reset! Only count live usage since the reset boundary.
      calibrationExpired = true;
      const postResetEvents = eventsInWindow.filter((e) => e.timestamp >= calibration.resetsAtMs);
      windowStats = sumEventsMetric(postResetEvents, metric);
      const rawUsedPct = configuredCap > 0 ? (windowStats.used / configuredCap) * 100 : 0;
      usedPct = Number(Math.min(100, Math.max(0, rawUsedPct)).toFixed(1));
      leftPct = Number(Math.max(0, 100 - usedPct).toFixed(1));
      if (windowStats.oldestTs !== null) {
        resetsAtMs = windowStats.oldestTs + windowMs;
        resetInMs = Math.max(0, resetsAtMs - nowMs);
      }
    } else {
      calibrated = true;
      const preCalibEvents = eventsInWindow.filter((e) => e.timestamp <= calibration.calibratedAtMs);
      const postCalibEvents = eventsInWindow.filter((e) => e.timestamp > calibration.calibratedAtMs);
      const preStats = sumEventsMetric(preCalibEvents, metric);
      const postStats = sumEventsMetric(postCalibEvents, metric);

      deltaRequests = postStats.requests;
      deltaTokens = postStats.totalTokens;

      // Auto-calibrate effective burn capacity from local usage observed before snapshot when possible
      const usedAtCalibPct = Math.max(0, 100 - calibration.leftPct);
      if (usedAtCalibPct >= 1 && preStats.used > 0) {
        const inferredCap = preStats.used / (usedAtCalibPct / 100);
        if (Number.isFinite(inferredCap) && inferredCap > 0) {
          effectiveCap = inferredCap;
        }
      }

      const deltaPct = effectiveCap > 0 ? (postStats.used / effectiveCap) * 100 : 0;
      leftPct = Number(Math.min(100, Math.max(0, calibration.leftPct - deltaPct)).toFixed(1));
      usedPct = Number((100 - leftPct).toFixed(1));

      if (hasResetDeadline) {
        resetsAtMs = calibration.resetsAtMs;
        resetInMs = Math.max(0, resetsAtMs - nowMs);
      } else if (postStats.oldestTs !== null && leftPct < 100) {
        resetsAtMs = postStats.oldestTs + windowMs;
        resetInMs = Math.max(0, resetsAtMs - nowMs);
      } else if (allStats.oldestTs !== null && leftPct < 100) {
        resetsAtMs = allStats.oldestTs + windowMs;
        resetInMs = Math.max(0, resetsAtMs - nowMs);
      }
    }
  } else {
    // Pure live-only rolling estimate (no calibration snapshot)
    const rawUsedPct = configuredCap > 0 ? (allStats.used / configuredCap) * 100 : 0;
    usedPct = Number(Math.max(0, rawUsedPct).toFixed(1));
    leftPct = Number(Math.min(100, Math.max(0, 100 - rawUsedPct)).toFixed(1));
    if (allStats.oldestTs !== null) {
      resetsAtMs = allStats.oldestTs + windowMs;
      resetInMs = Math.max(0, resetsAtMs - nowMs);
    }
  }

  const clampedUsedPct = Math.min(100, Math.max(0, usedPct));
  const status = resolveStatusFromLeftPct(leftPct);
  const remaining = Math.max(
    0,
    Number((configuredCap - windowStats.used).toFixed(metric === 'cost' ? 4 : 0))
  );

  return {
    windowMs,
    metric,
    calibrated,
    calibrationExpired,
    calibratedAtMs,
    deltaRequests,
    deltaTokens,
    leftPct,
    remainingPct: leftPct,
    usedPct,
    clampedPct: clampedUsedPct,
    exceeded: leftPct <= 0,
    status,
    used: windowStats.used,
    limit: configuredCap,
    remaining,
    requests: windowStats.requests,
    inputTokens: windowStats.inputTokens,
    outputTokens: windowStats.outputTokens,
    totalTokens: windowStats.totalTokens,
    estimatedCostUsd: windowStats.estimatedCostUsd,
    oldestEventMs: windowStats.oldestTs,
    resetsAtMs,
    resetsAtIso: resetsAtMs ? new Date(resetsAtMs).toISOString() : null,
    resetInMs,
    topModels: windowStats.topModels,
  };
}

/**
 * Compute Antigravity-aligned two-pool (Gemini Models & Claude and GPT models)
 * 5-hour and Weekly quota limits using LIVE events only (never mock data).
 *
 * @param {import('./storage.mjs').UsageStore} store
 * @param {object} [options]
 */
export function computeUsageLimits(store, options = {}) {
  const {
    models = [],
    nowMs = Date.now(),
    config = null,
    calibration = null,
  } = options;

  const cfg = config ? normalizeLimitConfig(config) : getLimitConfig(store);
  const calib = calibration || getLimitCalibration(store);
  const selectedModels = Array.isArray(models) ? models.filter(Boolean) : [];

  // IMPORTANT: Quota limits ALWAYS use live/api events only — never seeded mock data.
  const weekEvents = store.queryEvents({
    startMs: nowMs - MS_WEEK,
    endMs: nowMs,
    source: 'live',
    models: selectedModels,
  });

  const fiveHourStartMs = nowMs - MS_5H;

  const geminiWeekEvents = [];
  const gemini5hEvents = [];
  const claudeGptWeekEvents = [];
  const claudeGpt5hEvents = [];
  const all5hEvents = [];

  for (const e of weekEvents) {
    const in5h = e.timestamp >= fiveHourStartMs;
    if (in5h) all5hEvents.push(e);

    const pool = classifyModelPool(e);
    if (pool === 'gemini') {
      geminiWeekEvents.push(e);
      if (in5h) gemini5hEvents.push(e);
    } else if (pool === 'claudeGpt') {
      claudeGptWeekEvents.push(e);
      if (in5h) claudeGpt5hEvents.push(e);
    }
  }

  const geminiWeekly = buildPoolWindowUsage(geminiWeekEvents, {
    windowMs: MS_WEEK,
    caps: cfg.pools.gemini.weekly,
    metric: cfg.metric,
    calibration: calib.gemini.weekly,
    nowMs,
  });
  const geminiFiveHour = buildPoolWindowUsage(gemini5hEvents, {
    windowMs: MS_5H,
    caps: cfg.pools.gemini.fiveHour,
    metric: cfg.metric,
    calibration: calib.gemini.fiveHour,
    nowMs,
  });

  const claudeGptWeekly = buildPoolWindowUsage(claudeGptWeekEvents, {
    windowMs: MS_WEEK,
    caps: cfg.pools.claudeGpt.weekly,
    metric: cfg.metric,
    calibration: calib.claudeGpt.weekly,
    nowMs,
  });
  const claudeGptFiveHour = buildPoolWindowUsage(claudeGpt5hEvents, {
    windowMs: MS_5H,
    caps: cfg.pools.claudeGpt.fiveHour,
    metric: cfg.metric,
    calibration: calib.claudeGpt.fiveHour,
    nowMs,
  });

  const anyCalibrated = Boolean(
    geminiWeekly.calibrated ||
      geminiFiveHour.calibrated ||
      claudeGptWeekly.calibrated ||
      claudeGptFiveHour.calibrated
  );

  // Also expose combined live 5h & weekly summary for backwards compatibility
  const combined5h = buildPoolWindowUsage(all5hEvents, {
    windowMs: MS_5H,
    caps: cfg.fiveHour,
    metric: cfg.metric,
    calibration: null,
    nowMs,
  });
  const combinedWeek = buildPoolWindowUsage(weekEvents, {
    windowMs: MS_WEEK,
    caps: cfg.weekly,
    metric: cfg.metric,
    calibration: null,
    nowMs,
  });

  return {
    metric: cfg.metric,
    source: 'live',
    anyCalibrated,
    config: cfg,
    calibration: calib,
    filteredByModels: selectedModels.length > 0,
    modelFilterCount: selectedModels.length,
    computedAt: new Date(nowMs).toISOString(),
    pools: {
      gemini: {
        id: 'gemini',
        name: 'Gemini Models',
        weekly: geminiWeekly,
        fiveHour: geminiFiveHour,
      },
      claudeGpt: {
        id: 'claudeGpt',
        name: 'Claude and GPT models',
        weekly: claudeGptWeekly,
        fiveHour: claudeGptFiveHour,
      },
    },
    fiveHour: combined5h,
    weekly: combinedWeek,
  };
}

/**
 * Format duration in milliseconds to Antigravity-style compact countdown (e.g. "5d 18h", "51m")
 * @param {number} ms
 * @param {'en'|'zh-TW'} [lang='en']
 */
export function formatResetCountdown(ms, lang = 'en') {
  const safeMs = Math.max(0, Number(ms) || 0);
  const totalMinutes = Math.ceil(safeMs / MS_MINUTE);
  if (totalMinutes <= 0) return lang === 'zh-TW' ? '即將重置' : 'Resetting now';

  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const mins = totalMinutes % 60;

  if (lang === 'zh-TW') {
    if (days > 0) return hours > 0 ? `${days} 天 ${hours} 小時` : `${days} 天`;
    if (hours > 0) return mins > 0 ? `${hours} 小時 ${mins} 分` : `${hours} 小時`;
    return `${mins} 分鐘`;
  }

  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  return `${mins}m`;
}
