/* ProTalent Service Worker — cache app shell untuk mode offline */
const CACHE = 'protalent-pwa-v3';
const ASSETS = ['./', './index.html', './css/style.css', './js/data.js', './js/server.js', './js/icons.js', './js/i18n.js', './js/app.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/favicon-64.png', './icons/apple-touch-icon.png',
  './img/logo-mark.svg', './img/placeholder.svg', './img/product.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.protocol === 'blob:' || u.protocol === 'data:') return;
  const put = res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; };
  if (u.origin === location.origin) {
    /* file aplikasi: ambil versi terbaru dari jaringan, pakai cache hanya saat offline */
    e.respondWith(fetch(e.request).then(put).catch(() => caches.match(e.request).then(hit => hit || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined))));
  } else if (u.hostname.endsWith('gstatic.com') || u.hostname.endsWith('googleapis.com')) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(put)));
  }
});
