# 🚀 VMess 订阅生成器 Pro

运行在 Cloudflare Workers 边缘网络上的轻量级 VMess 优选订阅生成工具。零外部 CDN 依赖，开箱即用。

线上地址：https://yyyy.220820.xyz

## ✨ 核心特性

- **零外部依赖秒开**：原生 JS + 精简内联 CSS（无 Babel / React / Tailwind CDN），国内网络加载迅速。
- **UTF-8 中文备注兼容**：采用 `TextEncoder` / `TextDecoder` 处理 Base64，兼容 URL-safe 格式与多行批量输入。
- **内部服务直连（Service Binding）**：通过 Cloudflare Service Binding 直连 `sublink-worker`，低延迟生成 Xray / SingBox / Clash / Surge 四种订阅短链。
- **安全加固**：`/api/shorten` 仅允许同源 `POST` 请求，校验 `shortCode` 与目标前缀，透传上游错误状态码，杜绝开放代理与假成功。
- **体验优化**：内置 30 个国家/地区搜索选择（支持点击外部/ESC 关闭）、自定义优选域名本地持久化（`localStorage`）、一键复制全部节点与内联 SVG 网站图标。

## 🔧 部署与配置

1. **配置环境变量（可选）**：
   | 变量名 | 默认值 | 描述 |
   | :--- | :--- | :--- |
   | `SHORTEN_API_BASE` | `https://sublink.yubb.pp.ua` | 生成的公开订阅地址前缀 |
2. **Service Binding（推荐）**：在 `wrangler.jsonc` 中将 `SUBLINK` 绑定至你的 `sublink-worker` 服务（未绑定时自动回退为公网请求）。
3. **部署**：`npx wrangler deploy`

## ⚠️ 免责声明

本工具仅供网络技术交流与研究使用，请勿用于任何违反当地法律法规的活动。
