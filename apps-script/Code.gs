/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
/**
 * Parcheggio Raduno – script da incollare nel foglio dei partecipanti
 * (Foglio Google → Estensioni → Apps Script → incolla tutto al posto del contenuto).
 *
 * L'app parla solo con questo script, che legge e scrive il foglio a nome del proprietario.
 * Senza la chiave segreta non risponde nulla. Il foglio resta privato.
 *
 * Passi:
 *  1. Salva (icona dischetto).
 *  2. Esegui il deployment → Nuovo deployment → tipo "App web"
 *     Esegui come: Me · Chi ha accesso: Chiunque → Esegui il deployment → autorizza.
 *  3. In alto scegli la funzione "creaLink" e premi Esegui.
 *     Nel foglio compare la scheda "Link app" con il link da condividere.
 *  Per cambiare la chiave (vecchi link non più validi): esegui di nuovo "creaLink".
 *
 *  Iscrizioni dal telefono con foto dell'auto: la prima volta esegui la funzione "autorizza"
 *  (Google chiede il permesso di salvare le foto nel tuo Drive), poi
 *  Gestisci deployment → matita → Versione: Nuova versione → Esegui il deployment.
 *  Il link per le iscrizioni si prende dall'app: menu → Condividi → Link iscrizione.
 */

var APP_URL = 'https://revveduprebels.pages.dev/';

// Se creaLink lo chiede: incolla qui tra gli apici l'"URL app web" (finisce con /exec),
// da Esegui il deployment → Gestisci deployment.
var URL_APP_WEB = '';

// colonne aggiunte dall'app in fondo al foglio
var APP_COLS = ['ID app', 'Entrato', 'Ora ingresso', 'Pagato', 'Scarichi', 'Foto', 'N° gara', 'dB gara', 'Note app', 'Telefono app', 'Stato', 'Alimentazione', 'Staff', 'Zona'];
var KEYS = { 'ID app': 'id', 'Entrato': 'entrato', 'Ora ingresso': 'ora', 'Pagato': 'pagato', 'Scarichi': 'scarichi', 'Foto': 'foto', 'N° gara': 'num', 'dB gara': 'db', 'Note app': 'note', 'Telefono app': 'dev', 'Stato': 'stato', 'Alimentazione': 'alim', 'Staff': 'staff', 'Zona': 'zona' };

// riconoscimento delle domande del modulo dal titolo della colonna
var FIELDS = [
  ['insta', /instagram|insta\b|\big\b|profilo|social|tiktok|nickname|username/i],
  ['targa', /targa|plate/i],
  ['email', /e-?mail/i],
  ['gruppo', /gruppo|club|crew|team/i],
  ['regolamento', /regolamento|dichiaro|accett/i],
  ['fotoAuto', /foto.*(auto|macchina|vettura|veicolo)/i],
  ['cognome', /^\s*cognome|surname/i],
  ['nome', /nome|name|nominativo|pilota|concorrente|partecipante/i],
  ['auto', /auto|macchina|vettura|modello|veicolo|marca/i],
  ['tel', /telefono|cellulare|cell\.?\b|whatsapp|phone/i],
  ['scarichiForm', /scaric|exhaust|sound/i],
  ['fotoForm', /ragazz|foto con|immagine|ombrell/i]
];

// È la prima funzione del file, quindi è quella che parte se si preme "Esegui" per sbaglio: non fa niente.
// Per aggiornare lo script basta Salva e poi Gestisci deployment → Nuova versione. NON serve premere Esegui.
function nienteDaEseguire() {
  Logger.log('Niente da eseguire: per aggiornare basta Salva e poi Gestisci deployment → Nuova versione.');
}

// ATTENZIONE: crea un NUOVO link da amministratore e quello vecchio smette di funzionare.
// Il link nuovo si trova nel foglio, scheda "Link app".
function creaLink() {
  var chiave = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
  PropertiesService.getScriptProperties().setProperty('CHIAVE', chiave);
  var url = URL_APP_WEB || ScriptApp.getService().getUrl() || '';
  var id = (url.match(/\/s\/([\w-]+)\/exec/) || [])[1];
  if (!id) throw new Error('Manca l\'indirizzo pubblico dello script. Vai su Esegui il deployment → Gestisci deployment, copia "URL app web" (finisce con /exec), incollalo in alto in URL_APP_WEB, salva ed esegui di nuovo creaLink.');
  var link = APP_URL + '#s=' + id + '&k=' + chiave;
  PropertiesService.getScriptProperties().setProperty('ID_APP_WEB', id);
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName('Link app') || ss.insertSheet('Link app');
  sh.clear();
  sh.getRange('A1:A4').setValues([['Link da condividere con i collaboratori (chi ha questo link entra nell\'app):'], [link], ['Per invalidare il link: Estensioni → Apps Script → esegui di nuovo creaLink.'], ['Creato il ' + new Date().toLocaleString('it-IT')]]);
  sh.setColumnWidth(1, 900);
  getSheet_(); preparaColonne_();
  Logger.log(link);
  return link;
}

// esegui una volta dopo aver incollato lo script: chiede il permesso per il Drive (foto delle auto)
function autorizza() {
  cartellaFoto_();
  UrlFetchApp.fetch('https://raw.githubusercontent.com/capofusnez/parcheggio-raduno/main/README.md', { muteHttpExceptions: true });
  try { Logger.log('Alias Gmail disponibili come mittente: ' + (GmailApp.getAliases().join(', ') || 'nessuno')); } catch (x) {}
  Logger.log('Email: ' + MailApp.getRemainingDailyQuota() + ' invii disponibili oggi (serve per il codice di accesso).');
  Logger.log('Cartella "' + CARTELLA_FOTO + '" pronta nel tuo Drive.');
  Logger.log('Autorizzato. Ora: Gestisci deployment → matita → Nuova versione → Esegui il deployment.');
}

// Drive: "Foto raduni" / <nome evento> / "Nome Cognome - @instagram.jpg"
var CARTELLA_FOTO = 'Foto raduni';
function cartellaFoto_() {
  var it = DriveApp.getFoldersByName(CARTELLA_FOTO);
  return it.hasNext() ? it.next() : DriveApp.createFolder(CARTELLA_FOTO);
}
function nomeCartella_(s) { return String(s || 'Evento').replace(/[\/\\:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100) || 'Evento'; }
function cartellaEvento_(ev) {
  var root = cartellaFoto_(), nome = nomeCartella_(ev.nome), f = null;
  if (ev.cartella) { try { f = DriveApp.getFolderById(ev.cartella); if (f.isTrashed()) f = null; } catch (x) { f = null; } }
  if (!f) { var it = root.getFoldersByName(nome); f = it.hasNext() ? it.next() : root.createFolder(nome); }
  if (f.getName() !== nome) f.setName(nome); // evento rinominato
  if (ev.cartella !== f.getId()) {
    var pr = PropertiesService.getScriptProperties(), t = eventi_();
    if (t[ev.id]) { t[ev.id].cartella = f.getId(); pr.setProperty('EVENTI', JSON.stringify(t)); }
    ev.cartella = f.getId();
  }
  return f;
}

function doGet(e) { return risposta_(gestisci_(e && e.parameter || {})); }
function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData.contents); } catch (x) { p = e && e.parameter || {}; }
  return risposta_(gestisci_(p));
}

function risposta_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

var CUR_EV = null; // evento della richiesta in corso
var RUOLO = 'admin';
var CHI = ''; // nome della persona dello staff che fa la richiesta (se usa un accesso personale)

function ruolo_(k) {
  var pr = PropertiesService.getScriptProperties();
  CHI = '';
  if (!k) return null;
  // accessi personali (persone dello staff e telefoni autorizzati con il codice email)
  var acc = accessoDa_(k);
  if (acc) { CHI = acc.n || ''; return acc.r; }
  if (k === pr.getProperty('CHIAVE')) return 'admin';
  if (k === pr.getProperty('CHIAVE_INGRESSO')) return 'ingresso';
  if (k === pr.getProperty('CHIAVE_GARA')) return 'gara';
  return null;
}
// chiavi da dare ai collaboratori (create la prima volta; nuove = cambia quelle vecchie)
function chiaviStaff_(nuove) {
  var pr = PropertiesService.getScriptProperties(), o = {};
  ['INGRESSO', 'GARA'].forEach(function (r) {
    var k = pr.getProperty('CHIAVE_' + r);
    if (!k || nuove) { k = nuovaChiave_(20); pr.setProperty('CHIAVE_' + r, k); }
    o[r.toLowerCase()] = k;
  });
  return { ok: true, chiavi: o };
}

function gestisci_(p) {
  var pr = PropertiesService.getScriptProperties();
  try {
    // accesso amministratore con codice via email
    if (p.a === 'codice') return mandaCodice_(p);
    if (p.a === 'entraCodice') return entraCodice_(p);
    // pagina pubblica "home": elenco degli eventi non archiviati con il loro link di iscrizione
    if (p.a === 'pubblici') {
      var tt = eventi_();
      // anche gli archiviati restano visibili al pubblico (tra gli eventi passati), ma chiusi
      return { ok: true, eventi: Object.keys(tt).map(function (k) { return tt[k]; })
        .map(function (e) { var o = pubblico_(e); o.r = e.chiave; if (e.archiviato) { o.archiviato = true; o.chiuse = true; }
          // posti limitati: quanti sono già occupati (solo per gli eventi ancora aperti)
          if (+e.maxIscritti > 0 && !e.archiviato && !e.chiuse) { try { CUR_EV = e; o.occupati = contaPosti_().confermati; } catch (x) {} }
          return o; }) };
    }
    if (['iscrivi', 'info', 'controlla', 'classifica', 'candidati', 'vota', 'galleria', 'annulla', 'fotoMia', 'feedback', 'caricaFoto', 'tessera'].indexOf(p.a) >= 0) {
      var ev = eventi_()[String(p.e || '')];
      if (!ev || !ev.chiave || p.r !== ev.chiave) return { ok: false, errore: 'chiave' };
      // evento archiviato: si consulta (info, pass, risultati, galleria) ma non ci si iscrive e non si vota
      if (ev.archiviato && (p.a === 'iscrivi' || p.a === 'vota' || p.a === 'annulla')) return { ok: false, errore: 'chiuse' };
      CUR_EV = ev;
      if (p.a === 'info') { var pe = pubblico_(ev); if (ev.archiviato) { pe.archiviato = true; pe.chiuse = true; } if (+ev.maxIscritti > 0) pe.occupati = contaPosti_().confermati; return { ok: true, evento: pe }; }
      if (p.a === 'annulla') return annullaPubblico_(p);
      if (p.a === 'fotoMia') return fotoMia_(p);
      if (p.a === 'controlla') return controlla_(p);
      if (p.a === 'feedback') return feedback_(p);
      if (p.a === 'caricaFoto') return caricaFotoUtente_(p);
      if (p.a === 'tessera') return tessera_(p);
      var fe = funz_(ev);
      if (p.a === 'classifica') {
        var mc = fe.classifica ? modoClass_(ev) : 'off';
        if (mc === 'live') { var cl = classificaPub_(); cl.modo = 'live'; return cl; }
        if (mc === 'fine') { var f = finale_('CLASS', ev.id) || { classifica: [] }; return { ok: true, modo: 'fine', classifica: f.classifica, quando: f.quando || 0 }; }
        return { ok: false, errore: 'non attiva' };
      }
      if (p.a === 'candidati') {
        var mv = fe.contest ? modoContest_(ev) : 'off';
        if (mv === 'voto') { var cc = candidati_(p); cc.modo = 'voto'; return cc; }
        if (mv === 'fine') { var fc = finale_('CONTEST', ev.id) || { risultati: [] }; return { ok: true, modo: 'fine', risultati: fc.risultati, quando: fc.quando || 0 }; }
        return { ok: false, errore: 'non attivo' };
      }
      if (p.a === 'vota') return fe.contest && modoContest_(ev) === 'voto' ? vota_(p) : { ok: false, errore: 'non attivo' };
      if (p.a === 'galleria') return fe.foto ? galleria_() : { ok: true, foto: [] };
      if (ev.chiuse) return { ok: false, errore: 'chiuse' };
      return iscrivi_(p);
    }
    // tre chiavi: amministratore (tutto), ingresso (check-in), gara (solo dB della gara scarichi)
    var ruolo = ruolo_(p.k);
    if (!ruolo) return { ok: false, errore: 'chiave' };
    RUOLO = ruolo;
    var admin = ruolo === 'admin';
    if (p.a === 'evento') return admin ? salvaEvento_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'elimina') return admin ? eliminaEvento_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'voti') { var tv = eventi_(); CUR_EV = tv[String(p.e || '')] || primoEvento_(tv); return admin ? risultatiVoto_() : { ok: false, errore: 'permesso' }; }
    if (p.a === 'chiavi') return admin ? chiaviStaff_(String(p.nuove) === '1') : ((ruolo === 'ingresso' || ruolo === 'gara') && String(p.nuove) !== '1') ? { ok: true, chiavi: (function () { var c = {}; c[ruolo] = chiaviStaff_(false).chiavi[ruolo]; return c; })() } : { ok: false, errore: 'permesso' };
    if (p.a === 'stats') return admin ? statistiche_() : { ok: false, errore: 'permesso' };
    if (p.a === 'funzApp') return admin ? funzAppAdmin_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'aggiornaServer') return admin ? aggiornaServer_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'accessi') return admin ? elencoAccessi_() : { ok: false, errore: 'permesso' };
    if (p.a === 'accessoNuovo') return admin ? nuovoAccesso_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'accessoVia') return admin ? togliAccesso_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'emailAdmin') return admin ? emailAdmin_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'mittente') return admin ? mittente2_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'sponsorLogo') return admin ? logoSponsor_(p) : { ok: false, errore: 'permesso' };
    var tutti = eventi_();
    CUR_EV = tutti[String(p.e || '')] || primoEvento_(tutti);
    // parcheggiatori e gara: gli eventi archiviati non si vedono, si passa a quello attivo
    if (!admin && CUR_EV && CUR_EV.archiviato) CUR_EV = primoEvento_(tutti);
    if (p.a === 'set') {
      if (ruolo === 'gara' && ['db', 'num', 'alim'].indexOf(String(p.f)) < 0) return { ok: false, errore: 'permesso' };
      return scrivi_(p);
    }
    if (p.a === 'add') return ruolo === 'gara' ? { ok: false, errore: 'permesso' } : aggiungi_(p);
    if (p.a === 'cfg') return admin ? (p.id = CUR_EV.id, salvaEvento_(p)) : { ok: false, errore: 'permesso' };
    if (p.a === 'confermaIscritto') return admin ? confermaIscritto_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'fotoIscritto') return admin ? fotoIscritto_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'feedbackLista') return admin ? feedbackLista_() : { ok: false, errore: 'permesso' };
    if (p.a === 'fotoUtenti') return admin ? fotoDaApprovare_() : { ok: false, errore: 'permesso' };
    if (p.a === 'approvaFoto') return admin ? approvaFoto_(p) : { ok: false, errore: 'permesso' };
    // lavori lenti (foto visibili col link): chiamata a parte, il telefono non la aspetta
    if (p.a === 'manutenzione') { condividiFotoOgniTanto_(); if (admin) { try { backup_(false); } catch (x) {} } return { ok: true }; }
    return elenco_();
  } catch (x) {
    return { ok: false, errore: String(x && x.message || x) };
  }
}

