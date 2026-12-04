/**
 * 模型定價表、模型名稱標準化與動態配色工具
 * 價格單位：美元 / 每百萬 Token (USD per 1M tokens)
 */

export const MODEL_CATALOG = [
  {
    id: 'gemini-3-pro',
    displayName: 'Gemini 3 Pro',
    provider: 'Google',
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    color: '#4285F4',
    matchers: [/gemini[-_\s]?3[-_\s]?pro/i, /gemini[-_\s]?4/i],
  },
  {
    id: 'gemini-3-flash',
    displayName: 'Gemini 3 Flash',
    provider: 'Google',
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    color: '#34A853',
    matchers: [/gemini[-_\s]?3[-_\s]?flash/i, /gemini[-_\s]?flash/i],
  },
  {
    id: 'gemini-2.5-pro',
    displayName: 'Gemini 2.5 Pro',
    provider: 'Google',
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    color: '#669DF6',
    matchers: [/gemini[-_\s]?2\.5[-_\s]?pro/i],
  },
  {
    id: 'claude-sonnet-4.5',
    displayName: 'Claude Sonnet 4.5',
    provider: 'Anthropic',
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    color: '#D97757',
    matchers: [/claude[-_\s]?(sonnet[-_\s]?4|4.*sonnet|3\.7[-_\s]?sonnet|sonnet)/i],
  },
  {
    id: 'claude-opus-4.6',
    displayName: 'Claude Opus 4.6',
    provider: 'Anthropic',
    inputPer1M: 15.0,
    outputPer1M: 75.0,
    color: '#A855F7',
    matchers: [/claude[-_\s]?(opus[-_\s]?4|4.*opus|opus)/i],
  },
  {
    id: 'claude-haiku-4.5',
    displayName: 'Claude Haiku 4.5',
    provider: 'Anthropic',
    inputPer1M: 0.8,
    outputPer1M: 4.0,
    color: '#EC4899',
    matchers: [/claude[-_\s]?haiku/i],
  },
  {
    id: 'gpt-5.2',
    displayName: 'GPT-5.2',
    provider: 'OpenAI',
    inputPer1M: 2.5,
    outputPer1M: 10.0,
    color: '#10B981',
    matchers: [/gpt[-_\s]?5/i, /gpt[-_\s]?4\.1(?!.*mini)/i, /gpt[-_\s]?4o(?!.*mini)/i],
  },
  {
    id: 'gpt-4.1-mini',
    displayName: 'GPT-4.1 mini',
    provider: 'OpenAI',
    inputPer1M: 0.4,
    outputPer1M: 1.6,
    color: '#06B6D4',
    matchers: [/gpt[-_\s]?4\.1[-_\s]?mini/i, /gpt[-_\s]?4o[-_\s]?mini/i, /o3[-_\s]?mini/i, /o4[-_\s]?mini/i],
  },
];

const FALLBACK_PALETTE = [
  '#F59E0B',
  '#EF4444',
  '#6366F1',
  '#14B8A6',
  '#8B5CF6',
  '#E11D48',
  '#84CC16',
  '#0EA5E9',
];

const DEFAULT_PRICING = {
  inputPer1M: 1.0,
  outputPer1M: 4.0,
};

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * 解析原始模型字串並對應標準資訊與定價
 * @param {string} rawModel
 */
export function resolveModelInfo(rawModel) {
  const cleaned = String(rawModel || 'unknown-model').trim();
  if (!cleaned || cleaned.toLowerCase() === 'auto') {
    return {
      id: 'antigravity-auto',
      displayName: 'Antigravity Auto',
      provider: 'Antigravity',
      inputPer1M: 1.25,
      outputPer1M: 6.0,
      color: '#3B82F6',
    };
  }

  const exactById = MODEL_CATALOG.find(
    (m) => m.id.toLowerCase() === cleaned.toLowerCase() || m.displayName.toLowerCase() === cleaned.toLowerCase()
  );
  if (exactById) {
    return { ...exactById };
  }

  const matched = MODEL_CATALOG.find((m) => m.matchers.some((rx) => rx.test(cleaned)));
  if (matched) {
    // 若使用者傳入更精確的變體名稱（例如 gemini-4-neon），保留原始辨識 ID 與格式化顯示名稱
    const normalizedId = cleaned
      .toLowerCase()
      .replace(/^model[_-]/i, '')
      .replace(/[^a-z0-9.\-_]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const isSameBase = normalizedId === matched.id;
    return {
      id: isSameBase ? matched.id : normalizedId || matched.id,
      displayName: isSameBase ? matched.displayName : formatDisplayName(cleaned),
      provider: matched.provider,
      inputPer1M: matched.inputPer1M,
      outputPer1M: matched.outputPer1M,
      color: isSameBase ? matched.color : FALLBACK_PALETTE[hashString(normalizedId) % FALLBACK_PALETTE.length],
    };
  }

  const normalizedId = cleaned
    .toLowerCase()
    .replace(/^model[_-]/i, '')
    .replace(/[^a-z0-9.\-_]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'custom-model';

  const provider = detectProvider(normalizedId);
  return {
    id: normalizedId,
    displayName: formatDisplayName(cleaned),
    provider,
    inputPer1M: DEFAULT_PRICING.inputPer1M,
    outputPer1M: DEFAULT_PRICING.outputPer1M,
    color: FALLBACK_PALETTE[hashString(normalizedId) % FALLBACK_PALETTE.length],
  };
}

function detectProvider(id) {
  if (/gemini|palm|gemma/i.test(id)) return 'Google';
  if (/claude/i.test(id)) return 'Anthropic';
  if (/gpt|o1|o3|o4|chatgpt/i.test(id)) return 'OpenAI';
  if (/llama|mistral|deepseek|qwen/i.test(id)) return 'Open Weights';
  return 'Custom';
}

function formatDisplayName(raw) {
  const stripped = raw.replace(/^MODEL[_-]/i, '').replace(/[_-]+/g, ' ').trim();
  return stripped
    .split(/\s+/)
    .map((word) => {
      if (/^gpt$/i.test(word)) return 'GPT';
      if (/^(pro|flash|mini|opus|sonnet|haiku|ultra|nano)$/i.test(word)) {
        return word[0].toUpperCase() + word.slice(1).toLowerCase();
      }
      if (/^[a-z]/i.test(word)) return word[0].toUpperCase() + word.slice(1);
      return word;
    })
    .join(' ');
}

/**
 * 計算單筆請求的預估費用（美元）
 * @param {string} modelIdOrName
 * @param {number} inputTokens
 * @param {number} outputTokens
 * @returns {number}
 */
export function estimateCostUsd(modelIdOrName, inputTokens, outputTokens) {
  const info = resolveModelInfo(modelIdOrName);
  const inTok = Math.max(0, Number(inputTokens) || 0);
  const outTok = Math.max(0, Number(outputTokens) || 0);
  const cost = (inTok / 1_000_000) * info.inputPer1M + (outTok / 1_000_000) * info.outputPer1M;
  return Number(cost.toFixed(6));
}

export function getModelColor(modelIdOrName) {
  return resolveModelInfo(modelIdOrName).color;
}
