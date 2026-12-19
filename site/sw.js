/* Brezel service worker: network-first with an offline fallback, plus notification clicks. */
const CACHE = 'brezel-v13';
const FILES = ['./', 'index.html', 'css/styles.css', 'js/data.js', 'js/app.js', 'js/sync.js', 'js/firebase-config.js', 'manifest.webmanifest', 'audio/index.json',
  'brand/tokens.css', 'brand/fonts.css', 'brand/fonts/Inter-Variable.ttf', 'brand/michaelrees-dolphin-mark.jpeg',
  'brand/favicon/favicon.ico', 'brand/favicon/favicon-32.png', 'brand/favicon/favicon-180.png', 'brand/favicon/favicon-192.png', 'brand/favicon/favicon-512.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/.herenow/')) return; /* never cache synced data */
  e.respondWith(
    fetch(e.request).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => (list[0] ? list[0].focus() : self.clients.openWindow('./'))));
});
