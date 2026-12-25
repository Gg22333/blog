const CACHE_NAME = 'zezeze-night-gallery-v25.2';
const CORE_ASSETS = [
  './',
  './index.html',
  './gallery.html',
  './404.html',
  './posts/comfyui-gallery.html',
  './posts/ai-circle.html',
  './assets/css/home.css?v=25.0',
  './assets/js/home.js?v=25.0',
  './assets/css/core.css',
  './assets/css/universe.css',
  './assets/js/site-data.js',
  './assets/js/core-engine.js',
  './assets/js/gallery-arcade.js',
  './assets/js/experience-suite.js',
  './assets/js/universe.js',
  './assets/js/v18-voyage.js',
  './assets/js/mascot-copilot.js',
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
      Promise.all(CORE_ASSETS.map((url) =>
        fetch(new Request(url, { cache: 'no-cache' }))
          .then((res) => { if (res && res.ok) return cache.put(url, res); })
          .catch(() => {})
      ))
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
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  const isNavigation = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');
  if (isNavigation) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' }).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() =>
        caches.match(req, { ignoreSearch: true }).then((cached) => cached || caches.match('./index.html'))
      )
    );
    return;
  }
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req, { cache: 'no-cache' }).then((res) => {
        if (res && res.ok && url.origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => Response.error());
    })
  );
});