/* ---------- eventi ----------
 * Ogni evento ha la sua scheda nel foglio, la sua chiave per le iscrizioni e può essere aperto o chiuso.
 * Il primo evento usa la scheda delle risposte del modulo che c'era già. */
var STD_HEAD = ['Informazioni cronologiche', 'Nome e Cognome', 'Nome su instagram', 'Indirizzo email', 'Gruppo di appartenenza', "Targa dell'auto", "Modello dell'auto", "Foto dell'auto", 'Telefono', 'Regolamento'];

function eventi_() {
  var pr = PropertiesService.getScriptProperties();
  var ev = {};
  try { ev = JSON.parse(pr.getProperty('EVENTI') || '{}') || {}; } catch (x) { ev = {}; }
  if (!Object.keys(ev).length) {
    var ss = SpreadsheetApp.getActive(), tutti = ss.getSheets();
    var sh = tutti.filter(function (s) { return /risposte|responses/i.test(s.getName()); })[0] ||
             tutti.filter(function (s) { return s.getName() !== 'Link app'; })[0];
    ev.ev1 = { id: 'ev1', nome: pr.getProperty('NOME_RADUNO') || 'Rebels Xmas Meet', data: '', ora: '', luogo: '',
      prezzo: +pr.getProperty('PREZZO') || 0, prezzoScarichi: +pr.getProperty('PREZZO_SCARICHI') || 0,
      chiuse: false, archiviato: false, foglio: sh.getName(), chiave: nuovaChiave_(16), creato: Date.now() };
    pr.setProperty('EVENTI', JSON.stringify(ev));
  }
  return ev;
}
// elimina un evento dall'app; la sua scheda viene cancellata solo se l'ha creata l'app
// (la scheda collegata al modulo Google resta sempre nel foglio)
function eliminaEvento_(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var pr = PropertiesService.getScriptProperties(), t = eventi_(), e = t[String(p.id || '')];
    if (!e) return { ok: false, errore: 'evento non trovato' };
    if (/^Evento - /.test(e.foglio || '')) {
      var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(e.foglio);
      if (sh && ss.getSheets().length > 1) ss.deleteSheet(sh);
    }
    delete t[e.id];
    pr.setProperty('EVENTI', JSON.stringify(t));
    return { ok: true, eventi: listaEventi_() };
  } finally { lock.releaseLock(); }
}
function nuovaChiave_(n) { return Utilities.getUuid().replace(/-/g, '').slice(0, n); }
function primoEvento_(tutti) {
  var l = Object.keys(tutti).map(function (k) { return tutti[k]; }).filter(function (e) { return !e.archiviato; });
  l.sort(function (a, b) { return (b.creato || 0) - (a.creato || 0); });
  return l[0] || tutti[Object.keys(tutti)[0]];
}
function pubblico_(e, tutto) {
  var o = { id: e.id, nome: e.nome, data: e.data || '', ora: e.ora || '', luogo: e.luogo || '', prezzo: +e.prezzo || 0, prezzoScarichi: +e.prezzoScarichi || 0, pag: pagTipo_(e), chiuse: !!e.chiuse, locandina: e.locandina || '',
    info: e.info || '', instagram: e.instagram || '', fotografi: e.fotografi || '', classifica: modoClass_(e), contest: modoContest_(e),
    classificaLive: modoClass_(e) === 'live', votoAttivo: modoContest_(e) === 'voto',
    maxIscritti: +e.maxIscritti || 0, conferma: !!e.conferma, sponsor: Array.isArray(e.sponsor) ? e.sponsor : [], mappa: e.mappa || '', zone: e.zone || '' };
  var f = funz_(e); o.funz = f;
  // per il pubblico le funzioni spente non esistono (lo staff invece vede tutto, per poterle riaccendere)
  if (!tutto) {
    if (!f.mappa) { o.mappa = ''; o.zone = ''; }
    if (!f.partner) o.sponsor = [];
    if (!f.classifica) { o.classifica = 'off'; o.classificaLive = false; }
    if (!f.contest) { o.contest = 'off'; o.votoAttivo = false; }
    if (!f.foto) o.fotografi = '';
  }
  return o;
}
/* ---------- funzioni attivabili ---------- */
// per evento: se non sono mai state impostate, è accesa solo quella che l'evento sta già usando
var FUNZ_EV = ['mappa', 'zonaAuto', 'partner', 'classifica', 'contest', 'foto', 'fotoUtenti', 'feedback'];
function funz_(e) {
  var f = e.funz || {}, o = {};
  var def = { mappa: !!(e.mappa || e.zone), zonaAuto: true, partner: (Array.isArray(e.sponsor) ? e.sponsor : []).length > 0, classifica: modoClass_(e) !== 'off',
    contest: modoContest_(e) !== 'off', foto: true, fotoUtenti: false, feedback: false };
  FUNZ_EV.forEach(function (k) { o[k] = f[k] === undefined ? def[k] : !!f[k]; });
  return o;
}
// per tutta l'app: tessera Rebel, record dB, backup settimanale
function funzApp_() { try { var o = JSON.parse(PropertiesService.getScriptProperties().getProperty('FUNZ_APP') || '{}'); return { tessera: !!o.tessera, record: !!o.record, backup: !!o.backup }; } catch (x) { return { tessera: false, record: false, backup: false }; } }
function funzAppAdmin_(p) {
  var pr = PropertiesService.getScriptProperties(), f = funzApp_();
  if (p.set) { try { var n = JSON.parse(p.set); ['tessera', 'record', 'backup'].forEach(function (k) { if (n[k] !== undefined) f[k] = !!n[k]; }); } catch (x) {} pr.setProperty('FUNZ_APP', JSON.stringify(f)); }
  var out = { ok: true, funz: f, ultimoBackup: +pr.getProperty('ULTIMO_BACKUP') || 0 };
  if (String(p.backupOra) === '1') { var b = backup_(true); out.ultimoBackup = b.quando || out.ultimoBackup; out.backupErr = b.errore || ''; }
  return out;
}
// il giorno dell'evento è arrivato (o è passato)
function giornoArrivato_(e) {
  var d = String(e.data || ''); if (!/^\d{4}-\d{2}-\d{2}/.test(d)) return true;
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd') >= d.slice(0, 10);
}
// gara scarichi: off = nascosta, live = in tempo reale, fine = risultati finali salvati
function modoClass_(e) { return e.classifica || (e.classificaLive ? 'live' : 'off'); }
// contest: off = spento, voto = si vota, fine = risultati pubblicati e salvati
function modoContest_(e) { return e.contest || (e.votoAttivo ? 'voto' : 'off'); }
function finale_(tipo, id, val) {
  var pr = PropertiesService.getScriptProperties(), k = 'FINALE_' + tipo + '_' + id;
  if (val === undefined) { try { return JSON.parse(pr.getProperty(k) || 'null'); } catch (x) { return null; } }
  pr.setProperty(k, JSON.stringify(val));
}
// tipo di ingresso: gratis, donazione libera o quota obbligatoria
function pagTipo_(e) { return e.pag || ((+e.prezzo || +e.prezzoScarichi) ? 'donazione' : 'gratis'); }
function listaEventi_() {
  var t = eventi_();
  var ss = SpreadsheetApp.getActive();
  return Object.keys(t).map(function (k) {
    var e = t[k]; var o = pubblico_(e, true); o.r = e.chiave; o.archiviato = !!e.archiviato; o.creato = e.creato || 0;
    var sh = ss.getSheetByName(e.foglio); o.iscritti = sh ? Math.max(0, sh.getLastRow() - 1) : 0;
    o.schedaApp = /^Evento - /.test(e.foglio || ''); o.foglio = e.foglio;
    return o; })
    .sort(function (a, b) { return (b.creato || 0) - (a.creato || 0); });
}
// per la lista dello staff (ogni 5 s): stessa lista eventi, tenuta in memoria 60 s
// (si rinnova da sola appena cambia un evento; il numero di iscritti può restare indietro di un minuto)
function listaEventiVeloce_() {
  var c = CacheService.getScriptCache(), raw = PropertiesService.getScriptProperties().getProperty('EVENTI') || '';
  var k = 'LEV_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, raw)).slice(0, 22);
  var g = c.get(k); if (g) { try { return JSON.parse(g); } catch (x) {} }
  var l = listaEventi_();
  try { c.put(k, JSON.stringify(l), 60); } catch (x) {}
  return l;
}
// crea (senza id) o modifica un evento
function salvaEvento_(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var pr = PropertiesService.getScriptProperties(), t = eventi_();
    var e = p.id && t[p.id];
    if (!e) {
      var nome = String(p.nome || '').trim().slice(0, 80) || 'Nuovo evento';
      var ss = SpreadsheetApp.getActive(), fn = ('Evento - ' + nome).replace(/[\[\]\*\?\/\\:]/g, ' ').slice(0, 90), n = 2, base = fn;
      while (ss.getSheetByName(fn)) fn = base + ' (' + (n++) + ')';
      var sh = ss.insertSheet(fn);
      sh.getRange(1, 1, 1, STD_HEAD.length).setValues([STD_HEAD]).setFontWeight('bold');
      sh.setFrozenRows(1);
      e = { id: 'ev' + Date.now().toString(36), nome: nome, foglio: fn, chiave: nuovaChiave_(16), creato: Date.now(), chiuse: false, archiviato: false, prezzo: 0, prezzoScarichi: 0, data: '', ora: '', luogo: '' };
      t[e.id] = e;
    }
    if (p.nome !== undefined && String(p.nome).trim()) e.nome = String(p.nome).trim().slice(0, 80);
    ['data', 'ora', 'luogo'].forEach(function (k) { if (p[k] !== undefined) e[k] = String(p[k]).slice(0, 120); });
    if (p.prezzo !== undefined) e.prezzo = +p.prezzo || 0;
    if (p.prezzoScarichi !== undefined) e.prezzoScarichi = +p.prezzoScarichi || 0;
    if (p.pag !== undefined) { e.pag = /^(gratis|donazione|quota)$/.test(p.pag) ? p.pag : 'donazione'; if (e.pag === 'gratis') { e.prezzo = 0; e.prezzoScarichi = 0; } }
    if (p.chiuse !== undefined) e.chiuse = String(p.chiuse) === '1';
    if (p.info !== undefined) e.info = String(p.info).slice(0, 2000);
    if (p.instagram !== undefined) e.instagram = String(p.instagram).replace(/^@+/, '').replace(/[^\w.]/g, '').slice(0, 40);
    if (p.fotografi !== undefined) e.fotografi = String(p.fotografi).slice(0, 2000);
    if (p.conferma !== undefined) e.conferma = String(p.conferma) === '1' || p.conferma === true;
    if (p.maxIscritti !== undefined) e.maxIscritti = Math.max(0, Math.min(5000, Math.floor(+p.maxIscritti || 0)));
    if (p.sponsor !== undefined) e.sponsor = pulisciSponsor_(p.sponsor);
    if (p.funz !== undefined) { try { var pf = JSON.parse(p.funz), fz = {}; FUNZ_EV.forEach(function (k) { fz[k] = !!pf[k]; }); e.funz = fz; } catch (x) {} }
    var votoPrima = modoContest_(e) === 'voto', classPrima = modoClass_(e), contPrima = modoContest_(e);
    if (p.classifica !== undefined && /^(off|live|fine)$/.test(p.classifica)) { e.classifica = p.classifica; e.classificaLive = p.classifica === 'live'; }
    if (p.contest !== undefined && /^(off|voto|fine)$/.test(p.contest)) { e.contest = p.contest; e.votoAttivo = p.contest === 'voto'; }
    if (p.archiviato !== undefined) e.archiviato = String(p.archiviato) === '1';
    if (String(p.nuovaChiave) === '1') e.chiave = nuovaChiave_(16);
    // locandina: immagine caricata dall'app (salvata nella cartella dell'evento) oppure percorso di un file del sito
    if (p.locandinaImg) {
      var b64 = String(p.locandinaImg).replace(/^data:image\/\w+;base64,/, '');
      if (b64.length > 6000000) return { ok: false, errore: 'Locandina troppo grande' };
      pr.setProperty('EVENTI', JSON.stringify(t));
      var dir = cartellaEvento_(e);
      var vecchie = dir.getFilesByName('Locandina.jpg');
      while (vecchie.hasNext()) vecchie.next().setTrashed(true);
      var f = dir.createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', 'Locandina.jpg'));
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      t = eventi_(); e = t[e.id]; e.locandina = 'drive:' + f.getId();
    } else if (p.locandina !== undefined) e.locandina = String(p.locandina).slice(0, 200);
    // mappa del parcheggio: immagine come la locandina, più le zone scritte a mano
    if (p.mappaImg) {
      var mb = String(p.mappaImg).replace(/^data:image\/\w+;base64,/, '');
      if (mb.length > 6000000) return { ok: false, errore: 'Mappa troppo grande' };
      pr.setProperty('EVENTI', JSON.stringify(t));
      var md = cartellaEvento_(e), vm = md.getFilesByName('Mappa parcheggio.jpg');
      while (vm.hasNext()) vm.next().setTrashed(true);
      var mf = md.createFile(Utilities.newBlob(Utilities.base64Decode(mb), 'image/jpeg', 'Mappa parcheggio.jpg'));
      mf.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      t = eventi_(); e = t[e.id]; e.mappa = 'drive:' + mf.getId();
    } else if (p.mappa !== undefined) e.mappa = /^drive:[\w-]+$/.test(String(p.mappa)) ? String(p.mappa) : '';
    if (p.zone !== undefined) e.zone = String(p.zone).slice(0, 800);
    pr.setProperty('EVENTI', JSON.stringify(t));
    CUR_EV = e;
    if (modoContest_(e) !== 'off' && !votoPrima) { try { condividiFotoAuto_(); } catch (x) {} }
    // pubblicando i risultati finali li salviamo: restano anche dopo, nell'archivio dell'evento
    if (modoClass_(e) === 'fine' && (classPrima !== 'fine' || String(p.risalva) === '1')) finale_('CLASS', e.id, { quando: Date.now(), classifica: classificaPub_().classifica.slice(0, 60) });
    if (modoContest_(e) === 'fine' && (contPrima !== 'fine' || String(p.risalva) === '1')) finale_('CONTEST', e.id, { quando: Date.now(), risultati: risultatiPub_().slice(0, 40) });
    return { ok: true, id: e.id, eventi: listaEventi_() };
  } finally { lock.releaseLock(); }
}

