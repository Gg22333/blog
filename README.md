# zezeze 的个人博客

纯静态站点，托管在 GitHub Pages，自定义域名 `https://zezeze.bbroot.com`。

## 目录

| 文件 | 作用 |
|---|---|
| `index.html` | 首页：标题、6 张精选图、文章卡片（整张卡片可点） |
| `posts/comfyui-gallery.html` | 作品集：23 张图，瀑布流，点击放大（支持 ←/→ 翻页、Esc 关闭） |
| `posts/ai-circle.html` | 长文《AI圈，本质上就是一个大型二游圈》：角色图鉴、正文、4 张配图 |
| `assets/ai/` | 上面这篇的 9 张角色头像 + 4 张配图 |
| `assets/style.css` | 全站样式（浅色/深色两套，右上角可切换） |
| `assets/gallery/*.webp` | 作品图片，长边 ≤1400，**等比缩放不改比例**；尺寸写在 HTML 的 width/height 上 |
| `assets/favicon.svg` 等 | 站点图标 |
| `CNAME` | GitHub Pages 自定义域名，勿删 |
| `.nojekyll` | 关闭 Jekyll 处理 |

## 写一篇新文章

1. 复制 `posts/comfyui-gallery.html` 为 `posts/新文件名.html`，改标题和正文；
2. 打开 `index.html`，在文章区加一张 `.post-link`（整张 `<a>` 卡片可点）；
3. 提交并推送：

```powershell
cd E:\Documents\zezeze\blog
git add .
git commit -m "新文章: 标题"
git push
```

推送后 GitHub Pages 一两分钟自动发布。本地预览直接双击 `index.html` 也行（作品集点开图片放大在本地 file:// 下可能受浏览器限制，部署后正常）。

## 往作品集里加图

把新图转成 webp（**等比缩放**，长边 ≤1400，质量 84 左右）放进 `assets/gallery/`，在 `posts/comfyui-gallery.html` 的 `<section class="gallery">` 里加一个 `<figure class="shot">`，`width`/`height` 写图片真实尺寸，别统一写死。
