// VetCare 3D service worker — offline-first.
// App shell: cache-first after first visit. Packs: cache-first (populated on view or via "Download for offline").
const SHELL = 'vetcare3d-shell-v1';
const PACKS = 'vetcare3d-packs-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['./', './index.html', './icon.svg', './manifest.webmanifest'])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => ![SHELL, PACKS].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const isPack = url.pathname.includes('/packs/');
  const cacheName = isPack ? PACKS : SHELL;
  // Network-first for pack JSON (fresh vet content when online), cache-first for hashed assets.
  if (isPack) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(cacheName).then((c) => c.put(e.request, copy));
          return res;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(
      (hit) =>
        hit ||
        fetch(e.request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(cacheName).then((c) => c.put(e.request, copy));
          }
          return res;
        }).catch(() => caches.match('./index.html'))
    )
  );
});