function getSheet_() {
  var ev = CUR_EV || primoEvento_(eventi_());
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(ev.foglio);
  if (!sh) {
    sh = ss.insertSheet(ev.foglio);
    sh.getRange(1, 1, 1, STD_HEAD.length).setValues([STD_HEAD]).setFontWeight('bold');
  }
  return sh;
}

function intestazioni_(sh) {
  var n = Math.max(sh.getLastColumn(), 1);
  return sh.getRange(1, 1, 1, n).getValues()[0].map(function (h) { return String(h).trim(); });
}

function preparaColonne_() {
  var sh = getSheet_();
  var head = intestazioni_(sh);
  var mancanti = APP_COLS.filter(function (c) { return head.indexOf(c) < 0; });
  if (mancanti.length) {
    var start = head.filter(String).length ? sh.getLastColumn() + 1 : 1;
    sh.getRange(1, start, 1, mancanti.length).setValues([mancanti]).setFontWeight('bold');
    head = intestazioni_(sh);
  }
  return head;
}

function mappa_(head) {
  var m = {}, usate = {};
  APP_COLS.forEach(function (c) { m[KEYS[c]] = head.indexOf(c); usate[head.indexOf(c)] = 1; });
  FIELDS.forEach(function (f) {
    for (var i = 0; i < head.length; i++) {
      if (usate[i] || !head[i]) continue;
      if (f[1].test(head[i])) { m[f[0]] = i; usate[i] = 1; return; }
    }
    m[f[0]] = -1;
  });
  m.timestamp = /informazioni cronologiche|timestamp|data/i.test(head[0] || '') ? 0 : -1;
  return m;
}

var SI = /^\s*(s[iìí]|yes|y|x|true|1|ok|certo|voglio|vero)/i;

function elenco_() {
  // se un altro telefono sta scrivendo, non si aspetta: la lista si legge lo stesso (solo lettura)
  var t0 = Date.now(), lock = LockService.getScriptLock(), preso = lock.tryLock(2500), tLock = Date.now() - t0;
  try {
    var sh = getSheet_(), head = preparaColonne_(), m = mappa_(head);
    // il foglio si legge una volta sola (si rilegge solo se qualcuno è appena entrato dalla lista d'attesa)
    var last = sh.getLastRow(), rows = [], posAtt = 0;
    var vals = last >= 2 ? sh.getRange(2, 1, last - 1, head.length).getValues() : [];
    if (preso && promuovi_(sh, head, m, vals)) vals = sh.getRange(2, 1, last - 1, head.length).getValues();
    if (last >= 2) {
      var nuoviId = [], servono = false;
      vals.forEach(function (r) {
        var id = String(r[m.id] || '');
        var vuota = r.every(function (v, i) { return i === m.id || v === '' || v === null; });
        if (!id && !vuota) { id = preso ? Utilities.getUuid().replace(/-/g, '').slice(0, 12) : ''; servono = preso; }
        nuoviId.push([id]);
        if (vuota || !id) return;
        var g = function (k) { return m[k] >= 0 ? r[m[k]] : ''; };
        var flag = function (k, form) { var v = String(g(k)); if (v) return SI.test(v); return form ? SI.test(String(g(form))) : false; };
        var ora = g('ora');
        rows.push({
          id: id, insta: String(g('insta')).trim(), gruppo: String(g('gruppo')).trim(), fotoAuto: String(g('fotoAuto')).trim(), nome: String(g('nome')), cognome: String(g('cognome')), auto: String(g('auto')),
          targa: String(g('targa')).toUpperCase(), tel: String(g('tel')),
          entrato: flag('entrato'), pagato: flag('pagato'),
          scarichi: flag('scarichi', 'scarichiForm'), foto: flag('foto', 'fotoForm'),
          ora: ora instanceof Date ? Utilities.formatDate(ora, Session.getScriptTimeZone(), 'HH:mm') : String(ora),
          num: String(g('num')), db: String(g('db')), note: String(g('note')),
          staff: String(g('staff')), zona: String(g('zona')), alim: alim_(g('alim')), stato: stato_(g('stato')), attesa: stato_(g('stato')) === 'ATTESA' ? ++posAtt : 0
        });
      });
      if (servono) sh.getRange(2, m.id + 1, nuoviId.length, 1).setValues(nuoviId);
    }
    // le scritture sul foglio sono finite: libero subito il lucchetto, così gli altri telefoni non restano in coda
    var tFoglio = Date.now() - t0;
    if (preso) { lock.releaseLock(); preso = false; }
    var ev = CUR_EV || primoEvento_(eventi_());
    var listaEv = listaEventiVeloce_();
    if (RUOLO !== 'admin') {
      listaEv = listaEv.filter(function (e) { return !e.archiviato; }).map(function (e) { return { id: e.id, nome: e.nome, data: e.data, ora: e.ora, luogo: e.luogo, prezzo: e.prezzo, prezzoScarichi: e.prezzoScarichi, pag: pagTipo_(e), chiuse: e.chiuse, r: e.r }; });
      if (RUOLO === 'gara') rows = rows.filter(function (r) { return r.scarichi; }).map(function (r) { return { id: r.id, nome: r.nome, cognome: r.cognome, auto: r.auto, targa: r.targa, insta: r.insta, entrato: r.entrato, scarichi: true, num: r.num, db: r.db, alim: r.alim }; });
    }
    return {
      ok: true, ruolo: RUOLO, rows: rows, foglio: RUOLO === 'admin' ? sh.getName() : '', evento: ev.id,
      cfg: pubblico_(ev, true), eventi: listaEv, maxIscritti: +ev.maxIscritti || 0,
      colonne: Object.keys(m).filter(function (k) { return m[k] >= 0; }),
      tempi: { lucchetto: tLock, foglio: tFoglio, totale: Date.now() - t0 }
    };
  } finally { if (preso) lock.releaseLock(); }
}

function trovaRiga_(sh, m, id) {
  var last = sh.getLastRow(); if (last < 2) return -1;
  var ids = sh.getRange(2, m.id + 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return -1;
}

// p.id, p.f (campo), p.v (valore)
function scrivi_(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = getSheet_(), head = preparaColonne_(), m = mappa_(head);
    var riga = trovaRiga_(sh, m, p.id);
    if (riga < 0) return { ok: false, errore: 'non trovato' };
    var flags = { entrato: 1, pagato: 1, scarichi: 1, foto: 1 };
    var campi = { nome: 1, cognome: 1, insta: 1, auto: 1, targa: 1, tel: 1, num: 1, db: 1, note: 1, zona: 1 };
    var f = String(p.f || '');
    if (f === 'alim') { sh.getRange(riga, m.alim + 1).setValue(alim_(p.v)); return { ok: true }; }
    if (f === 'stato') {
      var nuovo = stato_(p.v);
      sh.getRange(riga, m.stato + 1).setValue(nuovo);
      if (nuovo === 'ANNULLATO' || nuovo === '') promuovi_(sh, head, m);
      return { ok: true };
    }
    if (flags[f]) {
      var on = String(p.v) === '1';
      sh.getRange(riga, m[f] + 1).setValue(f === 'scarichi' || f === 'foto' ? (on ? 'SI' : 'NO') : (on ? 'SI' : ''));
      if (f === 'entrato') sh.getRange(riga, m.ora + 1).setValue(on ? new Date() : '');
      if (f === 'entrato' || f === 'pagato') segnaStaff_(sh, riga, m, f === 'entrato' ? 'Check-in' : 'Donazione', on);
    } else if (campi[f]) {
      var col = m[f];
      if (col < 0 && f === 'cognome') return { ok: true };
      if (col < 0) col = m.note;
      var v = String(p.v || '').slice(0, 200);
      if (f === 'db' && v !== '') { var n = parseFloat(v.replace(',', '.')); v = isNaN(n) ? '' : n; }
      sh.getRange(riga, col + 1).setValue(v);
      if (f === 'db') segnaStaff_(sh, riga, m, 'dB', v !== '');
    } else return { ok: false, errore: 'campo' };
    return { ok: true };
  } finally { lock.releaseLock(); }
}

