# `assets/` · 静态资源与模块化脚本说明（V30.59）

本目录集中存放全站样式、模块化交互脚本、品牌图标与媒体素材，全部采用相对路径引用并统一携带 `?v=30.59` 版本查询串，支持零构建直推与多域名无缝迁移。

```text
assets/
├── css/
│   ├── home.css               # 首页样式（双主题、向导娘舞台、本地 AI / 管理员隔离区、存档码弹窗与响应式布局）
│   ├── ai-play.css            # 全站 AI 互动玩法样式（自由剧情工坊、演武场解说、伴读圆桌等）
│   ├── core.css               # 抽卡大厅与图鉴核心样式（4 套 SVG 雕花卡背、十连弹窗与全息卡片）
│   ├── universe.css           # AI 电子斗蛐蛐演武场（ATB 行动条、实时回合顺序条、受击/突进动画）
│   └── v28-studio.css         # 全站共享样式：统一 6 项顶栏、外观工坊、跨页氛围滤镜与 ⌘K 面板
├── js/
│   ├── site-data.js           # 全站唯一数据源（35 张精选画作 / 3 卡池 / 9 AI 娘 / 随笔 / 作品 / 动态 / 投票）
│   ├── home.js                # 【首页内核】向导娘舞台、4 档心情与成就、快捷抽屉、站长模式、杂货铺（导出 _zezezeHomeCore）
│   ├── home-kb.js             # 【知识库模块】动态编译 8 主题全站知识库 & 按模型档位自适应按需检索（ZEZEZE_SITE_KB）
│   ├── home-local-ai.js       # 【本地 AI 模块】双引擎控制、管理员会话级 API Key 保险箱、站长搭档/备忘与 3 档本机 TTS
│   ├── home-wings.js          # 【双翼与引导模块】宽屏左/右翼联动与首次访问 3 步聚焦聚光灯引导
│   ├── home-savecode.js       # 【零服务器存档码模块】ZEZ1 CRC32 校验编码 & .zez 文件导入导出（双向屏蔽敏感键）
│   ├── local-ai-worker.js     # 独立 Web Worker（ESM）：Transformers.js v3 WebGPU/WASM 推理、双源容灾与全心情防复读
│   ├── local-ai-bridge.js     # 跨页面 AI & TTS 统一桥接层（服务剧情工坊、演武场、画廊与随笔伴读）
│   ├── core-engine.js         # 祈愿抽卡引擎、Web Audio 音效、保底机制与全图鉴灯箱
│   ├── gallery-arcade.js      # 隐藏动态异画鉴赏台与游乐场小游戏
│   ├── experience-suite.js    # AI 娘彩蛋、命座系统与 AI 圈随笔 84 术语弹窗
│   ├── universe.js            # AI 电子斗蛐蛐 ATB 战斗引擎、火漆赠卡与收藏册
│   ├── v18-voyage.js          # 随笔/投票/便签墙交互、馆长护照与动态放映厅
│   ├── v28-studio.js          # 全站外观工坊、⌘K 面板、线上迷你个展、对比滑块、角色档案册与 Devlog
│   ├── mascot-copilot.js      # 跨页自由拖拽向导娘与工具坞
│   └── terminal-os.js         # 彩蛋全站终端 zezeze-os
├── brand/                     # favicon-256.png（向导娘头像）、brand-icon.webp、favicon.ico、apple-touch-icon.png、OG 封面
└── media/
    ├── gallery/               # 馆藏精选画作高清 WebP
    ├── live2d/                # 动态隐藏异画 WebP
    ├── ai/                    # 9 位 AI 娘 Q 版蜡笔立绘 WebP
    └── theater/               # 动态放映厅 MP4 / WebM 短片目录
```

## 首页模块化加载顺序（`index.html`）

1. `site-data.js` → 提供 `window.ZEZEZE_DATA`
2. `home.js` → 初始化核心舞台并导出 `window._zezezeHomeCore`
3. `home-kb.js` → 注册 `window.ZEZEZE_SITE_KB`（按需检索）
4. `home-local-ai.js` → 挂载双引擎本地 AI、管理员保险箱与 TTS
5. `home-wings.js` → 挂载宽屏双翼与首次引导
6. `home-savecode.js` → 挂载零服务器存档码（`window.ZEZEZE_SAVECODE`）
7. `terminal-os.js`（defer）、`v28-studio.js`（defer）、`local-ai-bridge.js`

> 所有新增脚本已同步列入 `sw.js` 与 `admin.html` 的 `CORE_ASSETS` 清单，零权重打包，无任何构建步骤。
