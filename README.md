# zezeze 的个人博客

纯静态站点，托管在 GitHub Pages，自定义域名 `https://zezeze.bbroot.com`。

## 目录

| 文件 | 作用 |
|---|---|
| `index.html` | 首页，文章卡片列表 |
| `posts/comfyui-gallery.html` | 第一篇文章：ComfyUI 作品集（18 张图 + 点击放大） |
| `assets/style.css` | 全站样式（深浅色可切换，记住选择） |
| `assets/gallery/*.webp` | 作品集图片（压到长边 ≤1400、总约 2.4MB） |
| `assets/favicon.svg` 等 | 浏览器标签页图标 |
| `CNAME` | GitHub Pages 自定义域名，勿删 |
| `.nojekyll` | 关闭 Jekyll 处理 |

## 写一篇新文章

1. 复制 `posts/comfyui-gallery.html` 为 `posts/新文件名.html`，改标题和正文；
2. 打开 `index.html`，在 `<section class="posts">` 里加一张卡片；
3. 提交并推送：

```powershell
cd E:\Documents\zezeze\blog
git add .
git commit -m "新文章: 标题"
git push
```

推送后 GitHub Pages 一两分钟自动发布。本地预览直接双击 `index.html` 也行。

## 往作品集里加图

把新图转成 webp（长边 ≤1400）放进 `assets/gallery/`，在 `posts/comfyui-gallery.html` 的 `<div class="gallery">` 里照抄一个 `<figure class="shot">` 即可。