// iscrizione fatta al cancello
function aggiungi_(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = getSheet_(), head = preparaColonne_(), m = mappa_(head);
    var r = head.map(function () { return ''; });
    if (m.timestamp >= 0) r[m.timestamp] = new Date();
    var extra = [];
    ['nome', 'cognome', 'auto', 'targa', 'tel'].forEach(function (k) {
      var v = String(p[k] || '').slice(0, 200); if (!v) return;
      if (m[k] >= 0) r[m[k]] = k === 'targa' ? v.toUpperCase() : v; else extra.push(v);
    });
    var id = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
    r[m.id] = id; r[m.num] = String(p.num || '');
    r[m.note] = [String(p.note || '')].concat(extra, ['iscritto al cancello']).filter(String).join(' · ');
    sh.appendRow(r);
    return { ok: true, id: id };
  } finally { lock.releaseLock(); }
}


// iscrizione fatta dal partecipante con la pagina pubblica
function iscrivi_(p) {
  var t = function (k, n) { return String(p[k] || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 120); };
  var nome = t('nome'), auto = t('auto'), targa = t('targa', 20).toUpperCase().replace(/\s+/g, '');
  if (!nome || !auto || !targa) return { ok: false, errore: 'Mancano nome, auto o targa' };
  if (String(p.regolamento) !== '1') return { ok: false, errore: 'Serve accettare il regolamento' };
  // stesso telefono che iscrive un'altra auto: chiede conferma al partecipante e lo segnala allo staff
  var dev = t('dev', 40).replace(/[^\w-]/g, ''), gia = dev ? daTelefono_(dev, targa) : null;
  if (gia && String(p.conferma) !== '1') return { ok: false, errore: 'telefono', gia: gia };
  // foto (facoltativa): JPEG in base64, già rimpicciolita dal telefono
  var fotoUrl = '', fotoErr = false;
  // iscrizione veloce: riusa la foto dell'auto di un'iscrizione precedente (solo se è nella cartella "Foto raduni")
  if (!p.foto && p.fotoPrec) { try { fotoUrl = fotoPrecedente_(String(p.fotoPrec), nome, t('insta', 60), targa); } catch (x) { fotoUrl = ''; } }
  if (p.foto) {
    var b64 = String(p.foto).replace(/^data:image\/\w+;base64,/, '');
    if (b64.length > 4000000) return { ok: false, errore: 'Foto troppo grande' };
    // se il Drive non è autorizzato l'iscrizione passa lo stesso, senza foto
    try {
      var ig = t('insta', 60).replace(/^@+/, '');
      var nomeFile = nomeCartella_(nome + (ig ? ' - @' + ig : ' - ' + targa)) + '.jpg';
      var dir = cartellaEvento_(CUR_EV);
      var vecchi = dir.getFilesByName(nomeFile); // stessa persona che rimanda la foto: sostituisce
      while (vecchi.hasNext()) vecchi.next().setTrashed(true);
      var blob = Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', nomeFile);
      var file = dir.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      fotoUrl = 'https://drive.google.com/open?id=' + file.getId();
    } catch (x) { fotoErr = true; }
  }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = getSheet_(), head = preparaColonne_(), m = mappa_(head);
    // stessa targa già iscritta: aggiorna invece di duplicare
    var riga = -1, last = sh.getLastRow();
    if (m.targa >= 0 && last >= 2) {
      var tg = sh.getRange(2, m.targa + 1, last - 1, 1).getValues();
      for (var i = 0; i < tg.length; i++) if (String(tg[i][0]).toUpperCase().replace(/\s+/g, '') === targa) { riga = i + 2; break; }
    }
    var r = riga > 0 ? sh.getRange(riga, 1, 1, head.length).getValues()[0] : head.map(function () { return ''; });
    if (riga < 0 && m.timestamp >= 0) r[m.timestamp] = new Date();
    // posti limitati: se sono finiti si entra in lista d'attesa (chi aveva annullato e si riscrive rientra dal fondo)
    var max = +CUR_EV.maxIscritti || 0, statoPrima = riga > 0 ? stato_(r[m.stato]) : 'NUOVO';
    if (statoPrima === 'NUOVO' || statoPrima === 'ANNULLATO' || statoPrima === 'RIFIUTATO') {
      // evento con conferma dello staff: l'iscrizione aspetta l'ok dell'amministratore
      r[m.stato] = CUR_EV.conferma ? 'DA_CONFERMARE' : max > 0 && contaPosti_().confermati >= max ? 'ATTESA' : '';
    }
    var put = function (k, v) { if (m[k] >= 0 && v !== '') r[m[k]] = v; };
    put('nome', nome); put('insta', t('insta', 60)); put('email', t('email', 100)); put('gruppo', t('gruppo', 80));
    put('targa', targa); put('auto', auto); put('tel', t('tel', 30));
    if (fotoUrl) put('fotoAuto', fotoUrl);
    put('regolamento', 'Accetto regolamento e responsabilità (' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') + ')');
    r[m.scarichi] = String(p.scarichi) === '1' ? 'SI' : 'NO';
    r[m.foto] = String(p.fotoRagazze) === '1' ? 'SI' : 'NO';
    if (p.alim !== undefined && m.alim >= 0) r[m.alim] = alim_(p.alim);
    var extra = [];
    if (m.nome < 0) extra.push(nome);
    if (m.auto < 0) extra.push(auto);
    if (m.targa < 0) extra.push(targa);
    if (fotoUrl && m.fotoAuto < 0) extra.push('foto ' + fotoUrl);
    if (fotoErr) extra.push('foto non salvata');
    if (gia) extra.push('⚠ stesso telefono di ' + gia.nome + ' (' + gia.targa + ')');
    if (dev && m.dev >= 0) r[m.dev] = dev;
    var nota = ['iscritto dal telefono'].concat(extra).join(' · ');
    if (riga < 0 || !String(r[m.id] || '')) r[m.id] = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
    if (riga < 0) {
      r[m.note] = nota;
      sh.appendRow(r);
    } else {
      if (!String(r[m.note] || '')) r[m.note] = nota;
      else if (gia && String(r[m.note]).indexOf('stesso telefono') < 0) r[m.note] += ' · ⚠ stesso telefono di ' + gia.nome + ' (' + gia.targa + ')';
      sh.getRange(riga, 1, 1, head.length).setValues([r]);
    }
    var ps = passDi_(r, m);
    if (ps.attesa) ps.posizione = posizioneAttesa_(String(r[m.id]));
    return { ok: true, aggiornata: riga > 0, fotoNonSalvata: fotoErr, id: String(r[m.id]), pass: ps, attesa: !!ps.attesa, daConfermare: !!ps.daConfermare,
      fotoId: fotoId_(fotoUrl || (m.fotoAuto >= 0 ? r[m.fotoAuto] : '')) };
  } finally { lock.releaseLock(); }
}

// la pagina di iscrizione chiede se una targa è già iscritta a questo evento (non rivela altri dati)
// iscrizione già fatta da questo telefono a questo evento (con un'altra targa)
function daTelefono_(dev, targa) {
  var sh = getSheet_(), head = intestazioni_(sh), m = mappa_(head), last = sh.getLastRow();
  if (!dev || m.dev < 0 || last < 2) return null;
  var v = sh.getRange(2, 1, last - 1, head.length).getValues();
  var tgOf = function (r) { return m.targa >= 0 ? String(r[m.targa]).toUpperCase().replace(/\s+/g, '') : ''; };
  // sta modificando un'auto che ha già iscritto lui da questo telefono: nessun avviso
  if (v.some(function (r) { return String(r[m.dev]) === dev && tgOf(r) === targa; })) return null;
  for (var i = 0; i < v.length; i++) {
    if (m.stato >= 0 && stato_(v[i][m.stato]) === 'ANNULLATO') continue;
    var tg = m.targa >= 0 ? String(v[i][m.targa]).toUpperCase().replace(/\s+/g, '') : '';
    if (String(v[i][m.dev]) === dev && tg !== targa)
      return { nome: String(m.nome >= 0 ? v[i][m.nome] : '').trim(), auto: String(m.auto >= 0 ? v[i][m.auto] : '').trim(), targa: tg };
  }
  return null;
}

