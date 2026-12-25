// Network first, so updates show up at once; the cache is only for offline use.
const CACHE = 'homebase-v10';

// The built files have hashes in their names, so find them in the page itself.
async function saveAll() {
  const cache = await caches.open(CACHE);
  const html = await (await fetch('./', { cache: 'no-cache' })).text();
  const files = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]);
  await cache.addAll(['./', ...files]);
}

self.addEventListener('install', e => e.waitUntil(saveAll()));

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
