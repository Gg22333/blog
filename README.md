# zezeze · 个人创作基地与互动画廊（V30.7）

零构建、纯静态 + 可选 Cloudflare Pages KV 云函数的个人创作展示站：以**独立 6 页轻量化架构**呈现向导娘主舞台、星穹抽卡大厅、全息集换图鉴、AI 电子斗蛐蛐演武场、随笔与留言专页、自研作品 Devlog 展台，并内置**全站外观工坊、V28 Studio 策展工具集与多域名零改代码迁移支持**。

- 主站域名：`https://zezeze.bbroot.com/`（GitHub Pages）
- 镜像与云函数 API：`https://zezeze-blog.pages.dev/`（Cloudflare Pages + `/api/interact`）

---

## 站点 6 页独立架构（统一顶栏直达）

全站所有页面共用同一套 6 项主导航（`.ze-unified-header`）与右侧工具组（`⌘ 速览` + `🎨 外观工坊` + `🌙/☀️ 明暗切换`），按需加载脚本，告别重型单页卡顿：

| 导航入口 | 页面路径 | 核心功能与轻量化定位 |
| --- | --- | --- |
| 🏠 首页 | `index.html` | 向导娘互动主舞台（默认收起推荐抽屉）、站长杂货铺（灵感老虎机 & 5 色提取器）、隐藏 ARG 地下室与代班小游戏 |
| 🎴 抽卡大厅 | `gallery.html` | 星穹单抽 / 十连祈愿、保底进度、4 套收藏级 SVG 雕花卡背（星穹星盘 / 鎏金塔罗 / 赛博像素 / 樱月浮世）、火漆赠卡与动态放映厅 |
| 🖼 全息图鉴 | `posts/comfyui-gallery.html` | 全息集换画廊、稀有度筛选、自由赏画/祈愿收集双模式、3D 翻背与灯箱放大镜 |
| 🏟 AI 斗蛐蛐 | `arena.html` | 独立轻量化演武场：真实 ATB 行动条、实时 6 槽出手顺序条、突进/暴击/闪避动画、9 位 AI 娘 + 隐藏向导娘 Boss 数值标定与 6 种开局随机局势 |
| 📝 随笔与留言 | `blog.html` | 专栏文章列表、创作者碎碎念、主题投票与公开便签墙（支持可选 Cloudflare KV 同步） |
| 🚀 自研作品 | `works.html` | 自研动画短片与独立游戏 Devlog 展台、V28 Studio 策展入口（线上迷你个展 / 对比滑块 / 角色档案册 / 纪念票根） |

> 另含独立专题长文 `posts/ai-circle.html`（含 84 条 AI 术语弹窗与可搜索严谨模式）、站主可视化后台 `admin.html`（口令实时校验）、`posts/_template.html` 与 `404.html`。

---

## 核心特性一览

- **全站统一「🎨 外观工坊」与跨页主题兼容**：
  - 支持 **🌙 夜航深空 / ☀️ 暖纸画室** 双主题与 **4 套跨页氛围滤镜**（默认星轨 / 微雨夜航 / 复古 CRT / 赛博霓虹），全站 8 页与所有弹窗（含抽卡弹窗、后台登录页）保持深浅双主题高对比度一致，并配备自定义细滚动条。
  - **4 套收藏级抽卡卡背**（星穹星盘 / 鎏金塔罗 / 赛博像素 / 樱月浮世）内置 SVG 雕花纹饰、双层慢转星轨环与悬停流光，可在外观工坊或十连弹窗内实时切换。
- **V28 Studio 策展工具集（全站 `Ctrl+K` 随时呼出）**：
  - 🎬 **线上迷你个展**：自动运镜漫游 + Web Audio 细雨白噪音。
  - ⚡ **画作过程对比滑块（Before / After）**：采用纯 GPU 双层 `translate3d` 位移裁剪 + `requestAnimationFrame` 合帧，桌面端高刷新鼠标拖动丝滑零重排。
  - 🎭 **10 角色独立档案册**：覆盖 9 位 AI 娘与隐藏向导娘 Boss，融合 2025–2026 AI 社区热梗、角色台词与演武场实况嘴炮。
  - 🎫 **逛展纪念票根导出**：纯前端 Canvas 生成深夜烫金 / 暖纸画室双风格 PNG，零流量消耗。
