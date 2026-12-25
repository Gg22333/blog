# zezeze · 个人创作基地与互动画廊（V25.0）

零构建、纯静态 + 可选 Cloudflare Pages KV 云函数的个人创作展示站：融合**吉祥物引导首页、自研游戏/Steam 宣传位、全息集换画廊、20 帧隐藏动态异画、AI 电子斗蛐蛐演武场、游乐场小游戏与深度随笔**，并具备**多域名挂载与零改造服务器迁移能力**。

- **主站（GitHub Pages）**：`https://zezeze.bbroot.com/`（部署时仅保留仓库里的 `.git`、`CNAME`、`.nojekyll`）
- **镜像与互动接口（Cloudflare Pages）**：`https://zezeze-blog.pages.dev/`

## 目录结构

```text
zezeze-site-gacha/
├── index.html                 # 全新引导首页：网站图标互动吉祥物（摸头/快捷问答引导）、五大子板块传送门、自研作品与精选画作预览
├── gallery.html               # 完整互动主馆：抽卡祈愿、全息集换图鉴、3 张隐藏动态异画、游乐场、AI 电子斗蛐蛐、主题画廊、放映厅、投票与便签墙
├── admin.html                 # 站长可视化管理后台（口令锁定，7 大标签页：画作拖图转 WebP / 卡池 / AI 角色 / 自研作品 & Steam / 专栏 / 公告 / KV 统计）
├── 404.html                   # 失联星域引导页（9 位 AI 娘随机向导 + 点击头像领 +2 祈愿券彩蛋）
├── sw.js                      # Service Worker（导航网络优先 + 全量 V25.0 预缓存，含 index.html / gallery.html / home.css / home.js）
├── sitemap.xml                # 搜索引擎站点地图（含 index.html / gallery.html / 专栏文章）
├── _headers                   # 静态资源缓存与安全响应头
├── README.md                  # 本说明文档
├── functions/
│   └── api/
│       └── interact.js        # Cloudflare Pages Function：跨域名真实投票、便签墙、6 位云存档短码与管理员鉴权接口
├── assets/                    # 样式、脚本、品牌图标与媒体素材（详见 assets/README.md）
│   ├── css/                   # home.css（引导首页） / core.css（画廊与全站主题） / universe.css（演武场与收藏册）
│   ├── js/                    # site-data.js / home.js / core-engine.js / gallery-arcade.js / experience-suite.js / universe.js / v18-voyage.js
│   ├── brand/                 # favicon-256.png（首页吉祥物）、brand-icon.webp、favicon.ico、OG 封面
│   └── media/                 # gallery/（35 画作）、live2d/（3 动态卡）、ai/（9 AI 娘）、theater/（放映厅短片）
└── posts/                     # 独立文章与图鉴页面（详见 posts/README.md）
    ├── comfyui-gallery.html   # 全息图鉴集换卡与命座收集页
    ├── ai-circle.html         # 可玩随笔《AI圈，本质上就是一个大型二游圈》（84 词条弹窗 + 可搜索严谨模式）
    └── _template.html         # 新文章一键复用空白模板
```

## 全站直达链接规范（深度链接）

无论从首页吉祥物气泡、外部社交平台还是朋友分享点进来，都可以直接定位到指定子板块：

- `index.html`：吉祥物引导首页（推荐对外分享主入口）
- `gallery.html`：完整抽卡画廊主馆
- `gallery.html#view=gallery`：纯享看画模式（自动隐藏抽卡区，直接逛画廊与动态放映厅）
- `gallery.html#view=works`：自研作品与 Steam 宣传区
- `gallery.html#open=arena`：直开 **AI 电子斗蛐蛐演武场**（10 位角色（含隐藏向导娘）完整回合制 PK、6 维面板、4 技能 + 大招演出、真实押祈愿券竞猜（猜中 2× 翻倍、猜错没收、纯观战无奖励））
- `gallery.html#open=arcade`：直开 **夜航游乐场**（审美擂台 / 拼图 / 猜画 / 欧皇对决赚券）
- `gallery.html#open=album`：直开 **典藏收藏册**

## 站长管理后台使用说明（`admin.html`）

