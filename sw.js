/* Offline-Hilfe: zuerst das Netz (immer die neueste Version), bei Ausfall oder nach 8 s die zuletzt geladene Kopie.
   Je Datei genau eine Kopie (ohne ?v=/?b=), damit der Speicher nicht wächst. */
const NAME = 'amoleddash-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(l => Promise.all(l.filter(n => n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('pruefen')) return;   // Daten und Versionsprüfung nie zwischenspeichern
  const key = u.origin + u.pathname;
  const netz = fetch(r.mode === 'navigate' ? r : new Request(r, { cache: 'no-cache' })).then(async res => {
    if (res.ok) await (await caches.open(NAME)).put(key, res.clone());
    return res;
  });
  e.waitUntil(netz.catch(() => {}));
  const kopie = () => caches.open(NAME).then(c => c.match(key));
  const spaet = new Promise(ok => setTimeout(ok, 8000)).then(kopie).then(c => c || netz);
  e.respondWith(Promise.race([netz, spaet]).catch(async f => (await kopie()) || Promise.reject(f)));
});
