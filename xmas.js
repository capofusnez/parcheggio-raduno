/* Easter egg natalizio: dal 1 dicembre al 6 gennaio, tocca 5 volte il logo */
(function () {
  var now = new Date(), m = now.getMonth(), g = now.getDate();
  if (!(m === 11 || (m === 0 && g <= 6)) && !/[?&]xmas=1/.test(location.search)) return;
  var KEY = 'rur-xmas', anno = m === 0 ? now.getFullYear() - 1 : now.getFullYear();
  var HAT = '<svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg"><path d="M14 70 C30 20 70 0 104 18 C92 24 84 40 86 58 Z" fill="#d6202a"/><path d="M14 70 C30 20 70 0 104 18 C92 24 84 40 86 58 Z" fill="url(#s)" opacity=".35"/><defs><linearGradient id="s" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000"/></linearGradient></defs><rect x="4" y="62" width="92" height="20" rx="10" fill="#f4f1ea"/><circle cx="106" cy="20" r="11" fill="#f4f1ea"/></svg>';
  function cappello(logo) {
    if (!logo || logo.dataset.xmas) return; logo.dataset.xmas = 1;
    var p = logo.parentNode; if (getComputedStyle(p).position === 'static') p.style.position = 'relative';
    var h = document.createElement('div');
    h.innerHTML = HAT; h.setAttribute('aria-hidden', 'true');
    var place = function () {
      var r = logo.getBoundingClientRect(), pr = p.getBoundingClientRect(), w = r.width * .46;
      h.style.cssText = 'position:absolute;pointer-events:none;z-index:3;width:' + w + 'px;left:' + (r.left - pr.left + r.width * .27) + 'px;top:' + (r.top - pr.top - r.height * .03) + 'px;transform:rotate(-10deg);transition:transform .4s';
    };
    p.appendChild(h); place(); addEventListener('resize', place);
    if (!logo.complete) logo.addEventListener('load', place);
  }
  function neve(sec) {
    var c = document.createElement('canvas'), x = c.getContext('2d'), fl = [], t0 = Date.now();
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998';
    document.body.appendChild(c);
    var W, H, dpr = Math.min(2, devicePixelRatio || 1);
    var size = function () { W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr; }; size();
    for (var i = 0; i < 140; i++) fl.push({ x: Math.random() * W, y: Math.random() * -H, r: (1 + Math.random() * 3) * dpr, v: (0.6 + Math.random() * 1.6) * dpr, o: Math.random() * 6 });
    (function f() {
      var el = (Date.now() - t0) / 1000, fade = el > sec - 2 ? Math.max(0, (sec - el) / 2) : 1;
      x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,' + (0.9 * fade) + ')';
      fl.forEach(function (p) { p.y += p.v; p.x += Math.sin((p.y / 40) + p.o) * 0.6 * dpr; if (p.y > H) { p.y = -10; p.x = Math.random() * W; } x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.3); x.fill(); });
      if (el < sec) requestAnimationFrame(f); else c.remove();
    })();
  }
  function slitta() {
    var s = document.createElement('div');
    s.textContent = '💨🎅🏎️';
    s.style.cssText = 'position:fixed;bottom:18%;left:-200px;font-size:46px;z-index:9999;pointer-events:none;white-space:nowrap;transition:transform 4.5s linear;transform:translateX(0)';
    document.body.appendChild(s);
    requestAnimationFrame(function () { requestAnimationFrame(function () { s.style.transform = 'translateX(' + (innerWidth + 260) + 'px)'; }); });
    setTimeout(function () { s.remove(); }, 4800);
  }
  function messaggio() {
    var b = document.createElement('div');
    b.innerHTML = '🎄 <b>Buon Natale dai Revved Up Rebels!</b> 🎁<br><small>Ci vediamo in pista anche nel nuovo anno 🔥</small>';
    b.style.cssText = 'position:fixed;left:50%;top:22%;transform:translate(-50%,-10px) scale(.9);opacity:0;z-index:9999;background:#1b1b1f;border:2px solid #e3262f;color:#f3efe9;border-radius:16px;padding:16px 20px;text-align:center;font:16px Barlow,system-ui,sans-serif;box-shadow:0 10px 40px #000c;transition:all .35s;max-width:86vw';
    document.body.appendChild(b);
    requestAnimationFrame(function () { b.style.opacity = 1; b.style.transform = 'translate(-50%,0) scale(1)'; });
    b.onclick = function () { b.remove(); };
    setTimeout(function () { b.style.opacity = 0; setTimeout(function () { b.remove(); }, 400); }, 5000);
  }
  // logo natalizio: per ora solo sul sito, non nell'app
  var C = window.Capacitor, APP = !!(C && C.isNativePlatform && C.isNativePlatform());
  function logoNatale(logo) {
    if (APP || !logo || logo.dataset.xmas) return; logo.dataset.xmas = 1;
    var src = logo.getAttribute('src') || '', nuovo = src.replace(/logo-rur\.png/, 'logo-xmas.png');
    if (nuovo === src) return;
    var pre = new Image(); pre.onload = function () {
      logo.style.transition = 'transform .5s, opacity .25s'; logo.style.opacity = 0;
      setTimeout(function () { logo.src = nuovo; logo.style.opacity = 1; logo.style.transform = 'rotate(-4deg) scale(1.04)'; setTimeout(function () { logo.style.transform = ''; }, 500); }, 250);
    }; pre.src = nuovo;
  }
  function festa(logo) {
    logoNatale(logo); neve(12); slitta(); messaggio();
    try { navigator.vibrate && navigator.vibrate([60, 80, 60, 80, 200]); } catch (e) {}
    try { localStorage.setItem(KEY, anno); } catch (e) {}
  }
  function loghi() { return [].slice.call(document.querySelectorAll('img')).filter(function (i) { return /logo-rur\.png/.test(i.getAttribute('src') || ''); }); }
  function avvia() {
    var L = loghi(); if (!L.length) return;
    try { if (localStorage.getItem(KEY) == anno) L.forEach(logoNatale); } catch (e) {}
    L.forEach(function (logo) {
      var n = 0, t = 0;
      logo.addEventListener('click', function () {
        var ora = Date.now(); n = ora - t < 700 ? n + 1 : 1; t = ora;
        if (n >= 5) { n = 0; festa(logo); loghi().forEach(logoNatale); }
      });
    });
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', avvia) : avvia();
})();
