# zezeze · 夜航祈愿画廊（V18.6）

零构建、纯静态 + 可选 Cloudflare Pages KV 云函数的个人动漫插画祈愿画廊与 AI 随笔宇宙：

- **主站（GitHub Pages）**：`https://zezeze.bbroot.com/`（部署时请保留你仓库里的 `CNAME` 与 `.nojekyll`）
- **镜像与互动接口（Cloudflare Pages）**：`https://zezeze-blog.pages.dev/`

## 目录结构

```text
zezeze-site-gacha/
├── index.html                 # 首页：祈愿大厅、限时活动池、本命三卡、动态放映厅、画集企划、专栏、碎碎念与读者投票
├── admin.html                 # 站主可视化管理后台（拖图转 WebP、卡池配置、专栏生成器、V18 真实统计/活动池/放映厅/投票）
├── 404.html                   # 失联星域引导页（9 位 AI 娘随机向导 + 点击头像 +2 抽彩蛋）
├── sw.js                      # Service Worker（页面导航网络优先 + 绕过旧 HTTP 缓存预缓存，当前 v18.6）
├── sitemap.xml                # 搜索引擎站点地图
├── _headers                   # 静态资源缓存与安全响应头
├── README.md                  # 本说明文档
├── functions/
│   └── api/
│       └── interact.js        # Cloudflare Pages Function：跨域名真实投票与画作星光/贴纸 KV 统计接口
├── assets/                    # 样式、脚本、品牌图标与媒体素材（详见 assets/README.md）
│   ├── css/                   # core.css / universe.css
│   ├── js/                    # site-data.js / core-engine.js / gallery-arcade.js / experience-suite.js / universe.js / v18-voyage.js
│   ├── brand/                 # Logo、Favicon、OG 分享封面
│   └── media/
│       ├── gallery/           # 35 幅画廊静态高清 WebP
│       ├── live2d/            # 3 张动态隐藏卡 WebP（2 竖屏 9:16 + 1 横屏 16:9）
│       ├── ai/                # 9 位 AI 娘 Q 版蜡笔立绘
│       └── theater/           # 动态放映厅 MP4/WebM 短片目录
└── posts/                     # 独立文章与图鉴页面（详见 posts/README.md）
    ├── comfyui-gallery.html   # 全图鉴 35 张集换卡与命座收集页
    ├── ai-circle.html         # 可玩随笔《AI圈，本质上就是一个大型二游圈》（84 词条弹窗 + 可搜索严谨模式）
    └── _template.html         # 新文章一键复用空白模板
```

## 开启「全站真实投票与星光统计」（仅需 3 步，免费）

由于你同时部署了 GitHub Pages 主站（`zezeze.bbroot.com`）与 Cloudflare Pages 镜像（`zezeze-blog.pages.dev`），本包已在 `functions/api/interact.js` 内置跨域名 CORS 接口，两个域名的访客会共享同一份真实统计数据（未绑定 KV 时会自动优雅降级为本地预览，不会报错）：

1. 登录 **Cloudflare 控制台** → **Workers & Pages** → **KV** → 新建一个命名空间（例如 `zezeze_interact_kv`）。
2. 进入你的 Pages 项目 **`zezeze-blog`** → **Settings** → **Functions** → **KV namespace bindings** → 点击 **Add binding**：
   - **Variable name**：`ZEZEZE_KV`（必须完全一致）
   - **KV namespace**：选择刚刚创建的 `zezeze_interact_kv`
3. 保存并上传本包重新部署一次 `zezeze-blog`。完成后：
   - `zezeze.bbroot.com` 和 `zezeze-blog.pages.dev` 首页投票卡会自动切换为 **「🌐 全站实时统计」**，画作灯箱星光与贴纸计数同步生效；
   - 打开本地或线上的 `admin.html` → 切到 **「🚀 V18 活动池 · 放映厅 · 投票」** → 点 **「🔄 拉取线上真实统计」** 即可随时查看汇总结果。

## V18.6 核心特性一览

- **Cloudflare KV 全站真实互动与云存档套件**（`functions/api/interact.js`）：统一支撑 **6 位跨设备云存档短码（`SKY-XXXX`，30 天有效）**、**全站公开访客便签墙（最新 50 条）**、**读者共创投票**、**灯箱星光与贴纸计数**、**AI 圈随笔老模型献花/编外强者应援真计数**，以及 **全站累计祈愿大盘**，后台 `admin.html` 一键拉取全部真实数据。
- **跨设备「星轨引继码」+「夜航馆长护照 PNG」**：`ZEZ18-...` 引继码与 `#transfer=...` 同步链接零服务器跨设备续档，纯 Canvas 导出 `1080×1350` 馆长护照。
- **限时主题活动池 + 动态放映厅**：首页倒计时活动条 + 原生支持 WebP 动图与 MP4/WebM 短片的剧场放映厅。
- **前台「🧭 夜航控制台」+ 后台 6 标签页全流程管理**：拖图自动转 WebP、一键生成文章 `.html`、活动池/放映厅/投票可视化编辑。
- **AI 圈随笔全量 84 词条交互解释 + 全端零重叠校验**：桌面端与移动端全面通过 0 溢出、0 破图、0 重叠检测。