function controlla_(p) {
  var dev = String(p.dev || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (dev && !p.targa) { var g = daTelefono_(dev, '\u0000'); return { ok: true, iscritto: false, telefono: g, pass: passTelefono_(dev) }; }
  var targa = String(p.targa || '').toUpperCase().replace(/\s+/g, '');
  if (targa.length < 4) return { ok: true, iscritto: false };
  var sh = getSheet_(), head = intestazioni_(sh), m = mappa_(head), last = sh.getLastRow();
  if (m.targa < 0 || last < 2) return { ok: true, iscritto: false };
  var tg = sh.getRange(2, m.targa + 1, last - 1, 1).getValues();
  for (var i = 0; i < tg.length; i++) if (String(tg[i][0]).toUpperCase().replace(/\s+/g, '') === targa) return { ok: true, iscritto: true };
  return { ok: true, iscritto: false };
}

/* ---------- pass d'ingresso, classifica live, contest, galleria ---------- */
function righe_() {
  var sh = getSheet_(), head = intestazioni_(sh), m = mappa_(head), last = sh.getLastRow();
  return { m: m, v: last >= 2 ? sh.getRange(2, 1, last - 1, head.length).getValues() : [] };
}
var SI_ = /^\s*(s[iìí]|yes|y|x|true|1|ok|certo|voglio|vero)/i;
function flag_(r, m, k) { return m[k] >= 0 && SI_.test(String(r[m[k]] || '')); }
function etichetta_(r, m) {
  var ig = m.insta >= 0 ? String(r[m.insta] || '').trim().replace(/^@+/, '') : '';
  return ig ? '@' + ig : String(m.nome >= 0 ? r[m.nome] : '').trim();
}
function passDi_(r, m) {
  return { id: String(r[m.id] || ''), ev: CUR_EV.id, nome: String(m.nome >= 0 ? r[m.nome] : '').trim(),
    auto: String(m.auto >= 0 ? r[m.auto] : '').trim(), targa: String(m.targa >= 0 ? r[m.targa] : '').toUpperCase().replace(/\s+/g, ''),
    scarichi: flag_(r, m, 'scarichi'), foto: flag_(r, m, 'foto'), entrato: flag_(r, m, 'entrato'),
    alim: alim_(m.alim >= 0 ? r[m.alim] : ''), attesa: stato_(m.stato >= 0 ? r[m.stato] : '') === 'ATTESA', annullato: stato_(m.stato >= 0 ? r[m.stato] : '') === 'ANNULLATO',
    daConfermare: stato_(m.stato >= 0 ? r[m.stato] : '') === 'DA_CONFERMARE', rifiutato: stato_(m.stato >= 0 ? r[m.stato] : '') === 'RIFIUTATO', conferma: !!CUR_EV.conferma,
    fotoId: fotoId_(m.fotoAuto >= 0 ? r[m.fotoAuto] : ''), zona: funz_(CUR_EV).mappa && funz_(CUR_EV).zonaAuto && m.zona >= 0 ? String(r[m.zona] || '') : '' };
}
function passTelefono_(dev) {
  var d = righe_(), m = d.m;
  if (!dev || m.dev < 0) return [];
  var pos = {}, n = 0;
  d.v.forEach(function (r) { if (m.stato >= 0 && stato_(r[m.stato]) === 'ATTESA') pos[String(r[m.id])] = ++n; });
  return d.v.filter(function (r) { return String(r[m.dev]) === dev && String(r[m.id] || ''); })
    .map(function (r) { var x = passDi_(r, m); if (x.attesa) x.posizione = pos[x.id] || 0; return x; });
}
function classificaPub_() {
  var d = righe_(), m = d.m, l = [];
  d.v.forEach(function (r) {
    if (!flag_(r, m, 'scarichi') || (m.stato >= 0 && stato_(r[m.stato]))) return;
    var db = parseFloat(String(m.db >= 0 ? r[m.db] : '').replace(',', '.'));
    l.push({ chi: etichetta_(r, m), auto: String(m.auto >= 0 ? r[m.auto] : '').trim(), db: isNaN(db) ? null : db, cat: alim_(m.alim >= 0 ? r[m.alim] : '') });
  });
  l.sort(function (a, b) { return (b.db == null ? -1 : b.db) - (a.db == null ? -1 : a.db); });
  return { ok: true, classifica: l, aggiornata: new Date().toISOString() };
}
function fotoId_(u) { var x = String(u || '').match(/(?:id=|\/d\/)([\w-]{20,})/); return x ? x[1] : ''; }
// rende visibili (con il link) le foto delle auto, anche quelle caricate dal modulo Google:
// senza questo si vedono solo da chi ha fatto l'accesso a Google (sul web sì, nell'APK no)
function condividiFotoAuto_() {
  var d = righe_(), m = d.m; if (m.fotoAuto < 0) return;
  // al massimo 20 secondi per volta (gira in una chiamata a parte che nessuno aspetta), e le foto già sistemate non si ricontrollano
  var t0 = Date.now(), cartelle = {}, fatti = {}, cache = CacheService.getScriptCache(), tutte = [];
  d.v.forEach(function (r) { String(r[m.fotoAuto] || '').split(/[,\s]+/).forEach(function (u) { var id = fotoId_(u); if (id && !fatti[id]) { fatti[id] = 1; tutte.push(id); } }); });
  var gia = tutte.length ? cache.getAll(tutte.map(function (id) { return 'FS_' + id; })) : {};
  var finito = true;
  tutte.forEach(function (id) {
      if (gia['FS_' + id]) return;
      if (Date.now() - t0 > 20000) { finito = false; return; }
      cache.put('FS_' + id, '1', 21600);
      try {
        var f = DriveApp.getFileById(id), par = f.getParents(), pid = par.hasNext() ? par.next() : null;
        if (pid && cartelle[pid.getId()] === undefined) {
          try { if (pid.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) pid.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); cartelle[pid.getId()] = true; } catch (x) { cartelle[pid.getId()] = false; }
        }
        if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (x) {}
  });
  return finito;
}
// una volta ogni 6 ore per evento, alla lettura della lista dello staff
function condividiFotoOgniTanto_() {
  var c = CacheService.getScriptCache(), k = 'CONDFOTO_' + (CUR_EV && CUR_EV.id);
  if (c.get(k)) return;
  var finito = false; try { finito = condividiFotoAuto_(); } catch (x) {}
  c.put(k, '1', finito ? 21600 : 60);
}
function foglioVoti_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Voti contest');
  if (!sh) { sh = ss.insertSheet('Voti contest'); sh.getRange(1, 1, 1, 4).setValues([['Evento', 'Telefono', 'ID auto', 'Quando']]).setFontWeight('bold'); }
  return sh;
}
function votiEvento_() {
  var sh = foglioVoti_(), last = sh.getLastRow(), o = {};
  if (last < 2) return o;
  sh.getRange(2, 1, last - 1, 3).getValues().forEach(function (r) { if (String(r[0]) === CUR_EV.id) o[String(r[1])] = String(r[2]); });
  return o;
}
function candidati_(p) {
  var d = righe_(), m = d.m, entrati = d.v.filter(function (r) { return flag_(r, m, 'entrato'); });
  var confermati = d.v.filter(function (r) { return !(m.stato >= 0 && stato_(r[m.stato])); });   // niente in attesa, scartati o annullati
  var lista = (entrati.length ? entrati : confermati).filter(function (r) { return String(r[m.id] || ''); }).map(function (r) {
    return { id: String(r[m.id]), chi: etichetta_(r, m), auto: String(m.auto >= 0 ? r[m.auto] : '').trim(),
      foto: m.fotoAuto >= 0 ? fotoId_(String(r[m.fotoAuto] || '').split(/[,\s]+/)[0]) : '' };
  });
  var dev = String(p.dev || '').replace(/[^\w-]/g, ''), voti = votiEvento_();
  return { ok: true, candidati: lista, mioVoto: dev ? (voti[dev] || '') : '' };
}
function vota_(p) {
  var dev = String(p.dev || '').replace(/[^\w-]/g, '').slice(0, 40), id = String(p.id || '').replace(/\W/g, '');
  if (!dev || !id) return { ok: false, errore: 'dati mancanti' };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var voti = votiEvento_();
    if (voti[dev]) return { ok: false, errore: 'gia votato', mioVoto: voti[dev] };
    var d = righe_(), m = d.m;
    if (!d.v.some(function (r) { return String(r[m.id]) === id; })) return { ok: false, errore: 'auto non trovata' };
    foglioVoti_().appendRow([CUR_EV.id, dev, id, new Date()]);
    return { ok: true, mioVoto: id };
  } finally { lock.releaseLock(); }
}
function risultatiVoto_() {
  var voti = votiEvento_(), conta = {}, tot = 0;
  Object.keys(voti).forEach(function (k) { conta[voti[k]] = (conta[voti[k]] || 0) + 1; tot++; });
  var d = righe_(), m = d.m, l = [];
  d.v.forEach(function (r) { var id = String(r[m.id] || ''); if (conta[id]) l.push({ id: id, chi: etichetta_(r, m), nome: String(m.nome >= 0 ? r[m.nome] : '').trim(), auto: String(m.auto >= 0 ? r[m.auto] : '').trim(), voti: conta[id] }); });
  l.sort(function (a, b) { return b.voti - a.voti; });
  return { ok: true, risultati: l, totale: tot, attivo: modoContest_(CUR_EV) === 'voto', modo: modoContest_(CUR_EV) };
}
// foto dell'evento: le immagini messe nella cartella Drive "Foto raduni / <evento> / Galleria"
// galleria: cartella Drive "Galleria" dell'evento + le cartelle Drive incollate nel campo "Link alle foto"
function galleria_() {
  var ck = 'GAL_' + CUR_EV.id + '_' + Utilities.base64EncodeWebSafe(String(CUR_EV.fotografi || '')).slice(0, 60), cache = CacheService.getScriptCache();
  var c = cache.get(ck); if (c) return JSON.parse(c);
  var cartelle = [], l = [], visti = {};
  try { var dir = cartellaEvento_(CUR_EV), it = dir.getFoldersByName('Galleria'); cartelle.push(it.hasNext() ? it.next() : dir.createFolder('Galleria')); } catch (x) {}
  String(CUR_EV.fotografi || '').replace(/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([\w-]{10,})/g, function (m, id) {
    try { cartelle.push(DriveApp.getFolderById(id)); } catch (x) {} return m; });
  // condivido la cartella una volta sola: i file la ereditano e non serve controllarli uno per uno (molto più veloce)
  function leggi(g, liv) {
    var cond = false;
    try { if (g.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) g.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); cond = true; } catch (x) {}
    var files = g.getFiles();
    while (files.hasNext() && l.length < 400) {
      var f = files.next(), id = f.getId();
      if (visti[id] || !/^image\//.test(f.getMimeType())) continue; visti[id] = 1;
      if (!cond) { try { if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (x) {} }
      l.push({ id: id, t: f.getDateCreated().getTime() });
    }
    if (liv < 1) { var sub = g.getFolders(); while (sub.hasNext() && l.length < 400) leggi(sub.next(), liv + 1); }
  }
  cartelle.forEach(function (g) { try { leggi(g, 0); } catch (x) {} });
  l.sort(function (a, b) { return a.t - b.t; });
  var out = { ok: true, foto: l.map(function (x) { return x.id; }) };
  try { cache.put(ck, JSON.stringify(out), 1800); } catch (x) {}
  return out;
}

// risultati del contest senza dati personali (per la pagina pubblica)
function risultatiPub_() {
  var voti = votiEvento_(), conta = {};
  Object.keys(voti).forEach(function (k) { conta[voti[k]] = (conta[voti[k]] || 0) + 1; });
  var d = righe_(), m = d.m, l = [];
  d.v.forEach(function (r) { var id = String(r[m.id] || ''); if (conta[id]) l.push({ chi: etichetta_(r, m), auto: String(m.auto >= 0 ? r[m.auto] : '').trim(),
    foto: m.fotoAuto >= 0 ? fotoId_(String(r[m.fotoAuto] || '').split(/[,\s]+/)[0]) : '', voti: conta[id] }); });
  l.sort(function (a, b) { return b.voti - a.voti; });
  return l;
}


/* ---------- posti limitati e lista d'attesa ---------- */
// stato dell'iscrizione nella colonna "Stato": vuoto = confermata, ATTESA, ANNULLATO, DA_CONFERMARE (aspetta lo staff), RIFIUTATO
function stato_(v) { v = String(v || '').trim().toUpperCase().replace(/\s+/g, '_'); return ['ATTESA', 'ANNULLATO', 'DA_CONFERMARE', 'RIFIUTATO'].indexOf(v) >= 0 ? v : ''; }
function contaPosti_() {
  var d = righe_(), m = d.m, c = 0, a = 0, dc = 0;
  d.v.forEach(function (r) {
    if (!String(m.id >= 0 ? r[m.id] : '') && r.every(function (x) { return x === '' || x === null; })) return;
    var st = m.stato >= 0 ? stato_(r[m.stato]) : '';
    if (st === 'ATTESA') a++; else if (st === 'DA_CONFERMARE') dc++; else if (!st) c++;
  });
  return { confermati: c, attesa: a, daConfermare: dc };
}
function posizioneAttesa_(id) {
  var d = righe_(), m = d.m, n = 0;
  for (var i = 0; i < d.v.length; i++) {
    if (m.stato >= 0 && stato_(d.v[i][m.stato]) === 'ATTESA') { n++; if (String(d.v[i][m.id]) === id) return n; }
  }
  return 0;
}
// se si libera un posto (annullamento o più posti) entra il primo della lista d'attesa
function promuovi_(sh, head, m, vGia) {
  var max = +((CUR_EV || {}).maxIscritti) || 0, last = sh.getLastRow();
  if (m.stato < 0 || last < 2) return 0;
  var v = vGia || sh.getRange(2, 1, last - 1, head.length).getValues(), conf = 0, att = [];
  v.forEach(function (r, i) {
    if (r.every(function (x) { return x === '' || x === null; })) return;
    var st = stato_(r[m.stato]);
    if (st === 'ATTESA') att.push(i); else if (!st) conf++;
  });
  var liberi = max > 0 ? max - conf : att.length, fatti = 0;
  for (var k = 0; k < att.length && fatti < liberi; k++, fatti++) {
    var riga = att[k] + 2;
    sh.getRange(riga, m.stato + 1).setValue('');
    var nota = String(v[att[k]][m.note] || '');
    sh.getRange(riga, m.note + 1).setValue((nota ? nota + ' · ' : '') + 'entrato dalla lista d\'attesa');
  }
  return fatti;
}
// il partecipante annulla la propria iscrizione dal telefono con cui l'ha fatta
function annullaPubblico_(p) {
  var dev = String(p.dev || '').replace(/[^\w-]/g, '').slice(0, 40), id = String(p.id || '');
  if (!dev || !id) return { ok: false, errore: 'dati' };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = getSheet_(), head = preparaColonne_(), m = mappa_(head), riga = trovaRiga_(sh, m, id);
    if (riga < 0 || m.dev < 0) return { ok: false, errore: 'non trovato' };
    var r = sh.getRange(riga, 1, 1, head.length).getValues()[0];
    if (String(r[m.dev]) !== dev) return { ok: false, errore: 'permesso' };
    if (flag_(r, m, 'entrato')) return { ok: false, errore: 'Sei già entrato: parla con lo staff' };
    sh.getRange(riga, m.stato + 1).setValue('ANNULLATO');
    var nota = String(r[m.note] || '');
    sh.getRange(riga, m.note + 1).setValue((nota ? nota + ' · ' : '') + 'annullata dal partecipante');
    promuovi_(sh, head, m);
    return { ok: true, pass: passTelefono_(dev) };
  } finally { lock.releaseLock(); }
}

