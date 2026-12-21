# `assets/` · 静态资源目录说明（V18.2）

本目录集中存放全站样式、交互脚本、品牌图标与媒体素材，按职责拆分为四个子目录：

```text
assets/
├── css/
│   ├── core.css               # 全站核心主题（深/浅双模式）、抽卡、图鉴四象限角标、移动端适配与 V18 生态样式
│   └── universe.css           # 补充宇宙动效与专题排版样式
├── js/
│   ├── site-data.js           # 全站唯一数据源（artworks / posts / series / journal / eventBanner / theater / poll / giscus）
│   ├── core-engine.js         # 祈愿抽卡引擎、双主题 Web Audio 音效、保底逻辑、灯箱与全图鉴渲染
│   ├── gallery-arcade.js      # 3 张动态隐藏卡鉴赏台、静图优先渐进加载、横竖屏自适应与游乐场小游戏
│   ├── experience-suite.js    # 9 位 AI 娘彩蛋、命座系统、AI 圈随笔 84 术语高亮弹窗与可搜索严谨模式
│   ├── universe.js            # 火漆赠卡 (#gift=)、创作者幕后小纸条与收藏名片联动
│   └── v18-voyage.js          # V18 远航模块：星轨引继码、夜航馆长护照 PNG、活动池倒计时、动态放映厅、读者投票、灯箱贴纸与夜航控制台
├── brand/                     # 站点 Favicon、Apple Touch Icon、品牌头像与 OG 分享图
└── media/
    ├── gallery/               # 35 幅画廊静态高清 WebP（推荐单张 <= 300KB）
    ├── live2d/                # 3 张动态隐藏卡 WebP（像素魔女/水手服 360×640，白发西装 640×360）
    ├── ai/                    # 9 位 AI 娘 Q 版蜡笔立绘 WebP
    └── theater/               # 动态放映厅 MP4 / WebM 短片目录
```

## 脚本加载顺序约定

所有面向访客的页面（`index.html`、`posts/*.html`）均采用 `defer` 按以下顺序加载，确保依赖零竞态：

1. `site-data.js`（注入 `window.ZEZEZE_DATA`）
2. `core-engine.js`
3. `gallery-arcade.js`
4. `experience-suite.js`
5. `universe.js`
6. `v18-voyage.js`

子目录页面（如 `posts/` 内）务必在 `<body>` 上保留 `data-root="../"`，以便各模块自动解析相对媒体路径。
