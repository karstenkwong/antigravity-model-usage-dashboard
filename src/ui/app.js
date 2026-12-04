// Bundled with @modelcontextprotocol/ext-apps SDK (__MCP_SDK__) and Chart.js 4 (global Chart).

const { App, applyDocumentTheme, applyHostStyleVariables, applyHostFonts } = __MCP_SDK__;

// ---------------- Internationalization (Default: English, One-click toggle to Traditional Chinese) ----------------
const I18N = {
  en: {
    docTitle: 'Antigravity Model Usage Dashboard',
    appTitle: 'Model Usage Dashboard',
    statusConnecting: 'Connecting...',
    statusConnected: 'Antigravity MCP Connected',
    statusPreview: 'Standalone Preview',
    loadingStats: 'Loading usage metrics...',
    metaSummary: ({ live, mock, start, end }) => `Live ${live} · Mock ${mock} · Range ${start} ~ ${end}`,
    dbPathStandalone: 'In-memory standalone preview mode',
    btnInjectSample: '+ Log Sample',
    btnInjectSampleTitle: 'Record a live test event via Usage Logger Middleware',
    btnManageData: 'Data & Pricing',
    btnManageDataTitle: 'Manage mock data and view pricing catalog',
    btnThemeToggle: 'Theme',
    btnThemeToggleTitle: 'Toggle light / dark theme',
    btnRefresh: 'Refresh',
    rangeToday: 'Today',
    range7d: 'Last 7 Days',
    range30d: 'Last 30 Days',
    rangeCustom: 'Custom',
    dateTo: 'to',
    btnApply: 'Apply',
    sourceAll: 'All Data',
    sourceLive: 'Live Only',
    sourceMock: 'Mock Data',
    modelsLabel: 'Models:',
    allModelsChip: 'All Models',
    kpiRequestsLabel: 'Total Requests',
    kpiSuccessRateLabel: 'Success Rate:',
    activeModelsText: ({ count }) => `${count} active ${count === 1 ? 'model' : 'models'}`,
    kpiTokensLabel: 'Total Tokens',
    labelInput: 'Input',
    labelOutput: 'Output',
    kpiCostLabel: 'Estimated Cost (USD)',
    kpiAvgCostLabel: 'Avg / req:',
    kpiLatencyLabel: 'Average Latency',
    kpiLatencySub: 'End-to-end input & output duration',
    deltaSuffix: 'vs prev',
    donutTitle: 'Model Distribution',
    donutSubtitle: 'Request share and token share across models',
    metricTokenShare: 'Token Share',
    metricRequestShare: 'Request Share',
    donutEmpty: 'No model distribution data available',
    unitReq: 'reqs',
    barTitle: 'Input vs. Output Tokens by Model',
    barSubtitle: 'Grouped comparison of input and output token usage',
    dsInputTokens: 'Input Tokens',
    dsOutputTokens: 'Output Tokens',
    breakdownTableTitle: 'Model Usage Breakdown',
    breakdownTableSubtitle: 'Aggregated model metrics sorted by total token consumption',
    breakdownEmpty: 'No model usage records match the current filters',
    colModel: 'Model',
    colProvider: 'Provider',
    colRequests: 'Requests',
    colReqShare: 'Req Share',
    colInputTokens: 'Input Tokens',
    colOutputTokens: 'Output Tokens',
    colTotalTokens: 'Total Tokens',
    colTokenShare: 'Token Share',
    colAvgLatency: 'Avg Latency',
    colEstCostUsd: 'Est. Cost (USD)',
    trendTitle: 'Usage Trend',
    trendSubtitleDefault: 'Hourly / daily token usage and API request trends',
    trendSubtitleFmt: ({ gran, metric, mode }) => `Viewing: ${gran} ${metric} (${mode})`,
    granAuto: 'Auto',
    granHour: 'Hourly',
    granDay: 'Daily',
    metricTokens: 'Tokens',
    metricRequests: 'API Requests',
    modeCompare: 'Compare Models',
    modeTotal: 'Total Trend',
    dsTotalRequests: 'Total API Requests',
    dsTotalTokens: 'Total Tokens',
    logsTitle: 'Detailed Request Logs',
    logsSubtitleDefault: 'Search, sort by column, and export usage logs',
    logsCountFmt: ({ total }) => `${total} matching records (click column headers to sort)`,
    logsEmpty: 'No matching logs found. Try adjusting the date range or search query.',
    btnExportCsv: 'Export CSV',
    btnExportJson: 'Export JSON',
    searchPlaceholder: 'Search model, project, task, or status...',
    rowsPerPageLabel: 'Rows per page',
    rows10: '10 rows',
    rows15: '15 rows',
    rows30: '30 rows',
    rows50: '50 rows',
    colTimestamp: 'Timestamp',
    colTaskProject: 'Task / Project',
    colLatency: 'Latency',
    colEstCost: 'Est. Cost',
    colStatusSource: 'Status / Source',
    statusSuccess: 'Success',
    statusError: 'Error',
    statusCancelled: 'Cancelled',
    srcLive: 'Live',
    srcMock: 'Mock',
    paginationFmt: ({ start, end, total }) => `Showing ${start}–${end} of ${total}`,
    btnPrev: 'Previous',
    btnNext: 'Next',
    manageModalTitle: 'Data Management & Model Pricing',
    btnClose: 'Close',
    datasetManagementTitle: 'Dataset Management',
    sqlitePathLabel: 'Local SQLite path:',
    btnResetMock: 'Reset 30-Day Mock Data',
    btnClearMock: 'Clear Mock Data',
    btnClearLive: 'Clear Live Logs',
    pricingCatalogTitle: 'Built-in Model Pricing Reference (USD per 1M Tokens)',
    exportModalTitle: 'Export Complete',
    exportModalTitleFmt: ({ format }) => `Export Complete (${format})`,
    exportSummaryFmt: ({ count, filename }) => `Successfully exported ${count} records to ${filename}`,
    exportPathLabel: 'Saved local path:',
    exportPathStandalone: '(Browser download only in standalone preview mode)',
    btnCopyExport: 'Copy Content',
    btnRedownloadExport: 'Download Again',
    toastLoadError: ({ msg }) => `Failed to load data: ${msg}`,
    toastRefreshed: 'Refreshed latest usage metrics',
    toastNeedDates: 'Please select both start and end dates',
    toastExporting: ({ format }) => `Generating ${format} report...`,
    toastExportDone: ({ count, format }) => `Exported ${count} records as ${format}`,
    toastExportErr: ({ msg }) => `Export failed: ${msg}`,
    toastCopied: 'Copied full export content to clipboard',
    toastCopiedFallback: 'Copied preview content to clipboard',
    toastSampleLogged: 'Sample live usage event recorded',
    toastActionDone: 'Action completed',
    toastActionErr: ({ msg }) => `Action failed: ${msg}`,
    toastFallbackPreview: 'MCP host unavailable, switched to standalone preview mode',
    toastLangSwitched: 'Switched language to English',
    limitsSectionTitle: 'Usage',
    limitsScopeLiveOnly: 'Live Only',
    limitsModeCalibrated: 'Calibrated',
    limitsModeEstimate: 'Live Estimate',
    limitMetricTokens: 'Tokens',
    limitMetricRequests: 'Requests',
    limitMetricCost: 'Cost',
    limitMetricCostUsd: 'Cost (USD)',
    btnCalibrateLimits: 'Calibrate',
    btnCalibrateLimitsTitle: "Sync remaining % and reset timers from Antigravity's Usage popover",
    btnConfigureLimits: 'Capacities',
    btnConfigureLimitsTitle: 'Configure local fallback capacities per model pool',
    poolGeminiTitle: 'Gemini Models',
    poolClaudeGptTitle: 'Claude and GPT models',
    poolTagCalibrated: 'Calibrated',
    poolTagLiveEst: 'Live Est.',
    limitWeekRowLabel: 'Weekly limit',
    limit5hRowLabel: '5h limit',
    limitLeftFmt: ({ pct }) => `${pct}% left`,
    limitResetInFmt: ({ time }) => `Resets in ${time}`,
    limitResetReady: 'Full quota available',
    limitResetAtTooltip: ({ ts }) => `Resets at ${ts}`,
    limitResettingNow: 'Resetting now',
    limitRowMetaFmt: ({ reqs, tok, cost }) => `${reqs} reqs · ${tok} tok · ${cost}`,
    limitRowMetaIdle: 'No live usage in window',
    poolFooterCalibrated: ({ ago, delta }) =>
      delta > 0 ? `Synced ${ago} · +${delta} live reqs since sync` : `Synced ${ago}`,
    poolFooterUncalibrated: 'Live-only local estimate · Click Calibrate to match Antigravity',
    agoJustNow: 'just now',
    agoMins: ({ m }) => `${m}m ago`,
    agoHours: ({ h }) => `${h}h ago`,
    agoDays: ({ d }) => `${d}d ago`,
    limitsModalTitle: 'Calibrate & Configure Usage Limits',
    tabCalibrate: 'Sync from Antigravity',
    tabCapacities: 'Local Capacities',
    calibModalDesc:
      "Enter the remaining % and reset timers shown in Antigravity's native Usage popover. New live requests automatically decrement your calibrated quota, and expired timers automatically reset to 100%.",
    calibLeftPctLabel: '% left',
    calibDaysLabel: 'Days',
    calibHoursLabel: 'Hours',
    calibMinsLabel: 'Mins',
    btnClearCalibration: 'Clear Calibration',
    btnApplyCalibration: 'Apply Calibration',
    limitsModalDesc:
      'Configure local fallback pool capacities used to estimate remaining % when uncalibrated or when computing post-calibration live burn.',
    limitsPrimaryMetricLabel: 'Primary Limit Metric',
    limitField5hTokens: '5h Token Capacity',
    limitFieldWeekTokens: 'Weekly Token Capacity',
    limitField5hRequests: '5h Request Capacity',
    limitFieldWeekRequests: 'Weekly Request Capacity',
    limitField5hCost: '5h Cost Capacity (USD)',
    limitFieldWeekCost: 'Weekly Cost Capacity (USD)',
    btnResetLimits: 'Reset Defaults',
    btnCancel: 'Cancel',
    btnSaveLimits: 'Save Capacities',
    toastLimitsSaved: 'Saved local pool capacities',
    toastLimitsReset: 'Reset pool capacities to defaults',
    toastCalibrationApplied: 'Synced quota snapshot with Antigravity',
    toastCalibrationCleared: 'Cleared calibration; using live local estimates',
    toastLimitsMetricSwitched: ({ metric }) => `Switched limit tracking metric to ${metric}`,
    toastInvalidLimit: 'Please enter valid positive numbers for all capacity fields',
    toastInvalidCalibration: 'Please enter a valid remaining % (0–100) for at least one window',
  },
  'zh-TW': {
    docTitle: 'Antigravity 模型用量監控儀表板',
    appTitle: '模型用量監控儀表板',
    statusConnecting: '連線中...',
    statusConnected: 'Antigravity MCP 已連線',
    statusPreview: '獨立預覽模式',
    loadingStats: '正在載入統計資料...',
    metaSummary: ({ live, mock, start, end }) => `即時攔截 ${live} 筆・模擬資料 ${mock} 筆・統計區間 ${start} ~ ${end}`,
    dbPathStandalone: '瀏覽器獨立預覽記憶體模式',
    btnInjectSample: '+ 記錄測試事件',
    btnInjectSampleTitle: '透過 Usage Logger Middleware 寫入一筆即時測試事件',
    btnManageData: '資料與費率',
    btnManageDataTitle: '管理模擬資料與檢視費率表',
    btnThemeToggle: '深淺切換',
    btnThemeToggleTitle: '切換深色／淺色預覽主題',
    btnRefresh: '重新整理',
    rangeToday: '今日',
    range7d: '過去 7 天',
    range30d: '過去 30 天',
    rangeCustom: '自訂區間',
    dateTo: '至',
    btnApply: '套用',
    sourceAll: '全部資料',
    sourceLive: '僅即時攔截',
    sourceMock: '模擬資料',
    modelsLabel: '偵測模型：',
    allModelsChip: '全部模型',
    kpiRequestsLabel: '總請求次數',
    kpiSuccessRateLabel: '成功率：',
    activeModelsText: ({ count }) => `${count} 個活躍模型`,
    kpiTokensLabel: '總消耗 Token 數',
    labelInput: '輸入',
    labelOutput: '輸出',
    kpiCostLabel: '預估總花費 (USD)',
    kpiAvgCostLabel: '平均單次：',
    kpiLatencyLabel: '平均延遲時間',
    kpiLatencySub: '含 Input / Output 全程耗時',
    deltaSuffix: '較前期',
    donutTitle: '各模型佔比分佈',
    donutSubtitle: '依模型統計請求佔比與 Token 消耗佔比',
    metricTokenShare: 'Token 佔比',
    metricRequestShare: '請求佔比',
    donutEmpty: '尚無模型佔比資料',
    unitReq: '次',
    barTitle: '各模型 Input / Output Token 比較',
    barSubtitle: '分組長條圖對照輸入與輸出 Token 消耗',
    dsInputTokens: 'Input Tokens（輸入）',
    dsOutputTokens: 'Output Tokens（輸出）',
    breakdownTableTitle: '模型用量明細統計',
    breakdownTableSubtitle: '依總 Token 消耗排序之各模型彙總表現',
    breakdownEmpty: '目前篩選條件下尚無任何模型用量紀錄',
    colModel: '模型名稱',
    colProvider: '供應商',
    colRequests: '請求次數',
    colReqShare: '請求佔比',
    colInputTokens: 'Input Tokens',
    colOutputTokens: 'Output Tokens',
    colTotalTokens: '總 Tokens',
    colTokenShare: 'Token 佔比',
    colAvgLatency: '平均延遲',
    colEstCostUsd: '預估費用 (USD)',
    trendTitle: '時間趨勢分析',
    trendSubtitleDefault: '顯示每日／每小時 Token 消耗量與 API 呼叫次數變化',
    trendSubtitleFmt: ({ gran, metric, mode }) => `目前檢視：${gran} ${metric}（${mode}）`,
    granAuto: '自動',
    granHour: '每小時',
    granDay: '每日',
    metricTokens: 'Token 消耗',
    metricRequests: 'API 呼叫次數',
    modeCompare: '各模型疊加',
    modeTotal: '總量趨勢',
    dsTotalRequests: '總 API 呼叫次數',
    dsTotalTokens: '總消耗 Tokens',
    logsTitle: '詳細呼叫紀錄',
    logsSubtitleDefault: '支援關鍵字搜尋、欄位排序與一鍵匯出',
    logsCountFmt: ({ total }) => `符合條件共 ${total} 筆明細紀錄（點選表頭可切換排序）`,
    logsEmpty: '查無符合條件的紀錄，請調整時間範圍或搜尋關鍵字',
    btnExportCsv: '匯出 CSV',
    btnExportJson: '匯出 JSON',
    searchPlaceholder: '搜尋模型名稱、專案、任務關鍵字或狀態...',
    rowsPerPageLabel: '每頁顯示',
    rows10: '10 筆',
    rows15: '15 筆',
    rows30: '30 筆',
    rows50: '50 筆',
    colTimestamp: '時間戳記',
    colTaskProject: '任務／專案名稱',
    colLatency: '延遲時間',
    colEstCost: '預估費用',
    colStatusSource: '狀態／來源',
    statusSuccess: '成功',
    statusError: '錯誤',
    statusCancelled: '已取消',
    srcLive: '即時',
    srcMock: '模擬',
    paginationFmt: ({ start, end, total }) => `顯示第 ${start} - ${end} 筆，共 ${total} 筆`,
    btnPrev: '上一頁',
    btnNext: '下一頁',
    manageModalTitle: '資料管理與模型計費標準',
    btnClose: '關閉',
    datasetManagementTitle: '資料集管理',
    sqlitePathLabel: '本地 SQLite 儲存路徑：',
    btnResetMock: '重建 30 天模擬資料',
    btnClearMock: '清除模擬資料',
    btnClearLive: '清除即時紀錄',
    pricingCatalogTitle: '內建模型預估計費標準（美元 / 每百萬 Token）',
    exportModalTitle: '報表匯出完成',
    exportModalTitleFmt: ({ format }) => `報表匯出完成（${format}）`,
    exportSummaryFmt: ({ count, filename }) => `已成功匯出 ${count} 筆紀錄，檔名：${filename}`,
    exportPathLabel: '本機儲存路徑：',
    exportPathStandalone: '（獨立預覽模式僅透過瀏覽器下載）',
    btnCopyExport: '複製內容',
    btnRedownloadExport: '再次下載檔案',
    toastLoadError: ({ msg }) => `資料載入失敗：${msg}`,
    toastRefreshed: '已更新最新統計資料',
    toastNeedDates: '請同時選擇起始與結束日期',
    toastExporting: ({ format }) => `正在產生 ${format} 報表...`,
    toastExportDone: ({ count, format }) => `已匯出 ${count} 筆 ${format} 紀錄`,
    toastExportErr: ({ msg }) => `匯出失敗：${msg}`,
    toastCopied: '已複製完整報表內容至剪貼簿',
    toastCopiedFallback: '已選取並複製預覽區內容',
    toastSampleLogged: '已寫入測試事件',
    toastActionDone: '操作完成',
    toastActionErr: ({ msg }) => `操作失敗：${msg}`,
    toastFallbackPreview: '無法連線至 MCP 宿主，已切換獨立預覽模式',
    toastLangSwitched: '已切換介面語言為繁體中文',
    limitsSectionTitle: '用量限額',
    limitsScopeLiveOnly: '僅即時用量',
    limitsModeCalibrated: '已與 Antigravity 校準',
    limitsModeEstimate: '本地即時估算',
    limitMetricTokens: 'Tokens',
    limitMetricRequests: '請求次數',
    limitMetricCost: '費用',
    limitMetricCostUsd: '費用 (USD)',
    btnCalibrateLimits: '同步校準',
    btnCalibrateLimitsTitle: '填入 Antigravity 原生 Usage 視窗的剩餘 % 與重置倒數進行校準',
    btnConfigureLimits: '容量設定',
    btnConfigureLimitsTitle: '設定各模型池的本地預估容量門檻',
    poolGeminiTitle: 'Gemini 模型',
    poolClaudeGptTitle: 'Claude 與 GPT 模型',
    poolTagCalibrated: '已校準',
    poolTagLiveEst: '即時估算',
    limitWeekRowLabel: '每週限額 (Weekly)',
    limit5hRowLabel: '5 小時限額 (5h)',
    limitLeftFmt: ({ pct }) => `剩餘 ${pct}%`,
    limitResetInFmt: ({ time }) => `${time}後重置`,
    limitResetReady: '目前額度全滿',
    limitResetAtTooltip: ({ ts }) => `預計於 ${ts} 重置`,
    limitResettingNow: '即將重置',
    limitRowMetaFmt: ({ reqs, tok, cost }) => `${reqs} 次 · ${tok} tok · ${cost}`,
    limitRowMetaIdle: '此視窗內尚無即時呼叫',
    poolFooterCalibrated: ({ ago, delta }) =>
      delta > 0 ? `${ago}校準 · 校準後新增 ${delta} 次即時呼叫` : `${ago}校準`,
    poolFooterUncalibrated: '純本地即時估算 · 點擊「同步校準」對齊 Antigravity',
    agoJustNow: '剛剛',
    agoMins: ({ m }) => `${m} 分鐘前`,
    agoHours: ({ h }) => `${h} 小時前`,
    agoDays: ({ d }) => `${d} 天前`,
    limitsModalTitle: '同步校準與用量限額設定',
    tabCalibrate: '同步 Antigravity 快照',
    tabCapacities: '本地容量門檻',
    calibModalDesc:
      '填入 Antigravity 原生 Usage 彈窗顯示的剩餘百分比與重置倒數。後續即時呼叫會自動扣減剩餘額度，倒數歸零時亦會自動重置為 100%。',
    calibLeftPctLabel: '剩餘 %',
    calibDaysLabel: '天',
    calibHoursLabel: '小時',
    calibMinsLabel: '分',
    btnClearCalibration: '清除校準',
    btnApplyCalibration: '套用校準',
    limitsModalDesc: '設定各模型池在未校準或推算增量消耗時所使用的本地容量基準。',
    limitsPrimaryMetricLabel: '主要限額計量單位',
    limitField5hTokens: '5 小時 Token 容量',
    limitFieldWeekTokens: '每週 Token 容量',
    limitField5hRequests: '5 小時請求容量',
    limitFieldWeekRequests: '每週請求容量',
    limitField5hCost: '5 小時費用容量 (USD)',
    limitFieldWeekCost: '每週費用容量 (USD)',
    btnResetLimits: '重設預設值',
    btnCancel: '取消',
    btnSaveLimits: '儲存容量',
    toastLimitsSaved: '已儲存各模型池本地容量門檻',
    toastLimitsReset: '已重設為預設容量門檻',
    toastCalibrationApplied: '已同步 Antigravity 限額快照',
    toastCalibrationCleared: '已清除校準，回復本地即時估算',
    toastLimitsMetricSwitched: ({ metric }) => `已切換限額追蹤指標為 ${metric}`,
    toastInvalidLimit: '請為所有容量欄位輸入大於 0 的有效數值',
    toastInvalidCalibration: '請至少輸入一組有效的剩餘百分比（0–100）',
  },
};

