const CACHE_PREFIX = 'graver-web-';
const CACHE = CACHE_PREFIX + '0.7.21-foundry-r1';
const SHELL = [
  "./index.html",
  "./assets/game.css",
  "./assets/game.js",
  "./assets/pwa.js",
  "./manifest.webmanifest",
  "./assets/icons/graver-180.png",
  "./assets/icons/graver-192.png",
  "./assets/icons/graver-512.png",
  "./assets/icons/graver-maskable-512.png"
];
const scope = self.registration.scope;
const entry = new URL('./index.html', scope).href;
const shellUrls = new Set(SHELL.map(file => new URL(file, scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(SHELL.map(file => new Request(new URL(file, scope), { cache: 'reload' })))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
      .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isEntry = request.mode === 'navigate' &&
    (url.pathname === new URL(scope).pathname || url.pathname === new URL(entry).pathname) &&
    url.origin === self.location.origin;
  const key = isEntry ? entry : url.href;
  if (!shellUrls.has(key)) return;
  event.respondWith(caches.open(CACHE).then(async cache =>
    (await cache.match(key)) || fetch(request)
  ));
});

