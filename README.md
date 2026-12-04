# Antigravity Model Usage Dashboard Plugin（模型用量監控儀表板）

An Antigravity **MCP App (SEP-1865)** plugin for real-time monitoring and analytics of AI model usage — featuring **5-Hour & Weekly rolling quota limits (configurable by Tokens, Requests, or USD Cost)**, **English as the default UI language with a one-click switcher to Traditional Chinese (`EN | 繁中`)**, automatic Light/Dark theme synchronization, SQLite persistence, Lifecycle Hook usage middleware, and CSV/JSON export.

本插件遵循 **Antigravity 標準插件架構** 與 **MCP Apps（SEP-1865）** 規格，預設介面為 **英文（English）**，點擊頂部工具列的 **`EN | 繁中`** 切換鍵即可即時切換至繁體中文（偏好會自動儲存於本地 SQLite）。

## 目錄結構

```text
~/.gemini/config/plugins/model-usage-dashboard/
├── plugin.json                      # Antigravity 插件資訊清單（Manifest）
├── mcp_config.json                  # MCP App Stdio 伺服器設定（使用內建 agy-node）
├── hooks.json                       # Lifecycle Hooks（PreInvocation / PostInvocation / Stop 攔截器）
├── assets/
│   └── logo.svg                     # 插件向量圖示（高對比、深淺色主題皆清晰）
├── skills/
│   └── model-usage-dashboard/
│       └── SKILL.md                 # 代理技能說明檔（供對話中自然喚起儀表板與查詢摘要）
├── src/
│   ├── core/
│   │   ├── pricing.mjs              # 多模型費率表、模型識別正規化與動態配色
│   │   ├── storage.mjs              # Node 24 內建 node:sqlite（WAL 模式）本地持久化儲存層
│   │   ├── middleware.mjs           # UsageLoggerMiddleware 資料攔截器／紀錄器中介層介面
│   │   ├── mock-data.mjs            # 30 天跨多模型逼真模擬數據產生器
│   │   ├── limits.mjs               # 5 小時限額與每週限額（7 天滾動視窗）計算與設定持久化
│   │   └── analytics.mjs            # 時間範圍聚合、模型分佈、每小時／每日趨勢、搜尋排序與 CSV/JSON 序列化
│   ├── hooks/
│   │   └── usage-hook.mjs           # 由 hooks.json 觸發之輕量級用量攔截腳本
│   ├── server/
│   │   └── mcp-server.mjs           # MCP App Stdio JSON-RPC 2.0 伺服器（提供 ui:// 資源與工具）
│   └── ui/
│       ├── index.html               # 繁體中文儀表板頁面結構
│       ├── styles.css               # 原生 Antigravity 主題變數與響應式網格樣式
│       └── app.js                   # 前端互動邏輯與 Chart.js 4 圖表渲染
├── vendor/
│   ├── mcp-ext-apps.mjs             # 官方 @modelcontextprotocol/ext-apps SDK（離線內嵌用）
│   └── chart.umd.min.js             # Chart.js 4 圖表函式庫（離線內嵌用）
├── scripts/
│   └── build-ui.mjs                 # 零相依單檔 HTML 建置腳本（輸出至 dist/app.html）
├── dist/
│   └── app.html                     # 符合嚴格 CSP (default-src 'none') 之自包含儀表板檔案
└── tests/
    └── run-tests.mjs                # 單元測試、Hook 模擬測試與 MCP Server 端對端協定驗證
```

## 系統架構說明

1. **與 Antigravity 核心串接方式**：
   - **UI 掛載（MCP App Entrypoints）**：`open_usage_dashboard` 工具宣告 `ui://model-usage-dashboard/app.html`（MIME：`text/html;profile=mcp-app`）以及 `com.google.antigravity/ui.entrypoints` 的 `aux_pane`（側邊欄「+」分頁）與 `global`（左側導覽列全頁入口）。
   - **主題同步**：前端使用 `@modelcontextprotocol/ext-apps` 的 `applyDocumentTheme()` 與 `applyHostStyleVariables()`，自動與 Antigravity 深色／淺色主題同步並即時重繪所有圖表配色。
   - **自動攔截器（Lifecycle Hooks）**：透過 `hooks.json` 掛載 `PreInvocation`、`PostInvocation` 與 `Stop` 事件，紀錄每次模型呼叫的起始時間、專案工作區、模型名稱、實測延遲時間與依對話紀錄估算之 Token 數；並提供 `UsageLoggerMiddleware` 標準介面（`useBefore`、`useAfter`、`wrapModelCall`、`recordUsage`）與 `log_model_usage` MCP 工具，方便未來 Antigravity 暴露原生精確 Token API 時無縫替換。
2. **資料儲存方式**：
   - 採用 Antigravity 內建 Node 24 (`agy-node`) 的原生 `node:sqlite`，將資料庫存放於 `${PLUGIN_DATA}/usage.sqlite`。
   - 啟用 `WAL` 模式與 `busy_timeout = 5000`，確保 Lifecycle Hooks 與 MCP Server 並發讀寫安全無鎖死。
   - 首次啟動時自動植入 30 天跨多模型（Gemini 3 Pro/Flash、Claude Sonnet 4.5 / Opus 4.6、GPT-5.2、GPT-4.1 mini）的模擬資料，並透過 `source` 欄位（`live` / `mock`）清楚區隔，使用者可隨時於儀表板篩選、重建或清除。

## 建置與測試

```powershell
# 1. 重新打包單檔自包含前端 HTML（修改 src/ui/* 後執行）
agy-node "$env:USERPROFILE\.gemini\config\plugins\model-usage-dashboard\scripts\build-ui.mjs"

# 2. 執行完整單元測試與 MCP Server 端對端協定測試
agy-node "$env:USERPROFILE\.gemini\config\plugins\model-usage-dashboard\tests\run-tests.mjs"
```

## 快速開發熱重載

可在啟動 MCP Server 時設定環境變數 `USAGE_DASHBOARD_HTML` 指向開發中的 HTML 檔案，重新開啟側邊欄或全頁分頁即可即時載入最新畫面。
