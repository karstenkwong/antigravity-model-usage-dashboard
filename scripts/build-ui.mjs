#!/usr/bin/env node
/**
 * 單檔自包含 HTML 建置腳本（零外部相依）
 * 將 vendor/mcp-ext-apps.mjs、vendor/chart.umd.min.js、src/ui/styles.css、src/ui/app.js
 * 內嵌組裝為符合 Antigravity 預設 CSP (default-src 'none') 的 dist/app.html
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function escapeInlineScript(code) {
  return code.replace(/<\/script/gi, '<\\/script');
}

function transformEsmSdkToConst(sdkSource) {
  // 將 @modelcontextprotocol/ext-apps 末尾的 `export{a as b, ...};` 轉換為同模組內的 `const __MCP_SDK__ = { b: a, ... };`
  const match = sdkSource.match(/export\s*\{([\s\S]*?)\}\s*;?\s*$/);
  if (!match) {
    throw new Error('找不到 vendor/mcp-ext-apps.mjs 結尾的 export 區塊');
  }
  const body = match[1].trim();
  const entries = body
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const m = part.match(/^([A-Za-z0-9_$]+)\s+as\s+([A-Za-z0-9_$]+)$/);
      if (m) return `${m[2]}: ${m[1]}`;
      return `${part}: ${part}`;
    });

  const prefix = sdkSource.slice(0, match.index);
  return `${prefix}\nconst __MCP_SDK__ = {\n  ${entries.join(',\n  ')}\n};\n`;
}

function build() {
  const template = fs.readFileSync(path.join(ROOT, 'src', 'ui', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'src', 'ui', 'styles.css'), 'utf8');
  const chartJs = fs.readFileSync(path.join(ROOT, 'vendor', 'chart.umd.min.js'), 'utf8');
  const rawSdk = fs.readFileSync(path.join(ROOT, 'vendor', 'mcp-ext-apps.mjs'), 'utf8');
  const appJs = fs.readFileSync(path.join(ROOT, 'src', 'ui', 'app.js'), 'utf8');

  const sdkBlock = transformEsmSdkToConst(rawSdk);

  const html = template
    .replace('/*__INLINE_CSS__*/', () => css)
    .replace('/*__INLINE_CHARTJS__*/', () => escapeInlineScript(chartJs))
    .replace('/*__INLINE_MCP_SDK__*/', () => escapeInlineScript(sdkBlock))
    .replace('/*__INLINE_APP_JS__*/', () => escapeInlineScript(appJs));

  const distDir = path.join(ROOT, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const outPath = path.join(distDir, 'app.html');
  fs.writeFileSync(outPath, html, 'utf8');

  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`已建置單檔儀表板：${outPath} (${sizeKb} KB)`);
}

build();
