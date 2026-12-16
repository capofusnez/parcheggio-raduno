/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
// Notifiche dell'app Android (solo nell'APK): promemoria degli eventi, programmati sul telefono.
// - iscritto: il giorno prima alle 18 e 2 ore prima dell'inizio
// - non iscritto, iscrizioni aperte: 3 giorni prima alle 12, per ricordare di iscriversi
(function () {
  const C = window.Capacitor;
  const LN = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.LocalNotifications;
  // notifiche push (Firebase): solo nelle app nuove che hanno il plugin
  const PN = C && C.isNativePlatform && C.isNativePlatform() && C.isPluginAvailable && C.isPluginAvailable('PushNotifications') && C.Plugins.PushNotifications;
  const SRV = 'AKfycbz-Q4GlKzT-QYmIGru35uSHpVuMGJeiG0xIyWWU_o-a_0ZrF9yahoI6KRzVVliZexwD';
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const hash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h) % 2000000000 + 1; };
  const quando = (e, giorniPrima, ora) => {
    const m = String(e.data || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (ora === 'inizio-2h') {
      const o = String(e.ora || '').match(/^(\d{1,2}):(\d{2})/); if (!o) return null;
      d.setHours(+o[1] - 2, +o[2], 0, 0); return d;
    }
    d.setDate(d.getDate() - giorniPrima); d.setHours(ora, 0, 0, 0); return d;
  };
  const iscritti = () => Object.assign({}, ls.get('rur-iscr.fatte', {}), ls.get('rur-notif.iscritto', {}));

  function piano(e, url, isc) {
    const l = [], adesso = Date.now() + 60000, dove = [e.ora, e.luogo].filter(Boolean).join(' · ');
    if (isc) {
      const a = quando(e, 1, 18), b = quando(e, 0, 'inizio-2h');
      if (a && a > adesso) l.push({ id: hash(e.id + ':domani'), title: 'Domani: ' + e.nome, body: (dove ? dove + '. ' : '') + 'Ricordati il pass d\'ingresso nell\'app!', at: a });
      if (b && b > adesso) l.push({ id: hash(e.id + ':2h'), title: 'Tra 2 ore: ' + e.nome, body: 'Tocca per aprire il pass e la mappa.', at: b });
    } else if (!e.chiuse && !e.archiviato) {
      const c = quando(e, 3, 12);
      if (c && c > adesso) l.push({ id: hash(e.id + ':iscriviti'), title: 'Tra 3 giorni: ' + e.nome, body: 'Le iscrizioni sono aperte: iscriviti dall\'app con un tocco.', at: c });
    }
    return l.map(n => ({ id: n.id, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true }, extra: { url }, smallIcon: 'ic_stat_rur', iconColor: '#E3262F' }));
  }

  async function permesso() { try { return (await LN.checkPermissions()).display; } catch (e) { return 'denied'; } }

  // ripianifica tutto: si chiama ogni volta che la home ha la lista aggiornata degli eventi
  async function pianifica(eventi, linkDi) {
    if (!LN || ls.get('rur-notif.off', false) || (await permesso()) !== 'granted') return;
    const isc = iscritti(), tutte = [];
    (eventi || []).forEach(e => { tutte.push(...piano(e, linkDi(e), !!isc[e.id])); });
    try {
      const p = await LN.getPending(); if (p.notifications && p.notifications.length) await LN.cancel({ notifications: p.notifications.map(n => ({ id: n.id })) });
      if (tutte.length) await LN.schedule({ notifications: tutte.slice(0, 40) });
    } catch (e) {}
  }
  // dopo un'iscrizione: promemoria subito per quell'evento
  async function iscritto(e, url) {
    const m = ls.get('rur-notif.iscritto', {}); m[e.id] = 1; ls.set('rur-notif.iscritto', m);
    if (!LN || ls.get('rur-notif.off', false) || (await permesso()) !== 'granted') return;
    try { await LN.cancel({ notifications: [{ id: hash(e.id + ':iscriviti') }] }); const l = piano(e, url, true); if (l.length) await LN.schedule({ notifications: l }); } catch (x) {}
  }
  // avviso immediato (es. iscrizione confermata dallo staff)
  async function subito(titolo, testo, url) {
    if (!LN || ls.get('rur-notif.off', false) || (await permesso()) !== 'granted') return;
    try { await LN.schedule({ notifications: [{ id: hash('subito:' + titolo + Date.now()), title: titolo, body: testo, smallIcon: 'ic_stat_rur', schedule: { at: new Date(Date.now() + 1500) }, extra: { url: url } }] }); } catch (x) {}
  }
  async function attiva() {
    if (!LN) return false;
    let p = await permesso();
    if (p !== 'granted') { try { p = (await LN.requestPermissions()).display; } catch (e) {} }
    ls.set('rur-notif.off', p !== 'granted'); ls.set('rur-notif.chiesto', true);
    if (p === 'granted') registraPush(true);
    return p === 'granted';
  }
  function spegni() { ls.set('rur-notif.off', true); ls.set('rur-notif.chiesto', true); if (LN) LN.getPending().then(p => p.notifications.length && LN.cancel({ notifications: p.notifications.map(n => ({ id: n.id })) })).catch(() => {}); }

  // apre un link dell'app: i link del sito diventano la pagina dentro l'app
  const apriUrl = u => { if (!u) return; if (window.RURApri && /^https:\/\/revveduprebels\.pages\.dev\//.test(u)) window.RURApri(u); else location.href = u; };
  if (LN) LN.addListener('localNotificationActionPerformed', a => { const u = a && a.notification && a.notification.extra && a.notification.extra.url; apriUrl(u); });

  const devId = () => { let d = ls.get('rur-iscr.dev', ''); if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, ''); ls.set('rur-iscr.dev', d); } return d; };
  function rurLang_(){var r='';try{r=(localStorage.getItem('rur-lang')||'').toLowerCase()}catch(e){}if(['it','en','de','es'].indexOf(r)>=0)return r;var n=(navigator.language||'it').slice(0,2).toLowerCase();return ['it','en','de','es'].indexOf(n)>=0?n:'en';}
  async function registraPush(chiedi) {
    if (!PN || ls.get('rur-notif.off', false)) return;
    try {
      let p = (await PN.checkPermissions()).receive;
      if (p !== 'granted' && chiedi) p = (await PN.requestPermissions()).receive;
      if (p === 'granted') await PN.register();
    } catch (e) {}
  }
  if (PN) {
    PN.addListener('registration', t => {
      const tok = t && t.value; if (!tok) return;
      if (ls.get('rur-push.tok', '') === tok && Date.now() - ls.get('rur-push.quando', 0) < 7 * 864e5) return;   // già mandato di recente
      fetch('https://script.google.com/macros/s/' + SRV + '/exec?' + new URLSearchParams({ a: 'token', dev: devId(), token: tok, app: 'android', lang: rurLang_() }))
        .then(r => r.json()).then(j => { if (j.ok) { ls.set('rur-push.tok', tok); ls.set('rur-push.quando', Date.now()); } }).catch(() => {});
    });
    PN.addListener('pushNotificationActionPerformed', a => apriUrl(a && a.notification && a.notification.data && a.notification.data.url));
    // con l'app aperta la notifica non compare da sola: la mostro io
    PN.addListener('pushNotificationReceived', n => subito(n.title || 'Revved Up Rebels', n.body || '', n.data && n.data.url));
    registraPush(false);
  }

  window.RURNotif = { disponibile: !!LN, permesso, pianifica, iscritto, subito, attiva, spegni,
    riregistra: () => { ls.set('rur-push.tok', ''); registraPush(false); },
    daChiedere: async () => !!LN && !ls.get('rur-notif.chiesto', false) && (await permesso()) !== 'granted',
    attive: async () => !!LN && !ls.get('rur-notif.off', false) && (await permesso()) === 'granted' };
})();