const state = {
  lang: 'en', // Default to English; click to switch to Traditional Chinese
  langSyncedFromServer: false,
  connected: false,
  standalone: false,
  theme: 'light',
  range: '7d',
  startDate: '',
  endDate: '',
  source: 'all',
  selectedModels: [],
  search: '',
  sortBy: 'timestamp',
  sortDir: 'desc',
  page: 1,
  pageSize: 15,
  granularity: 'auto',
  donutMetric: 'tokens',
  trendMetric: 'tokens',
  trendMode: 'compare',
  data: null,
  lastExport: null,
  loading: false,
};

let mcpApp = null;
let donutChart = null;
let barChart = null;
let trendChart = null;
let searchDebounceTimer = null;
let toastTimer = null;

function t(key, vars) {
  const dict = I18N[state.lang] || I18N.en;
  const entry = dict[key] ?? I18N.en[key] ?? key;
  return typeof entry === 'function' ? entry(vars || {}) : entry;
}

function applyStaticTranslations() {
  document.documentElement.lang = state.lang === 'zh-TW' ? 'zh-Hant-TW' : 'en';
  document.title = t('docTitle');

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.setAttribute('title', t(key));
  });

  const searchInput = document.getElementById('inputSearchLogs');
  if (searchInput) searchInput.placeholder = t('searchPlaceholder');

  document.querySelectorAll('#langSegmented .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === state.lang);
  });
}

