importScripts('./version.js');

const CACHE = `marnotrat-${self.APP_VERSION}-${self.APP_BUILD}`;
const ASSETS = [
  './',
  './index.html',
  './version.js',
  './manifest.webmanifest',
  './css/app.css',
  './css/topo.svg',
  './css/topo-light.svg',
  './css/lines.webp',
  './css/lines-acc.webp',
  './css/lines-sand.webp',
  './css/lines-khaki.webp',
  './js/boot.js',
  './js/app.js',
  './js/db.js',
  './js/model.js',
  './js/sync.js',
  './js/google-token.js',
  './js/google-renew.js',
  './js/drive-files.js',
  './js/bot-key.js',
  './js/bot.js',
  './js/widget.js',
  './js/cloud.js',
  './js/journal.js',
  './js/changes.js',
  './js/csv.js',
  './js/lock.js',
  './js/ui.js',
  './js/icons.js',
  './js/icons-lucide.js',
  './icons/icon-192-v2.png',
  './icons/icon-512-v2.png',
  './icons/icon-maskable-512-v2.png',
  './icons/apple-touch-icon.png',
  './icons/author.jpg',
  './icons/cat-portrait.png',
];

// Файли — повз HTTP-кеш браузера: GitHub Pages віддає max-age=600,
// і без reload оновлення ще 10 хвилин ставило б старі файли.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // Лише свої старі версії: на vitaliylobko.github.io поруч живуть інші застосунки зі своїми кешами
    await Promise.all(keys.filter((k) => k.startsWith('marnotrat-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
  // Сторінка питає номер у нового worker, що чекає, — щоб показати версію ще до оновлення
  if (event.data === 'version') event.ports[0]?.postMessage({ version: self.APP_VERSION, build: self.APP_BUILD });
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const res = await fetch(request);
      // Широкі фони для комп'ютера не в ASSETS (телефону не потрібні) — кладемо в кеш при першому показі, щоб були й офлайн
      if (res.ok && /-wide\.webp$/.test(new URL(request.url).pathname)) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(request, copy));
      }
      return res;
    } catch (err) {
      if (request.mode === 'navigate') return caches.match('./index.html');
      throw err;
    }
  })());
});
