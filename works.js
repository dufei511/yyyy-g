const FAVICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4f46e5"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path d="M16 19l11.5 26h9L48 19h-8.2L32 37.8 24.2 19H16z" fill="#fff"/><circle cx="48" cy="16" r="4.5" fill="#38bdf8"/></svg>';

const SHORT_CODE_RE = /^[0-9a-f-]{8,64}$/i;
const MAX_URL_LENGTH = 100000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const apiBase = (env.SHORTEN_API_BASE || "https://sublink.yubb.pp.ua").replace(/\/+$/, "");

    if (url.pathname === "/favicon.svg" || url.pathname === "/favicon.ico") {
      return new Response(FAVICON_SVG, {
        headers: {
          "content-type": "image/svg+xml;charset=UTF-8",
          "cache-control": "public, max-age=604800",
          "x-content-type-options": "nosniff"
        }
      });
    }

    if (url.pathname === "/api/shorten") {
      if (request.method !== "POST") {
        return new Response(JSON.stringify({ error: "Method Not Allowed" }), {
          status: 405,
          headers: { "content-type": "application/json;charset=UTF-8", allow: "POST" }
        });
      }

      const origin = request.headers.get("origin");
      if (origin && origin !== url.origin) {
        return new Response(JSON.stringify({ error: "Forbidden origin" }), {
          status: 403,
          headers: { "content-type": "application/json;charset=UTF-8" }
        });
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
          status: 400,
          headers: { "content-type": "application/json;charset=UTF-8" }
        });
      }

      const targetUrl = typeof body?.url === "string" ? body.url.trim() : "";
      const shortCode = typeof body?.shortCode === "string" ? body.shortCode.trim() : "";

      if (!targetUrl || !shortCode) {
        return new Response(JSON.stringify({ error: "Missing url or shortCode" }), {
          status: 400,
          headers: { "content-type": "application/json;charset=UTF-8" }
        });
      }
      if (!SHORT_CODE_RE.test(shortCode)) {
        return new Response(JSON.stringify({ error: "Invalid shortCode format" }), {
          status: 400,
          headers: { "content-type": "application/json;charset=UTF-8" }
        });
      }
      if (targetUrl.length > MAX_URL_LENGTH || !targetUrl.startsWith(apiBase + "/")) {
        return new Response(JSON.stringify({ error: "Disallowed target URL" }), {
          status: 400,
          headers: { "content-type": "application/json;charset=UTF-8" }
        });
      }

      const payload = JSON.stringify({ url: targetUrl, shortCode });
      try {
        const upstream = env.SUBLINK
          ? await env.SUBLINK.fetch("https://sublink.internal/shorten-v2", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: payload
            })
          : await fetch(apiBase + "/shorten-v2", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: payload
            });

        const text = await upstream.text();
        return new Response(text, {
          status: upstream.status,
          headers: {
            "content-type": upstream.headers.get("content-type") || "text/plain;charset=UTF-8",
            "cache-control": "no-store",
            "x-content-type-options": "nosniff"
          }
        });
      } catch {
        return new Response(JSON.stringify({ error: "Upstream proxy error" }), {
          status: 502,
          headers: { "content-type": "application/json;charset=UTF-8" }
        });
      }
    }

    const safeApiBase = JSON.stringify(apiBase).replace(/</g, "\\u003c");
    const html = HTML_CONTENT.replace('"__API_BASE__"', safeApiBase);

    return new Response(html, {
      headers: {
        "content-type": "text/html;charset=UTF-8",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer"
      }
    });
  }
};

