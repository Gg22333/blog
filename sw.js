const CACHE_NAME = 'zezeze-night-gallery-v30.18';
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
  './assets/css/home.css?v=30.18',
  './assets/css/core.css?v=30.18',
  './assets/css/universe.css?v=30.18',
  './assets/css/v28-studio.css?v=30.18',
  './assets/js/site-data.js?v=30.18',
  './assets/js/home.js?v=30.18',
  './assets/js/core-engine.js?v=30.18',
  './assets/js/gallery-arcade.js?v=30.18',
  './assets/js/experience-suite.js?v=30.18',
  './assets/js/universe.js?v=30.18',
  './assets/js/v18-voyage.js?v=30.18',
  './assets/js/mascot-copilot.js?v=30.18',
  './assets/js/terminal-os.js?v=30.18',
  './assets/js/v28-studio.js?v=30.18',
  './assets/js/local-ai-worker.js?v=30.18',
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
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const oldKeys = keys.filter((k) => k.indexOf('zezeze-') === 0 && k !== CACHE_NAME);
    await Promise.all(oldKeys.map((k) => caches.delete(k)));
    await self.clients.claim();
    if (oldKeys.length) {
      const clients = await self.clients.matchAll({ type: 'window' });
      clients.forEach((client) => {
        if (client.navigate) client.navigate(client.url).catch(() => {});
      });
    }
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 严格放行跨域请求（含 huggingface.co / hf-mirror.com / jsdelivr 本地 AI 模型与权重），确保网站迭代绝不干扰 transformers-cache
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  const isCodeOrDoc = req.mode === 'navigate' || /\.(?:html|css|js|json)$/i.test(url.pathname);
  if (isCodeOrDoc) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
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