/* ---------- iscrizione veloce: foto dell'auto già caricata in passato ---------- */
// accetta solo file che stanno nella cartella "Foto raduni" (o in una sua sottocartella): niente altri file del Drive
function fotoPrecedente_(id, nome, ig, targa) {
  id = String(id).replace(/[^\w-]/g, '');
  if (id.length < 20) return '';
  var f = DriveApp.getFileById(id), root = cartellaFoto_().getId(), dentro = false;
  if (!/^image\//.test(f.getMimeType())) return '';
  var par = f.getParents();
  while (par.hasNext() && !dentro) {
    var c = par.next();
    if (c.getId() === root) dentro = true;
    else { var su = c.getParents(); while (su.hasNext()) if (su.next().getId() === root) dentro = true; }
  }
  if (!dentro) return '';
  ig = String(ig || '').replace(/^@+/, '');
  var nomeFile = nomeCartella_(nome + (ig ? ' - @' + ig : ' - ' + targa)) + '.jpg', dir = cartellaEvento_(CUR_EV);
  var vecchi = dir.getFilesByName(nomeFile);
  while (vecchi.hasNext()) { var v = vecchi.next(); if (v.getId() !== id) v.setTrashed(true); }
  var copia = f.makeCopy(nomeFile, dir);
  copia.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/open?id=' + copia.getId();
}

/* ---------- sponsor ---------- */
function pulisciSponsor_(raw) {
  var l = [];
  try { l = typeof raw === 'string' ? JSON.parse(raw || '[]') : raw; } catch (x) { l = []; }
  if (!Array.isArray(l)) l = [];
  return l.slice(0, 12).map(function (x) {
    var u = String(x && x.u || '').trim().slice(0, 200);
    if (/^[a-z][\w+.-]*:/i.test(u) && !/^https?:\/\//i.test(u)) u = ''; // niente javascript:, mailto: e simili
    if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
    var logo = String(x && x.logo || '');
    return { n: String(x && x.n || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60), u: /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : '',
      logo: /^drive:[\w-]{20,}$/.test(logo) ? logo : '' };
  }).filter(function (x) { return x.n || x.logo; });
}
// logo caricato dall'app: salvato nella cartella dell'evento, visibile con il link
function logoSponsor_(p) {
  var tt = eventi_(), e = tt[String(p.e || '')];
  if (!e) return { ok: false, errore: 'evento non trovato' };
  var b64 = String(p.img || '').replace(/^data:image\/\w+;base64,/, '');
  if (!b64 || b64.length > 3000000) return { ok: false, errore: 'Logo troppo grande' };
  var tipo = /^data:image\/png/.test(String(p.img)) ? 'image/png' : 'image/jpeg';
  var nome = 'Sponsor - ' + nomeCartella_(p.nome || 'logo') + (tipo === 'image/png' ? '.png' : '.jpg');
  var f = cartellaEvento_(e).createFile(Utilities.newBlob(Utilities.base64Decode(b64), tipo, nome));
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, logo: 'drive:' + f.getId() };
}

/* ---------- statistiche (solo amministratore) ---------- */
function marca_(auto) {
  var a = String(auto || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!a) return '';
  var alias = { vw: 'Volkswagen', volkswagen: 'Volkswagen', bmw: 'BMW', mercedes: 'Mercedes', 'mercedes-benz': 'Mercedes', alfa: 'Alfa Romeo', 'alfa romeo': 'Alfa Romeo',
    land: 'Land Rover', 'land rover': 'Land Rover', mini: 'Mini', ds: 'DS', mg: 'MG', vauxhall: 'Opel', seat: 'Seat', cupra: 'Cupra', skoda: 'Skoda', 'škoda': 'Skoda' };
  if (/^alfa/.test(a)) return 'Alfa Romeo';
  if (/^land rover/.test(a)) return 'Land Rover';
  if (/^mercedes|^merc /.test(a)) return 'Mercedes';
  var p = a.split(/[ \-]/)[0];
  if (alias[p]) return alias[p];
  return p.charAt(0).toUpperCase() + p.slice(1);
}
function statistiche_() {
  var tutti = eventi_(), ss = SpreadsheetApp.getActive(), eventi = [], marche = {}, persone = {};
  Object.keys(tutti).map(function (k) { return tutti[k]; })
    .sort(function (a, b) { return String(b.data || '').localeCompare(String(a.data || '')) || (b.creato || 0) - (a.creato || 0); })
    .forEach(function (e) {
      var sh = ss.getSheetByName(e.foglio);
      var o = { id: e.id, nome: e.nome, data: e.data || '', archiviato: !!e.archiviato, iscritti: 0, presenti: 0, attesa: 0, annullati: 0, gara: 0, foto: 0, donazioni: 0, senzaDonazione: 0, record: null, max: +e.maxIscritti || 0 };
      if (sh && sh.getLastRow() >= 2) {
        var head = intestazioni_(sh), m = mappa_(head), v = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues();
        var fl = function (r, k, form) { var x = m[k] >= 0 ? String(r[m[k]]) : ''; if (x) return SI_.test(x); return form && m[form] >= 0 ? SI_.test(String(r[m[form]])) : false; };
        v.forEach(function (r) {
          if (r.every(function (x) { return x === '' || x === null; })) return;
          var st = m.stato >= 0 ? stato_(r[m.stato]) : '';
          if (st === 'ANNULLATO') { o.annullati++; return; }
          if (st === 'ATTESA') { o.attesa++; return; }
          if (st === 'DA_CONFERMARE') { o.daConfermare = (o.daConfermare || 0) + 1; return; }
          if (st === 'RIFIUTATO') { o.rifiutati = (o.rifiutati || 0) + 1; return; }
          o.iscritti++;
          var dentro = fl(r, 'entrato'), sc = fl(r, 'scarichi', 'scarichiForm');
          if (dentro) o.presenti++;
          if (sc) o.gara++;
          if (fl(r, 'foto', 'fotoForm')) o.foto++;
          if (fl(r, 'pagato')) o.donazioni += (+e.prezzo || 0) + (sc ? +e.prezzoScarichi || 0 : 0);
          else if (dentro) o.senzaDonazione++;
          var db = parseFloat(String(m.db >= 0 ? r[m.db] : '').replace(',', '.'));
          if (!isNaN(db) && (o.record == null || db > o.record)) o.record = db;
          var mc = marca_(m.auto >= 0 ? r[m.auto] : '');
          if (mc) marche[mc] = (marche[mc] || 0) + 1;
          var tg = m.targa >= 0 ? String(r[m.targa]).toUpperCase().replace(/\s+/g, '') : '';
          var ig = m.insta >= 0 ? String(r[m.insta]).trim().replace(/^@+/, '').toLowerCase() : '';
          var key = ig ? '@' + ig : tg;
          if (key) {
            if (!persone[key]) persone[key] = { chi: ig ? '@' + ig : String(m.nome >= 0 ? r[m.nome] : '').trim() || tg, auto: String(m.auto >= 0 ? r[m.auto] : '').trim(), eventi: {} };
            persone[key].eventi[e.id] = 1;
          }
        });
      }
      eventi.push(o);
    });
  var abituali = Object.keys(persone).map(function (k) { var x = persone[k]; return { chi: x.chi, auto: x.auto, n: Object.keys(x.eventi).length }; })
    .filter(function (x) { return x.n >= 2; }).sort(function (a, b) { return b.n - a.n || a.chi.localeCompare(b.chi); });
  var top = Object.keys(marche).map(function (k) { return { marca: k, n: marche[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 10);
  return { ok: true, eventi: eventi, marche: top, abituali: abituali.slice(0, 30), totAbituali: abituali.length, persone: Object.keys(persone).length };
}

// gara scarichi: categoria di alimentazione (podio separato)
function alim_(v) { v = String(v || '').trim().toLowerCase(); if (/^d|gasol/.test(v)) return 'Diesel'; if (/^b|benz/.test(v)) return 'Benzina'; return ''; }


/* ---------- conferma delle iscrizioni da parte dello staff ---------- */
// foto dell'auto per creare la card "SELEZIONATO" (solo amministratore)
function fotoIscritto_(p) {
  var id = String(p.id || ''), d = righe_(), m = d.m;
  var r = d.v.filter(function (x) { return String(x[m.id]) === id; })[0];
  if (!r || m.fotoAuto < 0) return { ok: true };
  var fid = fotoId_(r[m.fotoAuto]); if (!fid) return { ok: true };
  var b = DriveApp.getFileById(fid).getBlob(); if (b.getBytes().length > 4000000) return { ok: true };
  return { ok: true, tipo: b.getContentType() || 'image/jpeg', b64: Utilities.base64Encode(b.getBytes()) };
}
// ok = confermato (riceve il pass) / no = rifiutato. La card, se arriva, va in "Card selezionati" nella cartella dell'evento
function confermaIscritto_(p) {
  var id = String(p.id || ''), ok = String(p.ok) === '1';
  if (!id) return { ok: false, errore: 'dati' };
  var dati = null, riga, lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = getSheet_(), head = preparaColonne_(), m = mappa_(head); riga = trovaRiga_(sh, m, id);
    if (riga < 2) return { ok: false, errore: 'non trovato' };
    sh.getRange(riga, m.stato + 1).setValue(ok ? '' : 'RIFIUTATO');
    segnaStaff_(sh, riga, m, 'Conferma', false); segnaStaff_(sh, riga, m, ok ? 'Confermato' : 'Rifiutato', true);
    var r = sh.getRange(riga, 1, 1, head.length).getValues()[0];
    dati = { nome: String(m.nome >= 0 ? r[m.nome] : '').trim(), email: String(m.email >= 0 ? r[m.email] : '').trim(), auto: String(m.auto >= 0 ? r[m.auto] : '').trim() };
  } finally { lock.releaseLock(); }
  var out = { ok: true, stato: ok ? '' : 'RIFIUTATO' };
  if (ok && p.card) {
    try {
      var dir = cartellaEvento_(CUR_EV), it = dir.getFoldersByName('Card selezionati'), sub = it.hasNext() ? it.next() : dir.createFolder('Card selezionati');
      var nome = nomeCartella_(dati.nome + ' - ' + dati.auto) + '.jpg', vecchi = sub.getFilesByName(nome);
      while (vecchi.hasNext()) vecchi.next().setTrashed(true);
      var f = sub.createFile(Utilities.newBlob(Utilities.base64Decode(String(p.card).replace(/^data:image\/\w+;base64,/, '')), 'image/jpeg', nome));
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      out.card = 'https://drive.google.com/open?id=' + f.getId(); out.cartella = sub.getUrl();
    } catch (x) { out.cardErr = String(x.message || x); }
  }
  if (ok && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(dati.email)) {
    try {
      var dep = PropertiesService.getScriptProperties().getProperty('ID_APP_WEB') || String(p.s || '');
      var link = 'https://revveduprebels.pages.dev/iscrizione#s=' + encodeURIComponent(dep) + '&e=' + encodeURIComponent(CUR_EV.id) + '&r=' + encodeURIComponent(CUR_EV.chiave || '');
      var quando = [CUR_EV.data ? Utilities.formatDate(new Date(CUR_EV.data + 'T12:00:00'), Session.getScriptTimeZone(), 'dd/MM/yyyy') : '', CUR_EV.ora || '', CUR_EV.luogo || ''].filter(String).join(' · ');
      inviaMail_({ to: dati.email, subject: '🏁 Sei stato selezionato: ' + CUR_EV.nome,
        htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;color:#222">Ciao ' + dati.nome.replace(/</g, '') + ',<br><br>' +
          'lo staff ha confermato la tua iscrizione a <b>' + String(CUR_EV.nome).replace(/</g, '') + '</b>' + (quando ? ' (' + quando.replace(/</g, '') + ')' : '') + ' con la tua <b>' + dati.auto.replace(/</g, '') + '</b>.<br><br>' +
          'Apri la pagina dell\'evento dallo stesso telefono con cui ti sei iscritto: trovi il <b>pass con il QR</b> da mostrare all\'ingresso e la card <b>SELEZIONATO</b> da condividere nelle storie.<br><br>' +
          '<a href="' + link + '" style="display:inline-block;background:#e3262f;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Apri il mio pass</a><br><br>Ci vediamo al raduno! 🔥<br>Revved Up Rebels</div>' });
      out.email = true;
    } catch (x) { out.emailErr = String(x.message || x); }
  }
  return out;
}

/* ---------- chi ha fatto cosa ---------- */
// colonna "Staff": es. "Check-in: Tommy 17:32 · dB: Luca 19:05"
function segnaStaff_(sh, riga, m, cosa, on) {
  if (m.staff < 0) return;
  var chi = CHI || (RUOLO === 'admin' ? 'amministratore' : 'staff ' + RUOLO);
  var cell = sh.getRange(riga, m.staff + 1), parti = String(cell.getValue() || '').split(' · ').filter(function (x) { return x && x.indexOf(cosa + ':') !== 0; });
  if (on) parti.push(cosa + ': ' + chi + ' ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'HH:mm'));
  cell.setValue(parti.join(' · '));
}

/* ---------- accessi personali ---------- */
// salvati nelle proprietà dello script: [{ id, t (chiave segreta), n (nome), r (ruolo), tipo, c (creato), u (ultimo uso) }]
function accessi_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('ACCESSI') || '[]'); } catch (x) { return []; } }
function salvaAccessi_(l) { PropertiesService.getScriptProperties().setProperty('ACCESSI', JSON.stringify(l.slice(-60))); }
function accessoDa_(k) {
  if (!/^\w{24,64}$/.test(String(k))) return null;
  var l = accessi_();
  for (var i = 0; i < l.length; i++) {
    if (l[i].t === k) {
      // ultimo uso aggiornato al massimo ogni 10 minuti (la lista dello staff si aggiorna ogni 5 secondi)
      var c = CacheService.getScriptCache(), ck = 'USO_' + l[i].id;
      if (!c.get(ck)) { c.put(ck, '1', 600); l[i].u = Date.now(); salvaAccessi_(l); }
      return l[i];
    }
  }
  return null;
}
function chiaveAccesso_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function elencoAccessi_() {
  return { ok: true, admin: adminEmails_(), mittente: mittente_(), accessi: accessi_().map(function (a) { return { id: a.id, n: a.n, r: a.r, tipo: a.tipo, c: a.c, u: a.u || 0 }; }).reverse() };
}
// nuova persona dello staff con il suo link personale
function nuovoAccesso_(p) {
  var n = String(p.n || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 40), r = String(p.r || '');
  if (!n) return { ok: false, errore: 'Scrivi il nome' };
  if (['admin', 'ingresso', 'gara'].indexOf(r) < 0) return { ok: false, errore: 'ruolo' };
  var l = accessi_(), a = { id: Utilities.getUuid().slice(0, 8), t: chiaveAccesso_().slice(0, 24), n: n, r: r, tipo: 'persona', c: Date.now(), u: 0 };
  l.push(a); salvaAccessi_(l);
  var id = PropertiesService.getScriptProperties().getProperty('ID_APP_WEB') || '';
  return { ok: true, id: a.id, chiave: a.t, link: APP_URL + '#' + (p.s && p.s !== id ? 's=' + p.s + '&' : '') + 'k=' + a.t + (r === 'gara' ? '&m=gara' : '') };
}
function togliAccesso_(p) {
  var l = accessi_(), prima = l.length;
  l = l.filter(function (a) { return a.id !== String(p.id); });
  salvaAccessi_(l);
  return { ok: prima !== l.length };
}

/* ---------- amministratori: codice via email ---------- */
// email abilitate: SOLO quelle salvate dall'app (☰ → Accessi). Il proprietario dello script vale solo
// finché l'elenco è vuoto, per non restare chiusi fuori al primo avvio.
function adminEmails_() {
  var l = String(PropertiesService.getScriptProperties().getProperty('ADMIN_EMAILS') || '').split(/[,\s;]+/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
  if (l.length) return l;
  var io = ''; try { io = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); } catch (x) {}
  return io ? [io] : [];
}
/* ---------- mail in uscita ----------
   Se è impostato un mittente (es. noreply.revveduprebels@gmail.com aggiunto in Gmail come "Invia messaggi come"),
   le mail partono da quell'indirizzo e la Gmail personale non compare. Altrimenti partono dall'account dello script. */
function mittente_() { return String(PropertiesService.getScriptProperties().getProperty('MAIL_DA') || '').trim(); }
function inviaMail_(o) {   // o: { to, subject, htmlBody, body }
  var da = mittente_(), testo = o.body || String(o.htmlBody || '').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '');
  if (da) {
    try { GmailApp.sendEmail(o.to, o.subject, testo, { from: da, name: 'Revved Up Rebels', replyTo: da, htmlBody: o.htmlBody }); return da; } catch (x) {}
  }
  MailApp.sendEmail({ to: o.to, subject: o.subject, name: 'Revved Up Rebels', htmlBody: o.htmlBody, body: testo });
  return 'script';
}
// imposta il mittente: deve essere tra gli alias "Invia messaggi come" della Gmail dello script
function mittente2_(p) {
  var em = String(p.mail || '').trim().toLowerCase(), pr = PropertiesService.getScriptProperties();
  if (!em) { pr.deleteProperty('MAIL_DA'); return { ok: true, mittente: '' }; }
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(em)) return { ok: false, errore: 'Email non valida' };
  var al = []; try { al = GmailApp.getAliases().map(function (x) { return String(x).toLowerCase(); }); } catch (x) { return { ok: false, errore: 'Prima esegui autorizza nello script (permesso Gmail)' }; }
  if (al.indexOf(em) < 0) return { ok: false, errore: 'Questo indirizzo non è ancora tra gli "Invia messaggi come" della Gmail dello script' };
  pr.setProperty('MAIL_DA', em);
  if (String(p.prova) === '1') { var me = Session.getEffectiveUser().getEmail(); inviaMail_({ to: me, subject: 'Prova mittente Revved Up Rebels', htmlBody: 'Questa mail è partita da <b>' + em + '</b>. Funziona! 🔥' }); }
  return { ok: true, mittente: em };
}
function emailAdmin_(p) {
  var l = String(p.lista || '').split(/[,\s;]+/).map(function (x) { return x.trim().toLowerCase(); })
    .filter(function (x) { return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(x); }).slice(0, 10);
  if (!l.length) return { ok: false, errore: 'Serve almeno un\'email valida' };
  PropertiesService.getScriptProperties().setProperty('ADMIN_EMAILS', l.join(','));
  return { ok: true, admin: adminEmails_() };
}
function mandaCodice_(p) {
  var email = String(p.email || '').trim().toLowerCase(), c = CacheService.getScriptCache();
  // risposta sempre uguale: non si scopre quali email sono abilitate
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(email) || adminEmails_().indexOf(email) < 0) return { ok: true };
  if (c.get('COD_ATTESA_' + email)) return { ok: true };
  var cod = String(Math.floor(100000 + Math.random() * 900000));
  c.put('COD_' + email, JSON.stringify({ cod: cod, tent: 0 }), 600);
  c.put('COD_ATTESA_' + email, '1', 60);
  var link = APP_URL + '#login=' + encodeURIComponent(email) + '&cod=' + cod;
  inviaMail_({ to: email, subject: 'Codice di accesso Revved Up Rebels: ' + cod,
    body: 'Il tuo codice per entrare come amministratore è: ' + cod + '\n\nOppure entra con un tocco: ' + link + '\n\nVale 10 minuti. Se non l\'hai chiesto tu, ignora questa email: senza il codice nessuno può entrare.\n\nRevved Up Rebels',
    htmlBody: '<div style="font-family:Arial,sans-serif;max-width:460px;margin:0 auto;background:#111;color:#f3efe9;border-radius:16px;padding:24px;text-align:center">' +
      '<img src="' + APP_URL + 'logo-rur.png" alt="Revved Up Rebels" width="120" style="display:block;margin:0 auto 12px">' +
      '<div style="font-size:15px;color:#bbb">Accesso amministratore</div>' +
      '<div style="font-size:40px;font-weight:bold;letter-spacing:8px;margin:14px 0;color:#fff">' + cod + '</div>' +
      '<a href="' + link + '" style="display:inline-block;background:#e3262f;color:#fff;padding:14px 26px;border-radius:12px;text-decoration:none;font-weight:bold;font-size:17px">Entra con un tocco</a>' +
      '<div style="font-size:13px;color:#999;margin-top:18px">Il codice e il pulsante valgono 10 minuti e una sola volta.<br>Se non l\'hai chiesto tu, ignora questa email: senza il codice nessuno può entrare.</div></div>' });
  return { ok: true };
}
function entraCodice_(p) {
  var email = String(p.email || '').trim().toLowerCase(), cod = String(p.codice || '').replace(/\D/g, ''), c = CacheService.getScriptCache();
  var raw = c.get('COD_' + email);
  if (!raw) return { ok: false, errore: 'Codice scaduto: chiedine uno nuovo' };
  var x = JSON.parse(raw);
  if (x.cod !== cod) {
    x.tent++;
    if (x.tent >= 5) { c.remove('COD_' + email); return { ok: false, errore: 'Troppi tentativi: chiedi un codice nuovo' }; }
    c.put('COD_' + email, JSON.stringify(x), 600);
    return { ok: false, errore: 'Codice sbagliato' };
  }
  c.remove('COD_' + email);
  // questo telefono resta autorizzato: riceve una chiave personale che si può togliere da "Accessi"
  var disp = String(p.disp || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 30) || 'telefono';
  var l = accessi_(), a = { id: Utilities.getUuid().slice(0, 8), t: chiaveAccesso_(), n: email.split('@')[0] + ' · ' + disp, r: 'admin', tipo: 'telefono', c: Date.now(), u: Date.now() };
  l.push(a); salvaAccessi_(l);
  return { ok: true, chiave: a.t };
}


