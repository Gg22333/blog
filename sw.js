const CACHE_NAME = 'zezeze-night-gallery-v10.2-final-20261221';
const CORE_ASSETS = [
  './',
  './index.html',
  './posts/comfyui-gallery.html',
  './posts/ai-circle.html',
  './assets/style.css',
  './assets/v7-style.css',
  './assets/v8-style.css',
  './assets/site-data.js',
  './assets/gacha.js',
  './assets/v7-cosmos.js',
  './assets/v7-arcade.js',
  './assets/v8-fusion.js',
  './assets/v9-extras.js',
  './assets/v9-live2d.js',
  './assets/v10-polish.js',
  './assets/site-qr.png',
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
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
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
        caches.match(event.request).then((cached) => cached || caches.match('./index.html'))
      )
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request, { cache: 'no-cache' }).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }).catch(() => Response.error());
    })
  );
});
