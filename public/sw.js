// Change VERSION when publishing updated app files. New versions activate after all app windows close.
const VERSION = 'beverbende-v4';
const ASSETS = ['./', './index.html', './style.css', './app.js', './league.css', './league.js', './sync.js', './board.js', './model.js', './manifest.webmanifest', './assets/beavers.svg', './assets/icon.svg', './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(ASSETS)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('beverbende-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (new URL(event.request.url).pathname.includes('/api/')) return;
  event.respondWith(caches.open(VERSION).then(async cache => {
    // Keep each app version coherent; never mix new HTML with older cached JavaScript.
    const cached = await cache.match(event.request, { ignoreSearch: true });
    if (cached) return cached;
    try { return await fetch(event.request); }
    catch (error) { if (event.request.mode === 'navigate') return cache.match('./index.html'); throw error; }
  }));
});