async function setLanguage(lang, { persist = true, notify = false } = {}) {
  const resolved = lang === 'zh-TW' ? 'zh-TW' : 'en';
  state.lang = resolved;
  applyStaticTranslations();

  if (state.data) {
    renderAll(state.data);
  }
  if (notify) {
    showToast(t('toastLangSwitched'));
  }
  if (persist && state.connected && mcpApp) {
    try {
      await callAppTool('app_set_language', { language: resolved });
    } catch {}
  }
}

// ---------------- Formatting Helpers ----------------
function fmtNum(n) {
  const locale = state.lang === 'zh-TW' ? 'zh-TW' : 'en-US';
  return new Intl.NumberFormat(locale).format(Math.round(Number(n) || 0));
}

function fmtCompact(n) {
  const v = Number(n) || 0;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 10_000) return `${(v / 1_000).toFixed(1)}K`;
  return fmtNum(v);
}

function fmtCost(v) {
  const n = Number(v) || 0;
  if (n >= 10) return `$${n.toFixed(2)}`;
  if (n >= 1) return `$${n.toFixed(3)}`;
  return `$${n.toFixed(4)}`;
}

function fmtTimestamp(ms) {
  const d = new Date(ms);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function fmtResetCountdown(ms) {
  const safeMs = Math.max(0, Number(ms) || 0);
  const totalMinutes = Math.ceil(safeMs / 60_000);
  if (totalMinutes <= 0) return t('limitResettingNow');

  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const mins = totalMinutes % 60;

  if (state.lang === 'zh-TW') {
    if (days > 0) return hours > 0 ? `${days} 天 ${hours} 小時` : `${days} 天`;
    if (hours > 0) return mins > 0 ? `${hours} 小時 ${mins} 分` : `${hours} 小時`;
    return `${mins} 分鐘`;
  }
  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  return `${mins}m`;
}

function fmtLimitValue(metric, value, compact = false) {
  if (metric === 'cost') return `$${Number(value || 0).toFixed(2)}`;
  if (metric === 'requests') return fmtNum(value);
  return compact ? fmtCompact(value) : fmtNum(value);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
}

// ---------------- Theme Sync ----------------
function setTheme(theme) {
  const resolved = theme === 'dark' ? 'dark' : 'light';
  state.theme = resolved;
  document.documentElement.setAttribute('data-theme', resolved);
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  if (typeof applyDocumentTheme === 'function') {
    try {
      applyDocumentTheme(resolved);
    } catch {}
  }
  if (state.data) {
    renderCharts(state.data);
  }
}

function applyHostContext(ctx) {
  if (!ctx) return;
  if (ctx.styles?.variables && typeof applyHostStyleVariables === 'function') {
    try {
      applyHostStyleVariables(ctx.styles.variables);
    } catch {}
  }
  if (ctx.styles?.css?.fonts && typeof applyHostFonts === 'function') {
    try {
      applyHostFonts(ctx.styles.css.fonts);
    } catch {}
  }
  if (ctx.theme) {
    setTheme(ctx.theme);
  }
}

function getChartThemeTokens() {
  const cs = getComputedStyle(document.documentElement);
  return {
    textPrimary: cs.getPropertyValue('--text-primary').trim() || (state.theme === 'dark' ? '#f3f4f6' : '#111827'),
    textSecondary: cs.getPropertyValue('--text-secondary').trim() || (state.theme === 'dark' ? '#9ca3af' : '#4b5563'),
    gridColor: state.theme === 'dark' ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)',
    tooltipBg: state.theme === 'dark' ? '#1f2937' : '#0f172a',
    tooltipText: '#f9fafb',
  };
}

// ---------------- MCP Server RPC ----------------
async function callAppTool(name, args = {}) {
  if (!state.connected || !mcpApp) {
    return runStandaloneTool(name, args);
  }
  const result = await mcpApp.callServerTool({ name, arguments: args });
  if (result?.isError) {
    const errText = result?.content?.[0]?.text || 'Tool call failed';
    throw new Error(errText);
  }
  return result?.structuredContent ?? null;
}

async function fetchDashboardData() {
  if (state.loading) return;
  state.loading = true;
  document.getElementById('appRoot').classList.add('loading-overlay');
  try {
    const payload = await callAppTool('app_get_dashboard_data', {
      range: state.range,
      startDate: state.startDate,
      endDate: state.endDate,
      source: state.source,
      models: state.selectedModels,
      search: state.search,
      sortBy: state.sortBy,
      sortDir: state.sortDir,
      page: state.page,
      pageSize: state.pageSize,
      granularity: state.granularity,
    });
    if (payload) {
      if (!state.langSyncedFromServer && payload.meta?.language) {
        state.langSyncedFromServer = true;
        if (payload.meta.language !== state.lang) {
          state.lang = payload.meta.language === 'zh-TW' ? 'zh-TW' : 'en';
          applyStaticTranslations();
        }
      }
      renderAll(payload);
    }
  } catch (err) {
    showToast(t('toastLoadError', { msg: err.message || err }));
  } finally {
    state.loading = false;
    document.getElementById('appRoot').classList.remove('loading-overlay');
  }
}

// ---------------- Rendering ----------------
function renderAll(payload) {
  state.data = payload;
  if (!state.startDate && payload.meta?.startDate) {
    state.startDate = payload.meta.startDate;
    document.getElementById('inputStartDate').value = payload.meta.startDate;
  }
  if (!state.endDate && payload.meta?.endDate) {
    state.endDate = payload.meta.endDate;
    document.getElementById('inputEndDate').value = payload.meta.endDate;
  }

  renderHeaderMeta(payload.meta);
  renderModelChips(payload.availableModels || []);
  renderQuotaLimits(payload.limits);
  renderSummaryCards(payload.summary, payload.meta);
  renderCharts(payload);
  renderBreakdownTable(payload.modelBreakdown || []);
  renderLogsTable(payload.logs);
}

function renderHeaderMeta(meta) {
  const pill = document.getElementById('connStatusPill');
  const pillText = document.getElementById('connStatusText');
  const summaryText = document.getElementById('metaSummaryText');

  if (state.connected) {
    pill.classList.remove('preview');
    pillText.textContent = t('statusConnected');
  } else {
    pill.classList.add('preview');
    pillText.textContent = t('statusPreview');
  }

  summaryText.textContent = t('metaSummary', {
    live: fmtNum(meta?.liveCount ?? 0),
    mock: fmtNum(meta?.mockCount ?? 0),
    start: meta?.startDate || '--',
    end: meta?.endDate || '--',
  });
  document.getElementById('modalDbPath').textContent = meta?.dbPath || t('dbPathStandalone');
}

function renderModelChips(models) {
  const container = document.getElementById('modelChipsContainer');
  const allActive = state.selectedModels.length === 0;
  let html = `<span class="chips-label">${escapeHtml(t('modelsLabel'))}</span>`;
  html += `<button class="model-chip ${allActive ? 'active' : ''}" data-model="__ALL__">${escapeHtml(t('allModelsChip'))} <span class="chip-count">(${models.length})</span></button>`;

  for (const m of models) {
    const active = state.selectedModels.includes(m.modelId);
    html += `
      <button class="model-chip ${active ? 'active' : ''}" data-model="${escapeHtml(m.modelId)}" title="${escapeHtml(m.provider)} · ${fmtNum(m.totalTokens)} Tokens">
        <span class="chip-dot" style="background:${escapeHtml(m.color)}"></span>
        <span>${escapeHtml(m.modelName)}</span>
        <span class="chip-count">${fmtNum(m.requests)}</span>
      </button>
    `;
  }
  container.innerHTML = html;
}

function renderDelta(elId, pct, invertGood = false) {
  const el = document.getElementById(elId);
  const val = Number(pct) || 0;
  const prefix = val > 0 ? '+' : '';
  el.textContent = `${prefix}${val}% ${t('deltaSuffix')}`;
  el.classList.remove('up', 'down');
  if (val > 0) el.classList.add(invertGood ? 'down' : 'up');
  else if (val < 0) el.classList.add(invertGood ? 'up' : 'down');
}

const RING_CIRCUMFERENCE = 2 * Math.PI * 10.5; // r=10.5 -> ~65.973

function fmtRelativeAgo(tsMs) {
  if (!tsMs) return t('agoJustNow');
  const diffMin = Math.floor(Math.max(0, Date.now() - tsMs) / 60_000);
  if (diffMin < 1) return t('agoJustNow');
  if (diffMin < 60) return t('agoMins', { m: diffMin });
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return t('agoHours', { h: diffHr });
  return t('agoDays', { d: Math.floor(diffHr / 24) });
}

function fmtLeftPctDisplay(leftPct) {
  const n = Number(leftPct ?? 100);
  const rounded = Math.abs(n - Math.round(n)) < 0.05 ? Math.round(n) : Number(n.toFixed(1));
  return t('limitLeftFmt', { pct: rounded });
}

function renderPoolWindowRow(prefix, win) {
  if (!win) return;
  const status = win.status || 'ok';
  const leftPct = Math.min(100, Math.max(0, Number(win.leftPct ?? 100)));

  const leftEl = document.getElementById(`${prefix}Left`);
  leftEl.textContent = fmtLeftPctDisplay(leftPct);
  leftEl.className = `quota-left-text status-${status}`;

  const ringEl = document.getElementById(`${prefix}Ring`);
  const dashOffset = RING_CIRCUMFERENCE * (1 - leftPct / 100);
  ringEl.setAttribute('stroke-dasharray', RING_CIRCUMFERENCE.toFixed(2));
  ringEl.setAttribute('stroke-dashoffset', dashOffset.toFixed(2));
  ringEl.setAttribute('class', `quota-ring-fg status-${status}`);

  const resetEl = document.getElementById(`${prefix}Reset`);
  if (win.resetsAtMs) {
    resetEl.textContent = t('limitResetInFmt', { time: fmtResetCountdown(win.resetInMs) });
    resetEl.title = t('limitResetAtTooltip', { ts: fmtTimestamp(win.resetsAtMs) });
  } else {
    resetEl.textContent = t('limitResetReady');
    resetEl.removeAttribute('title');
  }

  const metaEl = document.getElementById(`${prefix}Meta`);
  if (win.requests > 0) {
    metaEl.textContent = t('limitRowMetaFmt', {
      reqs: fmtNum(win.requests),
      tok: fmtCompact(win.totalTokens),
      cost: fmtCost(win.estimatedCostUsd),
    });
  } else {
    metaEl.textContent = t('limitRowMetaIdle');
  }
}

