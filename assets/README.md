# `assets/` · 静态资源目录说明（V25.0）

本目录集中存放全站样式、交互脚本、品牌图标与媒体素材，全部采用相对路径引用，保证多域名与跨服务器无缝迁移：

```text
assets/
├── css/
│   ├── home.css               # V25.0 全新引导首页样式（双主题、吉祥物光环与摸头动效、五大板块传送门、响应式布局）
│   ├── core.css               # 画廊主馆与专栏核心样式（双主题、抽卡、图鉴四象限角标、移动端轮播与放大镜适配）
│   └── universe.css           # AI 电子斗蛐蛐演武场、典藏收藏册、卡背皮肤与宇宙动效样式
├── js/
│   ├── site-data.js           # 全站唯一数据源（artworks / works / posts / series / journal / eventBanner / theater / poll）与多域名助手 ZEZEZE_GET_HOST/ORIGIN/API
│   ├── home.js                # V25.0 引导首页脚本（吉祥物摸头互动、4 组快捷引导问答、自研作品与精选画作渲染、主题同步）
│   ├── core-engine.js         # 祈愿抽卡引擎、双主题 Web Audio 音效、保底逻辑、灯箱放大镜（含移动端防误触锁定）与全图鉴渲染
│   ├── gallery-arcade.js      # 3 张动态隐藏卡鉴赏台、静图优先渐进加载与夜航游乐场小游戏
│   ├── experience-suite.js    # 9 位 AI 娘彩蛋、命座系统、AI 圈随笔 84 术语高亮弹窗与可搜索严谨模式
│   ├── universe.js            # AI 电子斗蛐蛐完整回合制演武场（9 角色 6 维面板、4 技能 + 大招、押注赢券）、火漆赠卡与收藏册
│   └── v18-voyage.js          # 5 区视图切换（#view=）、深度弹窗直达（#open=）、星轨引继码、馆长护照 PNG、放映厅、投票与便签墙
├── brand/                     # favicon-256.png（首页互动吉祥物）、brand-icon.webp、favicon.ico、apple-touch-icon.png、OG 封面
└── media/
    ├── gallery/               # 35 幅画廊静态高清 WebP（推荐单张 <= 300KB）
    ├── live2d/                # 3 张动态隐藏卡 WebP（2 竖屏 9:16 + 1 横屏 16:9）
    ├── ai/                    # 9 位 AI 娘 Q 版蜡笔立绘 WebP
    └── theater/               # 动态放映厅 MP4 / WebM 短片目录
```

## 脚本加载顺序约定

- **引导首页（`index.html`）**：轻量加载 `site-data.js` → `home.js`，首屏秒开。
- **画廊主馆与专栏页（`gallery.html`、`posts/*.html`）**：按 `defer` 顺序加载 `site-data.js` → `core-engine.js` → `gallery-arcade.js` → `experience-suite.js` → `universe.js` → `v18-voyage.js`。
- 子目录页面（`posts/` 内）务必保留 `<body data-root="../">`，以便自动解析相对媒体路径。
