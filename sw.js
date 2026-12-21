const CACHE = 'cinkot-v6.1';
const FILES = ['./', 'index.html', 'css/style.css?v=6.1', 'js/main.js?v=6.1', 'js/data.js', 'js/engine.js', 'js/physics.js', 'js/render.js', 'js/audio.js', 'js/icons.js', 'fonts/sg-latin.woff2', 'fonts/sg-latin-ext.woff2', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // síť první (nová verze), cache jako záloha offline
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