const HTML_CONTENT = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>VMess 订阅生成器 Pro</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    :root {
      --bg: #f8fafc;
      --card: #ffffff;
      --text: #1e293b;
      --muted: #64748b;
      --subtle: #94a3b8;
      --border: #e2e8f0;
      --soft: #f1f5f9;
      --primary: #4f46e5;
      --primary-hover: #4338ca;
      --primary-soft: #eef2ff;
      --danger: #dc2626;
      --danger-soft: #fef2f2;
      --radius: 20px;
    }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    .container { max-width: 860px; margin: 0 auto; padding: 24px 16px 72px; }
    header { text-align: center; padding: 28px 0 32px; }
    header h1 { margin: 0 0 8px; font-size: clamp(1.75rem, 4vw, 2.35rem); font-weight: 900; letter-spacing: -0.02em; }
    header p { margin: 0; color: var(--subtle); font-size: 0.95rem; }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 22px;
      margin-bottom: 18px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }
    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
      flex-wrap: wrap;
    }
    .card-title { font-size: 0.85rem; font-weight: 800; color: #334155; letter-spacing: 0.06em; text-transform: uppercase; }
    .card-hint { font-size: 0.78rem; color: var(--subtle); }
    textarea, input[type="text"] {
      width: 100%;
      padding: 12px 14px;
      background: var(--bg);
      border: 1.5px solid var(--border);
      border-radius: 14px;
      color: var(--text);
      font-size: 0.875rem;
      outline: none;
      transition: border-color 0.15s, background 0.15s;
    }
    textarea:focus, input[type="text"]:focus { border-color: var(--primary); background: #fff; }
    textarea { min-height: 112px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      border: none;
      cursor: pointer;
      font: inherit;
      transition: all 0.15s;
    }
    .btn-pill {
      padding: 7px 14px;
      border-radius: 12px;
      font-size: 0.75rem;
      font-weight: 800;
      background: var(--primary-soft);
      color: var(--primary);
    }
    .btn-pill:hover { background: #e0e7ff; }
    .btn-ghost {
      padding: 6px 10px;
      border-radius: 10px;
      font-size: 0.75rem;
      font-weight: 700;
      background: var(--soft);
      color: var(--muted);
    }
    .btn-ghost:hover { background: var(--primary); color: #fff; }
    .btn-primary {
      width: 100%;
      padding: 17px 20px;
      border-radius: var(--radius);
      background: var(--primary);
      color: #fff;
      font-size: 1.1rem;
      font-weight: 800;
      box-shadow: 0 10px 24px -8px rgba(79, 70, 229, 0.55);
      margin-bottom: 26px;
    }
    .btn-primary:hover:not(:disabled) { background: var(--primary-hover); transform: translateY(-1px); }
    .btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: var(--soft);
      color: var(--muted);
      flex-shrink: 0;
    }
    .btn-icon:hover { background: var(--primary); color: #fff; }
    .btn-del {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: transparent;
      color: #f87171;
      font-size: 1rem;
      flex-shrink: 0;
    }
    .btn-del:hover { background: var(--danger-soft); color: var(--danger); }
    .picker-wrap { position: relative; }
    .picker-btn {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      background: var(--bg);
      border: 1.5px solid var(--border);
      border-radius: 14px;
      text-align: left;
      cursor: pointer;
    }
    .picker-btn:hover { border-color: #a5b4fc; }
    .picker-flag { font-size: 1.4rem; line-height: 1; }
    .picker-name { font-weight: 700; color: #334155; }
    .picker-preview { margin-left: auto; font-size: 0.76rem; color: var(--subtle); font-family: ui-monospace, monospace; }
    .picker-menu {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      right: 0;
      background: #fff;
      border: 1px solid var(--border);
      border-radius: 16px;
      box-shadow: 0 18px 36px -12px rgba(15, 23, 42, 0.2);
      z-index: 30;
      overflow: hidden;
    }
    .picker-search { padding: 10px; border-bottom: 1px solid var(--soft); }
    .picker-list { max-height: 240px; overflow-y: auto; }
    .picker-item {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border: none;
      background: transparent;
      cursor: pointer;
      text-align: left;
      font: inherit;
      font-size: 0.875rem;
      color: #475569;
    }
    .picker-item:hover, .picker-item.active { background: var(--primary-soft); color: var(--primary); }
    .preset-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
      gap: 8px;
    }
    .preset-chip {
      background: var(--bg);
      border: 1px solid var(--soft);
      border-radius: 11px;
      padding: 8px 10px;
      font-size: 0.76rem;
      font-family: ui-monospace, monospace;
      color: var(--muted);
      text-align: center;
      word-break: break-all;
    }
    .domain-list { display: flex; flex-direction: column; gap: 10px; }
    .domain-row { display: flex; gap: 8px; align-items: center; }
    .domain-row input { font-family: ui-monospace, monospace; }
    .add-dashed {
      width: 100%;
      padding: 10px;
      border-radius: 12px;
      border: 1.5px dashed var(--border);
      background: transparent;
      color: var(--subtle);
      font-weight: 700;
      font-size: 0.85rem;
      cursor: pointer;
    }
    .add-dashed:hover { background: var(--bg); color: var(--muted); }
    .error-box {
      background: var(--danger-soft);
      color: var(--danger);
      border: 1px solid #fecaca;
      border-radius: 14px;
      padding: 12px 16px;
      margin-bottom: 16px;
      font-size: 0.9rem;
      font-weight: 700;
      text-align: center;
    }
    .subs-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 14px;
      margin-bottom: 18px;
    }
    .sub-card {
      background: var(--card);
      border: 1px solid var(--soft);
      border-radius: 18px;
      padding: 18px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }
    .sub-url {
      margin-top: 10px;
      background: var(--bg);
      border: 1px solid var(--soft);
      border-radius: 12px;
      padding: 10px 12px;
      font-family: ui-monospace, monospace;
      font-size: 0.76rem;
      color: var(--muted);
      word-break: break-all;
    }
    .nodes-scroll { max-height: 260px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding-right: 4px; }
    .node-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: var(--bg);
      border: 1px solid var(--soft);
      border-radius: 12px;
      padding: 8px 12px;
      font-family: ui-monospace, monospace;
      font-size: 0.78rem;
      color: #475569;
    }
    .node-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .toast {
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #0f172a;
      color: #fff;
      padding: 10px 22px;
      border-radius: 999px;
      font-size: 0.88rem;
      font-weight: 700;
      box-shadow: 0 16px 32px -8px rgba(15, 23, 42, 0.35);
      z-index: 60;
      transition: opacity 0.2s, transform 0.2s;
    }
    .hidden { display: none !important; }
    .fade-in { animation: fadeIn 0.32s ease-out forwards; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    .scroll::-webkit-scrollbar { width: 5px; }
    .scroll::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 10px; }
    .scroll::-webkit-scrollbar-thumb { background: #c7d2fe; border-radius: 10px; }
    .actions-inline { display: flex; gap: 8px; align-items: center; }
    footer { text-align: center; color: var(--subtle); font-size: 0.76rem; margin-top: 28px; }
  </style>
</head>
<body>
  <div id="toast" class="toast hidden" role="status" aria-live="polite"></div>

  <div class="container">
    <header>
      <h1>VMess 订阅生成器 Pro</h1>
      <p>零外部依赖 · UTF-8 中文兼容 · 多节点批量 · 内部服务直连</p>
    </header>

    <section class="card">
      <div class="card-head">
        <span class="card-title">原始 VMess 节点</span>
        <span class="card-hint">支持一次粘贴多行，每行一条 vmess:// 链接</span>
      </div>
      <textarea id="vmessInput" placeholder="在此粘贴一条或多条 vmess:// 原始节点（支持中文备注）"></textarea>
    </section>

    <section class="card">
      <div class="card-head">
        <span class="card-title">节点归属地</span>
        <span class="card-hint">国旗将自动拼接在节点名称前</span>
      </div>
      <div class="picker-wrap" id="countryPickerWrap">
        <button type="button" class="picker-btn" id="countryTrigger" aria-expanded="false">
          <span class="picker-flag" id="countryFlag">🇭🇰</span>
          <span class="picker-name" id="countryName">香港</span>
          <span class="picker-preview" id="countryPreview">预览：🇭🇰 cf.130519.xyz</span>
          <span style="color:#cbd5e1">▾</span>
        </button>
        <div class="picker-menu hidden" id="countryMenu">
          <div class="picker-search">
            <input type="text" id="countrySearch" placeholder="搜索国家或地区...">
          </div>
          <div class="picker-list scroll" id="countryList"></div>
        </div>
      </div>
    </section>

    <section class="card">
      <div class="card-head">
        <span class="card-title">优选域名配置</span>
        <div class="actions-inline">
          <button type="button" class="btn btn-pill" id="toggleDomainsBtn">切换自定义</button>
        </div>
      </div>
      <div id="presetDomainsView" class="preset-grid"></div>
      <div id="customDomainsView" class="hidden">
        <div id="customDomainsList" class="domain-list"></div>
        <div style="display:flex;gap:8px;margin-top:10px;">
          <button type="button" class="add-dashed" id="addDomainBtn">+ 添加域名</button>
          <button type="button" class="btn btn-ghost" id="clearDomainsBtn" style="white-space:nowrap;">清空</button>
        </div>
        <p class="card-hint" style="margin:8px 0 0;">自定义域名会自动保存在浏览器本地（localStorage）。</p>
      </div>
    </section>

    <div id="errorBox" class="error-box hidden" role="alert"></div>

    <button type="button" class="btn btn-primary" id="generateBtn">立即生成 4 种订阅地址</button>

    <div id="results" class="hidden fade-in">
      <div id="subsGrid" class="subs-grid"></div>

      <section class="card">
        <div class="card-head" style="border-bottom:1px solid var(--soft);padding-bottom:12px;">
          <span class="card-title" id="nodesTitle">节点预览 (0)</span>
          <button type="button" class="btn btn-pill" id="copyAllNodesBtn">复制全部节点</button>
        </div>
        <div id="nodesList" class="nodes-scroll scroll"></div>
      </section>
    </div>

    <footer>Powered by Cloudflare Workers · Sublink Service Binding</footer>
  </div>

  <script>
  (() => {
    "use strict";
    const API_BASE = "__API_BASE__";
    const STORAGE_KEY_DOMAINS = "yyyy_custom_domains_v1";
    const STORAGE_KEY_MODE = "yyyy_use_preset_v1";
    const PRESET_DOMAINS = [
      "mfa.gov.ua", "saas.sin.fan", "store.ubi.com", "cf.130519.xyz",
      "cf.008500.xyz", "cf.090227.xyz", "cf.877774.xyz",
      "cdns.doon.eu.org", "sub.danfeng.eu.org", "cf.zhetengsha.eu.org"
    ];
    const COUNTRY_LIST = [
      { flag: "🇭🇰", name: "香港" }, { flag: "🇯🇵", name: "日本" },
      { flag: "🇸🇬", name: "新加坡" }, { flag: "🇺🇸", name: "美国" },
      { flag: "🇬🇧", name: "英国" }, { flag: "🇩🇪", name: "德国" },
      { flag: "🇫🇷", name: "法国" }, { flag: "🇳🇱", name: "荷兰" },
      { flag: "🇨🇦", name: "加拿大" }, { flag: "🇦🇺", name: "澳大利亚" },
      { flag: "🇰🇷", name: "韩国" }, { flag: "🇹🇼", name: "台湾" },
      { flag: "🇷🇺", name: "俄罗斯" }, { flag: "🇹🇷", name: "土耳其" },
      { flag: "🇧🇷", name: "巴西" }, { flag: "🇦🇷", name: "阿根廷" },
      { flag: "🇮🇳", name: "印度" }, { flag: "🇮🇩", name: "印尼" },
      { flag: "🇵🇭", name: "菲律宾" }, { flag: "🇹🇭", name: "泰国" },
      { flag: "🇻🇳", name: "越南" }, { flag: "🇲🇾", name: "马来西亚" },
      { flag: "🇺🇦", name: "乌克兰" }, { flag: "🇵🇱", name: "波兰" },
      { flag: "🇨🇭", name: "瑞士" }, { flag: "🇸🇪", name: "瑞典" },
      { flag: "🇳🇴", name: "挪威" }, { flag: "🇫🇮", name: "芬兰" },
      { flag: "🇿🇦", name: "南非" }, { flag: "🌐", name: "未知" }
    ];
    const SUB_TYPES = [
      { name: "Xray Link", path: "/x/" },
      { name: "SingBox Link", path: "/b/" },
      { name: "Clash Link", path: "/c/" },
      { name: "Surge Link", path: "/s/" }
    ];
    const COPY_SVG = '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

    const textEncoder = new TextEncoder();
    const textDecoder = new TextDecoder("utf-8", { fatal: false });

    function decodeBase64Utf8(input) {
      let b64 = input.trim().replace(/-/g, "+").replace(/_/g, "/").replace(/\\s+/g, "");
      const pad = b64.length % 4;
      if (pad) b64 += "=".repeat(4 - pad);
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return textDecoder.decode(bytes);
    }

    function encodeBase64Utf8(str) {
      const bytes = textEncoder.encode(str);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin);
    }

    function parseVmessLine(line) {
      const raw = line.trim();
      if (!raw.toLowerCase().startsWith("vmess://")) {
        throw new Error("必须以 vmess:// 开头");
      }
      const b64 = raw.slice(8);
      if (!b64) throw new Error("节点内容为空");
      const jsonStr = decodeBase64Utf8(b64);
      const cfg = JSON.parse(jsonStr);
      if (!cfg || typeof cfg !== "object" || !cfg.id) {
        throw new Error("缺少有效的 VMess 配置字段 (id)");
      }
      return cfg;
    }

    let toastTimer = 0;
    function showToast(msg) {
      const el = document.getElementById("toast");
      el.textContent = msg;
      el.classList.remove("hidden");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.add("hidden"), 2200);
    }

    function setError(msg) {
      const el = document.getElementById("errorBox");
      if (!msg) {
        el.textContent = "";
        el.classList.add("hidden");
      } else {
        el.textContent = msg;
        el.classList.remove("hidden");
      }
    }

    async function copyText(text, label = "已复制") {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        showToast(label);
      } catch {
        showToast("复制失败，请手动选中复制");
      }
    }

    function loadCustomDomains() {
      try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY_DOMAINS) || "[]");
        if (Array.isArray(parsed) && parsed.length) return parsed.map(String);
      } catch {}
      return [""];
    }

    function saveCustomDomains(list) {
      try {
        localStorage.setItem(STORAGE_KEY_DOMAINS, JSON.stringify(list));
      } catch {}
    }

    let selectedCountry = COUNTRY_LIST[0];
    let usePreset = localStorage.getItem(STORAGE_KEY_MODE) !== "custom";
    let customDomains = loadCustomDomains();
    let generatedNodes = [];

    const countryTrigger = document.getElementById("countryTrigger");
    const countryMenu = document.getElementById("countryMenu");
    const countrySearch = document.getElementById("countrySearch");
    const countryListEl = document.getElementById("countryList");

    function renderCountryButton() {
      document.getElementById("countryFlag").textContent = selectedCountry.flag;
      document.getElementById("countryName").textContent = selectedCountry.name;
      document.getElementById("countryPreview").textContent = "预览：" + selectedCountry.flag + " cf.130519.xyz";
    }

    function renderCountryList(filter = "") {
      const q = filter.trim().toLowerCase();
      const items = COUNTRY_LIST.filter(c => !q || c.name.toLowerCase().includes(q) || c.flag.includes(q));
      countryListEl.innerHTML = "";
      if (!items.length) {
        const empty = document.createElement("div");
        empty.style.cssText = "padding:14px;text-align:center;color:#94a3b8;font-size:0.85rem;";
        empty.textContent = "未找到匹配地区";
        countryListEl.appendChild(empty);
        return;
      }
      for (const c of items) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "picker-item" + (c.name === selectedCountry.name ? " active" : "");
        btn.innerHTML = '<span style="font-size:1.2rem;">' + c.flag + '</span><span>' + c.name + '</span>';
        btn.addEventListener("click", () => {
          selectedCountry = c;
          renderCountryButton();
          closeCountryMenu();
        });
        countryListEl.appendChild(btn);
      }
    }

    function openCountryMenu() {
      countryMenu.classList.remove("hidden");
      countryTrigger.setAttribute("aria-expanded", "true");
      countrySearch.value = "";
      renderCountryList("");
      setTimeout(() => countrySearch.focus(), 0);
    }

    function closeCountryMenu() {
      countryMenu.classList.add("hidden");
      countryTrigger.setAttribute("aria-expanded", "false");
    }

    countryTrigger.addEventListener("click", () => {
      if (countryMenu.classList.contains("hidden")) openCountryMenu();
      else closeCountryMenu();
    });
    countrySearch.addEventListener("input", () => renderCountryList(countrySearch.value));
    document.addEventListener("click", (e) => {
      if (!document.getElementById("countryPickerWrap").contains(e.target)) closeCountryMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeCountryMenu();
    });

    const presetView = document.getElementById("presetDomainsView");
    const customView = document.getElementById("customDomainsView");
    const customListEl = document.getElementById("customDomainsList");
    const toggleDomainsBtn = document.getElementById("toggleDomainsBtn");

    for (const d of PRESET_DOMAINS) {
      const chip = document.createElement("div");
      chip.className = "preset-chip";
      chip.textContent = d;
      presetView.appendChild(chip);
    }

    function renderDomainMode() {
      if (usePreset) {
        presetView.classList.remove("hidden");
        customView.classList.add("hidden");
        toggleDomainsBtn.textContent = "切换自定义";
      } else {
        presetView.classList.add("hidden");
        customView.classList.remove("hidden");
        toggleDomainsBtn.textContent = "使用内置列表";
        renderCustomDomainInputs();
      }
    }

    function renderCustomDomainInputs() {
      customListEl.innerHTML = "";
      if (!customDomains.length) customDomains = [""];
      customDomains.forEach((val, idx) => {
        const row = document.createElement("div");
        row.className = "domain-row";
        const inp = document.createElement("input");
        inp.type = "text";
        inp.value = val;
        inp.placeholder = "例如：cf.example.com";
        inp.addEventListener("input", () => {
          customDomains[idx] = inp.value;
          saveCustomDomains(customDomains);
        });
        row.appendChild(inp);
        if (customDomains.length > 1) {
          const del = document.createElement("button");
          del.type = "button";
          del.className = "btn btn-del";
          del.textContent = "✕";
          del.addEventListener("click", () => {
            customDomains.splice(idx, 1);
            saveCustomDomains(customDomains);
            renderCustomDomainInputs();
          });
          row.appendChild(del);
        }
        customListEl.appendChild(row);
      });
    }

    toggleDomainsBtn.addEventListener("click", () => {
      usePreset = !usePreset;
      try { localStorage.setItem(STORAGE_KEY_MODE, usePreset ? "preset" : "custom"); } catch {}
      renderDomainMode();
    });
    document.getElementById("addDomainBtn").addEventListener("click", () => {
      customDomains.push("");
      saveCustomDomains(customDomains);
      renderCustomDomainInputs();
    });
    document.getElementById("clearDomainsBtn").addEventListener("click", () => {
      customDomains = [""];
      saveCustomDomains(customDomains);
      renderCustomDomainInputs();
    });

    function renderResults(uuid, nodes) {
      const resultsEl = document.getElementById("results");
      const subsGrid = document.getElementById("subsGrid");
      const nodesList = document.getElementById("nodesList");
      subsGrid.innerHTML = "";
      nodesList.innerHTML = "";

      for (const t of SUB_TYPES) {
        const fullUrl = API_BASE + t.path + uuid;
        const card = document.createElement("div");
        card.className = "sub-card";
        const head = document.createElement("div");
        head.className = "card-head";
        head.style.marginBottom = "0";
        const title = document.createElement("span");
        title.className = "card-title";
        title.textContent = t.name;
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "btn btn-icon";
        copyBtn.title = "复制 " + t.name;
        copyBtn.innerHTML = COPY_SVG;
        copyBtn.addEventListener("click", () => copyText(fullUrl, t.name + " 已复制"));
        head.appendChild(title);
        head.appendChild(copyBtn);
        const urlBox = document.createElement("div");
        urlBox.className = "sub-url";
        urlBox.textContent = fullUrl;
        card.appendChild(head);
        card.appendChild(urlBox);
        subsGrid.appendChild(card);
      }

      document.getElementById("nodesTitle").textContent = "节点预览 (" + nodes.length + ")";
      for (const n of nodes) {
        const row = document.createElement("div");
        row.className = "node-item";
        const name = document.createElement("span");
        name.className = "node-name";
        name.textContent = n.ps;
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "btn btn-icon";
        copyBtn.style.width = "30px";
        copyBtn.style.height = "30px";
        copyBtn.innerHTML = COPY_SVG;
        copyBtn.addEventListener("click", () => copyText(n.vmess, "节点已复制"));
        row.appendChild(name);
        row.appendChild(copyBtn);
        nodesList.appendChild(row);
      }

      resultsEl.classList.remove("hidden");
    }

    document.getElementById("copyAllNodesBtn").addEventListener("click", () => {
      if (!generatedNodes.length) return;
      copyText(generatedNodes.map(n => n.vmess).join("\\n"), "全部节点已复制");
    });

    const generateBtn = document.getElementById("generateBtn");
    generateBtn.addEventListener("click", async () => {
      setError("");
      document.getElementById("results").classList.add("hidden");
      generatedNodes = [];

      const rawText = document.getElementById("vmessInput").value;
      const lines = rawText.split(/\\r?\\n/).map(s => s.trim()).filter(Boolean);
      if (!lines.length) return setError("请输入至少一条原始 vmess:// 节点");

      const domainCandidates = usePreset ? PRESET_DOMAINS : customDomains;
      const validDomains = [...new Set(domainCandidates.map(d => d.trim()).filter(Boolean))];
      if (!validDomains.length) return setError("请提供至少一个有效域名");

      let baseConfigs;
      try {
        baseConfigs = lines.map((line, i) => {
          try { return parseVmessLine(line); }
          catch (err) { throw new Error("第 " + (i + 1) + " 行节点无效：" + err.message); }
        });
      } catch (err) {
        return setError(err.message);
      }

      const nodes = [];
      for (let i = 0; i < baseConfigs.length; i++) {
        const cfg = baseConfigs[i];
        const suffix = baseConfigs.length > 1 ? (" #" + (i + 1)) : "";
        for (const domain of validDomains) {
          const ps = selectedCountry.flag + " " + domain + suffix;
          const nextCfg = Object.assign({}, cfg, { add: domain, ps });
          nodes.push({ domain, ps, vmess: "vmess://" + encodeBase64Utf8(JSON.stringify(nextCfg)) });
        }
      }

      generateBtn.disabled = true;
      generateBtn.textContent = "正在生成订阅...";
      try {
        const uuid = self.crypto.randomUUID();
        const longUrl =
          API_BASE +
          "/singbox?config=" +
          encodeURIComponent(nodes.map(n => n.vmess).join("\\n")) +
          "&ua=&selectedRules=%22comprehensive%22&customRules=%5B%5D";

        const resp = await fetch("/api/shorten", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ url: longUrl, shortCode: uuid })
        });
        const respText = await resp.text();
        if (!resp.ok) {
          throw new Error("云端转换失败 (HTTP " + resp.status + ")" + (respText ? "：" + respText.slice(0, 120) : ""));
        }

        generatedNodes = nodes;
        renderResults(uuid, nodes);
        showToast("所有订阅已就绪！");
      } catch (err) {
        setError("生成失败：" + (err?.message || err));
      } finally {
        generateBtn.disabled = false;
        generateBtn.textContent = "立即生成 4 种订阅地址";
      }
    });

    renderCountryButton();
    renderDomainMode();
  })();
  </script>
</body>
</html>`;
