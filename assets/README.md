# `assets/` · 静态资源目录说明（V30.34）

本目录集中存放全站样式、交互脚本、品牌图标与媒体素材，全部采用相对路径引用并统一携带 `?v=30.34` 版本查询串，保证多域名与跨服务器无缝迁移。

```text
assets/
├── css/
│   ├── home.css               # 首页样式（双主题、向导娘舞台、杂货铺、ARG 地下室与响应式布局）
│   ├── core.css               # 抽卡大厅与图鉴核心样式（4 套 SVG 雕花卡背、十连弹窗深浅双主题适配、放大镜与全息卡片）
│   ├── universe.css           # AI 电子斗蛐蛐演武场（ATB 行动条、实时回合顺序条、受击/突进动画）与收藏册样式
│   └── v28-studio.css         # 全站共享样式：统一 6 项顶栏、🎨 外观工坊浮层、跨页氛围滤镜、自定义细滚动条、⌘K 面板与 GPU 对比滑块
├── js/
│   ├── site-data.js           # 全站唯一数据源（artworks / works / posts / series / journal / eventBanner / theater / poll）与多域名助手
│   ├── home.js                # 首页交互脚本（向导娘自知台词、推荐抽屉、杂货铺灵感机 & 5 色提取器、小游戏）
│   ├── core-engine.js         # 祈愿抽卡引擎、Web Audio 音效、保底机制、弹窗内卡背实时切换与全图鉴灯箱
│   ├── gallery-arcade.js      # 隐藏动态异画鉴赏台、静图优先渐进加载与游乐场小游戏
│   ├── experience-suite.js    # 9 位 AI 娘彩蛋、命座系统、卡背同步与 AI 圈随笔 84 术语弹窗
│   ├── universe.js            # AI 电子斗蛐蛐 ATB 战斗引擎（10 角色数值标定、40 条实况嘴炮、6 种开局局势）、火漆赠卡与收藏册
│   ├── v18-voyage.js          # 随笔/投票/便签墙交互、星轨引继码、馆长护照 PNG 与动态放映厅
│   ├── v28-studio.js          # 全站外观工坊、⌘K 快捷命令面板、线上迷你个展、GPU 120fps 对比滑块、10 角色档案册、纪念票根与 Devlog
│   ├── mascot-copilot.js      # 跨页自由拖拽向导娘与工具坞（Pointer Events + 视口防溢出 + 位置记忆）
│   └── terminal-os.js         # 彩蛋全站终端 zezeze-os（快捷键 ~ / Ctrl+`）
├── brand/                     # favicon-256.png（向导娘头像）、brand-icon.webp、favicon.ico、apple-touch-icon.png、OG 封面
└── media/
    ├── gallery/               # 馆藏画作静态高清 WebP（推荐单张 <= 300KB）
    ├── live2d/                # 动态隐藏异画 WebP
    ├── ai/                    # 9 位 AI 娘 Q 版蜡笔立绘 WebP
    └── theater/               # 动态放映厅 MP4 / WebM 短片目录
```

## 按页轻量化加载约定

- **`index.html`（4 JS）**：`site-data.js` → `home.js` → `v28-studio.js` → `mascot-copilot.js`
- **`works.html`（2 JS）**：`site-data.js` → `v28-studio.js`
- **`arena.html`（3 JS）**：`site-data.js` → `universe.js` → `v28-studio.js`
- **`blog.html`（3 JS）**：`site-data.js` → `v18-voyage.js` → `v28-studio.js`
- **`posts/comfyui-gallery.html` & `posts/ai-circle.html`（7 JS）**：加载图鉴与术语交互脚本，已剥离无关演武场与终端脚本。
- **`gallery.html`（9 JS）**：完整抽卡大厅、放映厅、火漆赠卡与全站工具集。
- 子目录页面（`posts/` 内）务必保留 `<body data-root="../">`，以正确解析相对资源路径。


### V30.34 本地 AI 独立推理线程
- `js/local-ai-worker.js`：独立 Web Worker（ESM），运行 Transformers.js v3（WebGPU / WASM 自动降级），支持多档 Qwen3/Qwen2.5 模型、自定义 HF ONNX 仓库导入、严格 `user/assistant` 交替清洗、Qwen3 非思考模式过滤、动态上下文预算（最高 64K / 200 轮）与 `InterruptableStoppingCriteria` 随时中断。
