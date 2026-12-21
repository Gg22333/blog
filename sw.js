const CACHE_NAME = 'zezeze-night-gallery-v9';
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
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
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
