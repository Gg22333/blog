const CACHE_NAME = 'zezeze-night-gallery-v17.1.2-20261221';
const CORE_ASSETS = [
  './',
  './index.html',
  './404.html',
  './posts/comfyui-gallery.html',
  './posts/ai-circle.html',
  './assets/css/core.css',
  './assets/css/universe.css',
  './assets/js/site-data.js',
  './assets/js/core-engine.js',
  './assets/js/gallery-arcade.js',
  './assets/js/experience-suite.js',
  './assets/js/universe.js',
  './assets/brand/og-cover.jpg',
  './assets/brand/brand-icon.webp',
  './assets/brand/favicon-256.png',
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
  if (event.request.method !== 'GET') return;
  const isNavigation = event.request.mode === 'navigate' ||
    (event.request.headers.get('accept') || '').includes('text/html');
  if (isNavigation) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' }).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }).catch(() =>
        caches.match(event.request, { ignoreSearch: true }).then((cached) => cached || caches.match('./index.html'))
      )
    );
    return;
  }
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      const networkFetch = fetch(event.request, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