function renderPoolCard(poolKey, prefix, pool) {
  if (!pool) return;
  renderPoolWindowRow(`${prefix}Week`, pool.weekly);
  renderPoolWindowRow(`${prefix}5h`, pool.fiveHour);

  const isCalib = Boolean(pool.weekly?.calibrated || pool.fiveHour?.calibrated);
  const tagEl = document.getElementById(`${prefix}PoolTag`);
  tagEl.textContent = isCalib ? t('poolTagCalibrated') : t('poolTagLiveEst');
  tagEl.classList.toggle('calibrated', isCalib);

  const footerEl = document.getElementById(`${prefix}PoolFooter`);
  const latestCalibAt = Math.max(pool.weekly?.calibratedAtMs || 0, pool.fiveHour?.calibratedAtMs || 0);
  const deltaReqs = Math.max(pool.weekly?.deltaRequests || 0, pool.fiveHour?.deltaRequests || 0);

  const leftNote = isCalib
    ? t('poolFooterCalibrated', { ago: fmtRelativeAgo(latestCalibAt), delta: fmtNum(deltaReqs) })
    : t('poolFooterUncalibrated');

  const topModels = (pool.weekly?.topModels || []).slice(0, 2);
  const pillsHtml = topModels
    .map(
      (m) => `
      <span class="limit-model-pill" title="${escapeHtml(m.modelName)} · ${fmtNum(m.totalTokens)} tokens">
        <span class="chip-dot" style="background:${escapeHtml(m.color)}"></span>
        <span>${escapeHtml(m.modelName)}</span>
      </span>
    `
    )
    .join('');

  footerEl.innerHTML = `<span>${escapeHtml(leftNote)}</span><span style="display:inline-flex;gap:5px;flex-wrap:wrap;">${pillsHtml}</span>`;
}

function renderQuotaLimits(limits) {
  if (!limits?.pools) return;
  const activeMetric = limits.metric || 'tokens';
  document.querySelectorAll('#limitMetricSeg .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.limitMetric === activeMetric);
  });

  const calibBadge = document.getElementById('limitsCalibBadge');
  if (calibBadge) {
    calibBadge.textContent = limits.anyCalibrated ? t('limitsModeCalibrated') : t('limitsModeEstimate');
    calibBadge.className = limits.anyCalibrated ? 'badge badge-success' : 'badge badge-mock';
  }

  renderPoolCard('gemini', 'gemini', limits.pools.gemini);
  renderPoolCard('claudeGpt', 'claudeGpt', limits.pools.claudeGpt);
}

function renderSummaryCards(summary, meta) {
  document.getElementById('kpiRequests').textContent = fmtNum(summary.totalRequests);
  document.getElementById('kpiSuccessRate').textContent = `${summary.successRate}%`;
  document.getElementById('kpiActiveModels').textContent = t('activeModelsText', { count: summary.activeModelsCount });
  renderDelta('deltaRequests', summary.deltas?.totalRequestsPct);

  document.getElementById('kpiTotalTokens').textContent = fmtNum(summary.totalTokens);
  document.getElementById('kpiInputTokens').textContent = fmtCompact(summary.inputTokens);
  document.getElementById('kpiOutputTokens').textContent = fmtCompact(summary.outputTokens);
  const inPct = summary.totalTokens > 0 ? (summary.inputTokens / summary.totalTokens) * 100 : 50;
  document.getElementById('splitBarIn').style.width = `${inPct.toFixed(1)}%`;
  document.getElementById('splitBarOut').style.width = `${(100 - inPct).toFixed(1)}%`;
  renderDelta('deltaTokens', summary.deltas?.totalTokensPct);

  document.getElementById('kpiCost').textContent = fmtCost(summary.estimatedCostUsd);
  const avgCost = summary.totalRequests > 0 ? summary.estimatedCostUsd / summary.totalRequests : 0;
  document.getElementById('kpiAvgCost').textContent = fmtCost(avgCost);
  document.getElementById('kpiDateRangeLabel').textContent = `${meta?.startDate || ''} ~ ${meta?.endDate || ''}`;
  renderDelta('deltaCost', summary.deltas?.estimatedCostPct, true);

  document.getElementById('kpiLatency').textContent = `${fmtNum(summary.avgLatencyMs)} ms`;
  renderDelta('deltaLatency', summary.deltas?.avgLatencyPct, true);
}

// ---------------- Charts (Chart.js 4) ----------------
function renderCharts(payload) {
  const themeTokens = getChartThemeTokens();
  renderDonutChart(payload.modelBreakdown || [], themeTokens);
  renderBarChart(payload.modelBreakdown || [], themeTokens);
  renderTrendChart(payload.trend, themeTokens);
}

function renderDonutChart(breakdown, tk) {
  const canvas = document.getElementById('donutChart');
  const legendEl = document.getElementById('donutLegend');
  const metric = state.donutMetric;

  if (donutChart) {
    donutChart.destroy();
    donutChart = null;
  }

  if (!breakdown.length) {
    legendEl.innerHTML = `<div class="empty-state">${escapeHtml(t('donutEmpty'))}</div>`;
    return;
  }

  const labels = breakdown.map((m) => m.modelName);
  const values = breakdown.map((m) => (metric === 'requests' ? m.requests : m.totalTokens));
  const colors = breakdown.map((m) => m.color);

  donutChart = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: colors,
          borderColor: state.theme === 'dark' ? '#161922' : '#ffffff',
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '64%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tk.tooltipBg,
          titleColor: tk.tooltipText,
          bodyColor: tk.tooltipText,
          padding: 10,
          callbacks: {
            label(ctx) {
              const item = breakdown[ctx.dataIndex];
              if (metric === 'requests') {
                return ` ${item.modelName}: ${fmtNum(item.requests)} ${t('unitReq')} (${item.requestSharePct}%)`;
              }
              return ` ${item.modelName}: ${fmtNum(item.totalTokens)} Tokens (${item.tokenSharePct}%)`;
            },
          },
        },
      },
    },
  });

  legendEl.innerHTML = breakdown
    .map((m) => {
      const valText = metric === 'requests' ? `${fmtNum(m.requests)} ${t('unitReq')}` : fmtCompact(m.totalTokens);
      const pct = metric === 'requests' ? m.requestSharePct : m.tokenSharePct;
      return `
        <div class="donut-legend-item">
          <div class="donut-legend-left">
            <span class="chip-dot" style="background:${escapeHtml(m.color)}"></span>
            <span class="donut-legend-name" title="${escapeHtml(m.modelName)}">${escapeHtml(m.modelName)}</span>
          </div>
          <div class="donut-legend-right">
            <span>${escapeHtml(valText)}</span>
            <span class="donut-legend-pct">${pct}%</span>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderBarChart(breakdown, tk) {
  const canvas = document.getElementById('barChart');
  if (barChart) {
    barChart.destroy();
    barChart = null;
  }

  const labels = breakdown.map((m) => m.modelName);
  const inputVals = breakdown.map((m) => m.inputTokens);
  const outputVals = breakdown.map((m) => m.outputTokens);

  barChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: t('dsInputTokens'),
          data: inputVals,
          backgroundColor: 'rgba(59, 130, 246, 0.85)',
          borderRadius: 5,
          maxBarThickness: 28,
        },
        {
          label: t('dsOutputTokens'),
          data: outputVals,
          backgroundColor: 'rgba(16, 185, 129, 0.85)',
          borderRadius: 5,
          maxBarThickness: 28,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: { color: tk.textSecondary, boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: 'rectRounded' },
        },
        tooltip: {
          backgroundColor: tk.tooltipBg,
          titleColor: tk.tooltipText,
          bodyColor: tk.tooltipText,
          padding: 10,
          callbacks: {
            label(ctx) {
              return ` ${ctx.dataset.label}: ${fmtNum(ctx.raw)}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tk.textSecondary, maxRotation: 25, autoSkip: false, font: { size: 11 } },
        },
        y: {
          beginAtZero: true,
          grid: { color: tk.gridColor },
          ticks: {
            color: tk.textSecondary,
            callback: (val) => fmtCompact(val),
          },
        },
      },
    },
  });
}