/* ---------- card "Io ci sarò": la foto della propria auto, solo dal telefono che ha fatto l'iscrizione ---------- */
function fotoMia_(p) {
  var dev = String(p.dev || '').replace(/[^\w-]/g, '').slice(0, 40), id = String(p.id || '');
  if (!dev || !id) return { ok: false, errore: 'dati' };
  var d = righe_(), m = d.m;
  if (m.dev < 0 || m.fotoAuto < 0) return { ok: false, errore: 'nessuna foto' };
  var r = d.v.filter(function (x) { return String(x[m.id]) === id && String(x[m.dev]) === dev; })[0];
  if (!r) return { ok: false, errore: 'permesso' };
  var fid = fotoId_(r[m.fotoAuto]);
  if (!fid) return { ok: false, errore: 'nessuna foto' };
  var b = DriveApp.getFileById(fid).getBlob();
  if (b.getBytes().length > 4000000) return { ok: false, errore: 'foto troppo grande' };
  return { ok: true, tipo: b.getContentType() || 'image/jpeg', b64: Utilities.base64Encode(b.getBytes()) };
}

/* ---------- aggiornamento dello script da GitHub con un tocco (solo amministratore) ----------
   Serve una volta: interruttore "API Google Apps Script" attivo su script.google.com/home/usersettings
   e il file appsscript.json del progetto con i permessi indicati nel repository. */
