/* Easter egg (per ora solo sul sito):
   1) tieni premuto il logo 3 secondi -> il motore sale di giri e fa BRAAAP
   2) tocca 7 volte la data di un evento -> contagiri in zona rossa con limitatore */
(function () {
  var C = window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) return;
  var AC = null;
  function audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } return AC; }
  function vib(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  /* rumore di base */
  var NOISE = null;
  function rumore(ac) {
    if (NOISE) return NOISE;
    var n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < n; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 3.5; } // rumore bianco + "marrone"
    return NOISE = b;
  }
  function fumata() {
    var f = document.createElement('span'); f.textContent = Math.random() < .5 ? '💥' : '🔥';
    f.style.cssText = 'position:fixed;z-index:10001;pointer-events:none;font-size:' + (40 + Math.random() * 30) + 'px;left:' + (10 + Math.random() * 75) + '%;top:' + (55 + Math.random() * 30) + '%;transition:transform .35s ease-out,opacity .35s;transform:scale(.4)';
    document.documentElement.appendChild(f);
    requestAnimationFrame(function () { requestAnimationFrame(function () { f.style.transform = 'scale(1.5) translateY(-30px)'; f.style.opacity = 0; }); });
    setTimeout(function () { f.remove(); }, 400);
  }
  function raffica(n) { soloBang(n); }
  var RIVERBERO = null;
  function riverbero(ac) {   // piccolo ambiente (parcheggio)
    if (RIVERBERO) return RIVERBERO;
    var len = Math.floor(ac.sampleRate * 0.45), b = ac.createBuffer(2, len, ac.sampleRate);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.5); }
    return RIVERBERO = b;
  }
  /* Motore "fisico": ogni scoppio è un'onda di pressione (rumore + colpo smorzato) a intervalli irregolari,
     poi passa in un tubo di scarico simulato (risonanza + filtro). Niente oscillatori: suona molto meno elettronico. */
  function genera(durata, giriFn, taglioFn, bangs, fine) {
    var ac = audio(); if (!ac) return null;
    var sr = ac.sampleRate, N = Math.floor(durata * sr), b = ac.createBuffer(1, N, sr), d = b.getChannelData(0);
    var CIL = [1, 0.82, 0.93, 0.76], ph = 0, cil = 0, pulses = [];
    // 1) eventi di combustione
    for (var i = 0; i < N; i++) {
      var t = i / sr, rpm = giriFn(t), f = rpm / 60 * 2;
      ph += f / sr * (1 + (Math.random() - .5) * 0.06);
      if (ph >= 1) { ph -= 1; cil = (cil + 1) % 4; if (!(taglioFn && taglioFn(t))) pulses.push([i, CIL[cil] * (0.75 + Math.random() * 0.35), rpm]); }
    }
    // 2) forma di ogni scoppio
    var lpn = 0;
    for (var k = 0; k < pulses.length; k++) {
      var p0 = pulses[k][0], a = pulses[k][1], rpm = pulses[k][2];
      var len = Math.floor(sr * Math.min(0.03, 1.6 / (rpm / 60 * 2))), fr = 95 + rpm / 70, dec = 7 / len;
      for (var n = 0; n < len && p0 + n < N; n++) {
        var e = Math.exp(-n * dec), w = Math.random() * 2 - 1; lpn += (w - lpn) * 0.35;
        d[p0 + n] += a * e * (0.9 * Math.sin(2 * Math.PI * fr * n / sr) + 0.55 * lpn + 0.15 * w);
      }
    }
    // 3) beng di scarico
    (bangs || []).forEach(function (bt) {
      var p0 = Math.floor(bt[0] * sr), g = bt[1], len = Math.floor(sr * 0.25), lp = 0;
      for (var n = 0; n < len && p0 + n < N; n++) {
        var e1 = Math.exp(-n / (sr * 0.012)), e2 = Math.exp(-n / (sr * 0.06)), w = Math.random() * 2 - 1; lp += (w - lp) * 0.5;
        d[p0 + n] += g * (2.2 * e1 * w + 1.6 * e2 * Math.sin(2 * Math.PI * (70 - 30 * n / len) * n / sr) + 0.6 * e2 * lp);
      }
    });
    // 4) tubo di scarico: risonanza (pettine) + passa basso che si apre con i giri + saturazione
    var D = Math.floor(sr * 0.0045), buf = new Float32Array(D), bi = 0, y = 0, y2 = 0, pk = 0;
    for (var i = 0; i < N; i++) {
      var rpm = giriFn(i / sr), x = d[i] + 0.55 * buf[bi]; buf[bi] = x; bi = (bi + 1) % D;
      var c = Math.min(0.5, (300 + rpm / 3) / sr * 6.28); y += (x - y) * c; y2 += (y - y2) * c;
      d[i] = Math.tanh(1.6 * y2); if (Math.abs(d[i]) > pk) pk = Math.abs(d[i]);
    }
    var fo = Math.floor((fine || 0) * sr);
    for (var i = 0; i < N; i++) { var gk = fo && i > N - fo ? (N - i) / fo : 1; d[i] = d[i] / (pk || 1) * 0.9 * gk; }
    return b;
  }
  function suona(buffer, vol, da) {
    var ac = audio(); if (!ac || !buffer) return null;
    var src = ac.createBufferSource(); src.buffer = buffer;
    var g = ac.createGain(); g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(vol || 0.9, ac.currentTime + 0.06);
    var cv = ac.createConvolver(); cv.buffer = riverbero(ac); var wg = ac.createGain(); wg.gain.value = 0.18;
    src.connect(g); g.connect(ac.destination); src.connect(cv); cv.connect(wg); wg.connect(ac.destination);
    src.start(0, da || 0);
    return { stop: function (t) { try { g.gain.setTargetAtTime(0, ac.currentTime, t || .08); wg.gain.setTargetAtTime(0, ac.currentTime, t || .08); src.stop(ac.currentTime + 0.6); } catch (e) {} } };
  }
  function soloBang(n) {
    var bs = []; for (var k = 0; k < n; k++) bs.push([0.05 + k * (0.11 + Math.random() * 0.08), 0.7 + Math.random() * 0.4]);
    suona(genera(1.2, function () { return 900; }, function () { return true; }, bs), 0.9);
    for (var k = 0; k < n; k++) setTimeout(function () { vib(60); fumata(); }, k * 140);
  }
  function scritta(txt, sub) {
    var b = document.createElement('div');
    b.innerHTML = '<div style="font:900 clamp(54px,16vw,110px)/1 \'Barlow Condensed\',Impact,sans-serif;letter-spacing:2px;color:#ffd23f;text-shadow:0 0 18px #ff5a1f,0 0 40px #e3262f,4px 4px 0 #000">' + txt + '</div>' + (sub ? '<div style="margin-top:8px;font:700 18px Barlow,system-ui,sans-serif;color:#f3efe9;text-shadow:0 2px 6px #000">' + sub + '</div>' : '');
    b.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%) scale(.3) rotate(-8deg);opacity:0;z-index:10000;text-align:center;pointer-events:none;transition:transform .25s cubic-bezier(.2,1.6,.4,1),opacity .2s';
    document.documentElement.appendChild(b);
    requestAnimationFrame(function () { b.style.opacity = 1; b.style.transform = 'translate(-50%,-50%) scale(1) rotate(-8deg)'; });
    setTimeout(function () { b.style.opacity = 0; setTimeout(function () { b.remove(); }, 300); }, 1800);
  }
  function fiamme() {
    var c = document.createElement('div'); c.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:0;z-index:9999;pointer-events:none';
    document.documentElement.appendChild(c);
    for (var i = 0; i < 26; i++) {
      var f = document.createElement('span'); f.textContent = i % 3 ? '🔥' : '💨';
      var x = Math.random() * 100, d = 700 + Math.random() * 700;
      f.style.cssText = 'position:absolute;bottom:-40px;left:' + x + '%;font-size:' + (26 + Math.random() * 30) + 'px;transition:transform ' + d + 'ms ease-out,opacity ' + d + 'ms';
      c.appendChild(f);
      (function (f) { requestAnimationFrame(function () { requestAnimationFrame(function () { f.style.transform = 'translateY(-' + (140 + Math.random() * 380) + 'px) scale(1.4)'; f.style.opacity = 0; }); }); })(f);
    }
    setTimeout(function () { c.remove(); }, 1600);
  }
  function trema(px) { document.body.style.transform = px ? 'translate(' + (Math.random() * 2 - 1) * px + 'px,' + (Math.random() * 2 - 1) * px + 'px)' : ''; }

  /* ---------- 1) rombo: tieni premuto il logo ---------- */
  function giriRombo(t) {   // t in secondi dalla pressione
    var el = t * 1000;
    if (el < 250) return 900;                                                             // minimo
    if (el < 1100) return 900 + Math.max(0, Math.sin((el - 250) / 850 * Math.PI * 2)) * 2600; // due colpi di gas
    if (el < 3000) return 900 + Math.pow((el - 1100) / 1900, 1.4) * 8100;               // su fino in fondo
    if (el < 3400) return 9000 - (Math.floor((el - 3000) / 70) % 2) * 400;              // limitatore
    return 950 + 8050 * Math.exp(-(el - 3400) / 380);                                    // stacco: scende liscio al minimo
  }
  function taglioRombo(t) {
    if (t >= 3.0 && t < 3.4) return Math.floor((t - 3.0) / 0.07) % 2 === 1;             // limitatore a scatti
    return t >= 3.4 && t < 4.3;                                                           // in rilascio niente accensione: solo beng
  }
  var BANG_ROMBO = [3.15, 3.29, 3.48, 3.62, 3.8, 4.05];
  function preparaRombo() { try { return genera(5.2, giriRombo, taglioRombo, BANG_ROMBO.map(function (x) { return [x, 0.75 + Math.random() * 0.45]; }), 0.6); } catch (e) { return null; } }
  function rombo(logo) {
    logo.style.webkitTouchCallout = 'none'; logo.style.userSelect = 'none'; logo.style.webkitUserSelect = 'none'; logo.style.touchAction = 'none'; logo.draggable = false;
    logo.addEventListener('dragstart', function (e) { e.preventDefault(); });
    logo.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var t0 = 0, raf = 0, snd = null, buf = null, fatto = false, tPrem = 0;
    function giu() {
      if (t0) return;
      t0 = Date.now(); fatto = false; snd = null; audio();
      if (!buf) buf = preparaRombo();
      (function loop() {
        var el = Date.now() - t0, k = Math.min(1, el / 3000);
        if (!snd && el > 180 && buf) snd = suona(buf, 0.95, el / 1000);
        trema(k > .3 ? k * 7 : 0); logo.style.transform = 'scale(' + (1 + k * .06) + ')';
        if (k > .3 && Math.random() < .15) vib(20 + k * 40);
        if (k >= 1) { esplodi(); return; }
        raf = requestAnimationFrame(loop);
      })();
    }
    function esplodi() {
      fatto = true; cancelAnimationFrame(raf); t0 = 0; trema(0); logo.style.transform = '';
      vib([120, 40, 120, 40, 300]);
      var n = 0, sI = setInterval(function () { trema(16 - n * 1.4); if (++n > 10) { clearInterval(sI); trema(0); } }, 35);
      scritta('BRAAAP!', '🔥 Revved Up Rebels 🔥'); fiamme();
      BANG_ROMBO.forEach(function (x) { setTimeout(function () { vib(60); fumata(); }, (x - 3) * 1000); });
      snd = null; buf = null; setTimeout(function () { if (!buf) buf = preparaRombo(); }, 2500);   // scoppi diversi al prossimo giro
    }
    function su() {
      if (!t0) return; tPrem = Date.now() - t0; t0 = 0; cancelAnimationFrame(raf); trema(0); logo.style.transform = '';
      if (snd) { snd.stop(.06); snd = null; if (tPrem > 1200) soloBang(2); }
    }
    logo.addEventListener('pointerdown', function (e) { if (e.button > 0) return; try { logo.setPointerCapture(e.pointerId); } catch (x) {} giu(); });
    setTimeout(function () { if (!buf) buf = preparaRombo(); }, 1500);   // preparato prima, così la pressione parte subito
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { logo.addEventListener(ev, su); });
  }

  /* ---------- 2) contagiri: 7 tocchi sulla data ---------- */
  function contagiri() {
    if (document.getElementById('rurTach')) return;
    var o = document.createElement('div'); o.id = 'rurTach';
    o.style.cssText = 'position:fixed;inset:0;z-index:10000;background:radial-gradient(circle at 50% 45%,#1d1d22 0,#050506 70%);display:grid;place-items:center;opacity:0;transition:opacity .25s';
    var tacche = '', num = '';
    for (var i = 0; i <= 90; i++) {
      var a = (-225 + i * 3) * Math.PI / 180, big = i % 10 === 0, r1 = big ? 118 : 126, r2 = 138, red = i >= 70;
      tacche += '<line x1="' + (150 + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (150 + r1 * Math.sin(a)).toFixed(1) + '" x2="' + (150 + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (150 + r2 * Math.sin(a)).toFixed(1) + '" stroke="' + (red ? '#e3262f' : '#f3efe9') + '" stroke-width="' + (big ? 4 : 1.6) + '"/>';
      if (big) num += '<text x="' + (150 + 100 * Math.cos(a)).toFixed(1) + '" y="' + (150 + 100 * Math.sin(a) + 8).toFixed(1) + '" fill="' + (red ? '#e3262f' : '#f3efe9') + '" font-size="22" font-weight="800" text-anchor="middle" font-family="Barlow Condensed,Impact,sans-serif">' + (i / 10) + '</text>';
    }
    var ar = function (deg) { var a = deg * Math.PI / 180; return (150 + 132 * Math.cos(a)).toFixed(1) + ' ' + (150 + 132 * Math.sin(a)).toFixed(1); };
    o.innerHTML = '<div style="text-align:center;width:min(86vw,380px)"><svg viewBox="0 0 300 300" style="width:100%;display:block">' +
      '<circle cx="150" cy="150" r="146" fill="#0b0b0d" stroke="#2a2a30" stroke-width="4"/>' +
      '<path d="M ' + ar(-15) + ' A 132 132 0 0 1 ' + ar(45) + '" stroke="#e3262f" stroke-width="10" fill="none" opacity=".55"/>' +
      tacche + num +
      '<text x="150" y="208" fill="#a7a3a0" font-size="13" text-anchor="middle" font-family="Barlow,sans-serif">x1000 r/min</text>' +
      '<text id="rurRpm" x="150" y="245" fill="#f3efe9" font-size="30" font-weight="800" text-anchor="middle" font-family="Barlow Condensed,Impact,sans-serif">0</text>' +
      '<g id="rurNeedle"><line x1="150" y1="150" x2="150" y2="28" stroke="#ff3b30" stroke-width="5" stroke-linecap="round"/><line x1="150" y1="150" x2="150" y2="176" stroke="#ff3b30" stroke-width="8" stroke-linecap="round"/></g>' +
      '<circle cx="150" cy="150" r="13" fill="#1b1b1f" stroke="#e3262f" stroke-width="3"/>' +
      '<circle id="rurShift" cx="150" cy="92" r="9" fill="#3a1012"/></svg>' +
      '<div id="rurTachTxt" style="margin-top:14px;font:800 28px \'Barlow Condensed\',Impact,sans-serif;color:#f3efe9;min-height:34px"></div>' +
      '<div style="margin-top:6px;font:14px Barlow,system-ui,sans-serif;color:#8d8984">Tocca per chiudere</div></div>';
    document.documentElement.appendChild(o);
    requestAnimationFrame(function () { o.style.opacity = 1; });
    var nd = o.querySelector('#rurNeedle'), tx = o.querySelector('#rurRpm'), sh = o.querySelector('#rurShift'), msg = o.querySelector('#rurTachTxt');
    var t0 = Date.now(), stop = false;
    function giri(t) {
      if (t < 2.6) { var k = t / 2.6; return 800 + Math.pow(k, 1.6) * 8200; }   // sale fino al limitatore
      return 9000 - (Math.floor((t - 2.6) * 14) % 2) * 450;                        // limitatore
    }
    var BB = [], tb = 2.9; while (tb < 9) { BB.push([tb, 0.6 + Math.random() * 0.4]); tb += 0.3 + Math.random() * 0.6; }
    var snd = null; try { snd = suona(genera(9.2, giri, function (t) { return t > 2.6 && (Math.floor((t - 2.6) * 14) % 2); }, BB), 0.95); } catch (e) {}
    var timers = BB.map(function (x) { return setTimeout(function () { if (!stop) { vib(50); fumata(); } }, x[0] * 1000); });
    function frame() {
      if (stop) return;
      var t = (Date.now() - t0) / 1000, rpm = giri(t), ang = -135 + rpm / 1000 * 30;
      nd.setAttribute('transform', 'rotate(' + ang.toFixed(2) + ' 150 150)');
      tx.textContent = Math.round(rpm / 10) * 10;
      sh.setAttribute('fill', rpm > 8200 && (Math.floor(t * 10) % 2) ? '#ff3b30' : '#3a1012');
      if (t > 2.6) { msg.textContent = t > 5.5 ? '🔥 Rebels al limitatore 🔥' : '🔴 ZONA ROSSA! 9000 giri 🔴'; msg.style.color = '#ff3b30'; trema(3); }
    }
    frame(); var iv = setInterval(frame, 33);
    function chiudi() { stop = true; clearInterval(iv); trema(0); timers.forEach(clearTimeout); if (snd) { snd.stop(.05); soloBang(3); } o.style.opacity = 0; setTimeout(function () { o.remove(); }, 250); }
    o.addEventListener('click', chiudi);
    setTimeout(function () { if (!stop) chiudi(); }, 9000);
  }
  var tocchi = 0, ult = 0;
  document.addEventListener('click', function (e) {
    var d = e.target.closest && e.target.closest('.ev .date, #evWhen');
    if (!d) return;
    var ora = Date.now(); tocchi = ora - ult < 800 ? tocchi + 1 : 1; ult = ora;
    if (tocchi >= 7) { tocchi = 0; audio(); contagiri(); }
  });

  if (/[?&]audiotest=1/.test(location.search)) window.__rur = { genera: genera, giriRombo: giriRombo, taglioRombo: taglioRombo, BANG_ROMBO: BANG_ROMBO };
  function avvia() {
    [].slice.call(document.querySelectorAll('img')).filter(function (i) { return /logo-(rur|xmas|carnevale|pasqua)\.png/.test(i.getAttribute('src') || ''); }).forEach(rombo);
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', avvia) : avvia();
})();
