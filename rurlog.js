/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
/* Login Google condiviso + firma per la classifica km. Riusa lo stesso account dell'iscrizione (chiave rur-iscr.google). */
window.RURG = (function () {
  var SRV = 'https://script.google.com/macros/s/AKfycbz-Q4GlKzT-QYmIGru35uSHpVuMGJeiG0xIyWWU_o-a_0ZrF9yahoI6KRzVVliZexwD/exec';
  var CLIENT = '1056161009777-29mmgjitbhm2ip938t479nqs9ijmr806.apps.googleusercontent.com';
  var SECRET = 'RUR-km-2026', KEY = 'rur-iscr.google', NKEY = 'rur-iscr.clnome';
  function get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function nick() { try { return (localStorage.getItem(NKEY) || '').trim(); } catch (e) { return ''; } }
  function setNick(v) { try { localStorage.setItem(NKEY, String(v || '').trim().slice(0, 24)); } catch (e) {} }
  function nomeMostrato() { var g = get(); return nick() || (g && g.nome ? String(g.nome).split(' ')[0] : '') || (g && g.email ? g.email.split('@')[0] : ''); }
  function set(g) { try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) {} }
  function firma(s) { s = String(s); var h = 5381; for (var i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) % 2147483647; return h.toString(36); }
  async function verifica(idToken) {
    try { var r = await fetch(SRV + '?' + new URLSearchParams({ a: 'google', idToken: idToken })); var j = await r.json(); if (j.ok) set({ email: j.email, nome: j.nome, foto: j.foto }); return j; }
    catch (e) { return { ok: false }; }
  }
  async function sendKm(m, sec) {
    var g = get(); if (!g || !g.email) return { ok: false, errore: 'login' };
    m = Math.round(m); sec = Math.round(sec);
    var f = firma(String(g.email).toLowerCase() + '|' + m + '|' + sec + '|' + SECRET);
    try { var r = await fetch(SRV + '?' + new URLSearchParams({ a: 'kmAdd', gmail: g.email, nome: nomeMostrato(), m: m, sec: sec, f: f })); return await r.json(); }
    catch (e) { return { ok: false }; }
  }
  async function top() {
    var g = get();
    try { var r = await fetch(SRV + '?' + new URLSearchParams({ a: 'kmTop', gmail: (g && g.email) || '' })); return await r.json(); }
    catch (e) { return { ok: false }; }
  }
  function esci() { set(null); try { window.google && google.accounts.id.disableAutoSelect(); } catch (e) {} }
  // disegna il pulsante di accesso dentro "el"; chiama onDone(j) a login fatto
  function render(el, onDone) {
    var C = window.Capacitor, NAT = !!(C && C.isNativePlatform && C.isNativePlatform()), APP = NAT && C.isPluginAvailable && C.isPluginAvailable('RurInsta');
    if (APP) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'glog'; b.textContent = 'Continua con Google';
      b.onclick = async function () {
        b.disabled = true;
        try { var r = await C.Plugins.RurInsta.google({ clientId: CLIENT }); var j = await verifica(r.idToken); b.disabled = false; if (j.ok && onDone) onDone(j); }
        catch (x) { b.disabled = false; }
      };
      el.appendChild(b); return;
    }
    if (NAT) { el.textContent = 'Aggiorna l\u2019app per accedere con Google.'; return; }
    var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = function () {
      try {
        google.accounts.id.initialize({ client_id: CLIENT, ux_mode: 'popup', callback: async function (r) { var j = await verifica(r.credential); if (j.ok && onDone) onDone(j); } });
        google.accounts.id.renderButton(el, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', locale: (window.RURLang ? RURLang.code : 'it'), width: Math.min(340, el.clientWidth || 300) });
      } catch (x) {}
    };
    document.head.appendChild(s);
  }
  return { get: get, set: set, nick: nick, setNick: setNick, nomeMostrato: nomeMostrato, firma: firma, verifica: verifica, sendKm: sendKm, top: top, esci: esci, render: render };
})();