function renderTrendChart(trend, tk) {
  const canvas = document.getElementById('trendChart');
  if (trendChart) {
    trendChart.destroy();
    trendChart = null;
  }
  if (!trend) return;

  const granLabel = trend.granularity === 'hour' ? t('granHour') : t('granDay');
  const metricLabel = state.trendMetric === 'requests' ? t('metricRequests') : t('metricTokens');
  const modeLabel = state.trendMode === 'compare' ? t('modeCompare') : t('modeTotal');
  document.getElementById('trendSubtitle').textContent = t('trendSubtitleFmt', {
    gran: granLabel,
    metric: metricLabel,
    mode: modeLabel,
  });

  const datasets = [];
  if (state.trendMode === 'compare') {
    const modelEntries = Object.values(trend.byModel || {});
    for (const m of modelEntries) {
      const series = state.trendMetric === 'requests' ? m.requests : m.tokens;
      datasets.push({
        label: m.modelName,
        data: series,
        borderColor: m.color,
        backgroundColor: m.color + '22',
        borderWidth: 2.2,
        pointRadius: trend.labels.length > 25 ? 2 : 3,
        pointHoverRadius: 5,
        tension: 0.3,
        fill: false,
      });
    }
  } else {
    if (state.trendMetric === 'requests') {
      datasets.push({
        label: t('dsTotalRequests'),
        data: trend.totalSeries.requests,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.16)',
        borderWidth: 2.4,
        pointRadius: 3,
        tension: 0.3,
        fill: true,
      });
    } else {
      datasets.push(
        {
          label: t('dsTotalTokens'),
          data: trend.totalSeries.tokens,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99, 102, 241, 0.14)',
          borderWidth: 2.4,
          pointRadius: 3,
          tension: 0.3,
          fill: true,
        },
        {
          label: t('colInputTokens'),
          data: trend.totalSeries.inputTokens,
          borderColor: '#3b82f6',
          borderDash: [5, 4],
          borderWidth: 1.6,
          pointRadius: 2,
          tension: 0.3,
          fill: false,
        },
        {
          label: t('colOutputTokens'),
          data: trend.totalSeries.outputTokens,
          borderColor: '#10b981',
          borderDash: [5, 4],
          borderWidth: 1.6,
          pointRadius: 2,
          tension: 0.3,
          fill: false,
        }
      );
    }
  }

  trendChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: trend.labels,
      datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: { color: tk.textSecondary, usePointStyle: true, pointStyle: 'circle', boxWidth: 8 },
        },
        tooltip: {
          backgroundColor: tk.tooltipBg,
          titleColor: tk.tooltipText,
          bodyColor: tk.tooltipText,
          padding: 10,
          callbacks: {
            title(items) {
              const idx = items[0]?.dataIndex;
              return trend.keys?.[idx] || items[0]?.label || '';
            },
            label(ctx) {
              const unit = state.trendMetric === 'requests' ? ` ${t('unitReq')}` : ' Tokens';
              return ` ${ctx.dataset.label}: ${fmtNum(ctx.raw)}${unit}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: tk.textSecondary, maxTicksLimit: 12, font: { size: 11 } },
        },
        y: {
          beginAtZero: true,
          grid: { color: tk.gridColor },
          ticks: {
            color: tk.textSecondary,
            callback: (val) => (state.trendMetric === 'requests' ? fmtNum(val) : fmtCompact(val)),
          },
        },
      },
    },
  });
}

// ---------------- Tables ----------------
function renderBreakdownTable(breakdown) {
  const tbody = document.getElementById('breakdownTableBody');
  if (!breakdown.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="empty-state">${escapeHtml(t('breakdownEmpty'))}</td></tr>`;
    return;
  }
  tbody.innerHTML = breakdown
    .map(
      (m) => `
      <tr>
        <td>
          <span class="model-cell">
            <span class="chip-dot" style="background:${escapeHtml(m.color)}"></span>
            <span>${escapeHtml(m.modelName)}</span>
          </span>
        </td>
        <td>${escapeHtml(m.provider)}</td>
        <td class="num">${fmtNum(m.requests)}</td>
        <td class="num">${m.requestSharePct}%</td>
        <td class="num">${fmtNum(m.inputTokens)}</td>
        <td class="num">${fmtNum(m.outputTokens)}</td>
        <td class="num"><strong>${fmtNum(m.totalTokens)}</strong></td>
        <td class="num">
          <div class="share-bar-wrap">
            <div class="share-bar-track">
              <div class="share-bar-fill" style="width:${Math.min(100, m.tokenSharePct)}%;background:${escapeHtml(m.color)}"></div>
            </div>
            <span>${m.tokenSharePct}%</span>
          </div>
        </td>
        <td class="num">${fmtNum(m.avgLatencyMs)} ms</td>
        <td class="num"><strong>${fmtCost(m.estimatedCostUsd)}</strong></td>
      </tr>
    `
    )
    .join('');
}

function renderLogsTable(logs) {
  const tbody = document.getElementById('logsTableBody');
  const rows = logs?.rows || [];
  const total = logs?.total || 0;
  const page = logs?.page || 1;
  const pageSize = logs?.pageSize || state.pageSize;
  const totalPages = logs?.totalPages || 1;

  document.getElementById('logsCountSubtitle').textContent = t('logsCountFmt', { total: fmtNum(total) });

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-state">${escapeHtml(t('logsEmpty'))}</td></tr>`;
  } else {
    tbody.innerHTML = rows
      .map((r) => {
        const statusMap = {
          success: { cls: 'badge-success', text: t('statusSuccess') },
          error: { cls: 'badge-error', text: t('statusError') },
          cancelled: { cls: 'badge-cancelled', text: t('statusCancelled') },
        };
        const st = statusMap[r.status] || statusMap.success;
        const srcBadge =
          r.source === 'mock'
            ? `<span class="badge badge-mock">${escapeHtml(t('srcMock'))}</span>`
            : `<span class="badge badge-live">${escapeHtml(t('srcLive'))}</span>`;

        return `
          <tr>
            <td style="font-family:var(--font-mono);white-space:nowrap;font-size:12px;">${fmtTimestamp(r.timestamp)}</td>
            <td>
              <span class="model-cell">
                <span>${escapeHtml(r.modelName)}</span>
              </span>
            </td>
            <td class="task-cell">
              <div class="task-project" title="${escapeHtml(r.projectName)}">${escapeHtml(r.projectName)}</div>
              <div class="task-name" title="${escapeHtml(r.taskName)}">${escapeHtml(r.taskName)}</div>
            </td>
            <td class="num">${fmtNum(r.inputTokens)}</td>
            <td class="num">${fmtNum(r.outputTokens)}</td>
            <td class="num">${fmtNum(r.latencyMs)} ms</td>
            <td class="num">${fmtCost(r.estimatedCostUsd)}</td>
            <td style="white-space:nowrap;">
              <span class="badge ${st.cls}">${escapeHtml(st.text)}</span>
              ${srcBadge}
            </td>
          </tr>
        `;
      })
      .join('');
  }

  const startIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(total, page * pageSize);
  document.getElementById('paginationInfo').textContent = t('paginationFmt', {
    start: fmtNum(startIdx),
    end: fmtNum(endIdx),
    total: fmtNum(total),
  });
  document.getElementById('pageIndicator').textContent = `${page} / ${totalPages}`;
  document.getElementById('btnPrevPage').disabled = page <= 1;
  document.getElementById('btnNextPage').disabled = page >= totalPages;

  document.querySelectorAll('th.sortable').forEach((th) => {
    const key = th.dataset.sort;
    const arrow = th.querySelector('.sort-arrow');
    if (key === state.sortBy) {
      th.classList.add('sort-active');
      arrow.textContent = state.sortDir === 'asc' ? '▲' : '▼';
    } else {
      th.classList.remove('sort-active');
      arrow.textContent = '⇅';
    }
  });
}

// ---------------- Export ----------------
function triggerBrowserDownload(filename, mimeType, content) {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}

async function handleExport(format) {
  try {
    showToast(t('toastExporting', { format: format.toUpperCase() }));
    const result = await callAppTool('app_export_usage', {
      format,
      range: state.range,
      startDate: state.startDate,
      endDate: state.endDate,
      source: state.source,
      models: state.selectedModels,
      search: state.search,
    });
    if (!result) throw new Error('Empty export payload');

    state.lastExport = result;
    triggerBrowserDownload(result.filename, result.mimeType, result.content);

    document.getElementById('exportModalTitle').textContent = t('exportModalTitleFmt', { format: result.format.toUpperCase() });
    document.getElementById('exportSummaryText').textContent = t('exportSummaryFmt', {
      count: fmtNum(result.count),
      filename: result.filename,
    });
    document.getElementById('exportFilePath').textContent = result.filePath || t('exportPathStandalone');
    document.getElementById('exportPreviewArea').value = result.content.slice(0, 12000);
    document.getElementById('exportModal').classList.add('open');
    showToast(t('toastExportDone', { count: fmtNum(result.count), format: result.format.toUpperCase() }));
  } catch (err) {
    showToast(t('toastExportErr', { msg: err.message || err }));
  }
}

// ---------------- Modals & Event Wiring ----------------
function switchLimitsModalTab(tabName) {
  const isCalib = tabName !== 'capacities';
  document.querySelectorAll('#limitsModalTabs .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.modalTab === (isCalib ? 'calibrate' : 'capacities'));
  });
  document.getElementById('panelTabCalibrate').style.display = isCalib ? 'flex' : 'none';
  document.getElementById('panelTabCapacities').style.display = isCalib ? 'none' : 'flex';
}

function splitMsToDHM(ms) {
  const totalMin = Math.max(0, Math.round((Number(ms) || 0) / 60_000));
  const days = Math.floor(totalMin / (24 * 60));
  const hours = Math.floor((totalMin % (24 * 60)) / 60);
  const mins = totalMin % 60;
  return { days, hours, mins };
}

function openLimitsModal(defaultTab = 'calibrate') {
  const limits = state.data?.limits;
  const pools = limits?.pools;
  const cfg = limits?.config || {
    metric: 'tokens',
    pools: {
      gemini: {
        fiveHour: { tokens: 1500000, requests: 120, costUsd: 15 },
        weekly: { tokens: 12000000, requests: 900, costUsd: 100 },
      },
      claudeGpt: {
        fiveHour: { tokens: 800000, requests: 60, costUsd: 15 },
        weekly: { tokens: 6000000, requests: 450, costUsd: 100 },
      },
    },
  };

  // Populate Calibration Tab from current live values
  const gWk = pools?.gemini?.weekly;
  const g5h = pools?.gemini?.fiveHour;
  const cWk = pools?.claudeGpt?.weekly;
  const c5h = pools?.claudeGpt?.fiveHour;

  const gWkT = splitMsToDHM(gWk?.resetInMs);
  const g5hT = splitMsToDHM(g5h?.resetInMs);
  const cWkT = splitMsToDHM(cWk?.resetInMs);
  const c5hT = splitMsToDHM(c5h?.resetInMs);

  document.getElementById('calibGeminiWeekPct').value = gWk ? Math.round(gWk.leftPct) : 100;
  document.getElementById('calibGeminiWeekDays').value = gWk?.resetsAtMs ? gWkT.days : 0;
  document.getElementById('calibGeminiWeekHours').value = gWk?.resetsAtMs ? gWkT.hours : 0;

  document.getElementById('calibGemini5hPct').value = g5h ? Math.round(g5h.leftPct) : 100;
  document.getElementById('calibGemini5hHours').value = g5h?.resetsAtMs ? g5hT.hours : 0;
  document.getElementById('calibGemini5hMins').value = g5h?.resetsAtMs ? g5hT.mins : 0;

  document.getElementById('calibClaudeWeekPct').value = cWk ? Math.round(cWk.leftPct) : 100;
  document.getElementById('calibClaudeWeekDays').value = cWk?.resetsAtMs ? cWkT.days : 0;
  document.getElementById('calibClaudeWeekHours').value = cWk?.resetsAtMs ? cWkT.hours : 0;

  document.getElementById('calibClaude5hPct').value = c5h ? Math.round(c5h.leftPct) : 100;
  document.getElementById('calibClaude5hHours').value = c5h?.resetsAtMs ? c5hT.hours : 0;
  document.getElementById('calibClaude5hMins').value = c5h?.resetsAtMs ? c5hT.mins : 0;

  // Populate Capacities Tab
  document.getElementById('selectLimitMetric').value = cfg.metric || 'tokens';
  document.getElementById('inputGemini5hTokens').value = cfg.pools?.gemini?.fiveHour?.tokens ?? 1500000;
  document.getElementById('inputGeminiWeekTokens').value = cfg.pools?.gemini?.weekly?.tokens ?? 12000000;
  document.getElementById('inputGemini5hRequests').value = cfg.pools?.gemini?.fiveHour?.requests ?? 120;
  document.getElementById('inputGeminiWeekRequests').value = cfg.pools?.gemini?.weekly?.requests ?? 900;
  document.getElementById('inputGemini5hCost').value = cfg.pools?.gemini?.fiveHour?.costUsd ?? 15;
  document.getElementById('inputGeminiWeekCost').value = cfg.pools?.gemini?.weekly?.costUsd ?? 100;

  document.getElementById('inputClaude5hTokens').value = cfg.pools?.claudeGpt?.fiveHour?.tokens ?? 800000;
  document.getElementById('inputClaudeWeekTokens').value = cfg.pools?.claudeGpt?.weekly?.tokens ?? 6000000;
  document.getElementById('inputClaude5hRequests').value = cfg.pools?.claudeGpt?.fiveHour?.requests ?? 60;
  document.getElementById('inputClaudeWeekRequests').value = cfg.pools?.claudeGpt?.weekly?.requests ?? 450;
  document.getElementById('inputClaude5hCost').value = cfg.pools?.claudeGpt?.fiveHour?.costUsd ?? 15;
  document.getElementById('inputClaudeWeekCost').value = cfg.pools?.claudeGpt?.weekly?.costUsd ?? 100;

  switchLimitsModalTab(defaultTab);
  document.getElementById('limitsModal').classList.add('open');
}

