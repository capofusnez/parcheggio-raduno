/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
/* Easter egg delle feste (sito e app):
   tocca 5 volte veloce il logo nel periodo della festa.
   - Natale:    1 dicembre - 6 gennaio      -> neve, auto di Babbo Natale, logo con il cappello rosso
   - Carnevale: 2 settimane fino a martedì grasso -> coriandoli e stelle filanti, logo con la maschera
   - Pasqua:    domenica delle Palme - Pasquetta -> pioggia di ovetti, logo con le orecchie da coniglio
   Prova fuori periodo: ?xmas=1  ?carnevale=1  ?pasqua=1 */
(function () {
  var now = new Date(), Y = now.getFullYear(), q = location.search;
  function pasqua(y) {   // algoritmo di Gauss/Butcher
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mese - 1, giorno);
  }
  var oggi = new Date(Y, now.getMonth(), now.getDate()), P = pasqua(Y), G = 864e5;
  var FESTE = {
    natale: {
      attiva: (now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6)) || /[?&]xmas=1/.test(q),
      anno: now.getMonth() === 0 ? Y - 1 : Y, logo: 'logo-xmas.png', chiave: 'rur-xmas',
      msg: '🎄 <b>Buon Natale dai Revved Up Rebels!</b> 🎁<br><small>Ci vediamo al prossimo raduno anche nel nuovo anno 🔥</small>',
      effetto: function () { neve(12); corteo('💨🎅🏎️'); }
    },
    carnevale: {
      attiva: (oggi >= new Date(P - 61 * G) && oggi <= new Date(P - 47 * G)) || /[?&]carnevale=1/.test(q),
      anno: Y, logo: 'logo-carnevale.png', chiave: 'rur-carnevale',
      msg: '🎭 <b>Buon Carnevale dai Revved Up Rebels!</b><br><small>A Carnevale ogni scarico vale 🔥</small>',
      effetto: function () { coriandoli(10); festone(); }
    },
    pasqua: {
      attiva: (oggi >= new Date(P - 7 * G) && oggi <= new Date(+P + 1 * G)) || /[?&]pasqua=1/.test(q),
      anno: Y, logo: 'logo-pasqua.png', chiave: 'rur-pasqua',
      msg: '🐣 <b>Buona Pasqua dai Revved Up Rebels!</b> 🥚<br><small>Uova piene di cavalli: ci vediamo a Pasquetta 🔥</small>',
      effetto: function () { ovetti(10); coniglio(); }
    }
  };
  var F = null, prova = (q.match(/[?&](xmas|carnevale|pasqua)=1/) || [])[1];
  if (prova) F = FESTE[prova === 'xmas' ? 'natale' : prova];
  else for (var k in FESTE) if (FESTE[k].attiva) { F = FESTE[k]; break; }
  if (!F) return;
  var C = window.Capacitor, APP = !!(C && C.isNativePlatform && C.isNativePlatform());
  function vib(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  function tela() {
    var c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998';
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; document.documentElement.appendChild(c);
    return { c: c, x: c.getContext('2d'), W: c.width, H: c.height, dpr: dpr };
  }
  function anima(sec, disegna) {
    var T = tela(), t0 = Date.now();
    (function f() {
      var el = (Date.now() - t0) / 1000, fade = el > sec - 2 ? Math.max(0, (sec - el) / 2) : 1;
      T.x.clearRect(0, 0, T.W, T.H); T.x.globalAlpha = fade; disegna(T, el);
      if (el < sec) requestAnimationFrame(f); else T.c.remove();
    })();
  }
  /* ---- Natale: neve ---- */
  function neve(sec) {
    var fl = [];
    anima(sec, function (T) {
      if (!fl.length) for (var i = 0; i < 140; i++) fl.push({ x: Math.random() * T.W, y: Math.random() * -T.H, r: (1 + Math.random() * 3) * T.dpr, v: (0.6 + Math.random() * 1.6) * T.dpr, o: Math.random() * 6 });
      T.x.fillStyle = '#fff';
      fl.forEach(function (p) { p.y += p.v; p.x += Math.sin(p.y / 40 + p.o) * 0.6 * T.dpr; if (p.y > T.H) { p.y = -10; p.x = Math.random() * T.W; } T.x.beginPath(); T.x.arc(p.x, p.y, p.r, 0, 6.3); T.x.fill(); });
    });
  }
  /* ---- Carnevale: coriandoli + stelle filanti ---- */
  var COL = ['#e3262f', '#ffd23f', '#2ec4b6', '#7b2cbf', '#ff6fb5', '#3a86ff', '#7ae582'];
  function coriandoli(sec) {
    var pz = [], fil = [];
    anima(sec, function (T, el) {
      if (!pz.length) {
        for (var i = 0; i < 170; i++) pz.push({ x: Math.random() * T.W, y: Math.random() * -T.H, s: (4 + Math.random() * 5) * T.dpr, v: (1 + Math.random() * 2.2) * T.dpr, a: Math.random() * 6, va: (Math.random() - .5) * .2, c: COL[i % COL.length], tondo: Math.random() < .4 });
        for (var b = 0; b < 140; b++) { var sx = b % 2 ? 0 : T.W, dir = b % 2 ? 1 : -1;   // due sparacoriandoli dagli angoli
          pz.push({ x: sx, y: T.H, s: (4 + Math.random() * 5) * T.dpr, vx: dir * (3 + Math.random() * 7) * T.dpr, vy: -(10 + Math.random() * 9) * T.dpr, a: Math.random() * 6, va: (Math.random() - .5) * .3, c: COL[b % COL.length], tondo: Math.random() < .4, sparo: true }); }
        for (var j = 0; j < 9; j++) fil.push({ x: Math.random() * T.W, y: -Math.random() * T.H * .6, v: (1.2 + Math.random()) * T.dpr, c: COL[j % COL.length], ph: Math.random() * 6 });
      }
      pz.forEach(function (p) {
        if (p.sparo) { p.x += p.vx; p.y += p.vy; p.vy += 0.32 * T.dpr; p.vx *= 0.985; if (p.vy > 2.2 * T.dpr) { p.sparo = false; p.v = p.vy; } }
        else { p.y += p.v; p.x += Math.sin(p.y / 30 + p.a) * 0.8 * T.dpr; if (p.y > T.H) { p.y = -10; p.x = Math.random() * T.W; } }
        p.a += p.va;
        T.x.fillStyle = p.c; T.x.save(); T.x.translate(p.x, p.y); T.x.rotate(p.a);
        if (p.tondo) { T.x.beginPath(); T.x.arc(0, 0, p.s / 2, 0, 6.3); T.x.fill(); } else T.x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2 * (0.4 + Math.abs(Math.sin(p.a))));
        T.x.restore();
      });
      fil.forEach(function (f) {   // stella filante: riccio che scende ondeggiando
        f.y += f.v; if (f.y > T.H + 200) { f.y = -200; f.x = Math.random() * T.W; }
        T.x.strokeStyle = f.c; T.x.lineWidth = 3 * T.dpr; T.x.beginPath();
        for (var s = 0; s < 60; s++) { var yy = f.y - s * 3.2 * T.dpr, xx = f.x + Math.sin(s / 4 + f.ph + el * 3) * 14 * T.dpr; s ? T.x.lineTo(xx, yy) : T.x.moveTo(xx, yy); }
        T.x.stroke();
      });
    });
  }
  /* ---- Pasqua: pioggia di ovetti colorati ---- */
  function ovetti(sec) {
    var ov = [], EM = ['🐣', '🌸', '🐰'];
    anima(sec, function (T) {
      if (!ov.length) for (var i = 0; i < 46; i++) ov.push({ x: Math.random() * T.W, y: Math.random() * -T.H, s: (12 + Math.random() * 12) * T.dpr, v: (1 + Math.random() * 1.8) * T.dpr, a: Math.random() * 6, c1: COL[i % COL.length], c2: COL[(i + 3) % COL.length], em: i % 6 === 0 ? EM[i % 3] : null });
      ov.forEach(function (o) {
        o.y += o.v; o.a += 0.02; if (o.y > T.H + 40) { o.y = -40; o.x = Math.random() * T.W; }
        T.x.save(); T.x.translate(o.x, o.y); T.x.rotate(Math.sin(o.a) * .4);
        if (o.em) { T.x.font = (o.s * 1.8) + 'px serif'; T.x.textAlign = 'center'; T.x.fillText(o.em, 0, o.s * .6); }
        else {
          T.x.beginPath(); T.x.ellipse(0, 0, o.s * .75, o.s, 0, 0, 6.3); T.x.fillStyle = o.c1; T.x.fill();
          T.x.save(); T.x.clip(); T.x.fillStyle = o.c2; T.x.fillRect(-o.s, -o.s * .18, o.s * 2, o.s * .3); T.x.fillStyle = '#fff';
          for (var d = -2; d <= 2; d++) { T.x.beginPath(); T.x.arc(d * o.s * .3, -o.s * .55, o.s * .09, 0, 6.3); T.x.fill(); }
          T.x.restore(); T.x.lineWidth = 2 * T.dpr; T.x.strokeStyle = '#151a17'; T.x.stroke();
        }
        T.x.restore();
      });
    });
  }
  /* Carnevale: festone di bandierine che scende dall'alto e ondeggia */
  function festone() {
    var n = 14, W = 1000, flags = '';
    for (var i = 0; i < n; i++) {
      var x = i * W / n + 8, y = 24 + Math.sin((i + .5) / n * Math.PI) * 38, c = COL[i % COL.length];
      flags += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' L' + (x + W / n - 16).toFixed(1) + ' ' + (y + 2).toFixed(1) + ' L' + (x + W / n / 2 - 8).toFixed(1) + ' ' + (y + 62).toFixed(1) + 'Z" fill="' + c + '" stroke="#151a17" stroke-width="3" stroke-linejoin="round"/>';
    }
    var g = document.createElement('div');
    g.innerHTML = '<svg viewBox="0 0 1000 130" preserveAspectRatio="none" style="width:100%;height:100%;overflow:visible"><path d="M0 20 Q500 100 1000 20" stroke="#f3efe9" stroke-width="4" fill="none"/>' + flags + '</svg>';
    g.style.cssText = 'position:fixed;left:-2%;width:104%;top:0;height:min(22vw,130px);z-index:9999;pointer-events:none;transform-origin:50% 0';
    document.documentElement.appendChild(g);
    var an = g.animate([{ transform: 'translateY(-120%)' }, { transform: 'translateY(6%) rotate(.6deg)', offset: .55 }, { transform: 'translateY(-3%) rotate(-.5deg)', offset: .75 }, { transform: 'translateY(0)' }], { duration: 1100, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
    an.onfinish = function () {
      var sw = g.animate([{ transform: 'rotate(.7deg)' }, { transform: 'rotate(-.7deg)' }], { duration: 900, iterations: 5, direction: 'alternate', easing: 'ease-in-out' });
      sw.onfinish = function () { g.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-130%)' }], { duration: 600, easing: 'ease-in', fill: 'forwards' }).onfinish = function () { g.remove(); }; };
    };
  }
  /* Pasqua: coniglietto (stile del logo) che attraversa lo schermo a salti, lasciando ovetti */
  var CONIGLIO = '<svg viewBox="0 0 120 110" xmlns="http://www.w3.org/2000/svg"><g stroke="#151a17" stroke-width="6" stroke-linejoin="round">' +
    '<path d="M66 40 C60 6 70 -2 78 4 C84 10 80 30 74 44Z" fill="#f0e8d6"/><path d="M78 42 C80 8 92 2 98 8 C102 16 92 34 84 46Z" fill="#f0e8d6"/>' +
    '<ellipse cx="50" cy="74" rx="38" ry="28" fill="#f0e8d6"/><circle cx="84" cy="56" r="22" fill="#f0e8d6"/><circle cx="14" cy="70" r="10" fill="#fff"/>' +
    '<ellipse cx="62" cy="99" rx="14" ry="7" fill="#f0e8d6"/><ellipse cx="30" cy="98" rx="12" ry="7" fill="#f0e8d6"/></g>' +
    '<path d="M69 36 C66 14 70 8 74 10 C77 14 76 28 73 38Z" fill="#ec96aa"/><path d="M82 38 C84 16 90 10 94 13 C96 18 90 30 86 40Z" fill="#ec96aa"/>' +
    '<circle cx="90" cy="52" r="4" fill="#151a17"/><circle cx="104" cy="60" r="4" fill="#ec96aa"/></svg>';
  function coniglio() {
    var b = document.createElement('div'); b.innerHTML = CONIGLIO;
    var sz = Math.min(150, innerWidth * .32);
    b.style.cssText = 'position:fixed;left:0;bottom:12%;width:' + sz + 'px;height:' + sz + 'px;z-index:9999;pointer-events:none;filter:drop-shadow(0 6px 10px #0008)';
    document.documentElement.appendChild(b);
    var salti = 6, dur = 5200, frames = [], x0 = -sz, x1 = innerWidth + sz;
    for (var i = 0; i <= salti * 4; i++) {
      var f = i / (salti * 4), ph = (i % 4) / 4, h = Math.sin(ph * Math.PI) * sz * 1.1, sq = ph === 0 ? 'scale(1.08,.88)' : 'scale(1,1)';
      frames.push({ transform: 'translate(' + (x0 + (x1 - x0) * f) + 'px,' + (-h) + 'px) ' + sq + ' rotate(' + (ph === .25 ? -8 : ph === .75 ? 8 : 0) + 'deg)', offset: f });
    }
    b.animate(frames, { duration: dur, easing: 'linear', fill: 'forwards' }).onfinish = function () { b.remove(); };
    for (var k = 1; k < salti; k++) (function (k) {   // a ogni atterraggio lascia un ovetto
      setTimeout(function () {
        var x = x0 + (x1 - x0) * (k / salti) + sz * .3, e = document.createElement('div');
        var c1 = COL[k % COL.length], c2 = COL[(k + 3) % COL.length];
        e.innerHTML = '<svg viewBox="0 0 40 50"><ellipse cx="20" cy="26" rx="15" ry="20" fill="' + c1 + '" stroke="#151a17" stroke-width="3"/><path d="M6 24 Q20 32 34 24 L34 30 Q20 38 6 30Z" fill="' + c2 + '"/></svg>';
        e.style.cssText = 'position:fixed;left:' + x + 'px;bottom:12%;width:' + (sz * .32) + 'px;z-index:9998;pointer-events:none';
        document.documentElement.appendChild(e);
        e.animate([{ transform: 'scale(0) translateY(10px)' }, { transform: 'scale(1.2)', offset: .3 }, { transform: 'scale(1)', offset: .5 }, { transform: 'scale(1)', opacity: 1, offset: .85 }, { transform: 'scale(.6) translateY(20px)', opacity: 0 }], { duration: 2600, fill: 'forwards' }).onfinish = function () { e.remove(); };
      }, dur * k / salti);
    })(k);
  }
  function corteo(txt) {   // auto che attraversa lo schermo
    var s = document.createElement('div'); s.textContent = txt;
    s.style.cssText = 'position:fixed;bottom:18%;left:-200px;font-size:46px;z-index:9999;pointer-events:none;white-space:nowrap;transition:transform 4.5s linear';
    document.documentElement.appendChild(s);
    requestAnimationFrame(function () { requestAnimationFrame(function () { s.style.transform = 'translateX(' + (innerWidth + 260) + 'px)'; }); });
    setTimeout(function () { s.remove(); }, 4800);
  }
  function messaggio() {
    var b = document.createElement('div'); b.innerHTML = F.msg;
    b.style.cssText = 'position:fixed;left:50%;top:22%;transform:translate(-50%,-10px) scale(.9);opacity:0;z-index:9999;background:#1b1b1f;border:2px solid #e3262f;color:#f3efe9;border-radius:16px;padding:16px 20px;text-align:center;font:16px Barlow,system-ui,sans-serif;box-shadow:0 10px 40px #000c;transition:all .35s;max-width:86vw';
    document.documentElement.appendChild(b);
    requestAnimationFrame(function () { b.style.opacity = 1; b.style.transform = 'translate(-50%,0) scale(1)'; });
    b.onclick = function () { b.remove(); };
    setTimeout(function () { b.style.opacity = 0; setTimeout(function () { b.remove(); }, 400); }, 5000);
  }
  function logoFesta(logo) {
    if (!logo || logo.dataset.festa) return; logo.dataset.festa = 1;
    var src = logo.getAttribute('src') || '', nuovo = src.replace(/logo-rur\.png/, F.logo);
    if (nuovo === src) return;
    var pre = new Image(); pre.onload = function () {
      logo.style.transition = 'transform .5s, opacity .25s'; logo.style.opacity = 0;
      setTimeout(function () { logo.src = nuovo; logo.style.opacity = 1; logo.style.transform = 'rotate(-4deg) scale(1.04)'; setTimeout(function () { logo.style.transform = ''; }, 500); }, 250);
    }; pre.src = nuovo;
  }
  function festa() {
    F.effetto(); messaggio(); vib([60, 80, 60, 80, 200]);
    try { localStorage.setItem(F.chiave, F.anno); } catch (e) {}
    loghi().forEach(logoFesta);
  }
  function loghi() { return [].slice.call(document.querySelectorAll('img')).filter(function (i) { return /logo-rur\.png/.test(i.getAttribute('src') || ''); }); }
  function avvia() {
    var L = loghi(); if (!L.length) return;
    try { if (localStorage.getItem(F.chiave) == F.anno) L.forEach(logoFesta); } catch (e) {}
    L.forEach(function (logo) {
      var n = 0, t = 0;
      logo.addEventListener('click', function () {
        var ora = Date.now(); n = ora - t < 700 ? n + 1 : 1; t = ora;
        if (n >= 5) { n = 0; festa(); }
      });
    });
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', avvia) : avvia();
})();
