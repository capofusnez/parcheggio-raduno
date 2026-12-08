// Tiene l'app disponibile anche con poca rete. I dati del foglio non passano mai da qui.
const CACHE = 'parcheggio-v42';
const FILES = ['./', 'index.html', 'versione.js', 'iscrizione.html', 'home.html', 'gara.html', 'foto.html', 'regolamento.html', 'notifiche.js', 'demo.js', 'privacy.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'logo-rur.png', 'locandina.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // prima la rete (versione aggiornata), poi la copia salvata
  e.respondWith(
    fetch(e.request).then(r => {
      const copia = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