- **自由拖拽不重叠悬浮组件**：向导娘与工具坞支持 Pointer Events 拖拽、视口防溢出与 `localStorage` 记忆位置，可在 `Ctrl+K` 一键隐藏进入纯净阅读。
- **零额外 KV 写入设计**：抽卡、图鉴进度、外观偏好、斗蛐蛐局数与本地互动均 100% 存于浏览器 `localStorage`，仅在主动提交留言/投票或登录后台时请求 `/api/interact`。

---

## 目录结构

```text
.
├── index.html                 # 🏠 引导首页（向导娘主舞台）
├── gallery.html               # 🎴 抽卡大厅（星穹祈愿与卡背收藏）
├── arena.html                 # 🏟 AI 电子斗蛐蛐演武场（独立轻量页）
├── blog.html                  # 📝 随笔与留言专页（文章 / 碎碎念 / 投票 / 便签墙）
├── works.html                 # 🚀 自研作品与 Devlog 展台（独立轻量页）
├── admin.html                 # 🔐 站主可视化后台（Cloudflare ADMIN_TOKEN 校验）
├── 404.html                   # 迷路彩蛋页
├── posts/                     # 🖼 全息图鉴与专栏文章目录（详见 posts/README.md）
├── assets/                    # 静态样式、脚本、品牌图标与媒体资源（详见 assets/README.md）
├── functions/api/interact.js  # 可选 Cloudflare Pages 云函数（留言/投票/后台状态）
├── manifest.json              # PWA 清单
├── sitemap.xml                # 站点地图（覆盖全部 6 大主入口与专题文章）
├── robots.txt                 # 搜索引擎规则（屏蔽 admin.html）
├── sw.js                      # Service Worker 缓存（当前版本：zezeze-night-gallery-v30.7）
└── _headers                   # Cloudflare Pages 静态缓存与安全响应头
```

---

## 本地更新与部署指南

1. **备份与覆盖**：将新版压缩包解压覆盖到本地仓库 `E:\Documents\zezezelog`，**保留仓库根目录原有 `.git/`、`CNAME`、` .nojekyll`**。
2. **推送上线**：
   ```bash
   git add -A
   git commit -m "release: V30.5 sync UI, GPU slider, theme studio & docs"
   git push
   ```
3. **验证缓存刷新**：若浏览器仍加载旧缓存，强刷一次（`Ctrl+F5`）即可激活 `sw.js`（`v30.7`）与全部 `?v=30.7` 资源。

---

## 近期版本演进

- **V30.7**：为去水印后的《新年贺卡》图片追加 `?v=30.7` 强制穿透浏览器与 CDN 强缓存，并补全 `_headers` 全部根目录 HTML 页即时重验证规则。
- **V30.6**：无损去除《新年贺卡》（`xinnian-heka.webp`）底边 AI 幻觉水印，同步更新版本缓存与站点文档。
- **V30.5**：补全 `admin.html` 后台登录框主题化按钮与复选框；上线全站深浅双主题自定义细滚动条；清除 `arena.html` / `blog.html` 顶部裸露跳转链；以纯 GPU 双层 `translate3d` + `rAF` 重构 Before/After 对比滑块解决桌面端拖动卡顿；全站文档、目录 README、站点地图与 Devlog 全面同步。
- **V30.4**：重绘 4 套收藏级 SVG 雕花抽卡卡背并在十连弹窗内支持实时切皮；修复十连弹窗标题顶部裁切并补齐浅色模式适配；推出全站统一「🎨 外观工坊」浮层，4 套氛围滤镜跨全站 8 页生效。
- **V30.3**：扩充 10 位角色 2025–2026 AI 社区热梗语录、演武场 40 条实况嘴炮、4 个突发局势事件与向导娘全站自知台词。
- **V30.0 – V30.2**：完成 6 页独立轻量化拆页（独立 `arena.html`、`blog.html`、`works.html`），移除页面冗余脚本与死代码，全站图片启用异步解码。
- **V28.3 – V29.0**：重构 AI 斗蛐蛐真实 ATB 行动条与动态回合演出；统一全站 6 项导航栏并清除旧版跳转劫持与堆叠冗余卡片。
