# zezeze · 夜航祈愿画廊（V17.1.2 纯静态完整包）

> 零构建、零后端依赖，直接拖进 Cloudflare Pages / 腾讯 EdgeOne Pages / Netlify / GitHub Pages 即可部署上线。

## 1. 目录结构（V17.1.2 语义化封装）

```text
zezeze-site-gacha/
├── index.html          # 首页：夜航星穹 / 白昼美术馆双主题画廊、祈愿卡池、彩蛋与小游戏
├── admin.html          # 站长可视化工作台：拖图转 WebP、卡池参数与概率预览、AI 覆盖、一键导出
├── 404.html            # 迷航页：双主题同步、9 位 AI 娘随机领航、点击头像领 +2 祈愿券彩蛋
├── manifest.json       # PWA 清单
├── sw.js               # Service Worker 离线与静态缓存策略
├── _headers            # Cloudflare Pages / EdgeOne / Netlify 强缓存与安全响应头
├── sitemap.xml         # 搜索引擎站点地图
├── robots.txt          # 爬虫索引规则
├── posts/              # 专栏与图鉴子页（ai-circle.html、comfyui-gallery.html）
└── assets/
    ├── css/            # core.css（全站基础与双主题样式）、universe.css（深层宇宙模块）
    ├── js/             # site-data.js（唯一数据中心）及 4 个功能模块脚本
    ├── brand/          # 站标、Favicon、Apple Touch Icon、OG 分享图、站点二维码
    └── media/
        ├── gallery/    # 35 张画廊作品 WebP
        ├── ai/         # 9 位 AI 娘立绘与文章配图 WebP
        └── live2d/     # 3 张轻量压缩版隐藏动态珍藏 WebP
```

## 2. 三分钟上手自定义（无需懂代码）

1. **上新画作 / 改概率 / 写公告**：浏览器直接打开 `admin.html`：
   - 拖入 PNG/JPG 自动在本地压成 WebP，下载后放入 `assets/media/gallery/`。
   - 在「卡池概率与保底」调整 `pityMax`、`pitySpShare`、`initialTickets` 及各稀有度概率（自动计算 R 卡占比）。
   - 在「画作图鉴」可填写「创作者幕后小纸条」，访客点开灯箱即可折叠拆阅。
   - 点击右上角 **导出新版 `site-data.js`**，覆盖 `assets/js/site-data.js`；如需强制刷新老访客缓存，再点 **导出破缓存 `sw.js`** 覆盖根目录 `sw.js`。
2. **开启全网留言墙**：在 `admin.html` 的「站点公告 & Giscus 留言墙」填入 [giscus.app](https://giscus.app/zh-CN) 的 4 个参数并启用即可。
3. **部署上线**：将整个文件夹上传至任意静态托管平台；根目录 `_headers` 会自动为 `assets/media/` 与 `assets/brand/` 开启长效不可变缓存，同时确保 HTML 与 `sw.js` 每次及时拉新。

## 3. V17.1.2 核心亮点

- **双端差异化开包体验**：电脑端默认「长按蓄力启封（鼠标/Space 键 + 升调蓄力音效）」，移动端默认「银粉刮刮乐」，并配移动端底部拇指操作栏与桌面快捷键提示。
- **双主题深度分流**：深色「夜航星穹」配星光合成器声景；浅色「白昼美术馆」配暖象牙纸纹、画框展陈、木琴风铃声景与每日「白昼写生补给 +3 券」。
- **祈愿券经济与彩蛋矩阵**：9 位 AI 娘问答解锁 9 种专属 Buff（含 Grok 无限祈愿、DeepSeek 8 券十连等），叠加 5 款小游戏刷券、许愿流星、暗号词、深夜咖啡、策展人暗格与 404 迷航搜救补贴。
- **火漆明信片赠卡（`#gift=...`）**：灯箱与抽卡结果页均可将藏品封存为火漆链接送给好友，拆封后直接点亮图鉴并获赠 +2 祈愿券。