var REPO_RAW = 'https://raw.githubusercontent.com/capofusnez/parcheggio-raduno/main/apps-script/';
function aggiornaServer_(p) {
  var pr = PropertiesService.getScriptProperties(), dep = pr.getProperty('ID_APP_WEB') || String((p || {}).s || '').replace(/[^\w-]/g, '');
  if (!dep) return { ok: false, errore: 'ID del deployment mancante: esegui creaLink una volta' };
  var tok = ScriptApp.getOAuthToken(), sid = ScriptApp.getScriptId(), api = 'https://script.googleapis.com/v1/projects/' + sid;
  var h = { Authorization: 'Bearer ' + tok };
  var get = function (u) { var r = UrlFetchApp.fetch(u, { muteHttpExceptions: true, headers: { 'Cache-Control': 'no-cache' } }); if (r.getResponseCode() !== 200) throw new Error('GitHub ' + r.getResponseCode()); return r.getContentText(); };
  var codice = get(REPO_RAW + 'Code.gs?t=' + Date.now()), manifest = get(REPO_RAW + 'appsscript.json?t=' + Date.now());
  if (codice.indexOf('function gestisci_') < 0) return { ok: false, errore: 'Il file scaricato non sembra lo script giusto' };
  JSON.parse(manifest);
  var chiama = function (metodo, u, corpo) {
    var r = UrlFetchApp.fetch(u, { method: metodo, contentType: 'application/json', headers: h, muteHttpExceptions: true, payload: corpo ? JSON.stringify(corpo) : undefined });
    var c = r.getResponseCode(), t = r.getContentText();
    if (c >= 300) {
      if (c === 403 && /has not been used|disabled|SERVICE_DISABLED|User has not enabled/i.test(t)) { var pj = (t.match(/project[s]?[ \/=](\d{6,})/) || [])[1]; throw new Error(pj ? 'API non attiva nel progetto Google ' + pj + ' (' + Session.getEffectiveUser().getEmail() + '). Dettaglio: ' + t.slice(0, 220) : 'Attiva l\'API Google Apps Script su script.google.com/home/usersettings con l\'account ' + Session.getEffectiveUser().getEmail() + ', poi aspetta 5 minuti'); }
      throw new Error('Apps Script ' + c + ': ' + t.slice(0, 160));
    }
    return t ? JSON.parse(t) : {};
  };
  var att = chiama('get', api + '/content'), files = (att.files || []).filter(function (f) { return f.name !== 'Code' && f.name !== 'appsscript'; });
  files.push({ name: 'Code', type: 'SERVER_JS', source: codice });
  files.push({ name: 'appsscript', type: 'JSON', source: manifest });
  chiama('put', api + '/content', { files: files });
  var ver = chiama('post', api + '/versions', { description: 'Aggiornamento dall\'app ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') });
  chiama('put', api + '/deployments/' + dep, { deploymentConfig: { scriptId: sid, versionNumber: ver.versionNumber, manifestFileName: 'appsscript', description: 'Versione ' + ver.versionNumber } });
  return { ok: true, versione: ver.versionNumber };
}

/* ---------- feedback, foto dai partecipanti, tessera Rebel, record dB, backup ---------- */
function devPulito_(p) { return String(p.dev || '').replace(/[^\w-]/g, '').slice(0, 40); }
// pass validi di questo telefono per l'evento in corso (confermati, non annullati né in attesa)
function passValidi_(dev) {
  if (!dev) return [];
  return passTelefono_(dev).filter(function (x) { return !x.annullato && !x.rifiutato && !x.daConfermare && !x.attesa; });
}
function foglioFeedback_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Feedback');
  if (!sh) { sh = ss.insertSheet('Feedback'); sh.getRange(1, 1, 1, 7).setValues([['Evento', 'Nome evento', 'Quando', 'Telefono', 'Chi', 'Voto', 'Commento']]).setFontWeight('bold'); }
  return sh;
}
function feedback_(p) {
  if (!funz_(CUR_EV).feedback) return { ok: false, errore: 'non attivo' };
  if (!giornoArrivato_(CUR_EV)) return { ok: false, errore: 'presto' };
  var dev = devPulito_(p), miei = passValidi_(dev);
  if (!miei.length) return { ok: false, errore: 'non iscritto' };
  var voto = Math.round(+p.voto || 0); if (voto < 1 || voto > 5) return { ok: false, errore: 'voto' };
  var testo = String(p.testo || '').replace(/\s+/g, ' ').trim().slice(0, 1000);
  var chi = miei[0].nome + (miei[0].auto ? ' · ' + miei[0].auto : '');
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = foglioFeedback_(), last = sh.getLastRow(), riga = -1;
    if (last >= 2) { var v = sh.getRange(2, 1, last - 1, 4).getValues(); for (var i = 0; i < v.length; i++) if (String(v[i][0]) === CUR_EV.id && String(v[i][3]) === dev) { riga = i + 2; break; } }
    var dati = [[CUR_EV.id, CUR_EV.nome, new Date(), dev, chi, voto, testo]];
    if (riga > 0) sh.getRange(riga, 1, 1, 7).setValues(dati); else sh.appendRow(dati[0]);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function feedbackLista_() {
  var sh = foglioFeedback_(), last = sh.getLastRow(), l = [], conti = [0, 0, 0, 0, 0], tot = 0;
  if (last >= 2) sh.getRange(2, 1, last - 1, 7).getValues().forEach(function (r) {
    if (String(r[0]) !== CUR_EV.id) return;
    var v = +r[5] || 0; if (v < 1 || v > 5) return;
    conti[v - 1]++; tot += v;
    l.push({ chi: String(r[4] || ''), voto: v, testo: String(r[6] || ''), quando: r[2] instanceof Date ? r[2].getTime() : 0 });
  });
  l.sort(function (a, b) { return b.quando - a.quando; });
  return { ok: true, n: l.length, media: l.length ? Math.round(tot / l.length * 10) / 10 : 0, conti: conti, risposte: l };
}
// cartella dell'evento: "Da approvare" (foto dei partecipanti) accanto a "Galleria" (quelle pubbliche)
function sottoCartella_(nome) { var dir = cartellaEvento_(CUR_EV), it = dir.getFoldersByName(nome); return it.hasNext() ? it.next() : dir.createFolder(nome); }
var MAX_FOTO_UTENTE = 15;
function caricaFotoUtente_(p) {
  if (!funz_(CUR_EV).fotoUtenti) return { ok: false, errore: 'non attivo' };
  if (!giornoArrivato_(CUR_EV)) return { ok: false, errore: 'presto' };
  var dev = devPulito_(p), miei = passValidi_(dev);
  if (!miei.length) return { ok: false, errore: 'non iscritto' };
  var b64 = String(p.img || '').replace(/^data:image\/\w+;base64,/, '');
  if (!b64 || b64.length > 5000000) return { ok: false, errore: 'foto troppo grande' };
  var pr = PropertiesService.getScriptProperties(), kc = 'FOTOU_' + CUR_EV.id + '_' + dev, n = +pr.getProperty(kc) || 0;
  if (n >= MAX_FOTO_UTENTE) return { ok: false, errore: 'limite', max: MAX_FOTO_UTENTE };
  var io = miei[0], nome = (io.targa || 'auto') + ' - ' + (io.nome || 'partecipante').slice(0, 40) + ' - ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'HHmmss') + '.jpg';
  var f = sottoCartella_('Da approvare').createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', nome));
  f.setDescription(JSON.stringify({ dev: dev, chi: io.nome, auto: io.auto, targa: io.targa }));
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (x) {}
  pr.setProperty(kc, String(n + 1));
  return { ok: true, caricate: n + 1, max: MAX_FOTO_UTENTE };
}
function fotoDaApprovare_() {
  var it = sottoCartella_('Da approvare').getFiles(), l = [];
  while (it.hasNext() && l.length < 300) {
    var f = it.next(); if (!/^image\//.test(f.getMimeType())) continue;
    var d = {}; try { d = JSON.parse(f.getDescription() || '{}'); } catch (x) {}
    l.push({ id: f.getId(), chi: d.chi || '', auto: d.auto || '', targa: d.targa || '', quando: f.getDateCreated().getTime() });
  }
  l.sort(function (a, b) { return a.quando - b.quando; });
  return { ok: true, foto: l };
}
function approvaFoto_(p) {
  var ids = String(p.ids || '').split(',').filter(function (x) { return /^[\w-]{10,}$/.test(x); }), ok = String(p.ok) === '1', fatti = 0;
  var gal = ok ? sottoCartella_('Galleria') : null;
  ids.forEach(function (id) { try { var f = DriveApp.getFileById(id); if (ok) f.moveTo(gal); else f.setTrashed(true); fatti++; } catch (x) {} });
  // la galleria pubblica è tenuta in memoria: la svuoto perché si veda subito la foto nuova
  if (ok) { try { CacheService.getScriptCache().remove('GAL_' + CUR_EV.id + '_' + Utilities.base64EncodeWebSafe(String(CUR_EV.fotografi || '')).slice(0, 60)); } catch (x) {} }
  return { ok: true, fatti: fatti };
}
// tessera e record: un indice di tutti gli eventi per targa (tenuto in memoria 20 minuti)
function targaPulita_(t) { return String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function indiceTarghe_() {
  var c = CacheService.getScriptCache(), g = c.get('IDX_TARGHE');
  if (g) { try { return JSON.parse(g); } catch (x) {} }
  var tutti = eventi_(), ss = SpreadsheetApp.getActive(), idx = {}, salvaEv = CUR_EV;
  Object.keys(tutti).forEach(function (k) {
    var e = tutti[k], sh = ss.getSheetByName(e.foglio); if (!sh || sh.getLastRow() < 2) return;
    var head = intestazioni_(sh), m = mappa_(head); if (m.targa < 0) return;
    sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues().forEach(function (r) {
      var t = targaPulita_(r[m.targa]); if (t.length < 4) return;
      var x = idx[t] || (idx[t] = { r: [], d: [] });
      if (flag_(r, m, 'entrato') && !x.r.some(function (q) { return q[0] === e.id; })) x.r.push([e.id, e.nome, e.data || '']);
      var db = parseFloat(String(m.db >= 0 ? r[m.db] : '').replace(',', '.'));
      if (!isNaN(db) && db > 0) x.d.push([e.nome, e.data || '', db]);
    });
  });
  CUR_EV = salvaEv;
  try { c.put('IDX_TARGHE', JSON.stringify(idx), 1200); } catch (x) {}
  return idx;
}
var BADGE = [[1, '🥉', 'Primo raduno'], [3, '🥈', '3 raduni'], [5, '🥇', 'Veterano'], [10, '👑', 'Leggenda']];
function tessera_(p) {
  var fa = funzApp_(); if (!fa.tessera && !fa.record) return { ok: true, attiva: false };
  var dev = devPulito_(p), targhe = {};
  passTelefono_(dev).forEach(function (x) { var t = targaPulita_(x.targa); if (t.length >= 4) targhe[t] = 1; });
  String(p.targhe || '').split(',').forEach(function (t) { t = targaPulita_(t); if (t.length >= 4) targhe[t] = 1; });
  var idx = indiceTarghe_(), raduni = {}, storia = [];
  Object.keys(targhe).forEach(function (t) { var x = idx[t]; if (!x) return; x.r.forEach(function (q) { raduni[q[0]] = { nome: q[1], data: q[2] }; }); x.d.forEach(function (d) { storia.push({ evento: d[0], data: d[1], db: d[2], targa: t }); }); });
  var lr = Object.keys(raduni).map(function (k) { return raduni[k]; }).sort(function (a, b) { return String(b.data).localeCompare(String(a.data)); });
  var out = { ok: true, attiva: true };
  if (fa.tessera) {
    var n = lr.length;
    out.tessera = { raduni: n, eventi: lr.slice(0, 12), badge: BADGE.map(function (b) { return { min: b[0], icona: b[1], nome: b[2], preso: n >= b[0] }; }) };
  }
  if (fa.record) {
    storia.sort(function (a, b) { return String(a.data).localeCompare(String(b.data)); });
    var best = storia.reduce(function (m, s) { return !m || s.db > m.db ? s : m; }, null);
    out.record = { migliore: best, storia: storia.slice(-10) };
  }
  return out;
}
// backup: una copia del foglio a settimana nel Drive di chi fa girare lo script (tiene le ultime 8)
function backup_(subito) {
  var pr = PropertiesService.getScriptProperties();
  if (!subito) { if (!funzApp_().backup) return { ok: true }; if (Date.now() - (+pr.getProperty('ULTIMO_BACKUP') || 0) < 7 * 864e5) return { ok: true }; }
  var lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return { ok: false, errore: 'occupato' };
  try {
    var it = DriveApp.getRootFolder().getFoldersByName('Backup Revved Up Rebels'), dir = it.hasNext() ? it.next() : DriveApp.createFolder('Backup Revved Up Rebels');
    var ss = SpreadsheetApp.getActive(), nome = 'Backup iscritti ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH.mm');
    DriveApp.getFileById(ss.getId()).makeCopy(nome, dir);
    var vecchi = [], f = dir.getFiles(); while (f.hasNext()) { var x = f.next(); if (/^Backup iscritti /.test(x.getName())) vecchi.push(x); }
    vecchi.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); }).slice(8).forEach(function (x) { try { x.setTrashed(true); } catch (y) {} });
    var q = Date.now(); pr.setProperty('ULTIMO_BACKUP', String(q));
    return { ok: true, quando: q };
  } catch (x) { return { ok: false, errore: String(x.message || x) }; }
  finally { lock.releaseLock(); }
}
