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
      --ok: #059669;
      --ok-soft: #ecfdf5;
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
    .container { max-width: 880px; margin: 0 auto; padding: 24px 16px 72px; }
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
    input[type="text"] {
      width: 100%;
      padding: 11px 13px;
      background: var(--bg);
      border: 1.5px solid var(--border);
      border-radius: 12px;
      color: var(--text);
      font-size: 0.86rem;
      outline: none;
      transition: border-color 0.15s, background 0.15s;
    }
    input[type="text"]:focus { border-color: var(--primary); background: #fff; }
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
      padding: 7px 12px;
      border-radius: 10px;
      font-size: 0.75rem;
      font-weight: 700;
      background: var(--soft);
      color: var(--muted);
    }
    .btn-ghost:hover { background: #e2e8f0; color: var(--text); }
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
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background: transparent;
      color: #f87171;
      font-size: 0.95rem;
      flex-shrink: 0;
    }
    .btn-del:hover { background: var(--danger-soft); color: var(--danger); }
    .node-rows { display: flex; flex-direction: column; gap: 12px; }
    .node-entry {
      background: var(--bg);
      border: 1.5px solid var(--border);
      border-radius: 16px;
      padding: 12px;
      transition: border-color 0.15s;
    }
    .node-entry.is-valid { border-color: #c7d2fe; background: #fafbff; }
    .node-entry.is-error { border-color: #fecaca; background: #fffafb; }
    .node-entry-main {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .node-index {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 30px;
      height: 30px;
      padding: 0 7px;
      border-radius: 9px;
      background: var(--soft);
      color: var(--muted);
      font-size: 0.74rem;
      font-weight: 800;
      font-family: ui-monospace, monospace;
      flex-shrink: 0;
    }
    .picker-wrap { position: relative; flex-shrink: 0; }
    .picker-btn {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      height: 40px;
      padding: 0 12px;
      min-width: 132px;
      background: #fff;
      border: 1.5px solid var(--border);
      border-radius: 12px;
      cursor: pointer;
      font: inherit;
      font-size: 0.85rem;
      font-weight: 700;
      color: #334155;
      transition: border-color 0.15s;
    }
    .picker-btn:hover { border-color: #a5b4fc; }
    .picker-flag { font-size: 1.1rem; line-height: 1; }
    .iso-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 28px;
      height: 20px;
      padding: 0 5px;
      border-radius: 6px;
      background: var(--primary-soft);
      color: var(--primary);
      font-size: 0.68rem;
      font-weight: 800;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      flex-shrink: 0;
    }
    .iso-badge.is-globe { background: var(--soft); color: var(--muted); font-size: 0.85rem; }
    .picker-caret { margin-left: auto; color: #94a3b8; font-size: 0.72rem; }
    .picker-menu {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      width: 240px;
      background: #fff;
      border: 1px solid var(--border);
      border-radius: 14px;
      box-shadow: 0 18px 36px -12px rgba(15, 23, 42, 0.22);
      z-index: 40;
      overflow: hidden;
    }
    .picker-search { padding: 8px; border-bottom: 1px solid var(--soft); }
    .picker-search input { padding: 8px 10px; font-size: 0.82rem; border-radius: 9px; }
    .picker-list { max-height: 220px; overflow-y: auto; }
    .picker-item {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 8px 12px;
      border: none;
      background: transparent;
      cursor: pointer;
      text-align: left;
      font: inherit;
      font-size: 0.85rem;
      color: #475569;
    }
    .picker-item:hover, .picker-item.active { background: var(--primary-soft); color: var(--primary); }
    .picker-item-code { margin-left: auto; font-size: 0.7rem; color: var(--subtle); font-family: ui-monospace, monospace; text-transform: uppercase; }
    .node-input-wrap { flex: 1; min-width: 200px; }
    .node-input-wrap input { background: #fff; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; height: 40px; }
    .node-meta {
      margin-top: 7px;
      padding-left: 38px;
      font-size: 0.75rem;
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .badge-ok {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: var(--ok-soft);
      color: var(--ok);
      padding: 2px 8px;
      border-radius: 999px;
      font-weight: 700;
    }
    .badge-err {
      display: inline-flex;
      align-items: center;
      background: var(--danger-soft);
      color: var(--danger);
      padding: 2px 8px;
      border-radius: 999px;
      font-weight: 700;
    }
    .meta-preview { color: var(--subtle); font-family: ui-monospace, monospace; word-break: break-all; }
    .node-footer { display: flex; gap: 8px; margin-top: 12px; align-items: center; flex-wrap: wrap; }
    .add-dashed {
      flex: 1;
      min-width: 140px;
      padding: 10px 14px;
      border-radius: 12px;
      border: 1.5px dashed var(--border);
      background: transparent;
      color: var(--muted);
      font-weight: 700;
      font-size: 0.85rem;
      cursor: pointer;
    }
    .add-dashed:hover { background: var(--bg); color: var(--primary); border-color: #a5b4fc; }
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
    .nodes-scroll { max-height: 280px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding-right: 4px; }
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
    }
    .hidden { display: none !important; }
    .fade-in { animation: fadeIn 0.32s ease-out forwards; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    .scroll::-webkit-scrollbar { width: 5px; }
    .scroll::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 10px; }
    .scroll::-webkit-scrollbar-thumb { background: #c7d2fe; border-radius: 10px; }
    .actions-inline { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    footer { text-align: center; color: var(--subtle); font-size: 0.76rem; margin-top: 28px; }
    @media (max-width: 600px) {
      .node-meta { padding-left: 0; }
      .picker-menu { width: min(260px, 82vw); }
    }
  </style>
</head>
<body>
  <div id="toast" class="toast hidden" role="status" aria-live="polite"></div>

  <div class="container">
    <header>
      <h1>VMess 订阅生成器 Pro</h1>
      <p>零外部依赖 · 每节点独立地区 · 智能识别与拆分 · 内部服务直连</p>
    </header>

    <section class="card">
      <div class="card-head">
        <span class="card-title">VMess 节点与归属地配置</span>
        <span class="card-hint">每个节点可独立选地区；粘贴多行自动拆分并识别备注中的国旗/国家</span>
      </div>
      <div id="nodeRows" class="node-rows"></div>
      <div class="node-footer">
        <button type="button" class="add-dashed" id="addNodeBtn">+ 添加节点</button>
        <button type="button" class="btn btn-ghost" id="syncCountryBtn" title="将第 1 个节点的地区应用到全部节点">同步全部地区</button>
        <button type="button" class="btn btn-ghost" id="clearNodesBtn">清空</button>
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
      // 亚太 (20)
      { flag: "🇭🇰", name: "香港", code: "hk", kw: ["hong kong", "hongkong"] },
      { flag: "🇨🇳", name: "台湾", code: "tw", kw: ["taiwan", "taipei", "台灣", "🇹🇼"] },
      { flag: "🇲🇴", name: "澳门", code: "mo", kw: ["macau", "macao", "澳門"] },
      { flag: "🇯🇵", name: "日本", code: "jp", kw: ["japan", "tokyo", "osaka"] },
      { flag: "🇸🇬", name: "新加坡", code: "sg", kw: ["singapore", "狮城"] },
      { flag: "🇰🇷", name: "韩国", code: "kr", kw: ["korea", "seoul"] },
      { flag: "🇲🇾", name: "马来西亚", code: "my", kw: ["malaysia", "大马", "kuala lumpur"] },
      { flag: "🇹🇭", name: "泰国", code: "th", kw: ["thailand", "bangkok"] },
      { flag: "🇻🇳", name: "越南", code: "vn", kw: ["vietnam", "hanoi", "ho chi minh"] },
      { flag: "🇵🇭", name: "菲律宾", code: "ph", kw: ["philippines", "manila"] },
      { flag: "🇮🇩", name: "印度尼西亚", code: "id", kw: ["indonesia", "jakarta", "印尼"] },
      { flag: "🇮🇳", name: "印度", code: "in", kw: ["india", "mumbai"] },
      { flag: "🇦🇺", name: "澳大利亚", code: "au", kw: ["australia", "sydney", "澳洲", "melbourne"] },
      { flag: "🇳🇿", name: "新西兰", code: "nz", kw: ["new zealand", "auckland"] },
      { flag: "🇰🇭", name: "柬埔寨", code: "kh", kw: ["cambodia", "phnom penh"] },
      { flag: "🇲🇲", name: "缅甸", code: "mm", kw: ["myanmar", "burma", "yangon"] },
      { flag: "🇧🇩", name: "孟加拉", code: "bd", kw: ["bangladesh", "dhaka"] },
      { flag: "🇵🇰", name: "巴基斯坦", code: "pk", kw: ["pakistan", "karachi"] },
      { flag: "🇲🇳", name: "蒙古", code: "mn", kw: ["mongolia", "ulaanbaatar"] },
      { flag: "🇨🇳", name: "中国大陆", code: "cn", kw: ["china", "mainland", "beijing", "shanghai", "guangzhou", "中国"] },
      // 欧美主流 (28)
      { flag: "🇺🇸", name: "美国", code: "us", kw: ["usa", "united states", "america", "los angeles", "san jose", "seattle", "new york", "dallas"] },
      { flag: "🇨🇦", name: "加拿大", code: "ca", kw: ["canada", "toronto", "vancouver", "montreal"] },
      { flag: "🇬🇧", name: "英国", code: "uk", kw: ["gb", "britain", "london", "united kingdom"] },
      { flag: "🇩🇪", name: "德国", code: "de", kw: ["germany", "frankfurt", "berlin", "munich"] },
      { flag: "🇫🇷", name: "法国", code: "fr", kw: ["france", "paris", "marseille"] },
      { flag: "🇳🇱", name: "荷兰", code: "nl", kw: ["netherlands", "amsterdam"] },
      { flag: "🇨🇭", name: "瑞士", code: "ch", kw: ["switzerland", "zurich", "geneva"] },
      { flag: "🇸🇪", name: "瑞典", code: "se", kw: ["sweden", "stockholm"] },
      { flag: "🇳🇴", name: "挪威", code: "no", kw: ["norway", "oslo"] },
      { flag: "🇫🇮", name: "芬兰", code: "fi", kw: ["finland", "helsinki"] },
      { flag: "🇩🇰", name: "丹麦", code: "dk", kw: ["denmark", "copenhagen"] },
      { flag: "🇮🇸", name: "冰岛", code: "is", kw: ["iceland", "reykjavik"] },
      { flag: "🇮🇪", name: "爱尔兰", code: "ie", kw: ["ireland", "dublin"] },
      { flag: "🇮🇹", name: "意大利", code: "it", kw: ["italy", "milan", "rome"] },
      { flag: "🇪🇸", name: "西班牙", code: "es", kw: ["spain", "madrid", "barcelona"] },
      { flag: "🇵🇹", name: "葡萄牙", code: "pt", kw: ["portugal", "lisbon"] },
      { flag: "🇧🇪", name: "比利时", code: "be", kw: ["belgium", "brussels"] },
      { flag: "🇦🇹", name: "奥地利", code: "at", kw: ["austria", "vienna"] },
      { flag: "🇱🇺", name: "卢森堡", code: "lu", kw: ["luxembourg"] },
      { flag: "🇵🇱", name: "波兰", code: "pl", kw: ["poland", "warsaw"] },
      { flag: "🇨🇿", name: "捷克", code: "cz", kw: ["czech", "prague"] },
      { flag: "🇭🇺", name: "匈牙利", code: "hu", kw: ["hungary", "budapest"] },
      { flag: "🇷🇴", name: "罗马尼亚", code: "ro", kw: ["romania", "bucharest"] },
      { flag: "🇧🇬", name: "保加利亚", code: "bg", kw: ["bulgaria", "sofia"] },
      { flag: "🇬🇷", name: "希腊", code: "gr", kw: ["greece", "athens"] },
      { flag: "🇺🇦", name: "乌克兰", code: "ua", kw: ["ukraine", "kyiv", "kiev"] },
      { flag: "🇷🇺", name: "俄罗斯", code: "ru", kw: ["russia", "moscow", "st petersburg"] },
      { flag: "🇹🇷", name: "土耳其", code: "tr", kw: ["turkey", "turkiye", "istanbul"] },
      // 东欧 / 独联体 / 巴尔干 (7)
      { flag: "🇪🇪", name: "爱沙尼亚", code: "ee", kw: ["estonia", "tallinn"] },
      { flag: "🇱🇻", name: "拉脱维亚", code: "lv", kw: ["latvia", "riga"] },
      { flag: "🇱🇹", name: "立陶宛", code: "lt", kw: ["lithuania", "vilnius"] },
      { flag: "🇲🇩", name: "摩尔多瓦", code: "md", kw: ["moldova", "chisinau"] },
      { flag: "🇷🇸", name: "塞尔维亚", code: "rs", kw: ["serbia", "belgrade"] },
      { flag: "🇰🇿", name: "哈萨克斯坦", code: "kz", kw: ["kazakhstan", "almaty"] },
      { flag: "🇬🇪", name: "格鲁吉亚", code: "ge", kw: ["georgia", "tbilisi"] },
      // 中东 / 拉美 / 非洲 (13)
      { flag: "🇦🇪", name: "阿联酋", code: "ae", kw: ["uae", "dubai", "abu dhabi", "迪拜", "united arab emirates"] },
      { flag: "🇮🇱", name: "以色列", code: "il", kw: ["israel", "tel aviv"] },
      { flag: "🇸🇦", name: "沙特阿拉伯", code: "sa", kw: ["saudi", "riyadh", "沙特"] },
      { flag: "🇶🇦", name: "卡塔尔", code: "qa", kw: ["qatar", "doha"] },
      { flag: "🇧🇷", name: "巴西", code: "br", kw: ["brazil", "sao paulo"] },
      { flag: "🇦🇷", name: "阿根廷", code: "ar", kw: ["argentina", "buenos aires"] },
      { flag: "🇨🇱", name: "智利", code: "cl", kw: ["chile", "santiago"] },
      { flag: "🇲🇽", name: "墨西哥", code: "mx", kw: ["mexico"] },
      { flag: "🇨🇴", name: "哥伦比亚", code: "co", kw: ["colombia", "bogota"] },
      { flag: "🇵🇪", name: "秘鲁", code: "pe", kw: ["peru", "lima"] },
      { flag: "🇿🇦", name: "南非", code: "za", kw: ["south africa", "johannesburg"] },
      { flag: "🇪🇬", name: "埃及", code: "eg", kw: ["egypt", "cairo"] },
      { flag: "🇳🇬", name: "尼日利亚", code: "ng", kw: ["nigeria", "lagos"] },
      // 其他 (1)
      { flag: "🌐", name: "未知", code: "xx", kw: ["unknown", "other"] }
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

    const AMBIGUOUS_CODES = new Set(["xx", "in", "id", "no", "is", "at", "be", "it", "my", "co"]);

    function renderIsoBadgeHtml(c) {
      if (c.code === "xx") return '<span class="iso-badge is-globe">🌐</span>';
      return '<span class="iso-badge">' + c.code.toUpperCase() + '</span>';
    }

    function formatNodeRemark(c, domain, suffix = "") {
      if (c.code === "xx") return "🌐 " + domain + suffix;
      return c.flag + " " + c.name + " " + domain + suffix;
    }

    function detectCountry(remark) {
      if (!remark || typeof remark !== "string") return null;
      // Match raw flags (note TW shares CN flag on output so check TW emoji keyword first!)
      if (remark.includes("🇹🇼")) {
        const tw = COUNTRY_LIST.find(c => c.code === "tw");
        if (tw) return tw;
      }
      // Check Chinese names & explicit keywords first (longer names like 印度尼西亚 before 印度)
      const byNameLen = COUNTRY_LIST.filter(c => c.code !== "xx").slice().sort((a, b) => b.name.length - a.name.length);
      const lower = remark.toLowerCase();
      for (const c of byNameLen) {
        if (remark.includes(c.name)) return c;
        for (const k of c.kw) {
          if (k === "🇹🇼") continue;
          if (lower.includes(k)) return c;
        }
      }
      for (const c of COUNTRY_LIST) {
        if (c.code === "xx" || c.code === "cn") continue;
        if (remark.includes(c.flag)) return c;
      }
      if (remark.includes("🇨🇳")) {
        return COUNTRY_LIST.find(c => c.code === "cn") || null;
      }
      for (const c of COUNTRY_LIST) {
        if (AMBIGUOUS_CODES.has(c.code)) continue;
        const re = new RegExp("(^|[^a-zA-Z])" + c.code + "([^a-zA-Z]|$)", "i");
        if (re.test(remark)) return c;
      }
      return null;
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

    function makeNodeEntry(vmess = "", country = COUNTRY_LIST[0], manualCountry = false) {
      return { vmess, country, manualCountry };
    }

    let nodeEntries = [makeNodeEntry()];
    let openPickerIdx = -1;
    let usePreset = localStorage.getItem(STORAGE_KEY_MODE) !== "custom";
    let customDomains = loadCustomDomains();
    let generatedNodes = [];

    const nodeRowsEl = document.getElementById("nodeRows");

    function updateEntryMeta(idx, metaEl, entryEl) {
      const entry = nodeEntries[idx];
      entryEl.classList.remove("is-valid", "is-error");
      metaEl.innerHTML = "";
      const raw = entry.vmess.trim();
      if (!raw) return;
      try {
        const cfg = parseVmessLine(raw);
        entryEl.classList.add("is-valid");
        const okBadge = document.createElement("span");
        okBadge.className = "badge-ok";
        okBadge.textContent = "已解析";
        metaEl.appendChild(okBadge);
        const preview = document.createElement("span");
        preview.className = "meta-preview";
        const origLabel = cfg.ps ? (cfg.ps + " · ") : "";
        preview.textContent = origLabel + "输出示例：" + formatNodeRemark(entry.country, "cf.130519.xyz");
        metaEl.appendChild(preview);
      } catch (err) {
        entryEl.classList.add("is-error");
        const errBadge = document.createElement("span");
        errBadge.className = "badge-err";
        errBadge.textContent = err.message;
        metaEl.appendChild(errBadge);
      }
    }

    function closeAllPickers() {
      openPickerIdx = -1;
      document.querySelectorAll(".picker-menu").forEach(m => m.classList.add("hidden"));
      document.querySelectorAll(".picker-btn").forEach(b => b.setAttribute("aria-expanded", "false"));
    }

    function renderNodeRows() {
      nodeRowsEl.innerHTML = "";
      nodeEntries.forEach((entry, idx) => {
        const rowCard = document.createElement("div");
        rowCard.className = "node-entry";

        const main = document.createElement("div");
        main.className = "node-entry-main";

        const badge = document.createElement("span");
        badge.className = "node-index";
        badge.textContent = "#" + (idx + 1);
        main.appendChild(badge);

        // Per-node country picker
        const pickerWrap = document.createElement("div");
        pickerWrap.className = "picker-wrap";

        const pickerBtn = document.createElement("button");
        pickerBtn.type = "button";
        pickerBtn.className = "picker-btn";
        pickerBtn.setAttribute("aria-expanded", openPickerIdx === idx ? "true" : "false");
        pickerBtn.innerHTML =
          renderIsoBadgeHtml(entry.country) +
          '<span>' + entry.country.name + '</span>' +
          '<span class="picker-caret">▾</span>';

        const menu = document.createElement("div");
        menu.className = "picker-menu" + (openPickerIdx === idx ? "" : " hidden");

        const searchWrap = document.createElement("div");
        searchWrap.className = "picker-search";
        const searchInp = document.createElement("input");
        searchInp.type = "text";
        searchInp.placeholder = "搜索 " + COUNTRY_LIST.length + " 个国家/地区 (中文/代码)...";
        searchWrap.appendChild(searchInp);

        const listEl = document.createElement("div");
        listEl.className = "picker-list scroll";

        function fillCountries(filter = "") {
          const q = filter.trim().toLowerCase();
          const items = COUNTRY_LIST.filter(c =>
            !q ||
            c.name.toLowerCase().includes(q) ||
            c.code.toLowerCase().includes(q) ||
            c.flag.includes(q) ||
            c.kw.some(k => k.includes(q))
          );
          listEl.innerHTML = "";
          if (!items.length) {
            const empty = document.createElement("div");
            empty.style.cssText = "padding:12px;text-align:center;color:#94a3b8;font-size:0.82rem;";
            empty.textContent = "未找到匹配地区";
            listEl.appendChild(empty);
            return;
          }
          for (const c of items) {
            const opt = document.createElement("button");
            opt.type = "button";
            opt.className = "picker-item" + (c.name === entry.country.name ? " active" : "");
            opt.innerHTML =
              renderIsoBadgeHtml(c) +
              '<span>' + c.name + '</span>';
            opt.addEventListener("click", (e) => {
              e.stopPropagation();
              entry.country = c;
              entry.manualCountry = true;
              openPickerIdx = -1;
              renderNodeRows();
            });
            listEl.appendChild(opt);
          }
        }

        fillCountries("");
        searchInp.addEventListener("input", () => fillCountries(searchInp.value));
        searchInp.addEventListener("click", (e) => e.stopPropagation());

        pickerBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const wasOpen = openPickerIdx === idx;
          closeAllPickers();
          if (!wasOpen) {
            openPickerIdx = idx;
            menu.classList.remove("hidden");
            pickerBtn.setAttribute("aria-expanded", "true");
            searchInp.value = "";
            fillCountries("");
            setTimeout(() => searchInp.focus(), 0);
          }
        });

        menu.appendChild(searchWrap);
        menu.appendChild(listEl);
        pickerWrap.appendChild(pickerBtn);
        pickerWrap.appendChild(menu);
        main.appendChild(pickerWrap);

        // VMess input
        const inpWrap = document.createElement("div");
        inpWrap.className = "node-input-wrap";
        const inp = document.createElement("input");
        inp.type = "text";
        inp.value = entry.vmess;
        inp.placeholder = "粘贴 vmess:// 节点链接（粘贴多行自动拆分）";

        const metaEl = document.createElement("div");
        metaEl.className = "node-meta";

        inp.addEventListener("paste", (e) => {
          const text = (e.clipboardData || window.clipboardData)?.getData("text") || "";
          const lines = text.split(/\\r?\\n/).map(s => s.trim()).filter(Boolean);
          if (lines.length > 1) {
            e.preventDefault();
            const newItems = lines.map(line => {
              let detected = null;
              try {
                const cfg = parseVmessLine(line);
                detected = detectCountry(cfg.ps || "");
              } catch {}
              return makeNodeEntry(line, detected || entry.country, Boolean(detected));
            });
            nodeEntries.splice(idx, 1, ...newItems);
            showToast("已智能拆分 " + newItems.length + " 个节点");
            renderNodeRows();
          }
        });

        inp.addEventListener("input", () => {
          entry.vmess = inp.value;
          if (!entry.manualCountry) {
            try {
              const cfg = parseVmessLine(entry.vmess);
              const detected = detectCountry(cfg.ps || "");
              if (detected && detected.name !== entry.country.name) {
                entry.country = detected;
                pickerBtn.innerHTML =
                  renderIsoBadgeHtml(entry.country) +
                  '<span>' + entry.country.name + '</span>' +
                  '<span class="picker-caret">▾</span>';
              }
            } catch {}
          }
          updateEntryMeta(idx, metaEl, rowCard);
        });

        inpWrap.appendChild(inp);
        main.appendChild(inpWrap);

        if (nodeEntries.length > 1) {
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "btn btn-del";
          delBtn.title = "删除此节点";
          delBtn.textContent = "✕";
          delBtn.addEventListener("click", () => {
            nodeEntries.splice(idx, 1);
            if (openPickerIdx === idx) openPickerIdx = -1;
            else if (openPickerIdx > idx) openPickerIdx -= 1;
            renderNodeRows();
          });
          main.appendChild(delBtn);
        }

        rowCard.appendChild(main);
        rowCard.appendChild(metaEl);
        updateEntryMeta(idx, metaEl, rowCard);
        nodeRowsEl.appendChild(rowCard);
      });
    }

    document.getElementById("addNodeBtn").addEventListener("click", () => {
      const lastCountry = nodeEntries.length ? nodeEntries[nodeEntries.length - 1].country : COUNTRY_LIST[0];
      nodeEntries.push(makeNodeEntry("", lastCountry, false));
      renderNodeRows();
    });
    document.getElementById("syncCountryBtn").addEventListener("click", () => {
      if (!nodeEntries.length) return;
      const target = nodeEntries[0].country;
      nodeEntries.forEach(n => { n.country = target; n.manualCountry = true; });
      renderNodeRows();
      showToast("已将全部节点设为 " + target.name + (target.code === "xx" ? "" : " (" + target.code.toUpperCase() + ")"));
    });
    document.getElementById("clearNodesBtn").addEventListener("click", () => {
      nodeEntries = [makeNodeEntry()];
      openPickerIdx = -1;
      document.getElementById("results").classList.add("hidden");
      setError("");
      renderNodeRows();
    });

    document.addEventListener("click", () => closeAllPickers());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllPickers();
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

      const activeEntries = nodeEntries
        .map((e, i) => ({ entry: e, rowNum: i + 1, raw: e.vmess.trim() }))
        .filter(x => x.raw.length > 0);
      if (!activeEntries.length) return setError("请输入至少一条原始 vmess:// 节点");

      const domainCandidates = usePreset ? PRESET_DOMAINS : customDomains;
      const validDomains = [...new Set(domainCandidates.map(d => d.trim()).filter(Boolean))];
      if (!validDomains.length) return setError("请提供至少一个有效域名");

      let parsedEntries;
      try {
        parsedEntries = activeEntries.map(x => {
          try {
            return { cfg: parseVmessLine(x.raw), country: x.entry.country };
          } catch (err) {
            throw new Error("节点 #" + x.rowNum + " 无效：" + err.message);
          }
        });
      } catch (err) {
        return setError(err.message);
      }

      // Count how many nodes share each country code so numbering only appears when needed
      const codeTotals = {};
      for (const p of parsedEntries) {
        codeTotals[p.country.code] = (codeTotals[p.country.code] || 0) + 1;
      }
      const codeCursor = {};
      const nodes = [];
      for (const p of parsedEntries) {
        const code = p.country.code;
        codeCursor[code] = (codeCursor[code] || 0) + 1;
        const suffix = codeTotals[code] > 1 ? (" #" + codeCursor[code]) : "";
        for (const domain of validDomains) {
          const ps = formatNodeRemark(p.country, domain, suffix);
          const nextCfg = Object.assign({}, p.cfg, { add: domain, ps });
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

    renderNodeRows();
    renderDomainMode();
  })();
  </script>
</body>
</html>`;
