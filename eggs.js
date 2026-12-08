/* Easter egg (per ora solo sul sito):
   1) tieni premuto il logo 3 secondi -> il motore sale di giri e fa BRAAAP
   2) tocca 7 volte la data di un evento -> contagiri in zona rossa con limitatore */
(function () {
  var C = window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) return;
  var AC = null;
  function audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } return AC; }
  function vib(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  /* motore sintetico: scoppi a frequenza di accensione (rumore modulato) + rombo basso + distorsione */
  var NOISE = null;
  function rumore(ac) {
    if (NOISE) return NOISE;
    var n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < n; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 3.5; } // rumore bianco + "marrone"
    return NOISE = b;
  }
  /* BENG: scoppio di scarico = colpo basso + crepitio + coda */
  function bang(forza) {
    var ac = audio(); if (!ac) return; forza = forza || 1;
    var t = ac.currentTime + 0.01;
    var ws = ac.createWaveShaper(), cur = new Float32Array(1024);
    for (var i = 0; i < 1024; i++) { var x = i / 512 - 1; cur[i] = Math.tanh(6 * x); } ws.curve = cur;
    var out = ac.createGain(); out.gain.value = 0.9 * forza; ws.connect(out); out.connect(ac.destination);
    var cv = ac.createConvolver(); cv.buffer = riverbero(ac); var wg = ac.createGain(); wg.gain.value = 0.35 * forza; ws.connect(cv); cv.connect(wg); wg.connect(ac.destination);
    // colpo basso
    var o = ac.createOscillator(), og = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(140 + Math.random() * 40, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(1.2, t + 0.004); og.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    o.connect(og); og.connect(ws); o.start(t); o.stop(t + 0.3);
    // schiocco: rumore filtrato
    var n = ac.createBufferSource(); n.buffer = rumore(ac);
    var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3500, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.15);
    var ng = ac.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(1.4, t + 0.002); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    n.connect(f); f.connect(ng); ng.connect(ws); n.start(t, Math.random()); n.stop(t + 0.2);
    vib(40 + 40 * forza); fumata();
  }
  function fumata() {
    var f = document.createElement('span'); f.textContent = Math.random() < .5 ? '💥' : '🔥';
    f.style.cssText = 'position:fixed;z-index:10001;pointer-events:none;font-size:' + (40 + Math.random() * 30) + 'px;left:' + (10 + Math.random() * 75) + '%;top:' + (55 + Math.random() * 30) + '%;transition:transform .35s ease-out,opacity .35s;transform:scale(.4)';
    document.documentElement.appendChild(f);
    requestAnimationFrame(function () { requestAnimationFrame(function () { f.style.transform = 'scale(1.5) translateY(-30px)'; f.style.opacity = 0; }); });
    setTimeout(function () { f.remove(); }, 400);
  }
  function raffica(n, gap) { for (var k = 0; k < n; k++) setTimeout(function () { bang(.7 + Math.random() * .5); }, k * (gap || 110) + Math.random() * 60); }
  var ONDA = null, RIVERBERO = null;
  function onda(ac) {   // impulsi di scarico: tante armoniche che calano piano, fasi a caso
    if (ONDA) return ONDA;
    var N = 48, re = new Float32Array(N), im = new Float32Array(N);
    for (var n = 1; n < N; n++) { var a = 1 / Math.pow(n, 0.75) * (n % 2 ? 1 : 0.7); var ph = Math.random() * 6.283; re[n] = a * Math.cos(ph); im[n] = a * Math.sin(ph); }
    return ONDA = ac.createPeriodicWave(re, im);
  }
  function riverbero(ac) {   // piccolo ambiente (parcheggio)
    if (RIVERBERO) return RIVERBERO;
    var len = Math.floor(ac.sampleRate * 0.5), b = ac.createBuffer(2, len, ac.sampleRate);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    return RIVERBERO = b;
  }
  function motore() {
    var ac = audio(); if (!ac) return null;
    var T = function () { return ac.currentTime; };
    var out = ac.createGain(); out.gain.value = 0;
    var comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.003;
    comp.connect(out); out.connect(ac.destination);
    // ambiente
    var dry = ac.createGain(); dry.gain.value = 0.85; var wet = ac.createGain(); wet.gain.value = 0.22;
    var cv = ac.createConvolver(); cv.buffer = riverbero(ac);
    var bus = ac.createGain(); bus.connect(dry); bus.connect(cv); cv.connect(wet); dry.connect(comp); wet.connect(comp);
    // colore dello scarico: risonanze del tubo + passa basso che si apre con i giri
    var r1 = ac.createBiquadFilter(); r1.type = 'peaking'; r1.frequency.value = 95; r1.Q.value = 1.8; r1.gain.value = 9;
    var r2 = ac.createBiquadFilter(); r2.type = 'peaking'; r2.frequency.value = 270; r2.Q.value = 2.2; r2.gain.value = 6;
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 0.9;
    r1.connect(r2); r2.connect(lp); lp.connect(bus);
    // distorsione proporzionale al carico
    var drive = ac.createGain(); drive.gain.value = 1.2;
    var ws = ac.createWaveShaper(), cur = new Float32Array(2048);
    for (var i = 0; i < 2048; i++) { var x = i / 1024 - 1; cur[i] = (Math.tanh(2.6 * x) + 0.15 * Math.tanh(9 * x)) / 1.1; } ws.curve = cur; ws.oversample = '4x';
    drive.connect(ws); ws.connect(r1);
    // sorgenti
    var oA = ac.createOscillator(); oA.setPeriodicWave(onda(ac));
    var gA = ac.createGain(); gA.gain.value = 0.55; oA.connect(gA); gA.connect(drive);
    var oB = ac.createOscillator(); oB.setPeriodicWave(onda(ac));     // mezzo ordine: il "borbottio"
    var gB = ac.createGain(); gB.gain.value = 0.3; oB.connect(gB); gB.connect(drive);
    var oS = ac.createOscillator(); oS.type = 'sine';
    var gS = ac.createGain(); gS.gain.value = 0.45; oS.connect(gS); gS.connect(r1);
    var nz = ac.createBufferSource(); nz.buffer = rumore(ac); nz.loop = true;
    var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    var am = ac.createGain(); am.gain.value = 0;
    var pu = ac.createOscillator(); pu.type = 'sawtooth'; var pg = ac.createGain(); pg.gain.value = 0.35;
    pu.connect(pg); pg.connect(am.gain); nz.connect(bp); bp.connect(am); am.connect(drive);
    [oA, oB, oS, pu, nz].forEach(function (o) { o.start(); });
    var ultimo = 900;
    return {
      set: function (rpm, vol) {
        var acc = Math.max(0, Math.min(1, (rpm - ultimo) / 120)); ultimo = rpm;   // sta salendo di giri = carico
        var f = rpm / 60 * 2 * (1 + (Math.random() - .5) * 0.02);
        oA.frequency.setTargetAtTime(f, T(), .025); oB.frequency.setTargetAtTime(f / 2, T(), .025);
        oS.frequency.setTargetAtTime(f / 2, T(), .025); pu.frequency.setTargetAtTime(f, T(), .025);
        bp.frequency.setTargetAtTime(Math.min(2400, f * 3), T(), .04);
        lp.frequency.setTargetAtTime(420 + rpm / 3.2, T(), .05);
        r2.frequency.setTargetAtTime(220 + rpm / 60, T(), .08);
        drive.gain.setTargetAtTime(1 + acc * 2.2 + rpm / 9000, T(), .05);
        gB.gain.setTargetAtTime(0.38 - rpm / 9000 * 0.25, T(), .1);   // al minimo borbotta di più
        out.gain.setTargetAtTime(vol * 1.9, T(), .04);
      },
      stop: function (t) { out.gain.setTargetAtTime(0, T(), (t || .15)); setTimeout(function () { [oA, oB, oS, pu, nz].forEach(function (o) { try { o.stop(); } catch (e) {} }); }, 1500); }
    };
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
  function rombo(logo) {
    logo.style.webkitTouchCallout = 'none'; logo.style.userSelect = 'none'; logo.draggable = false;
    logo.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var t0 = 0, raf = 0, eng = null, fatto = false;
    function giu(e) {
      t0 = Date.now(); fatto = false; eng = null;
      (function loop() {
        var el = Date.now() - t0, k = Math.min(1, el / 3000), blip = el < 1100 ? Math.max(0, Math.sin(el / 1100 * Math.PI * 2)) * 2600 : 0, rpm = 900 + blip + (el < 1100 ? 0 : Math.pow((el - 1100) / 1900, 1.4) * 8100);
        if (!eng && el > 300) eng = motore();
        if (eng) eng.set(rpm, .05 + k * .2);
        trema(k > .25 ? k * 7 : 0); logo.style.transform = 'scale(' + (1 + k * .06) + ')';
        if (k > .2 && Math.random() < .15) vib(20 + k * 40);
        if (k >= 1) { esplodi(); return; }
        raf = requestAnimationFrame(loop);
      })();
    }
    function esplodi() {
      fatto = true; cancelAnimationFrame(raf); trema(0); logo.style.transform = '';
      if (eng) { eng.set(9500, .32); var e2 = eng; setTimeout(function () { e2.set(2500, .25); }, 160); setTimeout(function () { e2.set(6000, .28); }, 320); setTimeout(function () { e2.stop(.3); raffica(4, 130); }, 520); eng = null; }
      vib([120, 40, 120, 40, 300]);
      var n = 0, s = setInterval(function () { trema(16 - n * 1.4); if (++n > 10) { clearInterval(s); trema(0); } }, 35);
      scritta('BRAAAP!', '🔥 Revved Up Rebels 🔥'); fiamme();
    }
    var tPrem = 0;
    function su() {
      if (!t0) return; tPrem = t0; t0 = 0; cancelAnimationFrame(raf); trema(0); logo.style.transform = '';
      if (eng) { eng.stop(.25); eng = null; if (Date.now() - tPrem > 1200) raffica(2, 150); }
    }
    logo.addEventListener('pointerdown', giu);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { logo.addEventListener(ev, su); });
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
    var eng = null; try { eng = motore(); } catch (e) {}
    var t0 = Date.now(), stop = false, prossimoBang = 0;
    function giri(t) {
      if (t < 2.6) { var k = t / 2.6; return 800 + Math.pow(k, 1.6) * 8200; }   // sale fino al limitatore
      return 9000 - (Math.floor((t - 2.6) * 14) % 2) * 450;                        // limitatore
    }
    function frame() {
      if (stop) return;
      var t = (Date.now() - t0) / 1000, rpm = giri(t), ang = -135 + rpm / 1000 * 30;
      nd.setAttribute('transform', 'rotate(' + ang.toFixed(2) + ' 150 150)');
      tx.textContent = Math.round(rpm / 10) * 10;
      sh.setAttribute('fill', rpm > 8200 && (Math.floor(t * 10) % 2) ? '#ff3b30' : '#3a1012');
      if (t > 2.6) { msg.textContent = t > 5.5 ? '🔥 Rebels al limitatore 🔥' : '🔴 ZONA ROSSA! 9000 giri 🔴'; msg.style.color = '#ff3b30'; trema(3); if (Math.random() < .3) vib(25); }
      try { if (eng) eng.set(rpm, t > 2.6 && (Math.floor((t - 2.6) * 14) % 2) ? .04 : .08 + rpm / 9000 * .2); } catch (e) { eng = null; }
      if (t > 2.6 && Date.now() > prossimoBang) { bang(.8 + Math.random() * .4); prossimoBang = Date.now() + 250 + Math.random() * 450; }
    }
    frame(); var iv = setInterval(frame, 33);
    function chiudi() { stop = true; clearInterval(iv); trema(0); try { if (eng) { eng.stop(.4); raffica(3, 140); } } catch (e) {} o.style.opacity = 0; setTimeout(function () { o.remove(); }, 250); }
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

  function avvia() {
    [].slice.call(document.querySelectorAll('img')).filter(function (i) { return /logo-(rur|xmas)\.png/.test(i.getAttribute('src') || ''); }).forEach(rombo);
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', avvia) : avvia();
})();
