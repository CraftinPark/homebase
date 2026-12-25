// Network first, so updates show up at once; the cache is only for offline use.
const CACHE = 'homebase-v2';
const FILES = ['./', 'index.html', 'icon.svg', 'manifest.webmanifest', 'css/style.css',
  'js/app.js', 'js/dom.js', 'js/store.js', 'js/sprites.js', 'js/light.js', 'js/room.js', 'js/books.js', 'js/health.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k.startsWith('homebase-') && k !== CACHE).map(k => caches.delete(k)))));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
    }
    return res;
  }).catch(async () => (await caches.match(e.request)) || Response.error()));
});
