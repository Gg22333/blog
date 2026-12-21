# assets/ 静态资源目录说明（V17.1.2）

所有前端样式、脚本、品牌图标与媒体素材按职责分为 4 个子目录：

- `css/`
  - `core.css`：全站布局、灯箱、抽卡弹窗、双主题（夜航星穹 / 白昼美术馆）及 V17.1.2 火漆赠卡样式。
  - `universe.css`：星轨宇宙、勋章与扩展展厅样式。
- `js/`
  - `site-data.js`：**全站唯一数据中心**（35 幅画作、幕后小纸条、卡池概率、AI 角色覆盖、公告与 Giscus 配置），由 `admin.html` 导出维护。
  - `core-engine.js`：主题与存档核心、祈愿券经济、双端拆包、双主题 Web Audio 声景、灯箱与火漆明信片赠卡引擎。
  - `gallery-arcade.js`：右侧 9 位 AI 娘值班看板、答题解锁 Buff、小游戏刷券与彩蛋引导系统。
  - `experience-suite.js`：欧气战报导出、隐藏动态卡互动与扩展体验。
  - `universe.js`：全站宇宙视图、成就墙与跨页联动。
- `brand/`
  - `brand-icon.webp`、`favicon.ico`、`favicon-256.png`、`apple-touch-icon.png`、`og-cover.jpg`、`site-qr.png`。
- `media/`
  - `gallery/`：35 张画廊作品 WebP（`admin.html` 新压制的作品放在这里）。
  - `ai/`：9 位 AI 娘立绘及《AI 圈》长文配图。
  - `live2d/`：3 张经过帧率与画质平衡压缩的隐藏动态 WebP。
