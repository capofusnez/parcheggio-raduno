/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
/* Card per le storie di Instagram (1080x1920): "IO CI SARÒ" oppure "SELEZIONATO".
   Usata dalla pagina d'iscrizione (partecipante) e dall'area staff (conferma degli iscritti). */
(function () {
  function img(src) { return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = ko; i.src = src; }); }
  async function disegna(o) {
    // o: { titolo, ev:{nome,data,ora,luogo}, auto, insta, foto (dataURL o null), logo (percorso), timbro (bool) }
    await Promise.all(['800 120px "Barlow Condensed"', '800 60px "Barlow Condensed"', '600 40px Barlow', '700 40px Barlow'].map(function (f) { return document.fonts.load(f).catch(function () {}); }));
    var c = document.createElement('canvas'); c.width = 1080; c.height = 1920; var x = c.getContext('2d'), ev = o.ev || {};
    var g = x.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#0b0b0d'); g.addColorStop(1, '#1a0d0f'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    x.fillStyle = '#e3262f'; for (var i = 0; i < 1080; i += 90) { x.fillRect(i, 0, 58, 16); x.fillRect(i, 1904, 58, 16); }
    try { var lg = await img(o.logo || 'logo-rur.png'); x.drawImage(lg, 390, 70, 300, 300 * lg.height / lg.width); } catch (e) {}
    var txt = function (t, y, f, col, max) { x.font = f; x.fillStyle = col; x.textAlign = 'center'; var s = String(t); while (x.measureText(s).width > (max || 960) && s.length > 4) s = s.slice(0, -2) + '…'; x.fillText(s, 540, y); };
    txt(o.titolo || 'IO CI SARÒ', 500, '800 150px "Barlow Condensed"', '#f3efe9');
    txt(String(ev.nome || '').toUpperCase(), 600, '800 74px "Barlow Condensed"', '#e3262f');
    var foto = null; if (o.foto) try { foto = await img(o.foto); } catch (e) {}
    var fy = 660, fh = 760, rr = function () { x.beginPath(); x.roundRect ? x.roundRect(80, fy, 920, fh, 40) : x.rect(80, fy, 920, fh); };
    x.save(); rr(); x.clip();
    if (foto) { var k = Math.max(920 / foto.width, fh / foto.height), iw = foto.width * k, ih = foto.height * k; x.drawImage(foto, 80 + (920 - iw) / 2, fy + (fh - ih) / 2, iw, ih); }
    else { x.fillStyle = '#202024'; x.fillRect(80, fy, 920, fh); x.font = '220px serif'; x.textAlign = 'center'; x.fillText('🚗', 540, fy + fh / 2 + 80); }
    x.restore(); x.strokeStyle = '#e3262f'; x.lineWidth = 8; rr(); x.stroke();
    if (o.timbro) {   // timbro "SELEZIONATO" sulla foto
      x.save(); x.translate(800, fy + 110); x.rotate(-0.16);
      x.strokeStyle = '#e3262f'; x.lineWidth = 10; x.fillStyle = 'rgba(11,11,13,.72)';
      x.beginPath(); x.roundRect ? x.roundRect(-190, -62, 380, 124, 18) : x.rect(-190, -62, 380, 124); x.fill(); x.stroke();
      x.font = '800 64px "Barlow Condensed"'; x.fillStyle = '#e3262f'; x.textAlign = 'center'; x.fillText('✓ REBELS', 0, 10);
      x.font = '700 30px Barlow'; x.fillStyle = '#f3efe9'; x.fillText('APPROVED', 0, 46); x.restore();
    }
    txt(o.auto || '', 1510, '800 70px "Barlow Condensed"', '#f3efe9');
    var ig = String(o.insta || '').replace(/^@*/, ''); if (ig) txt('@' + ig, 1575, '600 44px Barlow', '#c9c4be');
    var dataTxt = ev.data ? new Date(ev.data + 'T12:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
    txt([dataTxt, ev.ora].filter(Boolean).join(' · ').toUpperCase(), 1680, '700 48px Barlow', '#f3efe9');
    txt(ev.luogo || '', 1745, '600 38px Barlow', '#a7a3a0');
    txt('#REVVEDUPREBELS', 1850, '800 52px "Barlow Condensed"', '#e3262f');
    return c.toDataURL('image/jpeg', 0.9);
  }
  // condivisione: app (Share + Filesystem), poi Web Share, altrimenti false (la pagina mostra l'immagine da salvare)
  async function condividi(dataUrl, nome, titolo, testo) {
    var C = window.Capacitor, P = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins;
    if (P && P.Filesystem && P.Share) {
      try { var r = await P.Filesystem.writeFile({ path: nome, data: dataUrl.split(',')[1], directory: 'CACHE' });
        await P.Share.share({ title: titolo, text: testo, files: [r.uri], dialogTitle: 'Condividi la card' }); return true; }
      catch (e) { if (/cancel/i.test(String(e && e.message))) return true; }
    }
    try { var blob = await (await fetch(dataUrl)).blob(), f = new File([blob], nome, { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: titolo, text: testo }); return true; } }
    catch (e) { if (e && e.name === 'AbortError') return true; }
    return false;
  }
  // plugin nativo dell'app (APK/AAB nuovi): apre Instagram con la card / salva in galleria
  function nativo() { var C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() && C.isPluginAvailable && C.isPluginAvailable('RurInsta') && C.Plugins.RurInsta; }
  function ua() { return navigator.userAgent || ''; }
  function scaricaWeb(dataUrl, nome) { var a = document.createElement('a'); a.href = dataUrl; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); }
  // risultato: 'ok' | 'salvata' | 'condivisa' | 'noig' | 'mostra' (la pagina mostra l'immagine da tenere premuta)
  async function instagram(dataUrl, nome, titolo, testo) {
    var N = nativo();
    if (N) { try { await N.instagram({ data: dataUrl.split(',')[1], nome: nome }); return 'ok'; }
      catch (e) { if (/NO_IG/.test(String(e && (e.code || e.message)))) return 'noig'; } }
    var C = window.Capacitor;
    if (C && C.isNativePlatform && C.isNativePlatform()) return (await condividi(dataUrl, nome, titolo, testo)) ? 'condivisa' : 'mostra';   // app vecchia
    if (/iPhone|iPad|iPod/.test(ua())) return (await condividi(dataUrl, nome, titolo, testo)) ? 'condivisa' : 'mostra';                    // iPhone: Instagram è nel menu Condividi
    scaricaWeb(dataUrl, nome);
    setTimeout(function () {
      location.href = /Android/.test(ua())
        ? 'intent://story-camera#Intent;scheme=instagram;package=com.instagram.android;S.browser_fallback_url=' + encodeURIComponent('https://www.instagram.com/') + ';end'
        : 'https://www.instagram.com/';
    }, 700);
    return 'salvata';
  }
  async function scarica(dataUrl, nome, titolo, testo) {
    var N = nativo();
    if (N) { try { await N.salva({ data: dataUrl.split(',')[1], nome: nome }); return 'galleria'; } catch (e) {} }
    var C = window.Capacitor;
    if (C && C.isNativePlatform && C.isNativePlatform()) return (await condividi(dataUrl, nome, titolo, testo)) ? 'condivisa' : 'mostra';
    if (/iPhone|iPad|iPod/.test(ua())) return 'mostra';   // Safari: tieni premuto sull'immagine → Salva nelle foto
    scaricaWeb(dataUrl, nome); return 'scaricata';
  }
  window.RURCard = { disegna: disegna, condividi: condividi, instagram: instagram, scarica: scarica };
})();
