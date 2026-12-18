/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
/* Link e QR revveduprebels.pages.dev: nell'app aprono la pagina giusta; nel browser Android c'è "Apri nell'app" */
(function () {
  var PKG = 'it.capofusnez.revveduprebels', HOST = 'revveduprebels.pages.dev';
  var C = window.Capacitor, nat = C && C.isNativePlatform && C.isNativePlatform(), A = nat && C.Plugins && C.Plugins.App;
  if (A) {
    var PAG = { '': 'index.html', 'index': 'index.html', 'home': 'home.html', 'iscrizione': 'iscrizione.html', 'gara': 'gara.html', 'foto': 'foto.html', 'regolamento': 'regolamento.html', 'privacy': 'privacy.html', 'extra': 'extra.html', 'gioco': 'gioco.html', 'mappa': 'mappa.html', 'classifica': 'classifica.html' };
    var apri = function (url) {
      try {
        var u = new URL(url); if (u.hostname !== HOST) return;
        var k = u.pathname.replace(/^\/+|\/+$/g, '').replace(/\.html$/, ''), f = PAG[k]; if (!f) return;
        var h = u.hash; if (u.searchParams.has('h')) { h = '#' + u.searchParams.get('h'); u.searchParams.delete('h'); }
        location.href = f + u.search + h;
      } catch (e) {}
    };
    window.RURApri = apri;   // usato anche dalle notifiche push
    A.addListener('appUrlOpen', function (d) { if (d && d.url) apri(d.url); });
    if (A.getLaunchUrl) A.getLaunchUrl().then(function (r) {
      var url = r && r.url; if (!url) return;
      try { if (sessionStorage.getItem('rur-launch') === url) return; sessionStorage.setItem('rur-launch', url); } catch (e) {}
      apri(url);
    }).catch(function () {});
    return;
  }
  // sito aperto nel browser di un telefono Android: pulsante per passare all'app
  if (nat || !/Android/i.test(navigator.userAgent) || location.hostname !== HOST) return;
  try { if (sessionStorage.getItem('rur-noapp')) return; } catch (e) {}
  var h = String(window.RUR_H || location.hash || '').replace(/^#/, '');
  var path = location.pathname + (h ? (location.search ? location.search + '&' : '?') + 'h=' + encodeURIComponent(h) : location.search);
  if (/[?&]noapp=1/.test(location.search)) { try { sessionStorage.setItem('rur-noapp', '1'); } catch (e) {} return; }
  // se l'app non c'è, il telefono torna qui (noapp=1) e resta sul sito
  var back = location.origin + location.pathname + (location.search ? location.search + '&' : '?') + 'noapp=1' + (h ? '#' + h : '');
  var intent = 'intent://' + HOST + path + '#Intent;scheme=https;package=' + PKG + ';S.browser_fallback_url=' + encodeURIComponent(back) + ';end';
  // prova ad aprire subito l'app (una volta per sessione); se il browser lo blocca resta il pulsante
  var auto = false; try { auto = !sessionStorage.getItem('rur-autoapp'); sessionStorage.setItem('rur-autoapp', '1'); } catch (e) {}
  if (auto) setTimeout(function () { location.href = intent; }, 50);
  var b = document.createElement('div');
  b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:9999;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:#1b1b1f;border:1px solid #e3262f;box-shadow:0 8px 30px #000a;color:#f3efe9;font:15px Barlow,system-ui,sans-serif';
  b.innerHTML = '<img src="/icon-192.png" alt="" style="width:36px;height:36px;border-radius:9px"><div style="flex:1;line-height:1.2"><b>Hai l’app?</b><br><span style="color:#aaa;font-size:13px">Aprila qui, è più comoda</span></div>' +
    '<a href="' + intent.replace(/"/g, '&quot;') + '" style="background:#e3262f;color:#fff;text-decoration:none;font-weight:700;padding:10px 14px;border-radius:10px;white-space:nowrap">Apri nell’app</a>' +
    '<button aria-label="Chiudi" style="background:none;border:0;color:#aaa;font-size:22px;padding:0 4px">✕</button>';
  b.querySelector('button').onclick = function () { b.remove(); try { sessionStorage.setItem('rur-noapp', '1'); } catch (e) {} };
  var go = function () { document.body.appendChild(b); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
})();
