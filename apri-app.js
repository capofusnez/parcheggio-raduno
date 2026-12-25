/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
/* Su Android, chi apre il SITO (non l'app) viene portato alla scheda Play Store.
   Bypass: apri con ?web=1 (resta salvato su quel telefono); ?web=0 lo riattiva.
   Non tocca l'app installata (Capacitor) né la PWA aggiunta alla home. */
(function () {
  try {
    // Dentro l'app nativa: mai redirect
    if (window.Capacitor) return;
    // Solo pagine servite dal web (http/https), non file locali
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    // Solo Android
    if (!/Android/i.test(navigator.userAgent || '')) return;

    // Gestione bypass (?web=1 salva, ?web=0 rimuove)
    var p = new URLSearchParams(location.search);
    if (p.get('web') === '1') { try { localStorage.setItem('rur-web', '1'); } catch (e) {} }
    if (p.get('web') === '0') { try { localStorage.removeItem('rur-web'); } catch (e) {} }
    var bypass = null;
    try { bypass = localStorage.getItem('rur-web'); } catch (e) {}
    if (bypass === '1') return;

    // PWA installata (aggiunta alla home): la lasciamo funzionare
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    if (standalone) return;

    location.replace('https://play.google.com/store/apps/details?id=it.capofusnez.revveduprebels');
  } catch (e) {}
})();
