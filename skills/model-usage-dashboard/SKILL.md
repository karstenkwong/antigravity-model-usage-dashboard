---
name: model-usage-dashboard
description: 開啟 Antigravity 模型用量監控儀表板、查詢各 AI 模型 Token 消耗與費用統計，或透過中介層記錄自訂模型呼叫事件。
---

# 模型用量監控儀表板（Model Usage Dashboard）

當使用者想查看 AI 模型使用量、分析 Token 消耗與預估花費，或匯出用量報表時，請優先使用本插件提供的 MCP 工具：

1. **開啟互動式儀表板**：呼叫 `open_usage_dashboard`（可選傳入 `range`: `"today"` | `"7d"` | `"30d"` 與 `source`: `"all"` | `"live"` | `"mock"`）。儀表板支援側邊欄分頁（`aux_pane`）與左側全頁入口（`global`）。
2. **純文字快速摘要**：若使用者只需要快速數字摘要，可呼叫 `get_usage_summary` 並以繁體中文重點回報。
3. **手動寫入用量事件**：呼叫 `log_model_usage` 透過 `UsageLoggerMiddleware` 將外部或自訂模型呼叫寫入本地 SQLite 資料庫。
