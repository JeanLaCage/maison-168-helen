// Cache hors-ligne. Les gros fichiers immuables (three.js, icônes) sortent du
// cache en priorité ; index.html / app.js / house-model.js passent par le réseau
// d'abord, ce qui fait qu'un nouveau modèle est pris sans toucher à ce fichier.
const CACHE = 'helen-vr-2';
const PRE = ['./', './index.html', './app.js', './house-model.js',
             './three.module.js', './three.core.js',
             './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const IMMUTABLE = /three\.(module|core)\.js$|\.png$/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (IMMUTABLE.test(new URL(req.url).pathname)) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
    return;
  }
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