前台不展示任何后台入口，保持访客界面纯净；站主可通过以下方式进入 `admin.html`：
- 桌面端在首页或画廊页按快捷键 **`Ctrl + Shift + A`**（macOS 为 `Cmd + Shift + A`），或在手机端**连续轻点页脚站点文字 5 次**，也可直接访问 `/admin.html`。
- 后台内置 **7 大可视化标签页**：
  1. **🖼 画作图鉴 & 拖图转 WebP**：拖入 PNG/JPG 自动本地压缩转 WebP、修改稀有度/主推/排序。
  2. **🎰 卡池概率与保底**：调整 SP/SSR/SR 概率、保底抽数与初始祈愿券。
  3. **🤖 AI 圈模型 & 编外强者**：随时覆盖 9 位 AI 角色的最新模型名称与编外强者名单。
  4. **🎮 自研作品 & Steam（V25.0 新增）**：可视化增删改 `DATA.works`，填入 Steam 商店页或宣传 PV 链接后，导出即可同步更新首页与画廊的自研作品区。
  5. **📝 专栏、画集与碎碎念**：一键生成带完整 V25.0 导航的新文章 `.html` 文件，并管理画集与碎碎念。
  6. **⚙️ 站点公告 & Giscus 留言墙**：配置顶部全局公告与 GitHub Discussions 评论。
  7. **🚀 V18 活动池 · 放映厅 · 投票 & KV 统计**：配置限时活动池、放映厅短片、读者投票，拉取全站真实统计并审核/清理访客便签。
- 编辑完成后，点右上角 **「⬇ 导出新版 site-data.js」**（自动保留多域名自适应助手）覆盖 `assets/js/site-data.js`；如需强制访客刷新旧缓存，顺手点 **「🔄 导出破缓存 sw.js」** 覆盖根目录 `sw.js`。

## 开启「全站真实互动与后台口令」（Cloudflare Pages KV）

`functions/api/interact.js` 已内置跨域名 CORS 与管理员鉴权（未绑定 KV 时前台自动降级为本地演示，绝不报错）：

1. 在 **Cloudflare 控制台** → **Workers & Pages** → **KV** 新建命名空间（如 `zezeze_interact_kv`）。
2. 进入 Pages 项目 `zezeze-blog` → **Settings** → **Functions** → **KV namespace bindings**，绑定变量名 **`ZEZEZE_KV`**。
3. 在 **Settings** → **Environment variables** 添加加密 Secret **`ADMIN_TOKEN`** 作为 `admin.html` 解锁口令与删帖密钥（如需收紧跨域白名单，可额外配置 `ALLOWED_ORIGINS`，逗号分隔多个允许的域名）。

## 多域名挂载与服务器迁移指南（可迁移架构）

全站零硬编码域名、全相对路径，附加多域名、更换域名或迁移到 Vercel / Netlify / 自建 Nginx 均无需改业务代码：

1. **附加多个域名或更换前端域名（零代码改动）**：页脚域名、海报水印、护照签发与分享链接均通过 `ZEZEZE_GET_HOST()` / `ZEZEZE_GET_ORIGIN()` 动态读取当前访问地址；后端默认支持任意 HTTPS 来源跨域。
2. **更换后端接口或整站迁服（仅改 1 处）**：只需在 `assets/js/site-data.js` 修改 `interactApi`（填新接口地址，或设为 `"auto"` 自动请求当前域名的 `/api/interact`）。
3. **日常干净覆盖部署建议**：每次发布新包前，仅保留单份滚动备份，清空本地仓库除 `.git`、`CNAME`、`.nojekyll` 外的旧文件后再解压推送，推送完清理旧版 `.zip`，避免目录堆积历史冗余文件。

> **免费额度节流说明（V25.0）**：全站抽卡统计与 AI 演武场均为纯前端本地运行、零云端 KV 写入；宝贵的 Cloudflare KV 免费写入额度仅保留给访客便签墙、读者投票、6 位云存档短码与管理员鉴权。


---

## ⚡ V25.3 升级说明与一键双击上线脚本

### 最新特性摘要（V25.0 – V25.3）
- **LLM 流式逐字问答动画**：向导娘所有回复均为「正在思考 → 原地流式逐字吐字 + 闪烁光标 + 说话头像光晕 + 按钮淡入」，点击气泡可随时秒出全文。
- **全时段真实本地时间 & 无账号统筹**：100% 纯前端读取访客本机 `HH:MM`，0 服务器消耗；「攻略鉴定书 PNG」加盖本地真实来访时间戳，不依赖账号也能永久留存。
- **移动端专项优化（V25.3）**：输入框 16px 杜绝 iOS Safari 自动放大、顶栏单行顺滑横滑、软键盘友好尺寸、便签 16×16 涂鸦防误滑。
- **严格省 KV 配额**：零天梯榜、零云端抽卡统计，Cloudflare Free KV 仅用于留言板（含 256 字符压缩涂鸦，0 额外写入）、投票、6 位云存档码、鉴权与站长实时状态灯。

