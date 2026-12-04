---
name: model-usage-dashboard
description: 開啟 Antigravity 模型用量監控儀表板、查詢各 AI 模型 Token 消耗與費用統計，或透過中介層記錄自訂模型呼叫事件。
---

# 模型用量監控儀表板（Model Usage Dashboard）

當使用者想查看 AI 模型使用量、分析 Token 消耗與預估花費，或匯出用量報表時，請優先使用本插件提供的 MCP 工具：

1. **開啟互動式儀表板**：呼叫 `open_usage_dashboard`（可選傳入 `range`: `"today"` | `"7d"` | `"30d"` 與 `source`: `"all"` | `"live"` | `"mock"`）。儀表板對齊 Antigravity 雙模型池（**Gemini Models** / **Claude and GPT models**）顯示 **Weekly limit** 與 **5h limit**（僅計算 Live 即時用量、排除模擬資料），並支援側邊欄分頁（`aux_pane`）與左側全頁入口（`global`）。
2. **純文字快速摘要**：若使用者只需要快速數字摘要或查詢 5 小時／每週限額剩餘額度，可呼叫 `get_usage_summary` 並重點回報。
3. **同步校準 Antigravity 限額快照**：呼叫 `calibrate_usage_limits` 將 Antigravity 原生 Usage 視窗顯示的剩餘百分比（`% left`）與重置倒數寫入校準（支援自動扣減後續即時用量與倒數歸零後重置）。
4. **自訂本地容量門檻**：呼叫 `set_usage_limits` 設定計量單位（`tokens` / `requests` / `cost`）與各模型池的本地容量門檻（或傳入 `resetDefaults: true` 重設）。
5. **手動寫入用量事件**：呼叫 `log_model_usage` 透過 `UsageLoggerMiddleware` 將外部或自訂模型呼叫寫入本地 SQLite 資料庫。
