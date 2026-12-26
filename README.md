# zezeze · 个人创作基地与互动画廊（V30.59）

零构建、纯静态 + 可选 Cloudflare Pages KV 云函数的个人创作展示站：以**独立 6 页轻量化架构**呈现向导娘主舞台、星穹抽卡大厅、全息集换图鉴、AI 电子斗蛐蛐演武场、随笔与留言专页、自研作品与 AI 自由剧情工坊，并内置**端侧双引擎真 AI、本机清亮 TTS、零服务器跨设备存档码、管理员专属安全隔离区与双平台灾备部署**。

- 主站域名：`https://zezeze.bbroot.com/`（GitHub Pages）
- 镜像与云函数 API：`https://zezeze-blog.pages.dev/`（Cloudflare Pages + `/api/interact`）

---

## 站点 6 页独立架构（统一顶栏直达）

| 导航入口 | 页面路径 | 核心功能与轻量化定位 |
| --- | --- | --- |
| 🏠 首页 | `index.html` | 向导娘 4 档心情互动主舞台、双引擎本地真 AI、顶栏「💾 存档码」「🧰 杂货铺」「☀️/🌙 主题」、宽屏双翼联动与 3 步聚光灯引导 |
| 🎴 抽卡大厅 | `gallery.html` | 免费星轨祈愿抽卡（3 卡池 / 10 抽保底 / 0 充值）、4 套 SVG 雕花卡背、火漆赠卡与动态放映厅 |
| 🖼 全息图鉴 | `posts/comfyui-gallery.html` | 35 张精选画作全息集换图鉴、稀有度筛选、3D 翻背与灯箱放大镜 |
| 🏟 AI 斗蛐蛐 | `arena.html` | 独立轻量化演武场：真实 ATB 行动条、9 位 AI 娘 + 隐藏向导娘 Boss、遗物押注与实况解说 |
| 📝 随笔与留言 | `blog.html` | 专栏文章列表、AI 伴读速览、四娘圆桌短评、创作者动态、投票与公开便签墙（Cloudflare KV） |
| 🚀 自研作品 | `works.html` | 自研作品 Devlog 展台、V28 Studio 策展入口与 **📖 AI 自由剧情工坊**（4 预设 + 自由定义世界观/主角/多章节冒险/导出 `.txt`） |

> 另含独立可玩长文 `posts/ai-circle.html`（84 个科普词条）、站主可视化后台 `admin.html`（Cloudflare `ADMIN_TOKEN` 校验）、`posts/_template.html` 与 `404.html`。

---

## 核心特性一览（同步至 V30.59）

- **首页 5 模块零构建划区（V30.59）**：将原超长单文件 `home.js` 拆分为 `home.js`（核心舞台与养成）、`home-kb.js`（8 主题全站知识库与按需 RAG）、`home-local-ai.js`（双引擎本地 AI + 管理员保险箱/搭档模式 + 本机 TTS）、`home-wings.js`（宽屏双翼与首次引导）、`home-savecode.js`（零服务器存档码），免打包直接静态部署，便于长期维护。
- **💾 零服务器跨设备存档码（V30.59）**：点击首页顶栏 `💾` 或快捷抽屉即可把访客 `localStorage` 进度打包为带 CRC32 防错校验的 `ZEZ1.` 存档码或 `.zez` 文件，支持粘贴导入与文件还原；**双向严格屏蔽**站长权限、Token、API Key 与私人备忘录，0 服务器流量与存储开销。
- **双引擎端侧真 AI + 8 主题按需本地知识库（V30.40–V30.45）**：
  - **浏览器内置 WebGPU / WASM 模型**：支持 `Qwen3-1.7B` / `Qwen2.5-1.5B` / `Qwen3-0.6B` / `Qwen2.5-0.5B` 及自定义 HuggingFace ONNX 仓库，内置 `hf-mirror.com` ↔ `huggingface.co` 双源自动容灾、记住上次模型与全心情防复读保护。
  - **本机引擎直连**：支持 Ollama / LM Studio / Rust / llama.cpp，普通访客严格限定 `localhost` / `127.0.0.1` 免密直连，零 API Key 暴露。
  - **按模型档位自适应本地 RAG（`home-kb.js`）**：日常闲聊 0 Token 注入；询问站内内容时按模型档位精准注入（`compact` 1 段 ≤120 字 / `standard` 2 段 ≤280 字 / `rich` 3 段 ≤560 字）。
  - **本机清亮 TTS（零权重打包）**：内置 Edge-TTS（5050）/ Kokoro-82M（8880）/ GPT-SoVITS（9880）三档预设与四位 AI 娘自动分音色，绝不向站点包内塞入任何语音/模型权重文件。
- **👑 管理员专属隔离区（V30.46–V30.59）**：
  - 按 `Ctrl + Shift + O` 或登录 `admin.html` 解锁，普通访客完全不可见。
  - **标签页内存级 API Key 保险箱**：仅存于当前标签页 `sessionStorage`（关页或退出即毁，支持一键抹除），绝不写入源码/Git/`localStorage`/KV；请求由浏览器直接 `fetch()` 发往目标接口，不经过网站托管商或域名商。
  - **站长专属对话风格与本机私人备忘录**：支持切换 `⚡ 毒舌创作搭档` / `📋 高效创作助理` / `🎀 常规看板娘` 与本机私人备忘录上下文，全站本地模型与子页面自动联动。

---

## 目录结构

```text
.
├── index.html                 # 🏠 引导首页（向导娘主舞台 + 5 模块化脚本）
├── gallery.html               # 🎴 抽卡大厅（星穹祈愿与卡背收藏）
├── arena.html                 # 🏟 AI 电子斗蛐蛐演武场
├── blog.html                  # 📝 随笔与留言专页（文章 / 伴读 / 投票 / 便签墙）
├── works.html                 # 🚀 自研作品与 AI 自由剧情工坊
├── admin.html                 # 🔐 站主可视化后台（Cloudflare ADMIN_TOKEN 校验）
├── 404.html                   # 迷路彩蛋页
├── posts/                     # 🖼 全息图鉴与专栏文章目录（详见 posts/README.md）
├── assets/                    # 静态样式、模块化脚本、品牌图标与媒体（详见 assets/README.md）
├── functions/api/interact.js  # Cloudflare Pages 云函数（留言/投票/后台状态）
├── manifest.json              # PWA 清单
├── sitemap.xml                # 站点地图
├── robots.txt                 # 搜索引擎规则（屏蔽 admin.html）
├── sw.js                      # Service Worker 缓存（当前版本：zezeze-night-gallery-v30.59）
└── _headers                   # Cloudflare Pages 静态缓存与安全响应头
```

---

## 本地更新与双平台部署指南

1. **滚动备份与覆盖**：将当前 `E:\Documents\zezeze\blog` 覆盖备份到唯一滚动目录 `E:\Documents\zezeze\_backup\latest-backup`，严格保留 `.git/`、`CNAME`（`zezeze.bbroot.com`）、`.nojekyll`、`.env`、`.dev.vars`，再解压新版覆盖其余静态文件。
2. **双平台同步推送**：
   ```bash
   git add -A
   git commit -m "Release V30.59: zero-server save code & modular home architecture"
   git push
   npx wrangler pages deploy . --project-name=zezeze-blog --branch=main
   ```
3. **部署后清理**：删除已部署的旧 `zezeze-site-v*.zip` 与临时解压目录、清理 `.wrangler` 与系统垃圾文件，仅保留 `latest-backup`。