async function openManageModal() {
  document.getElementById('manageModal').classList.add('open');
  try {
    const res = await callAppTool('app_get_pricing_catalog', {});
    const list = res?.models || [];
    document.getElementById('pricingTableBody').innerHTML = list
      .map(
        (m) => `
        <tr>
          <td><span class="model-cell"><span class="chip-dot" style="background:${escapeHtml(m.color)}"></span>${escapeHtml(m.displayName)}</span></td>
          <td>${escapeHtml(m.provider)}</td>
          <td class="num">$${m.inputPer1M.toFixed(2)}</td>
          <td class="num">$${m.outputPer1M.toFixed(2)}</td>
        </tr>
      `
      )
      .join('');
  } catch {}
}

function bindEvents() {
  // Language toggle (EN <-> 繁中)
  document.getElementById('langSegmented').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-lang]');
    if (!btn) return;
    const nextLang = btn.dataset.lang;
    if (nextLang && nextLang !== state.lang) {
      state.langSyncedFromServer = true;
      setLanguage(nextLang, { persist: true, notify: true });
    }
  });

  // Time Range
  document.getElementById('rangeSegmented').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-range]');
    if (!btn) return;
    const range = btn.dataset.range;
    state.range = range;
    state.page = 1;
    document.querySelectorAll('#rangeSegmented .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.getElementById('customDateBox').classList.toggle('visible', range === 'custom');
    if (range !== 'custom') {
      fetchDashboardData();
    }
  });

  document.getElementById('btnApplyCustomDate').addEventListener('click', () => {
    const s = document.getElementById('inputStartDate').value;
    const end = document.getElementById('inputEndDate').value;
    if (!s || !end) {
      showToast(t('toastNeedDates'));
      return;
    }
    state.range = 'custom';
    state.startDate = s;
    state.endDate = end;
    state.page = 1;
    fetchDashboardData();
  });

  // Source Filter
  document.getElementById('sourceSegmented').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-source]');
    if (!btn) return;
    state.source = btn.dataset.source;
    state.page = 1;
    document.querySelectorAll('#sourceSegmented .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    fetchDashboardData();
  });

  // Model Chips
  document.getElementById('modelChipsContainer').addEventListener('click', (e) => {
    const chip = e.target.closest('button[data-model]');
    if (!chip) return;
    const id = chip.dataset.model;
    if (id === '__ALL__') {
      state.selectedModels = [];
    } else {
      const idx = state.selectedModels.indexOf(id);
      if (idx >= 0) state.selectedModels.splice(idx, 1);
      else state.selectedModels.push(id);
    }
    state.page = 1;
    fetchDashboardData();
  });

  // Donut Metric
  document.getElementById('donutMetricSeg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-metric]');
    if (!btn) return;
    state.donutMetric = btn.dataset.metric;
    document.querySelectorAll('#donutMetricSeg .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    if (state.data) renderDonutChart(state.data.modelBreakdown || [], getChartThemeTokens());
  });

  // Trend Controls
  document.getElementById('trendGranularitySeg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-granularity]');
    if (!btn) return;
    state.granularity = btn.dataset.granularity;
    document.querySelectorAll('#trendGranularitySeg .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    fetchDashboardData();
  });

  document.getElementById('trendMetricSeg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-metric]');
    if (!btn) return;
    state.trendMetric = btn.dataset.metric;
    document.querySelectorAll('#trendMetricSeg .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    if (state.data) renderTrendChart(state.data.trend, getChartThemeTokens());
  });

  document.getElementById('trendModeSeg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    state.trendMode = btn.dataset.mode;
    document.querySelectorAll('#trendModeSeg .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    if (state.data) renderTrendChart(state.data.trend, getChartThemeTokens());
  });

  // Search, Sort, Pagination
  document.getElementById('inputSearchLogs').addEventListener('input', (e) => {
    state.search = e.target.value;
    state.page = 1;
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => fetchDashboardData(), 220);
  });

  document.getElementById('selectPageSize').addEventListener('change', (e) => {
    state.pageSize = Number(e.target.value) || 15;
    state.page = 1;
    fetchDashboardData();
  });

  document.querySelectorAll('th.sortable').forEach((th) => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (state.sortBy === key) {
        state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
      } else {
        state.sortBy = key;
        state.sortDir = 'desc';
      }
      state.page = 1;
      fetchDashboardData();
    });
  });

  document.getElementById('btnPrevPage').addEventListener('click', () => {
    if (state.page > 1) {
      state.page -= 1;
      fetchDashboardData();
    }
  });

  document.getElementById('btnNextPage').addEventListener('click', () => {
    const maxPages = state.data?.logs?.totalPages || 1;
    if (state.page < maxPages) {
      state.page += 1;
      fetchDashboardData();
    }
  });

  // Top Action Buttons
  document.getElementById('btnRefresh').addEventListener('click', () => {
    fetchDashboardData();
    showToast(t('toastRefreshed'));
  });

  document.getElementById('btnThemeToggle').addEventListener('click', () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('btnInjectSample').addEventListener('click', async () => {
    try {
      const res = await callAppTool('app_manage_mock_data', { action: 'inject_sample' });
      showToast(res?.message || t('toastSampleLogged'));
      await fetchDashboardData();
    } catch (err) {
      showToast(t('toastActionErr', { msg: err.message || err }));
    }
  });

  document.getElementById('btnExportCsv').addEventListener('click', () => handleExport('csv'));
  document.getElementById('btnExportJson').addEventListener('click', () => handleExport('json'));

  // Quota Limits Metric Switcher, Calibration & Capacities Modal
  document.getElementById('limitMetricSeg').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-limit-metric]');
    if (!btn) return;
    const nextMetric = btn.dataset.limitMetric;
    if (!nextMetric || nextMetric === state.data?.limits?.metric) return;
    try {
      await callAppTool('set_usage_limits', { metric: nextMetric });
      const metricLabelMap = {
        tokens: t('limitMetricTokens'),
        requests: t('limitMetricRequests'),
        cost: t('limitMetricCostUsd'),
      };
      showToast(t('toastLimitsMetricSwitched', { metric: metricLabelMap[nextMetric] || nextMetric }));
      await fetchDashboardData();
    } catch (err) {
      showToast(t('toastActionErr', { msg: err.message || err }));
    }
  });

  document.getElementById('btnCalibrateLimits').addEventListener('click', () => openLimitsModal('calibrate'));
  document.getElementById('btnConfigureLimits').addEventListener('click', () => openLimitsModal('capacities'));

  document.getElementById('limitsModalTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-modal-tab]');
    if (btn) switchLimitsModalTab(btn.dataset.modalTab);
  });

  const closeLimitsModal = () => document.getElementById('limitsModal').classList.remove('open');
  document.getElementById('btnCloseLimitsModal').addEventListener('click', closeLimitsModal);
  document.getElementById('btnCancelLimits').addEventListener('click', closeLimitsModal);
  document.getElementById('btnCancelCalibration').addEventListener('click', closeLimitsModal);

  const readOptNum = (id) => {
    const raw = document.getElementById(id).value;
    if (raw === '' || raw === null || raw === undefined) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  };

  document.getElementById('btnApplyCalibration').addEventListener('click', async () => {
    const payload = {
      geminiWeeklyLeftPct: readOptNum('calibGeminiWeekPct'),
      geminiWeeklyResetDays: readOptNum('calibGeminiWeekDays') ?? 0,
      geminiWeeklyResetHours: readOptNum('calibGeminiWeekHours') ?? 0,
      gemini5hLeftPct: readOptNum('calibGemini5hPct'),
      gemini5hResetHours: readOptNum('calibGemini5hHours') ?? 0,
      gemini5hResetMinutes: readOptNum('calibGemini5hMins') ?? 0,
      claudeGptWeeklyLeftPct: readOptNum('calibClaudeWeekPct'),
      claudeGptWeeklyResetDays: readOptNum('calibClaudeWeekDays') ?? 0,
      claudeGptWeeklyResetHours: readOptNum('calibClaudeWeekHours') ?? 0,
      claudeGpt5hLeftPct: readOptNum('calibClaude5hPct'),
      claudeGpt5hResetHours: readOptNum('calibClaude5hHours') ?? 0,
      claudeGpt5hResetMinutes: readOptNum('calibClaude5hMins') ?? 0,
    };

    const pctFields = [
      payload.geminiWeeklyLeftPct,
      payload.gemini5hLeftPct,
      payload.claudeGptWeeklyLeftPct,
      payload.claudeGpt5hLeftPct,
    ];
    const hasAnyValid = pctFields.some((v) => v !== undefined && v >= 0 && v <= 100);
    const hasInvalid = pctFields.some((v) => v !== undefined && (v < 0 || v > 100));
    if (!hasAnyValid || hasInvalid) {
      showToast(t('toastInvalidCalibration'));
      return;
    }

    try {
      await callAppTool('calibrate_usage_limits', payload);
      closeLimitsModal();
      showToast(t('toastCalibrationApplied'));
      await fetchDashboardData();
    } catch (err) {
      showToast(t('toastActionErr', { msg: err.message || err }));
    }
  });

  document.getElementById('btnClearCalibration').addEventListener('click', async () => {
    try {
      await callAppTool('calibrate_usage_limits', { clearCalibration: true });
      closeLimitsModal();
      showToast(t('toastCalibrationCleared'));
      await fetchDashboardData();
    } catch (err) {
      showToast(t('toastActionErr', { msg: err.message || err }));
    }
  });

  document.getElementById('btnSaveLimits').addEventListener('click', async () => {
    const metric = document.getElementById('selectLimitMetric').value;
    const args = {
      metric,
      geminiFiveHourTokens: Number(document.getElementById('inputGemini5hTokens').value),
      geminiWeeklyTokens: Number(document.getElementById('inputGeminiWeekTokens').value),
      geminiFiveHourRequests: Number(document.getElementById('inputGemini5hRequests').value),
      geminiWeeklyRequests: Number(document.getElementById('inputGeminiWeekRequests').value),
      geminiFiveHourCostUsd: Number(document.getElementById('inputGemini5hCost').value),
      geminiWeeklyCostUsd: Number(document.getElementById('inputGeminiWeekCost').value),
      claudeGptFiveHourTokens: Number(document.getElementById('inputClaude5hTokens').value),
      claudeGptWeeklyTokens: Number(document.getElementById('inputClaudeWeekTokens').value),
      claudeGptFiveHourRequests: Number(document.getElementById('inputClaude5hRequests').value),
      claudeGptWeeklyRequests: Number(document.getElementById('inputClaudeWeekRequests').value),
      claudeGptFiveHourCostUsd: Number(document.getElementById('inputClaude5hCost').value),
      claudeGptWeeklyCostUsd: Number(document.getElementById('inputClaudeWeekCost').value),
    };

    const nums = Object.entries(args)
      .filter(([k]) => k !== 'metric')
      .map(([, v]) => v);
    if (!nums.every((n) => Number.isFinite(n) && n > 0)) {
      showToast(t('toastInvalidLimit'));
      return;
    }

    try {
      await callAppTool('set_usage_limits', args);
      closeLimitsModal();
      showToast(t('toastLimitsSaved'));
      await fetchDashboardData();
    } catch (err) {
      showToast(t('toastActionErr', { msg: err.message || err }));
    }
  });

  document.getElementById('btnResetLimits').addEventListener('click', async () => {
    try {
      await callAppTool('set_usage_limits', { resetDefaults: true });
      closeLimitsModal();
      showToast(t('toastLimitsReset'));
      await fetchDashboardData();
    } catch (err) {
      showToast(t('toastActionErr', { msg: err.message || err }));
    }
  });

  // Modals
  document.getElementById('btnManageData').addEventListener('click', openManageModal);
  document.getElementById('btnCloseModal').addEventListener('click', () => {
    document.getElementById('manageModal').classList.remove('open');
  });
  document.getElementById('btnCloseExportModal').addEventListener('click', () => {
    document.getElementById('exportModal').classList.remove('open');
  });

  document.getElementById('btnCopyExport').addEventListener('click', async () => {
    if (!state.lastExport?.content) return;
    try {
      await navigator.clipboard.writeText(state.lastExport.content);
      showToast(t('toastCopied'));
    } catch {
      const area = document.getElementById('exportPreviewArea');
      area.select();
      document.execCommand('copy');
      showToast(t('toastCopiedFallback'));
    }
  });

  document.getElementById('btnRedownloadExport').addEventListener('click', () => {
    if (!state.lastExport) return;
    triggerBrowserDownload(state.lastExport.filename, state.lastExport.mimeType, state.lastExport.content);
  });

  async function manageAction(action) {
    try {
      const res = await callAppTool('app_manage_mock_data', { action });
      showToast(res?.message || t('toastActionDone'));
      document.getElementById('manageModal').classList.remove('open');
      state.page = 1;
      await fetchDashboardData();
    } catch (err) {
      showToast(t('toastActionErr', { msg: err.message || err }));
    }
  }

  document.getElementById('btnResetMock').addEventListener('click', () => manageAction('reset_mock'));
  document.getElementById('btnClearMock').addEventListener('click', () => manageAction('clear_mock'));
  document.getElementById('btnClearLive').addEventListener('click', () => manageAction('clear_live'));
}

