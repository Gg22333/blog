# zezeze · 个人创作基地与互动画廊（V30.79）

零构建、纯静态 + 可选 Cloudflare Pages KV 云函数的个人创作展示站：以**独立 6 页轻量化架构**呈现向导娘主舞台、星穹抽卡大厅、全息集换图鉴、AI 电子斗蛐蛐演武场、随笔与留言专页、自研作品与端侧多模态创作工坊，并内置**双引擎本地真 AI、本机 TTS、端侧 SVG/OCR/ASR/PNG 读卡/Web Audio 音效/离线 WebP/逐帧精灵器、白名单安全档案迁移、管理员隔离区与双平台灾备部署**。

- 主站域名：`https://zezeze.bbroot.com/`（GitHub Pages）
- 镜像与云函数 API：`https://zezeze-blog.pages.dev/`（Cloudflare Pages + `/api/interact`）

## 站点 6 页独立架构（统一顶栏与 `Ctrl+K` 动作中枢直达）

| 导航入口 | 页面路径 | 核心功能（同步至 V30.79） |
| --- | --- | --- |
| 🏠 首页 | `index.html` | 向导娘主舞台、单行可点击 3 胶囊、双引擎本地真 AI + 本机 TTS、输入框 `🎙️` 语音与 `🔍` 贴图 OCR/PNG 读卡/文本切片、`🛠️ 最近在折腾`、`🪪 通行证 PNG / ✦ SVG`、跨设备存档码与宽屏双翼 |
| 🎴 抽卡大厅 | `gallery.html` | 免费星穹抽卡（3 卡池 / 10 抽保底 / 0 充值）、SVG 雕花卡背、火漆赠卡与动态放映厅 |
| 🖼 全息图鉴 | `posts/comfyui-gallery.html` | 精选馆藏画作 3D 集换图鉴、灯箱放大镜、`🎨 画作 5 色吸色换肤` 与 `⚔️ 带去演武场当遗物 →` |
| 🏟 AI 斗蛐蛐 | `arena.html` | 10 位 AI 娘、9 维属性、6 技能、45 组双人宿敌互喷 + 7 组团队羁绊、常驻互喷台、`📅 今日焦点`、语音喊话、Web Audio 合成音效、`📱 约战海报 PNG` + `📷 读海报开打`、45 组环形 SVG 宿敌图谱 |
| 📝 随笔与留言 | `blog.html` | 2×3 专栏卡片（4 张筹备卡支持 `👍 点此催更`）、AI 伴读、四娘圆桌、投票与公开便签墙、按需懒加载 Mermaid/KaTeX |
| 🚀 自研作品 | `works.html` | Devlog 展台、线稿→成品拖动对比、AI 自由剧情工坊与 **🛠️ 6 卡端侧多模态工坊**（PNG 读卡/OCR、SVG 安全消毒沙盒、离线 WebP、全站白名单档案与 8 项体检、2D 逐帧/精灵表检视器、本机 `localhost` 高精接口） |

## 本地更新与双平台部署

1. 将 `E:\Documents\zezeze\blog` 备份到唯一滚动目录 `E:\Documents\zezeze\_backup\latest-backup`，保留 `.git/`、`CNAME`（`zezeze.bbroot.com`）、`.nojekyll`、`.env`、`.dev.vars` 及管理员鉴权配置，再解压 `zezeze-site-v30.79-final.zip` 覆盖。
2. 核验 `sw.js` 首行为 `const CACHE_NAME = 'zezeze-night-gallery-v30.79';` 且无任何模型权重文件混入。
3. 同步推送双端：
   ```bash
   git add -A && git commit -m "release: v30.79" && git push origin main
   npx wrangler pages deploy . --project-name=zezeze-blog --branch=main
   ```
