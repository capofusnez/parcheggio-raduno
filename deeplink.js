/* Nell'app: i link https://revveduprebels.pages.dev/... (QR, WhatsApp) aprono la pagina giusta dentro l'app */
(function () {
  var C = window.Capacitor, P = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins, A = P && P.App;
  if (!A) return;
  var PAG = { '': 'index.html', 'index': 'index.html', 'home': 'home.html', 'iscrizione': 'iscrizione.html', 'gara': 'gara.html', 'foto': 'foto.html', 'regolamento': 'regolamento.html', 'privacy': 'privacy.html' };
  function apri(url) {
    try {
      var u = new URL(url); if (!/revveduprebels\.pages\.dev$/.test(u.hostname)) return;
      var k = u.pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/, ''), f = PAG[k];
      if (!f) return;
      location.href = f + u.search + u.hash;
    } catch (e) {}
  }
  A.addListener('appUrlOpen', function (d) { if (d && d.url) apri(d.url); });
  // app aperta da un link (avvio a freddo): una volta sola
  if (A.getLaunchUrl) A.getLaunchUrl().then(function (r) {
    var url = r && r.url; if (!url) return;
    try { if (sessionStorage.getItem('rur-launch') === url) return; sessionStorage.setItem('rur-launch', url); } catch (e) {}
    apri(url);
  }).catch(function () {});
})();