// ---------------- Standalone Browser Preview Fallback ----------------
let standaloneEvents = null;
let standaloneLimitConfig = {
  metric: 'tokens',
  pools: {
    gemini: {
      fiveHour: { tokens: 1500000, requests: 120, costUsd: 15 },
      weekly: { tokens: 12000000, requests: 900, costUsd: 100 },
    },
    claudeGpt: {
      fiveHour: { tokens: 800000, requests: 60, costUsd: 15 },
      weekly: { tokens: 6000000, requests: 450, costUsd: 100 },
    },
  },
};
let standaloneCalibration = {
  gemini: { weekly: null, fiveHour: null },
  claudeGpt: { weekly: null, fiveHour: null },
};

function computeStandaloneLimits(events, args, now) {
  const MS_5H = 5 * 3600_000;
  const MS_WEEK = 7 * 86400_000;
  // Live-only just like the real server
  const liveWeek = events.filter((e) => e.source !== 'mock' && e.timestamp >= now - MS_WEEK && e.timestamp <= now);

  const classify = (e) => (/google|gemini/i.test(`${e.provider} ${e.modelId}`) ? 'gemini' : 'claudeGpt');

  const buildWin = (list, windowMs, capCfg, calib) => {
    const metric = standaloneLimitConfig.metric;
    const totalTokens = list.reduce((s, e) => s + e.totalTokens, 0);
    const requests = list.length;
    const cost = Number(list.reduce((s, e) => s + e.estimatedCostUsd, 0).toFixed(4));
    const used = metric === 'requests' ? requests : metric === 'cost' ? cost : totalTokens;
    const limit = metric === 'requests' ? capCfg.requests : metric === 'cost' ? capCfg.costUsd : capCfg.tokens;
    let leftPct = limit > 0 ? Number(Math.max(0, 100 - (used / limit) * 100).toFixed(1)) : 100;
    let resetsAtMs = list.length ? Math.min(...list.map((e) => e.timestamp)) + windowMs : null;
    let calibrated = false;
    let calibratedAtMs = null;

    if (calib && Number.isFinite(calib.leftPct)) {
      calibrated = true;
      calibratedAtMs = calib.calibratedAtMs;
      leftPct = calib.leftPct;
      resetsAtMs = calib.resetsAtMs || resetsAtMs;
    }

    const status = leftPct <= 0 ? 'exceeded' : leftPct <= 10 ? 'critical' : leftPct <= 30 ? 'warning' : 'ok';
    return {
      windowMs,
      metric,
      calibrated,
      calibratedAtMs,
      deltaRequests: 0,
      leftPct,
      usedPct: Number((100 - leftPct).toFixed(1)),
      status,
      requests,
      totalTokens,
      estimatedCostUsd: cost,
      resetsAtMs,
      resetInMs: resetsAtMs ? Math.max(0, resetsAtMs - now) : 0,
      topModels: [],
    };
  };

  const gWeek = liveWeek.filter((e) => classify(e) === 'gemini');
  const g5h = gWeek.filter((e) => e.timestamp >= now - MS_5H);
  const cWeek = liveWeek.filter((e) => classify(e) === 'claudeGpt');
  const c5h = cWeek.filter((e) => e.timestamp >= now - MS_5H);

  const pools = {
    gemini: {
      id: 'gemini',
      name: 'Gemini Models',
      weekly: buildWin(gWeek, MS_WEEK, standaloneLimitConfig.pools.gemini.weekly, standaloneCalibration.gemini.weekly),
      fiveHour: buildWin(g5h, MS_5H, standaloneLimitConfig.pools.gemini.fiveHour, standaloneCalibration.gemini.fiveHour),
    },
    claudeGpt: {
      id: 'claudeGpt',
      name: 'Claude and GPT models',
      weekly: buildWin(cWeek, MS_WEEK, standaloneLimitConfig.pools.claudeGpt.weekly, standaloneCalibration.claudeGpt.weekly),
      fiveHour: buildWin(c5h, MS_5H, standaloneLimitConfig.pools.claudeGpt.fiveHour, standaloneCalibration.claudeGpt.fiveHour),
    },
  };

  return {
    metric: standaloneLimitConfig.metric,
    source: 'live',
    anyCalibrated: Boolean(
      pools.gemini.weekly.calibrated ||
        pools.gemini.fiveHour.calibrated ||
        pools.claudeGpt.weekly.calibrated ||
        pools.claudeGpt.fiveHour.calibrated
    ),
    config: standaloneLimitConfig,
    calibration: standaloneCalibration,
    pools,
  };
}

function ensureStandaloneEvents() {
  if (standaloneEvents) return standaloneEvents;
  const models = [
    { id: 'gemini-3-pro', name: 'Gemini 3 Pro', provider: 'Google', color: '#4285F4', inP: 1.25, outP: 10 },
    { id: 'gemini-3-flash', name: 'Gemini 3 Flash', provider: 'Google', color: '#34A853', inP: 0.15, outP: 0.6 },
    { id: 'claude-sonnet-4.5', name: 'Claude Sonnet 4.5', provider: 'Anthropic', color: '#D97757', inP: 3, outP: 15 },
    { id: 'claude-opus-4.6', name: 'Claude Opus 4.6', provider: 'Anthropic', color: '#A855F7', inP: 15, outP: 75 },
    { id: 'gpt-5.2', name: 'GPT-5.2', provider: 'OpenAI', color: '#10B981', inP: 2.5, outP: 10 },
  ];
  const tasks = [
    ['antigravity-console', 'Dashboard responsive grid & charts refactor'],
    ['order-gateway', 'OAuth2 auth middleware fix'],
    ['analytics-pipeline', 'SQLite WAL query optimization'],
    ['design-system', 'Dark mode token sync'],
  ];
  const now = Date.now();
  const list = [];
  for (let i = 0; i < 90; i++) {
    const m = models[i % models.length];
    const [proj, task] = tasks[i % tasks.length];
    const ts = now - Math.floor((i / 90) * 14 * 86400_000);
    const inputTokens = 1500 + ((i * 733) % 14000);
    const outputTokens = 400 + ((i * 293) % 3200);
    const cost = Number(((inputTokens / 1e6) * m.inP + (outputTokens / 1e6) * m.outP).toFixed(6));
    list.push({
      id: `preview_${i + 1}`,
      timestamp: ts,
      isoTime: new Date(ts).toISOString(),
      modelId: m.id,
      modelName: m.name,
      provider: m.provider,
      color: m.color,
      projectName: proj,
      taskName: task,
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      latencyMs: 420 + ((i * 197) % 2800),
      estimatedCostUsd: cost,
      status: i % 29 === 0 ? 'error' : 'success',
      source: 'mock',
    });
  }
  standaloneEvents = list;
  return list;
}

