// Bármiár – a cetli térerő nélkül is megnyílik: mindig a friss változatot kérjük, ha nincs net, a legutóbb látottat adjuk.
const V = 'barmiar-v16';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'brand/barmiar-logo.svg', 'ujsagok.html', 'icon-192.png', 'data/prices.json', 'data/history.json', 'vendor/qrcode.min.js', 'fonts/rubik-latin-wght-normal.woff2', 'fonts/rubik-latin-ext-wght-normal.woff2', 'fonts/caveat-latin-700-normal.woff2', 'fonts/caveat-latin-ext-700-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
});
