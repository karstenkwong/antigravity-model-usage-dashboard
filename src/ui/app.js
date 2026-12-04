// 注意：本檔案在建置時與官方 @modelcontextprotocol/ext-apps SDK 同處於一個 ES Module 作用域中，
// 因此 __MCP_SDK__ (App, applyDocumentTheme, applyHostStyleVariables, applyHostFonts) 與全域 Chart 皆已就緒。

const { App, applyDocumentTheme, applyHostStyleVariables, applyHostFonts } = __MCP_SDK__;

const state = {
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

// ---------------- 數值與日期格式化工具 ----------------
const nfInt = new Intl.NumberFormat('zh-TW');

function fmtNum(n) {
  return nfInt.format(Math.round(Number(n) || 0));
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

// ---------------- 主題管理（自動同步 Antigravity 深淺模式） ----------------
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

// ---------------- 與 MCP Server 溝通 ----------------
async function callAppTool(name, args = {}) {
  if (!state.connected || !mcpApp) {
    return runStandaloneTool(name, args);
  }
  const result = await mcpApp.callServerTool({ name, arguments: args });
  if (result?.isError) {
    const errText = result?.content?.[0]?.text || '工具呼叫失敗';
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
      renderAll(payload);
    }
  } catch (err) {
    showToast(`資料載入失敗：${err.message || err}`);
  } finally {
    state.loading = false;
    document.getElementById('appRoot').classList.remove('loading-overlay');
  }
}

// ---------------- 畫面渲染邏輯 ----------------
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
    pillText.textContent = 'Antigravity MCP 已連線';
  } else {
    pill.classList.add('preview');
    pillText.textContent = '獨立預覽模式';
  }

  const live = meta?.liveCount ?? 0;
  const mock = meta?.mockCount ?? 0;
  summaryText.textContent = `即時攔截 ${fmtNum(live)} 筆・模擬資料 ${fmtNum(mock)} 筆・統計區間 ${meta?.startDate || '--'} ~ ${meta?.endDate || '--'}`;
  document.getElementById('modalDbPath').textContent = meta?.dbPath || '瀏覽器獨立預覽記憶體模式';
}