### 一键双击上线脚本（免手动解压 / 免中转）
将配套工具包 `zezeze-oneclick-deploy.zip` 解压到 `E:\Documents\zezeze\`（与 `blog` 仓库同级），以后每次发版只需：
1. 把最新的 `zezeze-site-v*.zip` 放到 `E:\Documents\zezeze\`。
2. 双击 **`一键上线.bat`**。
3. 脚本自动完成：滚动覆盖 `_backup\latest-backup` → 清空 `blog`（严格保留 `.git`、`CNAME`、`.nojekyll`）→ 解压最新 zip → `git add/commit/push`（自动联动 GitHub Pages 与 Cloudflare Pages + Functions 云函数更新）→ 清理旧 zip → 自动检测云端 `/api/interact` 在线状态。


### V26.0 对外安利传播版新增能力
- **高辨识度 1200×630 社交转发封面图**：`assets/brand/og-cover.jpg` 全新合成（向导娘 + 代表作品卡 + Slogan），配合完整绝对路径 OpenGraph / Twitter Card 标签，转发微信/QQ/Discord 预览卡片即刻拉满辨识度。
- **首页「3 步速通导览」**：面向首次来访的陌生人提供 10 秒看动态卡 / 押 2 券斗蛐蛐 / 调戏向导娘触发 404 三步直达路径。
- **电子斗蛐蛐战绩小票 PNG**：每局斗蛐蛐结束后可一键导出 `640×880` 战绩小票（含真实本地时间戳、MVP、2× 翻倍/翻车印章与扫码二维码）。
- **关于站长名片 & 单品安利卡**：首页新增可配置的「关于站长 · zezeze & 出没阵地」（可在 `assets/js/site-data.js` 的 `creator.links` 填入外链），首页、画作灯箱（支持 `#art=<id>` 精准直达）与所有文章页均支持一键复制安利文案。


### V27.0 创作者元宇宙大融合版（紧扣个人创作展示 · 100% 纯前端零 KV 消耗）
- **向导娘总控中枢升级**：新增「🎭 全屏 Galgame 剧场模式」、情绪镜头与反套路攻略（连灌 3 杯冰美式反扣好感、深夜送热可可双倍）、跨模块记仇 Flag 回调（斗蛐蛐输光/赢翻倍、404 常驻 VIP 自动接梗），并打通全站所有隐藏入口。
- **仿《王权》代班站长 7 日生存 + 仿《逆转裁判》全站搜证指证**：集齐散落画廊灯箱、长文与演武场的 3 条证物，在首页当庭拍桌喊「异议！」永久解锁向导娘【星穹金装皮肤】+ 5 祈愿券。
- **斗蛐蛐 × 画廊遗物肉鸽 + 动态赔率 & 盘外招**：可装配 2 张已解锁画作作为遗物 Buff 进场，按战力差自动算 `1.4×–3.0×` 爆冷赔率，局中支持花 1 券发动「算力超频」或「429 限流」。
- **其他全站联动**：杂货铺 5 色提取器一键给网页换肤、便签墙黑魂快捷建言与状态章（0 额外 KV 写入）、404 记仇三阶段异变（按钮逃跑 → 黑白线框破壁）、数字画框放映厅纯 Web Audio 轻雨白噪音 + 25 分钟番茄钟。


### V27.1 增量更新
- 全站极客虚拟终端 `zezeze-os v27.1`（`assets/js/terminal-os.js`）：支持主页/画廊/专栏/404 全站 `~` 键呼出，内置虚拟文件系统（`ls`/`cd`/`cat`/`tree` 实时映射作品、文章与向导娘值班日志）、`neofetch`、`search`、`open`、`evidence`、`court`、`reigns`、`mascot pet/say`、`theme matrix`、`sudo` 拦截吐槽与 `decrypt STAR-404-BASE` 暗号奖励。


### V27.2 对话与梗库大扩充最终版
- **9 位 AI 娘看板桌宠**（DeepSeek/GPT/Claude/Gemini/豆包/Grok/Kimi/Qwen/GLM）：基于各家真实圈内梗扩充至每人 10–11 条专属台词（共 95+ 条），并升级为**防连重洗牌袋抽取**，连续点击绝不原地复读。
- **主页向导娘**：摸头台词池（6→27 条）、闲聊三主题三情绪池（13→34 条）、仿 LLM 报错吐槽池（6→14 条）全面扩充并接入防重复洗牌机制。
- **3 位 20 帧隐藏动态立绘角色**（像素魔女 / 踢腿水手服 / 白发西装）：各自扩充至 9 条专属互动台词。
