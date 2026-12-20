/* Offline-Hilfe: zuerst das Netz (immer die neueste Version), bei Ausfall die zuletzt geladene Kopie */
const NAME = 'amoleddash-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;      // nur eigene Dateien; Daten (Wetter, Kalender) nie zwischenspeichern
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const k = res.clone(); caches.open(NAME).then(c => c.put(r, k)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: false }).then(c => c || caches.match(u.pathname, { ignoreSearch: true }))));
});