function renderModelChips(models) {
  const container = document.getElementById('modelChipsContainer');
  const allActive = state.selectedModels.length === 0;
  let html = `<span class="chips-label">偵測模型：</span>`;
  html += `<button class="model-chip ${allActive ? 'active' : ''}" data-model="__ALL__">全部模型 <span class="chip-count">(${models.length})</span></button>`;

  for (const m of models) {
    const active = state.selectedModels.includes(m.modelId);
    html += `
      <button class="model-chip ${active ? 'active' : ''}" data-model="${escapeHtml(m.modelId)}" title="${escapeHtml(m.provider)} ・ ${fmtNum(m.totalTokens)} Tokens">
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
  el.textContent = `${prefix}${val}% 較前期`;
  el.classList.remove('up', 'down');
  if (val > 0) el.classList.add(invertGood ? 'down' : 'up');
  else if (val < 0) el.classList.add(invertGood ? 'up' : 'down');
}

function renderSummaryCards(summary, meta) {
  document.getElementById('kpiRequests').textContent = fmtNum(summary.totalRequests);
  document.getElementById('kpiSuccessRate').textContent = `${summary.successRate}%`;
  document.getElementById('kpiActiveModels').textContent = `${summary.activeModelsCount} 個活躍模型`;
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

// ---------------- 圖表渲染 (Chart.js 4) ----------------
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
    legendEl.innerHTML = `<div class="empty-state">尚無模型佔比資料</div>`;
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
                return ` ${item.modelName}：${fmtNum(item.requests)} 次 (${item.requestSharePct}%)`;
              }
              return ` ${item.modelName}：${fmtNum(item.totalTokens)} Tokens (${item.tokenSharePct}%)`;
            },
          },
        },
      },
    },
  });

  legendEl.innerHTML = breakdown
    .map((m) => {
      const valText = metric === 'requests' ? `${fmtNum(m.requests)} 次` : fmtCompact(m.totalTokens);
      const pct = metric === 'requests' ? m.requestSharePct : m.tokenSharePct;
      return `
        <div class="donut-legend-item">
          <div class="donut-legend-left">
            <span class="chip-dot" style="background:${escapeHtml(m.color)}"></span>
            <span class="donut-legend-name" title="${escapeHtml(m.modelName)}">${escapeHtml(m.modelName)}</span>
          </div>
          <div class="donut-legend-right">
            <span>${valText}</span>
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
          label: 'Input Tokens（輸入）',
          data: inputVals,
          backgroundColor: 'rgba(59, 130, 246, 0.85)',
          borderRadius: 5,
          maxBarThickness: 28,
        },
        {
          label: 'Output Tokens（輸出）',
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
              return ` ${ctx.dataset.label}：${fmtNum(ctx.raw)}`;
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

  const granLabel = trend.granularity === 'hour' ? '每小時' : '每日';
  const metricLabel = state.trendMetric === 'requests' ? 'API 呼叫次數' : 'Token 消耗量';
  const modeLabel = state.trendMode === 'compare' ? '各模型疊加比較' : '總量趨勢';
  document.getElementById('trendSubtitle').textContent = `目前檢視：${granLabel} ${metricLabel}（${modeLabel}）`;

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
        label: '總 API 呼叫次數',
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
          label: '總消耗 Tokens',
          data: trend.totalSeries.tokens,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99, 102, 241, 0.14)',
          borderWidth: 2.4,
          pointRadius: 3,
          tension: 0.3,
          fill: true,
        },
        {
          label: 'Input Tokens',
          data: trend.totalSeries.inputTokens,
          borderColor: '#3b82f6',
          borderDash: [5, 4],
          borderWidth: 1.6,
          pointRadius: 2,
          tension: 0.3,
          fill: false,
        },
        {
          label: 'Output Tokens',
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
              const unit = state.trendMetric === 'requests' ? ' 次' : ' Tokens';
              return ` ${ctx.dataset.label}：${fmtNum(ctx.raw)}${unit}`;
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

// ---------------- 表格渲染 ----------------
function renderBreakdownTable(breakdown) {
  const tbody = document.getElementById('breakdownTableBody');
  if (!breakdown.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="empty-state">目前篩選條件下尚無任何模型用量紀錄</td></tr>`;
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

  document.getElementById('logsCountSubtitle').textContent = `符合條件共 ${fmtNum(total)} 筆明細紀錄（點選表頭可切換排序）`;

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty-state">查無符合條件的紀錄，請調整時間範圍或搜尋關鍵字</td></tr>`;
  } else {
    tbody.innerHTML = rows
      .map((r) => {
        const statusMap = {
          success: { cls: 'badge-success', text: '成功' },
          error: { cls: 'badge-error', text: '錯誤' },
          cancelled: { cls: 'badge-cancelled', text: '已取消' },
        };
        const st = statusMap[r.status] || statusMap.success;
        const srcBadge =
          r.source === 'mock'
            ? `<span class="badge badge-mock">模擬</span>`
            : `<span class="badge badge-live">即時</span>`;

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
              <span class="badge ${st.cls}">${st.text}</span>
              ${srcBadge}
            </td>
          </tr>
        `;
      })
      .join('');
  }

  const startIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(total, page * pageSize);
  document.getElementById('paginationInfo').textContent = `顯示第 ${fmtNum(startIdx)} - ${fmtNum(endIdx)} 筆，共 ${fmtNum(total)} 筆`;
  document.getElementById('pageIndicator').textContent = `${page} / ${totalPages}`;
  document.getElementById('btnPrevPage').disabled = page <= 1;
  document.getElementById('btnNextPage').disabled = page >= totalPages;

  // 更新表頭排序指示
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

// ---------------- 匯出功能 ----------------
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
    showToast(`正在產生 ${format.toUpperCase()} 報表...`);
    const result = await callAppTool('app_export_usage', {
      format,
      range: state.range,
      startDate: state.startDate,
      endDate: state.endDate,
      source: state.source,
      models: state.selectedModels,
      search: state.search,
    });
    if (!result) throw new Error('伺服器未回傳匯出資料');

    state.lastExport = result;
    triggerBrowserDownload(result.filename, result.mimeType, result.content);

    document.getElementById('exportModalTitle').textContent = `報表匯出完成（${result.format.toUpperCase()}）`;
    document.getElementById('exportSummaryText').textContent = `已成功匯出 ${fmtNum(result.count)} 筆紀錄，檔名：${result.filename}`;
    document.getElementById('exportFilePath').textContent = result.filePath || '（獨立預覽模式僅透過瀏覽器下載）';
    document.getElementById('exportPreviewArea').value = result.content.slice(0, 12000);
    document.getElementById('exportModal').classList.add('open');
    showToast(`已匯出 ${fmtNum(result.count)} 筆 ${result.format.toUpperCase()} 紀錄`);
  } catch (err) {
    showToast(`匯出失敗：${err.message || err}`);
  }
}

// ---------------- 彈窗與事件綁定 ----------------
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
  // 時間範圍切換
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
      showToast('請同時選擇起始與結束日期');
      return;
    }
    state.range = 'custom';
    state.startDate = s;
    state.endDate = end;
    state.page = 1;
    fetchDashboardData();
  });

  // 資料來源切換
  document.getElementById('sourceSegmented').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-source]');
    if (!btn) return;
    state.source = btn.dataset.source;
    state.page = 1;
    document.querySelectorAll('#sourceSegmented .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    fetchDashboardData();
  });

  // 模型篩選晶片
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

  // 圓餅圖指標切換
  document.getElementById('donutMetricSeg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-metric]');
    if (!btn) return;
    state.donutMetric = btn.dataset.metric;
    document.querySelectorAll('#donutMetricSeg .seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    if (state.data) renderDonutChart(state.data.modelBreakdown || [], getChartThemeTokens());
  });

  // 趨勢圖控制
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

  // 搜尋與排序、分頁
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

  // 頂部功能按鈕
  document.getElementById('btnRefresh').addEventListener('click', () => {
    fetchDashboardData();
    showToast('已更新最新統計資料');
  });

  document.getElementById('btnThemeToggle').addEventListener('click', () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  document.getElementById('btnInjectSample').addEventListener('click', async () => {
    try {
      const res = await callAppTool('app_manage_mock_data', { action: 'inject_sample' });
      showToast(res?.message || '已寫入測試事件');
      await fetchDashboardData();
    } catch (err) {
      showToast(`寫入失敗：${err.message || err}`);
    }
  });

  document.getElementById('btnExportCsv').addEventListener('click', () => handleExport('csv'));
  document.getElementById('btnExportJson').addEventListener('click', () => handleExport('json'));

  // 彈窗按鈕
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
      showToast('已複製完整報表內容至剪貼簿');
    } catch {
      const area = document.getElementById('exportPreviewArea');
      area.select();
      document.execCommand('copy');
      showToast('已選取並複製預覽區內容');
    }
  });

  document.getElementById('btnRedownloadExport').addEventListener('click', () => {
    if (!state.lastExport) return;
    triggerBrowserDownload(state.lastExport.filename, state.lastExport.mimeType, state.lastExport.content);
  });

  async function manageAction(action) {
    try {
      const res = await callAppTool('app_manage_mock_data', { action });
      showToast(res?.message || '操作完成');
      document.getElementById('manageModal').classList.remove('open');
      state.page = 1;
      await fetchDashboardData();
    } catch (err) {
      showToast(`操作失敗：${err.message || err}`);
    }
  }

  document.getElementById('btnResetMock').addEventListener('click', () => manageAction('reset_mock'));
  document.getElementById('btnClearMock').addEventListener('click', () => manageAction('clear_mock'));
  document.getElementById('btnClearLive').addEventListener('click', () => manageAction('clear_live'));
}

// ---------------- 獨立預覽模式降級引擎（讓直接開啟 dist/app.html 也能完整互動） ----------------
let standaloneEvents = null;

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
    ['antigravity-console', '儀表板響應式圖表開發'],
    ['order-gateway', 'OAuth2 認證模組修復'],
    ['analytics-pipeline', 'SQLite 查詢效能調校'],
    ['design-system', '深色模式色彩同步'],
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
        taskName: '獨立預覽測試事件',
        inputTokens: 4200,
        outputTokens: 1180,
        totalTokens: 5380,
        latencyMs: 1240,
        estimatedCostUsd: 0.01705,
        status: 'success',
        source: 'live',
      });
      return { ok: true, message: '已加入 1 筆獨立預覽即時事件' };
    }
    return { ok: true, message: '獨立預覽模式下僅供畫面展示' };
  }
  if (name === 'app_export_usage') {
    const isJson = args.format === 'json';
    const content = isJson
      ? JSON.stringify({ exportedAt: new Date().toISOString(), count: events.length, records: events }, null, 2)
      : '\uFEFF時間戳記,模型名稱,專案,Input Tokens,Output Tokens,延遲(ms),費用(USD)\r\n' +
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

  // app_get_dashboard_data 簡化聚合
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
    availableModels: breakdown,
    modelBreakdown: breakdown,
    trend: {
      granularity: 'day',
      labels: ['Day -6', 'Day -5', 'Day -4', 'Day -3', 'Day -2', '昨天', '今日'],
      keys: ['Day -6', 'Day -5', 'Day -4', 'Day -3', 'Day -2', '昨天', '今日'],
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
    meta: { range: args.range || '7d', startDate: '預覽起日', endDate: '今日', source: args.source || 'all', liveCount: 0, mockCount: events.length, dbPath: '' },
  };
}

// ---------------- 啟動初始化（MCP App 握手優先，非 iframe 自動切換獨立預覽） ----------------
async function bootstrap() {
  bindEvents();

  // 先依據系統偏好設定初始深淺主題，避免畫面閃爍
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  setTheme(prefersDark ? 'dark' : 'light');

  const isInIframe = window.parent && window.parent !== window;
  if (!isInIframe) {
    state.standalone = true;
    await fetchDashboardData();
    return;
  }

  mcpApp = new App({ name: 'model-usage-dashboard', version: '1.0.0' }, {});

  // 務必在 connect() 之前註冊 handlers，避免漏接初始 tool result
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

    // 若尚未收到宿主推送的 toolResult，主動查詢一次最新資料
    if (!state.data) {
      await fetchDashboardData();
    }
  } catch (err) {
    state.standalone = true;
    showToast(`無法連線至 MCP 宿主，已切換獨立預覽模式`);
    await fetchDashboardData();
  }
}

bootstrap();
