/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
// Tiene l'app disponibile anche con poca rete. I dati del foglio non passano mai da qui.
const CACHE = 'parcheggio-v125';
const FILES = ['./', 'index.html', 'versione.js', 'iscrizione.html', 'home.html', 'gara.html', 'foto.html', 'regolamento.html', 'gioco.html', 'mappa.html', 'extra.html', 'classifica.html', 'rurlog.js', 'notifiche.js', 'demo.js', 'card.js', 'access.js', 'apri-app.js', 'i18n.js', 'i18n-dati.js', 'installa.js', 'deeplink.js', 'xmas.js', 'eggs.js', 'privacy.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'logo-rur.png', 'logo-xmas.png', 'logo-carnevale.png', 'logo-pasqua.png', 'locandina.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function salva(req, r) { if (r && r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); } return r; }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return;
  const pagina = e.request.mode === 'navigate' || /\.html$|\/$|\/[^.\/]+$/.test(u.pathname);
  if (pagina) {
    // pagine: prima la rete (versione aggiornata), ma se dopo 3 s non risponde usa la copia salvata
    e.respondWith(new Promise(ok => {
      let fatto = false;
      const copia = () => caches.match(e.request, { ignoreSearch: true }).then(r => {
        if (r) return r;
        const p = u.pathname.replace(/^\/+/, '').replace(/\/+$/, '');
        if (p && !/\.[a-z0-9]+$/i.test(p)) return caches.match(p + '.html', { ignoreSearch: true }).then(r2 => r2 || caches.match('index.html'));
        return caches.match('index.html');
      });
      const t = setTimeout(() => copia().then(r => { if (r && !fatto) { fatto = true; ok(r); } }), 3000);
      fetch(e.request).then(r => { salva(e.request, r); if (!fatto) { fatto = true; clearTimeout(t); ok(r); } })
        .catch(() => { clearTimeout(t); if (!fatto) copia().then(r => { fatto = true; ok(r || Response.error()); }); });
    }));
    return;
  }
  // immagini, script e caratteri: subito dalla copia salvata, aggiornata in sottofondo
  e.respondWith(caches.match(e.request, { ignoreSearch: !font }).then(c => {
    const rete = fetch(e.request).then(r => salva(e.request, r)).catch(() => c);
    if (c) { e.waitUntil(rete); return c; }
    return rete;
  }));
});
