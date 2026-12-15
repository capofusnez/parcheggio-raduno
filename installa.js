/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
/* Installazione su iPhone e iPad (PWA).
   Apple non permette a un sito di installarsi da solo: qui mostriamo un pulsante "Installa su iPhone"
   che apre una guida passo passo (Condividi → Aggiungi alla schermata Home → Aggiungi).
   - compare solo su iPhone/iPad, nel browser (non nell'APK e non se l'app è già installata)
   - se il link è aperto dentro Instagram, Facebook, TikTok… spiega come aprirlo in Safari
   - "Non ora" nasconde il riquadro per 14 giorni; il link in fondo alla pagina resta
   - registra anche il service worker, così l'app installata si apre veloce e regge la poca rete */
(function () {
  var C = window.Capacitor;
  if (C && C.isNativePlatform && C.isNativePlatform()) return;   // nell'APK non serve
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});

  var ua = navigator.userAgent || '';
  var IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var IPAD = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var INSTALLATA = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  if (!IOS || INSTALLATA) return;
  var DENTRO = (ua.match(/Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|Snapchat|Line\//) || [''])[0];
  var NOME_APP = /Instagram/.test(DENTRO) ? 'Instagram' : /FB/.test(DENTRO) ? 'Facebook' : /musical|Bytedance|TikTok/.test(DENTRO) ? 'TikTok' : DENTRO ? 'questa app' : '';
  var K = 'rur-installa.nonora';
  function nonOra() { try { return Date.now() - (+localStorage.getItem(K) || 0) < 14 * 864e5; } catch (e) { return false; } }

  var ICO_CONDIVIDI = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var ICO_PIU = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8.5v7M8.5 12h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var ICO_PUNTI = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>';

  var css = document.createElement('style');
  css.textContent =
    '.rur-inst{background:var(--card,#1f1f23);border:2px solid var(--red,#e3262f);border-radius:16px;padding:14px;margin-bottom:16px;color:var(--ink,#f3efe9)}' +
    '.rur-inst b{display:block;font:800 22px/1.1 "Barlow Condensed",Barlow,sans-serif;margin-bottom:4px}' +
    '.rur-inst p{margin:0 0 12px;color:var(--mut,#a7a3a0);font-size:15px}' +
    '.rur-inst .r{display:flex;gap:8px;flex-wrap:wrap}' +
    '.rur-ib{flex:1 1 auto;border:0;border-radius:12px;padding:12px 14px;background:var(--red,#e3262f);color:#fff;font:800 19px "Barlow Condensed",Barlow,sans-serif;cursor:pointer}' +
    '.rur-ib.no{flex:0 0 auto;background:#2b2b31;color:#ddd}' +
    '.rur-iov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center}' +
    '.rur-iov.ipad{align-items:flex-start}' +
    '.rur-isheet{width:min(520px,100%);max-height:100%;overflow:auto;background:#17171a;border:1px solid #34333a;border-radius:22px 22px 0 0;padding:18px 18px calc(96px + env(safe-area-inset-bottom));color:#f3efe9;font:16px/1.45 Barlow,system-ui,sans-serif}' +
    '.rur-iov.ipad .rur-isheet{border-radius:0 0 22px 22px;padding:calc(18px + env(safe-area-inset-top)) 18px 22px}' +
    '.rur-isheet h2{font:800 26px/1.05 "Barlow Condensed",Barlow,sans-serif;margin:0 40px 6px 0}' +
    '.rur-isheet .sub{color:#a7a3a0;margin:0 0 14px}' +
    '.rur-isheet ol{list-style:none;margin:0;padding:0;counter-reset:p}' +
    '.rur-isheet li{counter-increment:p;display:grid;grid-template-columns:34px minmax(0,1fr) 46px;gap:12px;align-items:center;background:#1f1f23;border:1px solid #34333a;border-radius:14px;padding:12px;margin-bottom:10px}' +
    '.rur-isheet li::before{content:counter(p);display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#e3262f;color:#fff;font:800 20px "Barlow Condensed",sans-serif}' +
    '.rur-isheet li .i{display:grid;place-items:center;width:46px;height:46px;border-radius:12px;background:#2b2b31;color:#4ea0ff}' +
    '.rur-isheet li small{display:block;color:#a7a3a0;font-size:14px;margin-top:2px}' +
    '.rur-ix{position:absolute;top:12px;right:12px;width:40px;height:40px;border-radius:50%;border:0;background:#2b2b31;color:#fff;font-size:20px;cursor:pointer}' +
    '.rur-isheet{position:relative}' +
    '.rur-ifr{position:fixed;left:50%;bottom:calc(4px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10000;color:#fff;text-align:center;font:700 15px Barlow,sans-serif;pointer-events:none;text-shadow:0 1px 4px #000}' +
    '.rur-ifr span{display:block;font-size:40px;line-height:1;margin-top:2px;animation:rurgiu 1s ease-in-out infinite}' +
    '.rur-iov.ipad .rur-ifr{top:calc(8px + env(safe-area-inset-top));bottom:auto;left:auto;right:18px;transform:none}' +
    '.rur-iov.ipad .rur-ifr span{animation-name:rursu}' +
    '@keyframes rurgiu{50%{transform:translateY(10px)}}@keyframes rursu{50%{transform:translateY(-10px)}}' +
    '@media (prefers-reduced-motion:reduce){.rur-ifr span{animation:none}}' +
    '.rur-icopy{width:100%;margin-top:4px}';
  document.head.appendChild(css);

  function passiSafari() {
    return '<ol>' +
      '<li><span>Tocca il pulsante <b>Condividi</b> nella barra di Safari' + (IPAD ? ', in alto a destra' : ', in basso') + '.<small>Se non lo vedi, tocca prima <b>•••</b> (in basso a destra) oppure scorri un po\' la pagina verso l\'alto.</small></span><span class="i">' + ICO_CONDIVIDI + '</span></li>' +
      '<li><span>Scorri e tocca <b>Aggiungi alla schermata Home</b>.<small>Se non c\'è, scorri in fondo all\'elenco o tocca <b>Mostra altro</b>.</small></span><span class="i">' + ICO_PIU + '</span></li>' +
      '<li><span>Tocca <b>Aggiungi</b> in alto a destra.<small>L\'icona dei Rebels compare sulla schermata Home: da lì si apre come un\'app.</small></span><span class="i" style="color:#2fc173;font:800 17px Barlow,sans-serif">OK</span></li>' +
      '</ol>';
  }
  function passiDentro() {
    return '<ol>' +
      '<li><span>Tocca <b>•••</b> in alto a destra' + (NOME_APP === 'Instagram' ? '' : ' (o in basso)') + '.</span><span class="i">' + ICO_PUNTI + '</span></li>' +
      '<li><span>Scegli <b>Apri in Safari</b> (o <b>Apri nel browser esterno</b>).<small>Se non c\'è, copia il link qui sotto e incollalo in Safari.</small></span><span class="i">🧭</span></li>' +
      '<li><span>In Safari tocca di nuovo <b>Installa su iPhone</b> e segui i passaggi.</span><span class="i">📱</span></li>' +
      '</ol><button type="button" class="rur-ib no rur-icopy" data-copia>Copia il link</button>';
  }

  var ov = null, prima = null;
  function chiudi() { if (!ov) return; ov.remove(); ov = null; document.removeEventListener('keydown', esc); if (prima && prima.focus) prima.focus(); }
  function esc(e) { if (e.key === 'Escape') chiudi(); }
  function apri(e) {
    if (e) e.preventDefault();
    prima = document.activeElement;
    ov = document.createElement('div');
    ov.className = 'rur-iov' + (IPAD ? ' ipad' : '');
    ov.innerHTML = '<div class="rur-isheet" role="dialog" aria-modal="true" aria-labelledby="rurIT">' +
      '<button type="button" class="rur-ix" aria-label="Chiudi">✕</button>' +
      '<h2 id="rurIT">' + (DENTRO ? 'Prima apri il link in Safari' : 'Installa l\'app su ' + (IPAD ? 'iPad' : 'iPhone')) + '</h2>' +
      '<p class="sub">' + (DENTRO ? 'Dentro ' + NOME_APP + ' non si può installare. Serve Safari:' : 'Bastano 3 tocchi, è gratis e non serve l\'App Store.') + '</p>' +
      (DENTRO ? passiDentro() : passiSafari()) +
      '</div>' + (DENTRO ? '' : '<div class="rur-ifr" aria-hidden="true">' + (IPAD ? '<span>↑</span>' : 'Condividi è qui sotto<span>↓</span>') + '</div>');
    ov.addEventListener('click', function (ev) { if (ev.target === ov) chiudi(); });
    ov.querySelector('.rur-ix').onclick = chiudi;
    var cp = ov.querySelector('[data-copia]');
    if (cp) cp.onclick = function () {
      var u = location.href;
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { cp.textContent = 'Link copiato ✓'; }, function () { window.prompt('Copia il link:', u); });
    };
    document.body.appendChild(ov);
    document.addEventListener('keydown', esc);
    ov.querySelector('.rur-ix').focus();
  }

  function monta() {
    // link fisso (es. in fondo alla home): <a data-installa-ios hidden>
    Array.prototype.forEach.call(document.querySelectorAll('[data-installa-ios]'), function (a) { a.hidden = false; a.addEventListener('click', apri); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-solo-android]'), function (a) { a.hidden = true; });
    if (nonOra()) return;
    var dove = document.getElementById('rurInstalla') || document.querySelector('main');
    if (!dove) return;
    var box = document.createElement('div');
    box.className = 'rur-inst';
    box.innerHTML = '<b>📱 L\'app sul tuo ' + (IPAD ? 'iPad' : 'iPhone') + '</b><p>Mettila sulla schermata Home: si apre a schermo intero come un\'app. Gratis, senza App Store.</p>' +
      '<div class="r"><button type="button" class="rur-ib" data-apri>Installa su ' + (IPAD ? 'iPad' : 'iPhone') + '</button><button type="button" class="rur-ib no" data-no>Non ora</button></div>';
    box.querySelector('[data-apri]').onclick = apri;
    box.querySelector('[data-no]').onclick = function () { try { localStorage.setItem(K, String(Date.now())); } catch (e) {} box.remove(); };
    if (dove.id === 'rurInstalla') dove.appendChild(box); else dove.insertBefore(box, dove.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monta); else monta();
  window.RURInstalla = apri;
})();
