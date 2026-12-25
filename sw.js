const CACHE_NAME = 'zezeze-night-gallery-v30.35';
const CORE_ASSETS = [
  './',
  './index.html',
  './gallery.html',
  './arena.html',
  './works.html',
  './blog.html',
  './404.html',
  './posts/comfyui-gallery.html',
  './posts/ai-circle.html',
  './assets/css/home.css?v=30.35',
  './assets/css/core.css?v=30.35',
  './assets/css/universe.css?v=30.35',
  './assets/css/v28-studio.css?v=30.35',
  './assets/js/site-data.js?v=30.35',
  './assets/js/home.js?v=30.35',
  './assets/js/core-engine.js?v=30.35',
  './assets/js/gallery-arcade.js?v=30.35',
  './assets/js/experience-suite.js?v=30.35',
  './assets/js/universe.js?v=30.35',
  './assets/js/v18-voyage.js?v=30.35',
  './assets/js/mascot-copilot.js?v=30.35',
  './assets/js/terminal-os.js?v=30.35',
  './assets/js/v28-studio.js?v=30.35',
  './assets/js/local-ai-worker.js?v=30.35',
  './assets/brand/og-cover.jpg',
  './assets/brand/brand-icon.webp',
  './assets/brand/favicon-256.png',
  './assets/brand/mascot-live.webp',
  './assets/brand/favicon.ico',
  './assets/brand/apple-touch-icon.png',
  './assets/brand/site-qr.png',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => (res && res.ok ? cache.put(url, res) : null))
            .catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      const stale = keys.filter((k) => k.startsWith('zezeze-') && k !== CACHE_NAME);
      return Promise.all(stale.map((k) => caches.delete(k))).then(() => stale.length > 0);
    }).then((hadStale) =>
      self.clients.claim().then(() => {
        if (!hadStale) return;
        return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) =>
          Promise.all(list.map((c) => (typeof c.navigate === 'function' ? c.navigate(c.url).catch(() => null) : null)))
        );
      })
    )
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 严格放行跨域请求（含 huggingface.co / hf-mirror.com / jsdelivr 本地 AI 模型与权重），确保网站迭代绝不干扰 transformers-cache
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  const isVersionedAsset = /[?&]v=\d+\.\d+/.test(url.search) && /\.(?:css|js)$/i.test(url.pathname);
  if (isVersionedAsset) {
    // 带明确版本号的 JS/CSS（含 local-ai-worker.js?v=...）走 Cache-First，杜绝 GitHub Pages TCP 抖动拖死 Worker 启动
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.ok && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  const isCodeOrDoc = req.mode === 'navigate' || /\.(?:html|css|js|json)$/i.test(url.pathname);
  if (isCodeOrDoc) {
    event.respondWith(
      Promise.race([
        fetch(req).then((res) => {
          if (res && res.ok && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('net_timeout')), 4500))
      ]).catch(() => caches.match(req).then((r) => r || fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : undefined))))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
