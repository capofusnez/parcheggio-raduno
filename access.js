/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
/* Testo più grande per chi fa fatica a vedere.
   - pulsante "Aa" (elementi con data-aa): Automatico / Normale / Grande / Molto grande, ricordato sul telefono
   - Automatico: nell'app segue la dimensione del testo impostata nel telefono (Impostazioni Android → Dimensione carattere)
   Va caricato nel <head>, così la pagina si apre già alla misura giusta. */
(function () {
  var K = 'rur-testo', LIV = { normale: 1, grande: 1.18, molto: 1.36, max: 1.6 }, root = document.documentElement;
  var NOMI = [['auto', 'Automatico', 'Come il testo del telefono'], ['normale', 'Normale', ''], ['grande', 'Grande', ''], ['molto', 'Molto grande', ''], ['max', 'Massimo', 'Per chi fa più fatica a leggere']];
  var sistema = 1;
  function scelta() { try { return localStorage.getItem(K) || 'auto'; } catch (e) { return 'auto'; } }
  function scala() { var s = scelta(); return s === 'auto' ? sistema : (LIV[s] || 1); }
  // massimo 1.6; una pagina può chiedere meno con data-zmax sull'<html>
  var zmax = Math.min(1.6, +(root.getAttribute('data-zmax') || 1.6) || 1.6), pausa = false;
  // su alcuni telefoni il WebView ingrandisce già le scritte per conto suo (dimensione carattere di Android):
  // misuro quanto, e tolgo quella parte dal mio ingrandimento, così il totale non supera mai "Molto grande"
  var giaTesto = 1;
  function misura() {
    try {
      var d = document.createElement('div');   // blocco con interlinea 1: alto esattamente quanto il carattere
      d.style.cssText = 'position:absolute;display:block;visibility:hidden;left:-9999px;top:0;margin:0;padding:0;border:0;font-size:100px;line-height:1;white-space:nowrap';
      d.textContent = 'M'; (document.body || root).appendChild(d);
      var h = d.getBoundingClientRect().height / (parseFloat(root.style.zoom) || 1); d.remove();
      giaTesto = h > 104 ? Math.min(2, h / 100) : 1;
    } catch (e) { giaTesto = 1; }
  }
  function applica() {
    var z = pausa ? 1 : Math.max(1, Math.min(zmax, scala()) / giaTesto);
    root.style.zoom = z === 1 ? '' : String(z);
    root.classList.toggle('rur-big', z > 1.1); root.classList.toggle('rur-max', z > 1.45);   // le pagine sistemano l'impaginazione quando il testo è grande
    root.style.setProperty('--rurz', String(z));
  }
  // le parti alte quanto lo schermo vanno divise per lo zoom, altrimenti escono dallo schermo
  var css = document.createElement('style');
  css.textContent =
    ':is(#dSel,#dFotoU,#dScan){height:calc(100dvh / var(--rurz,1))!important;max-height:calc(100dvh / var(--rurz,1))!important;width:calc(100vw / var(--rurz,1))!important;max-width:calc(100vw / var(--rurz,1))!important}' +
    'dialog{max-height:calc(92dvh / var(--rurz,1))!important;max-width:calc(94vw / var(--rurz,1))!important}' +
    '.rur-big .logo{width:120px!important}.rur-max .logo{width:90px!important}' +   // logo più piccolo: lascia spazio al testo
    '.rur-aa{position:absolute;right:max(3vw,10px);top:calc(12px + env(safe-area-inset-top));z-index:5;height:44px;min-width:52px;padding:0 12px;border-radius:99px;border:1px solid #ffffff33;background:#ffffff14;color:#fff;font:800 19px/1 Barlow,system-ui,sans-serif;cursor:pointer}' +
    '.rur-aa small{font-size:13px}' +
    '#rurAaD{border:0;border-radius:18px;padding:18px;width:min(420px,92vw);background:#1b1b1f;color:#f3eee8;box-shadow:0 20px 60px #000a}#rurAaD::backdrop{background:#000c}' +
    '#rurAaD h2{margin:0 0 4px;font:800 26px/1.1 "Barlow Condensed",Barlow,sans-serif}#rurAaD p{margin:0 0 12px;color:#bdb8b2;font-size:15px}' +
    '#rurAaD .o{display:flex;align-items:center;gap:12px;width:100%;text-align:left;margin-bottom:8px;padding:12px 14px;border-radius:14px;border:2px solid #333;background:#111;color:#fff;cursor:pointer;font-family:Barlow,system-ui,sans-serif}' +
    '#rurAaD .o.on{border-color:#E3262F;background:#2a1214}#rurAaD .o b{display:block;font-weight:700}#rurAaD .o span{color:#bdb8b2;font-size:14px}' +
    '#rurAaD .o i{font-style:normal;font-weight:800;width:46px;text-align:center;flex:none}' +
    '#rurAaD .x{display:block;width:100%;margin-top:6px;min-height:50px;border-radius:14px;border:0;background:#E3262F;color:#fff;font:800 20px "Barlow Condensed",Barlow,sans-serif;cursor:pointer}';
  (document.head || root).appendChild(css);
  applica();
  var rimisura = function () { misura(); applica(); };
  if (document.body) rimisura(); else document.addEventListener('DOMContentLoaded', rimisura);

  // nell'app: chiedo al telefono quanto è grande il testo di sistema (APK/AAB nuovi)
  var C = window.Capacitor;
  if (C && C.isNativePlatform && C.isNativePlatform() && C.isPluginAvailable && C.isPluginAvailable('RurInsta')) {
    C.Plugins.RurInsta.scalaTesto().then(function (r) { sistema = Math.max(1, Math.min(1.6, +r.scala || 1)); misura(); applica(); }).catch(function () {});
  }

  function apri() {
    var d = document.getElementById('rurAaD');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'rurAaD';
      var auto = C && C.isNativePlatform && C.isNativePlatform();
      d.innerHTML = '<h2>Dimensione del testo</h2><p>Scegli come leggi meglio. Vale per tutta l\'app e resta salvata.</p>' +
        NOMI.filter(function (n) { return n[0] !== 'auto' || auto; }).map(function (n) {
          var z = n[0] === 'auto' ? 1 : LIV[n[0]];
          return '<button type="button" class="o" data-l="' + n[0] + '"><i style="font-size:' + Math.round(18 * z) + 'px">Aa</i><div><b style="font-size:' + Math.round(17 * z) + 'px">' + n[1] + '</b>' + (n[2] ? '<span>' + n[2] + '</span>' : '') + '</div></button>';
        }).join('') + '<button type="button" class="x">Fatto</button>';
      document.body.appendChild(d);
      d.addEventListener('click', function (e) {
        var o = e.target.closest('[data-l]');
        if (o) { try { localStorage.setItem(K, o.dataset.l); } catch (x) {} applica(); segna(); return; }
        if (e.target.closest('.x') || e.target === d) d.close();
      });
    }
    segna(); d.showModal();
    function segna() {
      var s = scelta(), auto = C && C.isNativePlatform && C.isNativePlatform();
      if (s === 'auto' && !auto) s = 'normale';
      d.querySelectorAll('[data-l]').forEach(function (b) { b.classList.toggle('on', b.dataset.l === s); });
    }
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-aa]')) { e.preventDefault(); apri(); } });
  // durante la lettura del QR la pagina torna a misura normale (fotocamera a tutto schermo)
  window.RURTesto = { apri: apri, pausa: function (on) { pausa = !!on; applica(); } };
})();