function runStandaloneTool(name, args) {
  const events = ensureStandaloneEvents();
  if (name === 'app_set_language') {
    return { ok: true, language: args.language };
  }
  if (name === 'set_usage_limits') {
    if (args.resetDefaults) {
      standaloneLimitConfig = {
        metric: 'tokens',
        pools: {
          gemini: {
            fiveHour: { tokens: 1500000, requests: 120, costUsd: 15 },
            weekly: { tokens: 12000000, requests: 900, costUsd: 100 },
          },
          claudeGpt: {
            fiveHour: { tokens: 800000, requests: 60, costUsd: 15 },
            weekly: { tokens: 6000000, requests: 450, costUsd: 100 },
          },
        },
      };
    } else {
      if (args.metric) standaloneLimitConfig.metric = args.metric;
      if (args.geminiFiveHourTokens) standaloneLimitConfig.pools.gemini.fiveHour.tokens = Number(args.geminiFiveHourTokens);
      if (args.geminiWeeklyTokens) standaloneLimitConfig.pools.gemini.weekly.tokens = Number(args.geminiWeeklyTokens);
      if (args.geminiFiveHourRequests) standaloneLimitConfig.pools.gemini.fiveHour.requests = Number(args.geminiFiveHourRequests);
      if (args.geminiWeeklyRequests) standaloneLimitConfig.pools.gemini.weekly.requests = Number(args.geminiWeeklyRequests);
      if (args.geminiFiveHourCostUsd) standaloneLimitConfig.pools.gemini.fiveHour.costUsd = Number(args.geminiFiveHourCostUsd);
      if (args.geminiWeeklyCostUsd) standaloneLimitConfig.pools.gemini.weekly.costUsd = Number(args.geminiWeeklyCostUsd);
      if (args.claudeGptFiveHourTokens) standaloneLimitConfig.pools.claudeGpt.fiveHour.tokens = Number(args.claudeGptFiveHourTokens);
      if (args.claudeGptWeeklyTokens) standaloneLimitConfig.pools.claudeGpt.weekly.tokens = Number(args.claudeGptWeeklyTokens);
      if (args.claudeGptFiveHourRequests) standaloneLimitConfig.pools.claudeGpt.fiveHour.requests = Number(args.claudeGptFiveHourRequests);
      if (args.claudeGptWeeklyRequests) standaloneLimitConfig.pools.claudeGpt.weekly.requests = Number(args.claudeGptWeeklyRequests);
      if (args.claudeGptFiveHourCostUsd) standaloneLimitConfig.pools.claudeGpt.fiveHour.costUsd = Number(args.claudeGptFiveHourCostUsd);
      if (args.claudeGptWeeklyCostUsd) standaloneLimitConfig.pools.claudeGpt.weekly.costUsd = Number(args.claudeGptWeeklyCostUsd);
    }
    return { ok: true, config: standaloneLimitConfig, limits: computeStandaloneLimits(events, {}, Date.now()) };
  }
  if (name === 'calibrate_usage_limits') {
    const now = Date.now();
    if (args.clearCalibration) {
      standaloneCalibration = {
        gemini: { weekly: null, fiveHour: null },
        claudeGpt: { weekly: null, fiveHour: null },
      };
    } else {
      const mkReset = (d = 0, h = 0, m = 0) => {
        const ms = (d * 24 * 60 + h * 60 + m) * 60_000;
        return ms > 0 ? now + ms : null;
      };
      if (args.geminiWeeklyLeftPct !== undefined) {
        standaloneCalibration.gemini.weekly = {
          leftPct: Number(args.geminiWeeklyLeftPct),
          resetsAtMs: mkReset(args.geminiWeeklyResetDays, args.geminiWeeklyResetHours, args.geminiWeeklyResetMinutes),
          calibratedAtMs: now,
        };
      }
      if (args.gemini5hLeftPct !== undefined) {
        standaloneCalibration.gemini.fiveHour = {
          leftPct: Number(args.gemini5hLeftPct),
          resetsAtMs: mkReset(0, args.gemini5hResetHours, args.gemini5hResetMinutes),
          calibratedAtMs: now,
        };
      }
      if (args.claudeGptWeeklyLeftPct !== undefined) {
        standaloneCalibration.claudeGpt.weekly = {
          leftPct: Number(args.claudeGptWeeklyLeftPct),
          resetsAtMs: mkReset(args.claudeGptWeeklyResetDays, args.claudeGptWeeklyResetHours, args.claudeGptWeeklyResetMinutes),
          calibratedAtMs: now,
        };
      }
      if (args.claudeGpt5hLeftPct !== undefined) {
        standaloneCalibration.claudeGpt.fiveHour = {
          leftPct: Number(args.claudeGpt5hLeftPct),
          resetsAtMs: mkReset(0, args.claudeGpt5hResetHours, args.claudeGpt5hResetMinutes),
          calibratedAtMs: now,
        };
      }
    }
    return { ok: true, calibration: standaloneCalibration, limits: computeStandaloneLimits(events, {}, now) };
  }
  if (name === 'app_get_pricing_catalog') {
    return {
      models: [
        { displayName: 'Gemini 3 Pro', provider: 'Google', color: '#4285F4', inputPer1M: 1.25, outputPer1M: 10 },
        { displayName: 'Gemini 3 Flash', provider: 'Google', color: '#34A853', inputPer1M: 0.15, outputPer1M: 0.6 },
        { displayName: 'Claude Sonnet 4.5', provider: 'Anthropic', color: '#D97757', inputPer1M: 3.0, outputPer1M: 15 },
        { displayName: 'Claude Opus 4.6', provider: 'Anthropic', color: '#A855F7', inputPer1M: 15.0, outputPer1M: 75 },
        { displayName: 'GPT-5.2', provider: 'OpenAI', color: '#10B981', inputPer1M: 2.5, outputPer1M: 10 },
      ],
    };
  }
  if (name === 'app_manage_mock_data') {
    if (args.action === 'inject_sample') {
      const ts = Date.now();
      events.unshift({
        id: `preview_live_${ts}`,
        timestamp: ts,
        isoTime: new Date(ts).toISOString(),
        modelId: 'gemini-3-pro',
        modelName: 'Gemini 3 Pro',
        provider: 'Google',
        color: '#4285F4',
        projectName: 'antigravity-preview',
        taskName: 'Standalone preview sample event',
        inputTokens: 4200,
        outputTokens: 1180,
        totalTokens: 5380,
        latencyMs: 1240,
        estimatedCostUsd: 0.01705,
        status: 'success',
        source: 'live',
      });
      return { ok: true, message: t('toastSampleLogged') };
    }
    return { ok: true, message: t('toastActionDone') };
  }
  if (name === 'app_export_usage') {
    const isJson = args.format === 'json';
    const content = isJson
      ? JSON.stringify({ exportedAt: new Date().toISOString(), count: events.length, records: events }, null, 2)
      : '\uFEFFTimestamp,Model,Project,Input Tokens,Output Tokens,Latency(ms),Cost(USD)\r\n' +
        events.map((e) => `${e.isoTime},${e.modelName},${e.projectName},${e.inputTokens},${e.outputTokens},${e.latencyMs},${e.estimatedCostUsd}`).join('\r\n');
    return {
      format: isJson ? 'json' : 'csv',
      filename: `preview-usage.${isJson ? 'json' : 'csv'}`,
      filePath: '',
      mimeType: isJson ? 'application/json' : 'text/csv;charset=utf-8',
      count: events.length,
      content,
    };
  }

  const now = Date.now();
  const days = args.range === 'today' ? 1 : args.range === '30d' ? 30 : 7;
  const startMs = now - days * 86400_000;
  let filtered = events.filter((e) => e.timestamp >= startMs);
  if (args.source && args.source !== 'all') {
    filtered = filtered.filter((e) => e.source === args.source);
  }
  const byModelMap = new Map();
  for (const e of filtered) {
    if (!byModelMap.has(e.modelId)) {
      byModelMap.set(e.modelId, { modelId: e.modelId, modelName: e.modelName, provider: e.provider, color: e.color, requests: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, estimatedCostUsd: 0, latSum: 0 });
    }
    const b = byModelMap.get(e.modelId);
    b.requests++;
    b.inputTokens += e.inputTokens;
    b.outputTokens += e.outputTokens;
    b.totalTokens += e.totalTokens;
    b.estimatedCostUsd += e.estimatedCostUsd;
    b.latSum += e.latencyMs;
  }
  const totalTok = filtered.reduce((s, e) => s + e.totalTokens, 0);
  const totalReq = filtered.length;
  const breakdown = Array.from(byModelMap.values()).map((b) => ({
    ...b,
    requestSharePct: totalReq ? Number(((b.requests / totalReq) * 100).toFixed(1)) : 0,
    tokenSharePct: totalTok ? Number(((b.totalTokens / totalTok) * 100).toFixed(1)) : 0,
    avgLatencyMs: b.requests ? Math.round(b.latSum / b.requests) : 0,
  }));
  return {
    summary: {
      totalRequests: totalReq,
      successRate: 97.5,
      inputTokens: filtered.reduce((s, e) => s + e.inputTokens, 0),
      outputTokens: filtered.reduce((s, e) => s + e.outputTokens, 0),
      totalTokens: totalTok,
      estimatedCostUsd: Number(filtered.reduce((s, e) => s + e.estimatedCostUsd, 0).toFixed(4)),
      avgLatencyMs: totalReq ? Math.round(filtered.reduce((s, e) => s + e.latencyMs, 0) / totalReq) : 0,
      activeModelsCount: breakdown.length,
      deltas: { totalRequestsPct: 12.4, totalTokensPct: 8.6, estimatedCostPct: 5.2, avgLatencyPct: -4.1 },
    },
    limits: computeStandaloneLimits(events, args, now),
    availableModels: breakdown,
    modelBreakdown: breakdown,
    trend: {
      granularity: 'day',
      labels: ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'Yesterday', 'Today'],
      keys: ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'Yesterday', 'Today'],
      totalSeries: {
        tokens: [48000, 62000, 55000, 71000, 69000, 82000, 76000],
        inputTokens: [36000, 48000, 41000, 54000, 52000, 63000, 58000],
        outputTokens: [12000, 14000, 14000, 17000, 17000, 19000, 18000],
        requests: [8, 12, 10, 15, 13, 18, 14],
      },
      byModel: Object.fromEntries(
        breakdown.map((b, i) => [
          b.modelId,
          { modelId: b.modelId, modelName: b.modelName, color: b.color, tokens: [8000, 11000, 9500, 14000, 12000, 16000, 15000].map((v) => v + i * 2500), requests: [2, 3, 2, 4, 3, 5, 4] },
        ])
      ),
    },
    logs: { total: filtered.length, page: 1, pageSize: 15, totalPages: 1, rows: filtered.slice(0, 15) },
    meta: { range: args.range || '7d', startDate: 'Preview', endDate: 'Today', source: args.source || 'all', liveCount: 0, mockCount: events.length, dbPath: '', language: state.lang },
  };
}

// ---------------- Bootstrap ----------------
async function bootstrap() {
  bindEvents();
  applyStaticTranslations();

  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  setTheme(prefersDark ? 'dark' : 'light');

  const isInIframe = window.parent && window.parent !== window;
  if (!isInIframe) {
    state.standalone = true;
    await fetchDashboardData();
    return;
  }

  mcpApp = new App({ name: 'model-usage-dashboard', version: '1.1.0' }, {});

  // Register handlers before connect() so initial notifications are never missed
  mcpApp.ontoolinput = ({ arguments: args }) => {
    if (args?.range) {
      state.range = args.range;
      document.querySelectorAll('#rangeSegmented .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.range === state.range));
    }
    if (args?.source) {
      state.source = args.source;
      document.querySelectorAll('#sourceSegmented .seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.source === state.source));
    }
  };

  mcpApp.ontoolresult = (result) => {
    if (result?.structuredContent?.summary) {
      const serverLang = result.structuredContent.meta?.language;
      if (!state.langSyncedFromServer && serverLang) {
        state.langSyncedFromServer = true;
        state.lang = serverLang === 'zh-TW' ? 'zh-TW' : 'en';
        applyStaticTranslations();
      }
      renderAll(result.structuredContent);
    }
  };

  mcpApp.onhostcontextchanged = (ctx) => {
    applyHostContext(ctx);
  };

  try {
    await mcpApp.connect();
    state.connected = true;
    applyHostContext(mcpApp.getHostContext());

    if (!state.data) {
      await fetchDashboardData();
    }
  } catch {
    state.standalone = true;
    showToast(t('toastFallbackPreview'));
    await fetchDashboardData();
  }
}

bootstrap();
