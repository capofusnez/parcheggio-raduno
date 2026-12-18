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
var APP_COLS = ['ID app', 'Entrato', 'Ora ingresso', 'Pagato', 'Scarichi', 'Foto', 'N° gara', 'dB gara', 'Note app', 'Telefono app', 'Stato', 'Alimentazione', 'Staff', 'Zona', 'Pass inviato', 'Lingua app'];
var KEYS = { 'ID app': 'id', 'Entrato': 'entrato', 'Ora ingresso': 'ora', 'Pagato': 'pagato', 'Scarichi': 'scarichi', 'Foto': 'foto', 'N° gara': 'num', 'dB gara': 'db', 'Note app': 'note', 'Telefono app': 'dev', 'Stato': 'stato', 'Alimentazione': 'alim', 'Staff': 'staff', 'Zona': 'zona', 'Pass inviato': 'passInv', 'Lingua app': 'lingua' };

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
    // notifiche push e accesso con Google: valgono per tutta l'app, non per un evento
    if (p.a === 'token') return salvaToken_(p);
    if (p.a === 'google') return accessoGoogle_(p);
    if (p.a === 'entraCodice') return entraCodice_(p);
    if (p.a === 'kmAdd') return kmAdd_(p);
    if (p.a === 'kmTop') return kmTop_(p);
    // pagina pubblica "home": elenco degli eventi non archiviati con il loro link di iscrizione
    if (p.a === 'pubblici') {
      var tt = eventi_();
      // anche gli archiviati restano visibili al pubblico (tra gli eventi passati), ma chiusi
      return { ok: true, eventi: Object.keys(tt).map(function (k) { return tt[k]; })
        .map(function (e) { var o = pubblico_(e); o.r = e.chiave; if (e.archiviato) { o.archiviato = true; o.chiuse = true; }
          // posti limitati: quanti sono già occupati (solo per gli eventi ancora aperti)
          if (+e.maxIscritti > 0 && !e.archiviato && !e.chiuse) { try { CUR_EV = e; o.occupati = contaPosti_().confermati; } catch (x) {} }
          return o; }), avviso: avvisoPubblico_(tt, p.lang) };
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
    if (p.a === 'ruoloDev') return ruoloDev_(p, ruolo);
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
    if (p.a === 'passUno') return ruolo === 'gara' ? { ok: false, errore: 'permesso' } : passUno_(p);
    if (p.a === 'cfg') return admin ? (p.id = CUR_EV.id, salvaEvento_(p)) : { ok: false, errore: 'permesso' };
    if (p.a === 'confermaIscritto') return admin ? confermaIscritto_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'fotoIscritto') return admin ? fotoIscritto_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'feedbackLista') return admin ? feedbackLista_() : { ok: false, errore: 'permesso' };
    if (p.a === 'mandaPass') return admin ? mandaPass_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'avvisaTutti') return admin ? avvisaTutti_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'avviso') return admin ? avviso_(p) : { ok: false, errore: 'permesso' };
    if (p.a === 'messaggioLive') return admin ? messaggioLive_(p) : { ok: false, errore: 'permesso' };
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
  var o = { id: e.id, nome: e.nome, data: e.data || '', ora: e.ora || '', luogo: e.luogo || '', prezzo: +e.prezzo || 0, prezzoScarichi: +e.prezzoScarichi || 0, pag: pagTipo_(e), cassa: e.cassa || '', chiuse: !!e.chiuse, locandina: e.locandina || '',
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
var FUNZ_EV = ['mappa', 'zonaAuto', 'live', 'partner', 'classifica', 'contest', 'foto', 'fotoUtenti', 'feedback'];
function funz_(e) {
  var f = e.funz || {}, o = {};
  var def = { mappa: !!(e.mappa || e.zone), zonaAuto: true, live: false, partner: (Array.isArray(e.sponsor) ? e.sponsor : []).length > 0, classifica: modoClass_(e) !== 'off',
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
// come si paga all'ingresso (solo se l'evento non è gratuito): testo da mostrare, '' se non specificato
function cassaTxt_(e) {
  if (!e || pagTipo_(e) === 'gratis' || !(+e.prezzo || +e.prezzoScarichi)) return '';
  return e.cassa === 'contanti' ? '💶 Solo contanti: porta i soldi giusti, non c\'è il POS' : e.cassa === 'misto' ? '💶 Si paga in contanti o con carta' : '';
}
function pagTipo_(e) { return e.pag || ((+e.prezzo || +e.prezzoScarichi) ? 'donazione' : 'gratis'); }

/* ---------- lingue partecipanti (it base; en/de/es) — lo staff resta in italiano ---------- */
var LINGUE_OK = { it: 1, en: 1, de: 1, es: 1 };
function langPulito_(v) { v = String(v || '').slice(0, 2).toLowerCase(); return LINGUE_OK[v] ? v : 'it'; }
var MSG_ = {
  it: { pass_sub: '🎟 Il tuo pass per {ev}', pass_tag: 'PASS D\'INGRESSO', pass_gara: 'Gara scarichi', pass_foto: 'Foto',
    pass_mostra: 'Mostra questo QR allo staff all\'ingresso.', pass_screen: 'Fai uno <b>screenshot</b> di questa mail: così lo hai anche senza campo.',
    pass_ci: 'Ci vediamo al raduno! 🔥', pass_body: 'Ciao {nome}, ecco il tuo pass per {ev} ({quando}). Apri la mail per vedere il QR da mostrare all\'ingresso.',
    mail_auto: 'Questa mail è automatica: non rispondere.',
    sel_sub: '🏁 Sei stato selezionato: {ev}', sel_ciao: 'Ciao {nome},',
    sel_p1: 'lo staff ha confermato la tua iscrizione a <b>{ev}</b>{quando} con la tua <b>{auto}</b>.',
    sel_p2: 'Apri la pagina dell\'evento dallo stesso telefono con cui ti sei iscritto: trovi il <b>pass con il QR</b> da mostrare all\'ingresso e la card <b>SELEZIONATO</b> da condividere nelle storie.',
    sel_btn: 'Apri il mio pass',
    push_sel_t: '🏁 Sei stato selezionato!', push_sel_b: 'Il tuo pass per {ev} è pronto: tocca per aprirlo.',
    push_new_t: '🏁 Nuovo raduno: {ev}', push_new_b: 'Iscriviti dall\'app!',
    cassa_contanti: '💶 Solo contanti: porta i soldi giusti, non c\'è il POS', cassa_misto: '💶 Si paga in contanti o con carta' },
  en: { pass_sub: '🎟 Your pass for {ev}', pass_tag: 'ENTRY PASS', pass_gara: 'Exhaust contest', pass_foto: 'Photos',
    pass_mostra: 'Show this QR to the staff at the entrance.', pass_screen: 'Take a <b>screenshot</b> of this email: that way you have it even with no signal.',
    pass_ci: 'See you at the meet! 🔥', pass_body: 'Hi {nome}, here is your pass for {ev} ({quando}). Open the email to see the QR to show at the entrance.',
    mail_auto: 'This is an automated email: please do not reply.',
    sel_sub: '🏁 You have been selected: {ev}', sel_ciao: 'Hi {nome},',
    sel_p1: 'the staff has confirmed your registration for <b>{ev}</b>{quando} with your <b>{auto}</b>.',
    sel_p2: 'Open the event page from the same phone you registered with: you will find the <b>QR pass</b> to show at the entrance and the <b>SELECTED</b> card to share in your stories.',
    sel_btn: 'Open my pass',
    push_sel_t: '🏁 You have been selected!', push_sel_b: 'Your pass for {ev} is ready: tap to open it.',
    push_new_t: '🏁 New meet: {ev}', push_new_b: 'Register from the app!',
    cassa_contanti: '💶 Cash only: bring the exact amount, there is no card machine', cassa_misto: '💶 Pay by cash or card' },
  de: { pass_sub: '🎟 Dein Pass für {ev}', pass_tag: 'EINTRITTSPASS', pass_gara: 'Auspuff-Wettbewerb', pass_foto: 'Fotos',
    pass_mostra: 'Zeig diesen QR dem Personal am Eingang.', pass_screen: 'Mach einen <b>Screenshot</b> dieser E-Mail: so hast du ihn auch ohne Empfang.',
    pass_ci: 'Wir sehen uns beim Treffen! 🔥', pass_body: 'Hallo {nome}, hier ist dein Pass für {ev} ({quando}). Öffne die E-Mail, um den QR für den Eingang zu sehen.',
    mail_auto: 'Diese E-Mail ist automatisch: bitte nicht antworten.',
    sel_sub: '🏁 Du bist dabei: {ev}', sel_ciao: 'Hallo {nome},',
    sel_p1: 'das Personal hat deine Anmeldung für <b>{ev}</b>{quando} mit deinem <b>{auto}</b> bestätigt.',
    sel_p2: 'Öffne die Event-Seite mit demselben Telefon, mit dem du dich angemeldet hast: dort findest du den <b>QR-Pass</b> für den Eingang und die <b>SELECTED</b>-Karte für deine Storys.',
    sel_btn: 'Meinen Pass öffnen',
    push_sel_t: '🏁 Du bist dabei!', push_sel_b: 'Dein Pass für {ev} ist bereit: zum Öffnen tippen.',
    push_new_t: '🏁 Neues Treffen: {ev}', push_new_b: 'Melde dich in der App an!',
    cassa_contanti: '💶 Nur Bar: bring das passende Geld mit, es gibt kein Kartenlesegerät', cassa_misto: '💶 Zahlung bar oder mit Karte' },
  es: { pass_sub: '🎟 Tu pase para {ev}', pass_tag: 'PASE DE ENTRADA', pass_gara: 'Concurso de escapes', pass_foto: 'Fotos',
    pass_mostra: 'Muestra este QR al personal en la entrada.', pass_screen: 'Haz una <b>captura</b> de este correo: así lo tienes aunque no haya cobertura.',
    pass_ci: '¡Nos vemos en la quedada! 🔥', pass_body: 'Hola {nome}, aquí tienes tu pase para {ev} ({quando}). Abre el correo para ver el QR que debes mostrar en la entrada.',
    mail_auto: 'Este correo es automático: no respondas.',
    sel_sub: '🏁 Has sido seleccionado: {ev}', sel_ciao: 'Hola {nome},',
    sel_p1: 'el personal ha confirmado tu inscripción a <b>{ev}</b>{quando} con tu <b>{auto}</b>.',
    sel_p2: 'Abre la página del evento desde el mismo teléfono con el que te inscribiste: encontrarás el <b>pase con QR</b> para mostrar en la entrada y la tarjeta <b>SELECCIONADO</b> para compartir en tus historias.',
    sel_btn: 'Abrir mi pase',
    push_sel_t: '🏁 ¡Has sido seleccionado!', push_sel_b: 'Tu pase para {ev} está listo: toca para abrirlo.',
    push_new_t: '🏁 Nueva quedada: {ev}', push_new_b: '¡Inscríbete desde la app!',
    cassa_contanti: '💶 Solo efectivo: trae el dinero justo, no hay datáfono', cassa_misto: '💶 Se paga en efectivo o con tarjeta' }
};
function tr_(lang, k, vars) {
  lang = langPulito_(lang);
  var s = (MSG_[lang] && MSG_[lang][k]); if (s == null) s = MSG_.it[k]; if (s == null) s = k;
  if (vars) s = s.replace(/\{(\w+)\}/g, function (_, n) { return vars[n] != null ? vars[n] : ''; });
  return s;
}
// cassa nel pass, nella lingua del partecipante
function cassaTxtL_(e, lang) {
  if (!e || pagTipo_(e) === 'gratis' || !(+e.prezzo || +e.prezzoScarichi)) return '';
  return e.cassa === 'contanti' ? tr_(lang, 'cassa_contanti') : e.cassa === 'misto' ? tr_(lang, 'cassa_misto') : '';
}
// traduzione automatica del testo libero scritto dagli admin (avvisi, messaggi live), con cache 6h
function trAuto_(testo, lang) {
  lang = langPulito_(lang); testo = String(testo || '');
  if (!testo || lang === 'it') return testo;
  try {
    var dig = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, testo).map(function (b) { return (b < 0 ? b + 256 : b).toString(16); }).join('');
    var key = 'tr_' + lang + '_' + dig, c = CacheService.getScriptCache(), hit = c.get(key);
    if (hit != null) return hit;
    var out = LanguageApp.translate(testo, 'it', lang) || testo;
    try { c.put(key, out, 21600); } catch (y) {}
    return out;
  } catch (x) { return testo; }
}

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
    if (p.cassa !== undefined) e.cassa = /^(contanti|misto)$/.test(String(p.cassa)) ? String(p.cassa) : '';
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
          targa: String(g('targa')).toUpperCase(), tel: String(g('tel')), email: String(g('email')).trim(), passInv: String(g('passInv')),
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
    var campi = { nome: 1, cognome: 1, insta: 1, auto: 1, targa: 1, tel: 1, num: 1, db: 1, note: 1, zona: 1, email: 1 };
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
      if (col < 0 && f === 'email') return { ok: false, errore: 'Nel foglio non c\'è la colonna email' };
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
    var email = String(p.email || '').trim().slice(0, 100);
    if (email && m.email >= 0) r[m.email] = email; else if (email) extra.push(email);
    r[m.note] = [String(p.note || '')].concat(extra, ['iscritto al cancello']).filter(String).join(' · ');
    sh.appendRow(r);
    var riga = sh.getLastRow();
  } finally { lock.releaseLock(); }
  var out = { ok: true, id: id };
  // con l'email il pass parte subito (fuori dal lucchetto: gli altri telefoni non aspettano la mail)
  if (email) { try { out.passA = inviaPassRiga_(sh, m, riga); } catch (x) { out.passErr = String(x.message || x); } }
  return out;
}

// manda (o rimanda) il pass via email a un iscritto: p.id
function passUno_(p) {
  var sh = getSheet_(), head = preparaColonne_(), m = mappa_(head), riga = trovaRiga_(sh, m, p.id);
  if (riga < 0) return { ok: false, errore: 'Iscritto non trovato' };
  try { return { ok: true, passA: inviaPassRiga_(sh, m, riga) }; } catch (x) { return { ok: false, errore: String(x.message || x) }; }
}

// invia la mail del pass alla riga indicata e segna "Pass inviato"; torna l'indirizzo usato
function inviaPassRiga_(sh, m, riga) {
  var r = sh.getRange(riga, 1, 1, sh.getLastColumn()).getValues()[0];
  var st = m.stato >= 0 ? stato_(r[m.stato]) : '';
  if (st) throw new Error(st === 'ANNULLATO' ? 'Iscrizione annullata: niente pass' : st === 'ATTESA' ? 'È in lista d\'attesa: niente pass per ora' : 'Iscrizione non confermata: niente pass');
  var em = String(m.email >= 0 ? r[m.email] : '').trim();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(em)) throw new Error('Email mancante o scritta male');
  var ps = passDi_(r, m), lang = langPulito_(m.lingua >= 0 ? r[m.lingua] : '');
  var png = Utilities.newBlob(rurQrPng_('RUR|' + CUR_EV.id + '|' + ps.id, 420, true).map(function (b) { return b > 127 ? b - 256 : b; }), 'image/png', 'pass.png');
  inviaMail_({ to: em, subject: tr_(lang, 'pass_sub', { ev: CUR_EV.nome }), htmlBody: mailPassHtml_(ps, CUR_EV, lang), inlineImages: { qr: png },
    body: tr_(lang, 'pass_body', { nome: ps.nome, ev: CUR_EV.nome, quando: quandoEv_(CUR_EV) }) });
  if (m.passInv >= 0) sh.getRange(riga, m.passInv + 1).setValue(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'));
  return em;
}


// numero di telefono: solo cifre con + iniziale facoltativo, da 8 a 15 cifre; '' se non valido
function telPulito_(v) { var x = String(v || '').replace(/[\s.\-\/()]/g, ''); return /^\+?\d{8,15}$/.test(x) ? x : ''; }

// iscrizione fatta dal partecipante con la pagina pubblica
function iscrivi_(p) {
  var risultato, avvisa = null;
  var t = function (k, n) { return String(p[k] || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 120); };
  var nome = t('nome'), auto = t('auto'), targa = t('targa', 20).toUpperCase().replace(/\s+/g, '');
  if (!nome || !auto || !targa) return { ok: false, errore: 'Mancano nome, auto o targa' };
  if (String(p.regolamento) !== '1') return { ok: false, errore: 'Serve accettare il regolamento' };
  // telefono ed email obbligatori
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(t('email', 100))) return { ok: false, errore: 'contatti', msg: 'Serve un\'email valida' };
  p.tel = telPulito_(p.tel);
  if (!p.tel) return { ok: false, errore: 'contatti', msg: 'Serve un numero di telefono valido' };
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
    put('lingua', langPulito_(p.lang));
    put('targa', targa); put('auto', auto); put('tel', "'" + p.tel);   // l'apostrofo tiene il + e lo 0 iniziale (altrimenti il foglio lo legge come numero)
    if (fotoUrl) put('fotoAuto', fotoUrl);
    put('regolamento', 'Accetto regolamento e responsabilità (' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') + ')');
    r[m.scarichi] = String(p.scarichi) === '1' ? 'SI' : 'NO';
    r[m.foto] = String(p.fotoRagazze) === '1' ? 'SI' : 'NO';
    if (p.alim !== undefined && m.alim >= 0) r[m.alim] = alim_(p.alim);
    var extra = [];
    if (m.nome < 0) extra.push(nome);
    if (m.auto < 0) extra.push(auto);
    if (m.targa < 0) extra.push(targa);
    if (m.tel < 0) extra.push('tel ' + p.tel);
    if (m.email < 0) extra.push(t('email', 100));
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
    if (riga < 0) avvisa = { nome: nome, auto: auto, targa: targa, stato: String(r[m.stato] || '') };   // iscrizione nuova: lo segnalo allo staff
    risultato = { ok: true, aggiornata: riga > 0, fotoNonSalvata: fotoErr, id: String(r[m.id]), pass: ps, attesa: !!ps.attesa, daConfermare: !!ps.daConfermare,
      fotoId: fotoId_(fotoUrl || (m.fotoAuto >= 0 ? r[m.fotoAuto] : '')) };
  } finally { lock.releaseLock(); }
  if (avvisa) try {
    var coda = avvisa.stato === 'DA_CONFERMARE' ? ' — da valutare' : avvisa.stato === 'ATTESA' ? ' — lista d\'attesa' : '';
    pushStaff_('📝 Nuova iscrizione · ' + CUR_EV.nome, avvisa.nome + ' · ' + avvisa.auto + ' (' + avvisa.targa + ')' + coda, APP_URL + 'home');
  } catch (x) {}
  return risultato;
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
var MARCHE_ = { 'abarth': 'Abarth', 'alfa': 'Alfa Romeo', 'alfaromeo': 'Alfa Romeo', 'aston': 'Aston Martin', 'audi': 'Audi', 'bentley': 'Bentley', 'bmw': 'BMW',
  'byd': 'BYD', 'cadillac': 'Cadillac', 'chevrolet': 'Chevrolet', 'chevy': 'Chevrolet', 'chrysler': 'Chrysler', 'citroen': 'Citroën', 'citroën': 'Citroën', 'cupra': 'Cupra',
  'dacia': 'Dacia', 'daihatsu': 'Daihatsu', 'dodge': 'Dodge', 'ds': 'DS', 'ferrari': 'Ferrari', 'fiat': 'Fiat', 'ford': 'Ford', 'honda': 'Honda', 'hyundai': 'Hyundai',
  'infiniti': 'Infiniti', 'jaguar': 'Jaguar', 'jeep': 'Jeep', 'kia': 'Kia', 'lada': 'Lada', 'lamborghini': 'Lamborghini', 'lancia': 'Lancia', 'land': 'Land Rover', 'landrover': 'Land Rover',
  'lexus': 'Lexus', 'lotus': 'Lotus', 'maserati': 'Maserati', 'mazda': 'Mazda', 'mclaren': 'McLaren', 'mercedes': 'Mercedes', 'merc': 'Mercedes', 'mercedesbenz': 'Mercedes', 'benz': 'Mercedes',
  'mg': 'MG', 'mini': 'Mini', 'mitsubishi': 'Mitsubishi', 'nissan': 'Nissan', 'opel': 'Opel', 'vauxhall': 'Opel', 'peugeot': 'Peugeot', 'porsche': 'Porsche', 'renault': 'Renault',
  'rover': 'Rover', 'saab': 'Saab', 'seat': 'Seat', 'skoda': 'Skoda', 'škoda': 'Skoda', 'smart': 'Smart', 'subaru': 'Subaru', 'suzuki': 'Suzuki', 'tesla': 'Tesla', 'toyota': 'Toyota',
  'volkswagen': 'Volkswagen', 'vw': 'Volkswagen', 'wolkswagen': 'Volkswagen', 'volvo': 'Volvo', 'polestar': 'Polestar', 'genesis': 'Genesis', 'ssangyong': 'SsangYong', 'alpine': 'Alpine' };
// modelli scritti senza la marca (es. "Golf 7 GTI") → marca
var MODELLI_ = {
  'Volkswagen': 'golf gti polo scirocco passat tiguan touareg tcross t-roc troc arteon up lupo corrado jetta bora beetle maggiolino maggiolone sharan touran caddy transporter multivan id3 id.3 id4 id.4 amarok vento fox',
  'Fiat': 'punto panda 500 500x 500l uno tipo bravo stilo croma multipla doblo doblò ducato seicento 600 cinquecento coupe barchetta grandepunto grande',
  'Abarth': '595 695 124',
  'Renault': 'clio megane mégane twingo captur kadjar scenic espace laguna kangoo zoe arkana austral',
  'Peugeot': '106 107 108 205 206 207 208 306 307 308 406 407 508 2008 3008 5008 rcz',
  'Citroën': 'saxo c1 c2 c3 c4 c5 ds3 xsara berlingo picasso',
  'Opel': 'corsa astra insignia vectra zafira meriva mokka adam calibra tigra kadett',
  'Ford': 'fiesta focus mustang puma kuga mondeo ka ranger raptor escort sierra capri gt',
  'Alfa Romeo': 'giulia giulietta mito stelvio tonale brera 147 156 159 166 gt 4c 33 75 155 spider',
  'Lancia': 'ypsilon delta musa thema lybra kappa fulvia stratos',
  'BMW': 'serie m1 m2 m3 m4 m5 m6 m8 x1 x2 x3 x4 x5 x6 x7 z3 z4 z8 i3 i4 i8 116 118 120 125 130 135 316 318 320 325 328 330 335 340 520 525 530 535 540 545 550',
  'Audi': 'a1 a2 a3 a4 a5 a6 a7 a8 q2 q3 q5 q7 q8 tt tts ttrs r8 s1 s3 s4 s5 s6 s8 rs3 rs4 rs5 rs6 rs7 rsq3 etron e-tron',
  'Mercedes': 'classe amg cla cls glc gle gla glb gls slk sl clk sls',
  'Mazda': 'rx7 rx-7 rx8 rx-8 mx5 mx-5 miata mx3 cx3 cx-3 cx5 cx-5 cx30 cx-30 mazda2 mazda3 mazda6 rx',
  'Honda': 'civic accord jazz crv cr-v hrv hr-v s2000 integra prelude nsx crx cr-x',
  'Toyota': 'yaris corolla supra gt86 gr86 celica mr2 chr c-hr rav4 auris aygo prius hilux',
  'Nissan': 'skyline gtr gt-r 350z 370z silvia micra juke qashqai navara',
  'Subaru': 'impreza wrx sti brz forester legacy',
  'Mitsubishi': 'lancer evo evolution colt pajero',
  'Seat': 'ibiza leon león arona ateca tarraco cordoba altea mii',
  'Cupra': 'formentor born',
  'Skoda': 'octavia fabia superb kodiaq karoq kamiq scala',
  'Porsche': '911 cayenne macan panamera boxster cayman taycan 944 964 993 996 997 991 992',
  'Mini': 'cooper countryman clubman',
  'Hyundai': 'i10 i20 i30 tucson kona ioniq santa veloster',
  'Kia': 'picanto rio ceed sportage stinger niro sorento',
  'Suzuki': 'swift jimny vitara ignis',
  'Dacia': 'sandero duster logan spring jogger',
  'Jeep': 'renegade compass wrangler cherokee',
  'Tesla': 'model',
  'Volvo': 'xc40 xc60 xc90 v40 v60 v70 v90 s60'
};
var MODELLO_A_MARCA_ = null;
function marca_(auto) {
  var a = String(auto || '').trim().toLowerCase().replace(/[(),;\/]+/g, ' ').replace(/\s+/g, ' ');
  if (!a) return '';
  if (/^alfa ?romeo|^alfa\b/.test(a)) return 'Alfa Romeo';
  if (/^land ?rover/.test(a)) return 'Land Rover';
  if (/^aston ?martin/.test(a)) return 'Aston Martin';
  if (/^mercedes|^merc\b/.test(a)) return 'Mercedes';
  var parole = a.split(' '), i, w;
  for (i = 0; i < parole.length; i++) { w = parole[i].replace(/[^\wÀ-ſ-]/g, ''); if (MARCHE_[w]) return MARCHE_[w]; if (MARCHE_[w.replace(/-/g, '')]) return MARCHE_[w.replace(/-/g, '')]; }
  if (!MODELLO_A_MARCA_) { MODELLO_A_MARCA_ = {}; Object.keys(MODELLI_).forEach(function (m) { MODELLI_[m].split(' ').forEach(function (x) { if (!MODELLO_A_MARCA_[x]) MODELLO_A_MARCA_[x] = m; }); }); }
  for (i = 0; i < parole.length; i++) { w = parole[i].replace(/[^\wÀ-ſ.-]/g, ''); if (MODELLO_A_MARCA_[w]) return MODELLO_A_MARCA_[w]; if (MODELLO_A_MARCA_[w.replace(/-/g, '')]) return MODELLO_A_MARCA_[w.replace(/-/g, '')]; }
  return 'Altro';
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
    dati = { nome: String(m.nome >= 0 ? r[m.nome] : '').trim(), email: String(m.email >= 0 ? r[m.email] : '').trim(), auto: String(m.auto >= 0 ? r[m.auto] : '').trim(), dev: String(m.dev >= 0 ? r[m.dev] : '').trim(), lingua: langPulito_(m.lingua >= 0 ? r[m.lingua] : '') };
  } finally { lock.releaseLock(); }
  var out = { ok: true, stato: ok ? '' : 'RIFIUTATO' };
  // notifica sul telefono con cui si è iscritto (se ha l'app e ha dato il permesso)
  if (ok && dati.dev) {
    try { out.push = pushA_([dati.dev], '', '', linkEvento_(CUR_EV, p), LOGO_URL, function (l) { return { title: tr_(l, 'push_sel_t'), body: tr_(l, 'push_sel_b', { ev: CUR_EV.nome }) }; }).inviati; } catch (x) { out.pushErr = String(x.message || x); }
  }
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
      var L = dati.lingua, q2 = quando ? ' (' + quando.replace(/</g, '') + ')' : '';
      inviaMail_({ to: dati.email, subject: tr_(L, 'sel_sub', { ev: CUR_EV.nome }),
        htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;color:#222">' + escMail_(tr_(L, 'sel_ciao', { nome: dati.nome })) + '<br><br>' +
          tr_(L, 'sel_p1', { ev: String(CUR_EV.nome).replace(/</g, ''), quando: q2, auto: dati.auto.replace(/</g, '') }) + '<br><br>' +
          tr_(L, 'sel_p2') + '<br><br>' +
          '<a href="' + link + '" style="display:inline-block;background:#e3262f;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">' + escMail_(tr_(L, 'sel_btn')) + '</a><br><br>' + escMail_(tr_(L, 'pass_ci')) + '<br>Revved Up Rebels</div>' });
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
function inviaMail_(o) {   // o: { to, subject, htmlBody, body, inlineImages }
  var da = mittente_(), testo = o.body || String(o.htmlBody || '').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '');
  if (da) {
    try { GmailApp.sendEmail(o.to, o.subject, testo, { from: da, name: 'Revved Up Rebels', replyTo: da, htmlBody: o.htmlBody, inlineImages: o.inlineImages }); return da; } catch (x) {}
  }
  MailApp.sendEmail({ to: o.to, subject: o.subject, name: 'Revved Up Rebels', htmlBody: o.htmlBody, body: testo, inlineImages: o.inlineImages });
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
    // copio solo i fogli (dati e formati), non lo script: così nel Drive non si accumulano copie del progetto
    var nuovo = SpreadsheetApp.create(nome), primo = nuovo.getSheets()[0]; primo.setName('_tmp_' + Date.now());
    ss.getSheets().forEach(function (sh) {
      var c = sh.copyTo(nuovo); c.setName(sh.getName());
      if (sh.isSheetHidden()) c.hideSheet();
    });
    nuovo.deleteSheet(primo);
    DriveApp.getFileById(nuovo.getId()).moveTo(dir);
    var vecchi = [], f = dir.getFiles(); while (f.hasNext()) { var x = f.next(); if (/^Backup iscritti /.test(x.getName())) vecchi.push(x); }
    vecchi.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); }).slice(8).forEach(function (x) { try { x.setTrashed(true); } catch (y) {} });
    var q = Date.now(); pr.setProperty('ULTIMO_BACKUP', String(q));
    return { ok: true, quando: q };
  } catch (x) { return { ok: false, errore: String(x.message || x) }; }
  finally { lock.releaseLock(); }
}
/* ---------- QR code e PNG (senza librerie esterne) ----------
   rurQrMatrice_(testo) → matrice di true/false (QR modo byte, correzione M, versioni 1–10)
   rurQrPng_(testo, px) → byte di un'immagine PNG in bianco e nero, pronta per Utilities.newBlob */
var RURQR_H = [null, // livello H (30%): serve per mettere il logo al centro
  [9, 17, [1, 9]], [16, 28, [1, 16]], [26, 22, [2, 13]], [36, 16, [4, 9]], [46, 22, [2, 11], [2, 12]],
  [60, 28, [4, 15]], [66, 26, [4, 13], [1, 14]], [86, 26, [4, 14], [2, 15]], [100, 24, [4, 12], [4, 13]], [122, 28, [6, 15], [2, 16]]];
var RURQR_V = [null, // livello M — dati totali, codici di correzione per blocco, [blocchi, dati per blocco]...
  [16, 10, [1, 16]], [28, 16, [1, 28]], [44, 26, [1, 44]], [64, 18, [2, 32]], [86, 24, [2, 43]],
  [108, 16, [4, 27]], [124, 18, [4, 31]], [154, 22, [2, 38], [2, 39]], [182, 22, [3, 36], [2, 37]], [216, 26, [4, 43], [1, 44]]];
var RURQR_ALL = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
function rurQrUtf8_(s) {
  var o = [], i, c;
  for (i = 0; i < s.length; i++) {
    c = s.charCodeAt(i);
    if (c < 128) o.push(c);
    else if (c < 2048) o.push(192 | c >> 6, 128 | c & 63);
    else o.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
  }
  return o;
}
function rurQrGf_() {
  if (rurQrGf_.exp) return rurQrGf_;
  var exp = [], log = [], x = 1, i;
  for (i = 0; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (i = 255; i < 512; i++) exp[i] = exp[i - 255];
  rurQrGf_.exp = exp; rurQrGf_.log = log; return rurQrGf_;
}
function rurQrMul_(a, b) { var g = rurQrGf_(); return a && b ? g.exp[g.log[a] + g.log[b]] : 0; }
function rurQrRs_(data, n) {
  var gen = [1], i, j, g = rurQrGf_();
  for (i = 0; i < n; i++) {           // (x - a^0)(x - a^1)...(x - a^(n-1))
    var ng = [];
    for (j = 0; j <= gen.length; j++) ng[j] = (j < gen.length ? gen[j] : 0) ^ (j > 0 ? rurQrMul_(gen[j - 1], g.exp[i]) : 0);
    gen = ng;
  }
  var r = data.slice(); for (i = 0; i < n; i++) r.push(0);
  for (i = 0; i < data.length; i++) {
    var f = r[i]; if (!f) continue;
    for (j = 0; j < gen.length; j++) r[i + j] ^= rurQrMul_(gen[j], f);
  }
  return r.slice(data.length);
}
function rurQrMatrice_(testo, alto) {
  var dati = rurQrUtf8_(String(testo)), v, info, TAB = alto ? RURQR_H : RURQR_V;
  for (v = 1; v <= 10; v++) { info = TAB[v]; if (dati.length + (v < 10 ? 2 : 3) <= info[0]) break; }
  if (v > 10) throw new Error('testo troppo lungo per il QR');
  // flusso di bit: modo byte, lunghezza, dati, terminatore, riempimento
  var bit = [], push = function (val, n) { for (var k = n - 1; k >= 0; k--) bit.push(val >> k & 1); };
  push(4, 4); push(dati.length, v < 10 ? 8 : 16); dati.forEach(function (b) { push(b, 8); });
  var cap = info[0] * 8; push(0, Math.min(4, cap - bit.length)); while (bit.length % 8) bit.push(0);
  var cw = []; for (var i = 0; i < bit.length; i += 8) { var b = 0; for (var k = 0; k < 8; k++) b = b << 1 | bit[i + k]; cw.push(b); }
  for (var pad = 0; cw.length < info[0]; pad++) cw.push(pad % 2 ? 0x11 : 0xEC);
  // blocchi e correzione d'errore, poi interlacciati
  var blocchi = [], ec = [], pos = 0;
  info.slice(2).forEach(function (g) { for (var n = 0; n < g[0]; n++) { var bl = cw.slice(pos, pos + g[1]); pos += g[1]; blocchi.push(bl); ec.push(rurQrRs_(bl, info[1])); } });
  var fin = [], maxD = Math.max.apply(null, blocchi.map(function (b) { return b.length; }));
  for (i = 0; i < maxD; i++) blocchi.forEach(function (b) { if (i < b.length) fin.push(b[i]); });
  for (i = 0; i < info[1]; i++) ec.forEach(function (e) { fin.push(e[i]); });
  // matrice
  var n = v * 4 + 17, m = [], fisso = [], r, c;
  for (r = 0; r < n; r++) { m.push([]); fisso.push([]); for (c = 0; c < n; c++) { m[r].push(false); fisso[r].push(false); } }
  var metti = function (rr, cc, val) { if (rr >= 0 && rr < n && cc >= 0 && cc < n) { m[rr][cc] = val; fisso[rr][cc] = true; } };
  var mirino = function (r0, c0) {
    for (var a = -1; a <= 7; a++) for (var b = -1; b <= 7; b++) {
      var dentro = a >= 0 && a <= 6 && b >= 0 && b <= 6;
      metti(r0 + a, c0 + b, dentro && (a === 0 || a === 6 || b === 0 || b === 6 || (a >= 2 && a <= 4 && b >= 2 && b <= 4)));
    }
  };
  mirino(0, 0); mirino(0, n - 7); mirino(n - 7, 0);
  for (i = 8; i < n - 8; i++) { metti(6, i, i % 2 === 0); metti(i, 6, i % 2 === 0); }
  var al = RURQR_ALL[v];
  al.forEach(function (ar) { al.forEach(function (ac) {
    var ul = al.length - 1, ia = al.indexOf(ar), ib = al.indexOf(ac);
    if ((ia === 0 && ib === 0) || (ia === 0 && ib === ul) || (ia === ul && ib === 0)) return;   // angoli dei mirini
    for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) metti(ar + a, ac + b, Math.max(Math.abs(a), Math.abs(b)) !== 1);
  }); });
  metti(4 * v + 9, 8, true);   // modulo scuro
  for (i = 0; i < 9; i++) { if (!fisso[8][i]) metti(8, i, false); if (!fisso[i][8]) metti(i, 8, false); }   // zone del formato
  for (i = 0; i < 8; i++) { metti(8, n - 1 - i, false); metti(n - 1 - i, 8, false); }
  if (v >= 7) {
    var vb = v << 12, rem = v; for (i = 0; i < 12; i++) rem = rem << 1 ^ (rem >> 11) * 0x1F25; vb |= rem & 0xFFF;
    for (i = 0; i < 18; i++) { var bv = (vb >> i & 1) === 1, a2 = Math.floor(i / 3), b2 = i % 3 + n - 11; metti(a2, b2, bv); metti(b2, a2, bv); }
  }
  // dati a zig-zag
  var bits = []; fin.forEach(function (x) { for (var k = 7; k >= 0; k--) bits.push(x >> k & 1); });
  var idx = 0, su = true;
  for (c = n - 1; c > 0; c -= 2) {
    if (c === 6) c = 5;
    for (var t = 0; t < n; t++) {
      r = su ? n - 1 - t : t;
      for (var d = 0; d < 2; d++) { var cc2 = c - d; if (fisso[r][cc2]) continue; m[r][cc2] = idx < bits.length ? bits[idx] === 1 : false; idx++; }
    }
    su = !su;
  }
  // maschera con la penalità più bassa
  var maschere = [function (a, b) { return (a + b) % 2 === 0; }, function (a) { return a % 2 === 0; }, function (a, b) { return b % 3 === 0; },
    function (a, b) { return (a + b) % 3 === 0; }, function (a, b) { return (Math.floor(a / 2) + Math.floor(b / 3)) % 2 === 0; },
    function (a, b) { return a * b % 2 + a * b % 3 === 0; }, function (a, b) { return (a * b % 2 + a * b % 3) % 2 === 0; },
    function (a, b) { return ((a + b) % 2 + a * b % 3) % 2 === 0; }];
  var formato = function (mk) {
    var d5 = ((alto ? 2 : 0) << 3) | mk, rem2 = d5; for (var q = 0; q < 10; q++) rem2 = rem2 << 1 ^ (rem2 >> 9) * 0x537;
    return ((d5 << 10) | (rem2 & 0x3FF)) ^ 0x5412;   // livello M = 00, H = 10
  };
  var costruisci = function (mk) {
    var x = m.map(function (riga, a) { return riga.map(function (val, b) { return fisso[a][b] ? val : (maschere[mk](a, b) ? !val : val); }); });
    var f = formato(mk);
    for (var q = 0; q < 15; q++) {
      var bb = (f >> q & 1) === 1;
      if (q < 6) x[q][8] = bb; else if (q === 6) x[7][8] = bb; else if (q === 7) x[8][8] = bb; else if (q === 8) x[8][7] = bb; else x[8][14 - q] = bb;
      if (q < 8) x[8][n - 1 - q] = bb; else x[n - 15 + q][8] = bb;
    }
    x[n - 8][8] = true;
    return x;
  };
  var penal = function (x) {
    var p = 0, a, b, k;
    for (a = 0; a < n; a++) for (var dir = 0; dir < 2; dir++) {
      var run = 1;
      for (b = 1; b < n; b++) {
        var cur = dir ? x[b][a] : x[a][b], prev = dir ? x[b - 1][a] : x[a][b - 1];
        if (cur === prev) { run++; if (b === n - 1 && run >= 5) p += run - 2; } else { if (run >= 5) p += run - 2; run = 1; }
      }
    }
    for (a = 0; a < n - 1; a++) for (b = 0; b < n - 1; b++) { k = x[a][b]; if (k === x[a + 1][b] && k === x[a][b + 1] && k === x[a + 1][b + 1]) p += 3; }
    var scuri = 0; for (a = 0; a < n; a++) for (b = 0; b < n; b++) if (x[a][b]) scuri++;
    p += Math.floor(Math.abs(scuri * 20 - n * n * 10) / (n * n)) * 10;
    return p;
  };
  var migliore = null, pMin = 1e9;
  for (var mk = 0; mk < 8; mk++) { var cand = costruisci(mk), pp = penal(cand); if (pp < pMin) { pMin = pp; migliore = cand; } }
  return migliore;
}
// PNG a colori del QR con il logo dei Revved al centro (correzione H), compresso con lo zip di Apps Script
var RURQR_LOGO_LATO = 160;   // logo su sfondo bianco, 160×160 pixel RGB, compresso gzip
var RURQR_LOGO_GZ = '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';
function rurQrLogo_() {
  if (rurQrLogo_.px) return rurQrLogo_.px;
  var b = Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(RURQR_LOGO_GZ), 'application/x-gzip')).getBytes();
  rurQrLogo_.px = b.map(function (x) { return x & 255; }); return rurQrLogo_.px;
}
function rurQrCrcT_() { if (rurQrCrcT_.t) return rurQrCrcT_.t; var t = []; for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return (rurQrCrcT_.t = t); }
function rurQrPng_(testo, px, conLogo) {
  var mat = rurQrMatrice_(testo, conLogo), n = mat.length, bordo = 4, lato = n + bordo * 2, scala = Math.max(1, Math.floor((px || 400) / lato)), w = lato * scala;
  var logo = conLogo ? rurQrLogo_() : null, box = conLogo ? Math.round(n * 0.27) * scala : 0, b0 = Math.floor((w - box) / 2);
  var raw = new Array((w * 3 + 1) * w), k = 0;
  for (var y = 0; y < w; y++) {
    raw[k++] = 0;   // filtro "nessuno"
    var my = Math.floor(y / scala) - bordo;
    for (var x = 0; x < w; x++) {
      var r, g, b;
      if (logo && x >= b0 && x < b0 + box && y >= b0 && y < b0 + box) {
        var lx = Math.floor((x - b0) * RURQR_LOGO_LATO / box), ly = Math.floor((y - b0) * RURQR_LOGO_LATO / box), o = (ly * RURQR_LOGO_LATO + lx) * 3;
        r = logo[o]; g = logo[o + 1]; b = logo[o + 2];
      } else {
        var mx = Math.floor(x / scala) - bordo, nero = my >= 0 && my < n && mx >= 0 && mx < n && mat[my][mx];
        r = g = b = nero ? 17 : 255;
      }
      raw[k++] = r; raw[k++] = g; raw[k++] = b;
    }
  }
  // zlib = intestazione + deflate (preso dal gzip di Apps Script) + adler32
  var a1 = 1, a2 = 0; for (var i = 0; i < raw.length; i++) { a1 = (a1 + raw[i]) % 65521; a2 = (a2 + a1) % 65521; }
  var gz = Utilities.gzip(Utilities.newBlob(raw.map(function (v) { return v > 127 ? v - 256 : v; }))).getBytes().map(function (v) { return v & 255; });
  var p = 10, fl = gz[3];
  if (fl & 4) p += 2 + gz[10] + (gz[11] << 8);
  if (fl & 8) { while (gz[p] !== 0) p++; p++; }
  if (fl & 16) { while (gz[p] !== 0) p++; p++; }
  if (fl & 2) p += 2;
  var u32 = function (v) { return [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255]; };
  var z = [0x78, 0x9C].concat(gz.slice(p, gz.length - 8), u32(((a2 << 16) | a1) >>> 0));
  var crcT = rurQrCrcT_(), crc = function (arr) { var c = 0xFFFFFFFF; for (var i = 0; i < arr.length; i++) c = crcT[(c ^ arr[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  var chunk = function (tipo, dati) { var t = [tipo.charCodeAt(0), tipo.charCodeAt(1), tipo.charCodeAt(2), tipo.charCodeAt(3)].concat(dati); return u32(dati.length).concat(t, u32(crc(t))); };
  return [137, 80, 78, 71, 13, 10, 26, 10].concat(chunk('IHDR', u32(w).concat(u32(w), [8, 2, 0, 0, 0])), chunk('IDAT', z), chunk('IEND', []));
}
/* ---------- pass via email (per chi si è iscritto dal modulo Google) ---------- */
function escMail_(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function quandoEv_(e) {
  return [e.data ? Utilities.formatDate(new Date(e.data + 'T12:00:00'), Session.getScriptTimeZone(), 'dd/MM/yyyy') : '', e.ora || '', e.luogo || ''].filter(String).join(' · ');
}
// la mail del pass: il QR è un'immagine dentro la mail (cid:qr), così funziona anche senza l'app
function mailPassHtml_(ps, e, lang) {
  lang = langPulito_(lang);
  var tag = function (t, c) { return '<span style="display:inline-block;margin:0 3px;padding:4px 10px;border-radius:99px;background:' + c + ';color:#fff;font-size:12px;font-weight:bold">' + t + '</span>'; };
  return '<div style="background:#0b0b0d;padding:24px 12px;font-family:Arial,Helvetica,sans-serif">' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="max-width:420px;width:100%;margin:0 auto;background:#17171b;border:2px solid #e3262f;border-radius:18px"><tr><td style="padding:22px 20px;text-align:center;color:#f3efe9">' +
    '<img src="https://revveduprebels.pages.dev/logo-rur.png" alt="Revved Up Rebels" width="110" style="display:block;margin:0 auto 10px;width:110px;height:auto">' +
    '<div style="color:#e3262f;font-size:12px;font-weight:bold;letter-spacing:2px">' + escMail_(tr_(lang, 'pass_tag')) + '</div>' +
    '<div style="font-size:26px;font-weight:bold;margin:4px 0 2px;color:#ffffff">' + escMail_(e.nome) + '</div>' +
    '<div style="font-size:14px;color:#bdb8b2">' + escMail_(quandoEv_(e)) + '</div>' +
    '<div style="background:#ffffff;border-radius:16px;padding:14px;margin:18px auto 14px;width:250px"><img src="cid:qr" alt="QR del pass" width="250" height="250" style="display:block;width:250px;height:250px"></div>' +
    '<div style="font-size:22px;font-weight:bold;color:#ffffff">' + escMail_(ps.nome) + '</div>' +
    '<div style="font-size:15px;color:#bdb8b2;margin-top:2px">' + escMail_([ps.auto, ps.targa].filter(String).join(' · ')) + '</div>' +
    ((ps.scarichi || ps.foto) ? '<div style="margin-top:10px">' + (ps.scarichi ? tag(escMail_(tr_(lang, 'pass_gara')), '#e3262f') : '') + (ps.foto ? tag(escMail_(tr_(lang, 'pass_foto')), '#2f7bf2') : '') + '</div>' : '') +
    (cassaTxtL_(e, lang) ? '<div style="margin-top:14px;padding:10px 12px;border-radius:12px;background:#2a2410;border:1px solid #e0b23a;color:#ffe08a;font-size:15px;font-weight:bold">' + escMail_(cassaTxtL_(e, lang)) + '</div>' : '') +
    '<div style="font-size:14px;color:#d8d3cc;line-height:1.5;margin-top:16px">' + tr_(lang, 'pass_mostra') + '<br>' + tr_(lang, 'pass_screen') + '</div>' +
    '<div style="font-size:13px;color:#8d8882;margin-top:16px">' + tr_(lang, 'pass_ci') + '<br>#REVVEDUPREBELS</div>' +
    '</td></tr></table>' +
    '<div style="text-align:center;font-size:11px;color:#6f6a65;margin-top:12px">© 2026 Capofusnez Lab per Revved Up Rebels · ' + escMail_(tr_(lang, 'mail_auto')) + '</div></div>';
}
// conta (o invia, con invia=1) i pass a chi ha l'email e non l'ha ancora ricevuto
function mandaPass_(p) {
  elenco_();   // assegna l'ID alle righe arrivate dal modulo
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = getSheet_(), head = intestazioni_(sh), m = mappa_(head), last = sh.getLastRow();
    if (m.email < 0) return { ok: false, errore: 'Nel foglio di questo evento non c\'è una colonna email' };
    var vals = last >= 2 ? sh.getRange(2, 1, last - 1, head.length).getValues() : [], da = [], senza = 0, gia = 0, altri = 0;
    vals.forEach(function (r, i) {
      var id = String(m.id >= 0 ? r[m.id] : ''); if (!id) return;
      if ((m.stato >= 0 ? stato_(r[m.stato]) : '') !== '') { altri++; return; }   // annullati, rifiutati, da confermare, in attesa
      if (m.passInv >= 0 && String(r[m.passInv] || '').trim()) { gia++; return; }
      var em = String(r[m.email] || '').trim();
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(em)) { senza++; return; }
      da.push({ riga: i + 2, email: em, ps: passDi_(r, m), lang: langPulito_(m.lingua >= 0 ? r[m.lingua] : '') });
    });
    var quota = MailApp.getRemainingDailyQuota(), out = { ok: true, daInviare: da.length, senzaEmail: senza, giaInviati: gia, esclusi: altri, quota: quota, inviati: 0, errori: 0 };
    if (String(p.invia) !== '1') return out;
    if (m.passInv < 0) return { ok: false, errore: 'colonna Pass inviato mancante: riapri la lista e riprova' };
    // invio rateizzato: una mail ogni ~2 secondi (meno sospetto per Gmail); entro 4 minuti e mezzo, poi ci si ferma
    var max = Math.max(0, quota - 5), oggi = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'), t0 = Date.now();
    da.slice(0, max).forEach(function (x, i) {
      if (out.tempo) return;
      if (Date.now() - t0 > 270000) { out.tempo = true; return; }
      if (i > 0) Utilities.sleep(1800);
      try {
        var png = Utilities.newBlob(rurQrPng_('RUR|' + CUR_EV.id + '|' + x.ps.id, 420, true).map(function (b) { return b > 127 ? b - 256 : b; }), 'image/png', 'pass.png');
        inviaMail_({ to: x.email, subject: tr_(x.lang, 'pass_sub', { ev: CUR_EV.nome }), htmlBody: mailPassHtml_(x.ps, CUR_EV, x.lang), inlineImages: { qr: png },
          body: tr_(x.lang, 'pass_body', { nome: x.ps.nome, ev: CUR_EV.nome, quando: quandoEv_(CUR_EV) }) });
        sh.getRange(x.riga, m.passInv + 1).setValue(oggi); out.inviati++;
      } catch (err) { out.errori++; }
    });
    out.restano = da.length - out.inviati;
    return out;
  } finally { lock.releaseLock(); }
}

/* ---------- notifiche push (Firebase Cloud Messaging) ---------- */
// le chiamate a Firebase si appoggiano al progetto Firebase (x-goog-user-project), non a quello di Apps Script
var FCM_PROGETTO = 'it-capofusnez-revveduprebels';
var GOOGLE_CLIENT_WEB = '1056161009777-29mmgjitbhm2ip938t479nqs9ijmr806.apps.googleusercontent.com';
function linkEvento_(e, p) {
  var dep = PropertiesService.getScriptProperties().getProperty('ID_APP_WEB') || String((p || {}).s || '');
  return APP_URL + 'iscrizione#s=' + encodeURIComponent(dep) + '&e=' + encodeURIComponent(e.id) + '&r=' + encodeURIComponent(e.chiave || '');
}
function foglioDispositivi_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Dispositivi');
  if (!sh) { sh = ss.insertSheet('Dispositivi'); sh.getRange(1, 1, 1, 6).setValues([['Dispositivo', 'Token', 'App', 'Aggiornato', 'Ruolo', 'Lingua']]).setFontWeight('bold'); sh.hideSheet(); }
  else if (sh.getLastColumn() < 6) { sh.getRange(1, 6).setValue('Lingua').setFontWeight('bold'); }
  return sh;
}
// il telefono manda il suo indirizzo per le notifiche (uno per dispositivo)
function salvaToken_(p) {
  var dev = devPulito_(p), tok = String(p.token || '').trim();
  if (!dev || !/^[\w:\-]{20,4096}$/.test(tok)) return { ok: false, errore: 'dati' };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = foglioDispositivi_(), last = sh.getLastRow(), riga = -1, via = [];
    if (last >= 2) sh.getRange(2, 1, last - 1, 2).getValues().forEach(function (r, i) {
      if (String(r[0]) === dev && riga < 0) riga = i + 2; else if (String(r[1]) === tok) via.push(i + 2);
    });
    var lang = langPulito_(p.lang), dati = [[dev, tok, String(p.app || '').slice(0, 20), new Date()]];
    if (riga > 0) { sh.getRange(riga, 1, 1, 4).setValues(dati); sh.getRange(riga, 6).setValue(lang); }
    else sh.appendRow([dev, tok, String(p.app || '').slice(0, 20), new Date(), '', lang]);
    via.reverse().forEach(function (x) { sh.deleteRow(x); });   // stesso token su un vecchio dispositivo
    return { ok: true };
  } finally { lock.releaseLock(); }
}
// segna che un dispositivo è dello staff (admin/ingresso), così riceve l'avviso di nuova iscrizione
function ruoloDev_(p, ruolo) {
  var dev = devPulito_(p); if (!dev) return { ok: false, errore: 'dati' };
  var r = (ruolo === 'admin' || ruolo === 'ingresso') ? ruolo : '';
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return { ok: true };
  try {
    var sh = foglioDispositivi_(), last = sh.getLastRow(), riga = -1;
    if (last >= 2) { var col = sh.getRange(2, 1, last - 1, 1).getValues(); for (var i = 0; i < col.length; i++) if (String(col[i][0]) === dev) { riga = i + 2; break; } }
    if (riga > 0) sh.getRange(riga, 5).setValue(r);
    else sh.appendRow([dev, '', 'android', new Date(), r]);   // il token arriverà quando il telefono si registra
    return { ok: true };
  } finally { lock.releaseLock(); }
}
// avvisa solo i telefoni dello staff (admin e ingresso)
function pushStaff_(titolo, testo, url) {
  var sh = foglioDispositivi_(), last = sh.getLastRow(); if (last < 2) return;
  var v = sh.getRange(2, 1, last - 1, 5).getValues(), devs = [];
  v.forEach(function (r) { if (r[1] && (r[4] === 'admin' || r[4] === 'ingresso')) devs.push(String(r[0])); });
  if (devs.length) pushA_(devs, titolo, testo, url, LOGO_URL);
}
// manda una notifica ai dispositivi indicati (o a tutti con devs = null); toglie i token non più validi
// immagine a colori della notifica: la locandina dell'evento se c'è, altrimenti il logo
var LOGO_URL = 'https://revveduprebels.pages.dev/logo-rur.png';
function imgNotifica_(e) {
  var v = String((e && e.locandina) || '');
  if (/^drive:[\w-]+$/.test(v)) return 'https://drive.google.com/thumbnail?id=' + v.slice(6) + '&sz=w800';
  if (/^[\w.\/-]+\.(png|jpe?g|webp)$/i.test(v)) return 'https://revveduprebels.pages.dev/' + v.replace(/^\/+/, '');
  return LOGO_URL;
}
function pushA_(devs, titolo, testo, url, img, build) {
  var sh = foglioDispositivi_(), last = sh.getLastRow(); if (last < 2) return { inviati: 0, falliti: 0, dispositivi: 0 };
  var nc = sh.getLastColumn(), v = sh.getRange(2, 1, last - 1, nc).getValues(), voglio = devs ? {} : null;
  if (devs) devs.forEach(function (d) { voglio[String(d)] = 1; });
  var dest = []; v.forEach(function (r, i) { if (r[1] && (!voglio || voglio[String(r[0])])) dest.push({ riga: i + 2, token: String(r[1]), lang: langPulito_(nc >= 6 ? r[5] : '') }); });
  var tok = ScriptApp.getOAuthToken(), urlApi = 'https://fcm.googleapis.com/v1/projects/' + FCM_PROGETTO + '/messages:send', ok = 0, ko = 0, morti = [];
  for (var i = 0; i < dest.length; i += 50) {
    var gruppo = dest.slice(i, i + 50);
    var risp = UrlFetchApp.fetchAll(gruppo.map(function (d) {
      var ti = build ? build(d.lang).title : titolo, bo = build ? build(d.lang).body : testo;
      return { url: urlApi, method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok, 'x-goog-user-project': FCM_PROGETTO },
        payload: JSON.stringify({ message: { token: d.token, notification: { title: String(ti).slice(0, 120), body: String(bo).slice(0, 400) },
          data: { url: String(url || APP_URL) }, android: { priority: 'HIGH', notification: { icon: 'ic_stat_rur', color: '#E3262F' } } } }) };
    }));
    risp.forEach(function (r, k) {
      var c = r.getResponseCode();
      if (c === 200) ok++; else { ko++; if (c === 404 || /UNREGISTERED|registration-token-not-registered|INVALID_ARGUMENT/.test(r.getContentText())) morti.push(gruppo[k].riga); }
      if (c === 401 || c === 403) throw new Error('Firebase non autorizza l\'invio (' + c + '): ' + r.getContentText().slice(0, 160));
    });
  }
  if (morti.length) { var lock = LockService.getScriptLock(); if (lock.tryLock(5000)) { try { morti.sort(function (a, b) { return b - a; }).forEach(function (x) { sh.deleteRow(x); }); } finally { lock.releaseLock(); } } }
  return { inviati: ok, falliti: ko, dispositivi: dest.length };
}
// Firebase rifiuta l'invio: dice con quale account e su quale foglio gira lo script, e dà il link dei permessi
function erroreFcm_(x) {
  var out = { ok: false, errore: String(x.message || x).slice(0, 300), fcm: true };
  try { out.account = Session.getEffectiveUser().getEmail(); } catch (y) {}
  try { out.foglio = SpreadsheetApp.getActive().getName(); } catch (y) {}
  try { out.scriptId = ScriptApp.getScriptId(); } catch (y) {}
  try {
    var ai = ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL);
    out.statoPermessi = String(ai.getAuthorizationStatus());
    out.authUrl = ai.getAuthorizationUrl() || '';
  } catch (y) {}
  try {   // permessi che il token ha davvero
    var t = JSON.parse(UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + ScriptApp.getOAuthToken(), { muteHttpExceptions: true }).getContentText());
    out.fcmNelToken = String(t.scope || '').indexOf('firebase.messaging') >= 0;
  } catch (y) {}
  return out;
}
/* ---------- avviso in cima alla home (scritto dagli admin, facoltativa anche la notifica) ---------- */
function avvisoLeggi_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('AVVISO') || 'null'); } catch (x) { return null; } }
function avvisoPubblico_(tt, lang) {
  var a = avvisoLeggi_(); if (!a || !a.testo) return null;
  if (a.scade && Date.now() > a.scade) return null;
  var o = { id: a.id, testo: trAuto_(a.testo, lang) };
  var e = a.ev && (tt || eventi_())[a.ev];
  if (e && !e.archiviato) { o.ev = e.id; o.r = e.chiave || ''; o.nomeEv = e.nome; }
  return o;
}
function avviso_(p) {
  var pr = PropertiesService.getScriptProperties();
  if (p.togli) { pr.deleteProperty('AVVISO'); return { ok: true, avviso: null }; }
  if (!p.testo) { var c = avvisoLeggi_(); if (c && c.scade && Date.now() > c.scade) c = null; return { ok: true, avviso: c, dispositivi: contaDispositivi_() }; }
  var testo = String(p.testo).replace(/\s+$/g, '').slice(0, 200);
  if (!testo.trim()) return { ok: false, errore: 'Scrivi il testo dell\'avviso' };
  var tt = eventi_(), e = p.ev && tt[p.ev] ? tt[p.ev] : null, ore = Math.max(0, Math.min(24 * 60, +p.ore || 0));
  var a = { id: Date.now().toString(36), testo: testo, ev: e ? e.id : '', scade: ore ? Date.now() + ore * 36e5 : 0, quando: Date.now(), chi: CHI || '' };
  pr.setProperty('AVVISO', JSON.stringify(a));
  var out = { ok: true, avviso: a };
  if (String(p.notifica) === '1') {
    try { out.inviati = pushA_(null, '', '', e ? linkEvento_(e, p) : APP_URL + 'home', e ? imgNotifica_(e) : LOGO_URL, function (l) { return { title: '📣 Revved Up Rebels', body: trAuto_(testo, l) }; }).inviati; }
    catch (x) { var f = erroreFcm_(x); out.pushErr = f.errore; out.fcm = f; }
  }
  return out;
}
function contaDispositivi_() { var sh = foglioDispositivi_(); return Math.max(0, sh.getLastRow() - 1); }
// "Avvisa tutti": nuovo evento a tutti quelli che hanno l'app (prima conta, poi con invia=1 manda)
function avvisaTutti_(p) {
  var e = CUR_EV, pr = PropertiesService.getScriptProperties();
  var info = { ok: true, dispositivi: contaDispositivi_(), avvisato: +(pr.getProperty('AVVISATO_' + e.id) || 0) };
  if (String(p.invia) !== '1') return info;
  var q = quandoEv_(e), r;
  try { r = pushA_(null, '', '', linkEvento_(e, p), imgNotifica_(e), function (l) { return { title: tr_(l, 'push_new_t', { ev: e.nome }), body: (q ? q + ' · ' : '') + tr_(l, 'push_new_b') }; }); } catch (x) { return erroreFcm_(x); }
  pr.setProperty('AVVISATO_' + e.id, String(Date.now()));
  return { ok: true, inviati: r.inviati, falliti: r.falliti, dispositivi: r.dispositivi };
}
// messaggio live durante il raduno: agli iscritti dell'evento (o a tutti)
function messaggioLive_(p) {
  var testo = String(p.testo || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  var devs = null;
  if (String(p.a2 || p.chi) !== 'tutti') {
    var d = righe_(), m = d.m, l = {};
    if (m.dev >= 0) d.v.forEach(function (r) { var dv = String(r[m.dev] || ''); if (dv && (m.stato < 0 || stato_(r[m.stato]) === '')) l[dv] = 1; });
    devs = Object.keys(l);
  }
  if (String(p.invia) !== '1') {
    var sh = foglioDispositivi_(), last = sh.getLastRow(), n = 0, voglio = {};
    if (devs) devs.forEach(function (x) { voglio[x] = 1; });
    if (last >= 2) sh.getRange(2, 1, last - 1, 2).getValues().forEach(function (r) { if (r[1] && (!devs || voglio[String(r[0])])) n++; });
    return { ok: true, dispositivi: n };
  }
  if (!testo) return { ok: false, errore: 'Scrivi il messaggio' };
  var r; try { r = pushA_(devs, '', '', linkEvento_(CUR_EV, p), LOGO_URL, function (l) { return { title: '📣 ' + CUR_EV.nome, body: trAuto_(testo, l) }; }); } catch (x) { return erroreFcm_(x); }
  return { ok: true, inviati: r.inviati, falliti: r.falliti, dispositivi: r.dispositivi };
}
/* ---------- accesso con Google (facoltativo) ---------- */
// stesso account su più telefoni = stesso "dispositivo principale": così i pass si ritrovano ovunque
function foglioAccount_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Account');
  if (!sh) { sh = ss.insertSheet('Account'); sh.getRange(1, 1, 1, 5).setValues([['Email', 'Nome', 'Dispositivo principale', 'Primo accesso', 'Ultimo accesso']]).setFontWeight('bold'); sh.hideSheet(); }
  return sh;
}
function accessoGoogle_(p) {
  var idTok = String(p.idToken || ''); if (idTok.length < 100) return { ok: false, errore: 'dati' };
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idTok), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, errore: 'Accesso Google non valido' };
  var t = JSON.parse(r.getContentText());
  if (t.aud !== GOOGLE_CLIENT_WEB || !/accounts\.google\.com$/.test(String(t.iss)) || String(t.email_verified) !== 'true' || +t.exp * 1000 < Date.now()) return { ok: false, errore: 'Accesso Google non valido' };
  var email = String(t.email).toLowerCase(), nome = String(t.name || ''), dev = devPulito_(p);
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = foglioAccount_(), last = sh.getLastRow(), riga = -1, princ = '';
    if (last >= 2) sh.getRange(2, 1, last - 1, 3).getValues().some(function (x, i) { if (String(x[0]).toLowerCase() === email) { riga = i + 2; princ = String(x[2]); return true; } return false; });
    if (riga < 0) { princ = dev; sh.appendRow([email, nome, dev, new Date(), new Date()]); }
    else sh.getRange(riga, 5).setValue(new Date());
    return { ok: true, email: email, nome: nome, nomeProprio: String(t.given_name || ''), cognome: String(t.family_name || ''), foto: String(t.picture || ''), dev: princ || dev };
  } finally { lock.releaseLock(); }
}

/* ---------- classifica km (login Google) ---------- */
var KM_SECRET = 'RUR-km-2026';
function meseStr_(v){ if(v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM'); return String(v).trim(); }
function firmaKm_(str) { str = String(str); var h = 5381; for (var i = 0; i < str.length; i++) h = (h * 33 + str.charCodeAt(i)) % 2147483647; return h.toString(36); }
function foglioClassKm_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Classifica km');
  if (!sh) { sh = ss.insertSheet('Classifica km'); sh.getRange(1, 1, 1, 6).setValues([['Email', 'Nome', 'Km tot (m)', 'Km mese (m)', 'Mese', 'Ultimo']]).setFontWeight('bold'); sh.hideSheet(); }
  return sh;
}
function emailInAccount_(email) {
  var sh = foglioAccount_(), last = sh.getLastRow(); if (last < 2) return false;
  return sh.getRange(2, 1, last - 1, 1).getValues().some(function (x) { return String(x[0]).toLowerCase() === email; });
}
function kmAdd_(p) {
  var email = String(p.gmail || '').toLowerCase(), nome = String(p.nome || '').slice(0, 40), m = Math.round(+p.m || 0), sec = Math.round(+p.sec || 0), f = String(p.f || '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, errore: 'login' };
  if (firmaKm_(email + '|' + m + '|' + sec + '|' + KM_SECRET) !== f) return { ok: false, errore: 'firma' };
  if (m <= 0 || m > 1500000 || sec < 30) return { ok: false, errore: 'valori' };
  if ((m / sec) * 3.6 > 220) return { ok: false, errore: 'veloce' };
  if (!emailInAccount_(email)) return { ok: false, errore: 'login' };
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = foglioClassKm_(), last = sh.getLastRow(), riga = -1, v = null;
    if (last >= 2) { sh.getRange(2, 1, last - 1, 6).getValues().some(function (x, i) { if (String(x[0]).toLowerCase() === email) { riga = i + 2; v = x; return true; } return false; }); }
    var now = new Date(), mese = Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyyy-MM');
    if (riga < 0) { sh.appendRow([email, nome, m, m, mese, now]); }
    else {
      var ult = v[5] ? new Date(v[5]).getTime() : 0; if (now.getTime() - ult < 12000) return { ok: true, ignorato: 1 };
      var tot = (+v[2] || 0) + m, mm = (meseStr_(v[4]) === mese ? (+v[3] || 0) : 0) + m;
      sh.getRange(riga, 2, 1, 5).setValues([[nome || v[1], tot, mm, mese, now]]);
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function kmTop_(p) {
  var email = String(p.gmail || '').toLowerCase(), sh = foglioClassKm_(), last = sh.getLastRow();
  var mese = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM');
  var tot = [], mes = [], mioT = 0, mioM = 0;
  if (last >= 2) sh.getRange(2, 1, last - 1, 6).getValues().forEach(function (x) {
    var e = String(x[0]).toLowerCase(), n = String(x[1] || e.split('@')[0]), kt = +x[2] || 0, km = (meseStr_(x[4]) === mese ? (+x[3] || 0) : 0);
    tot.push({ n: n, km: kt }); if (km > 0) mes.push({ n: n, km: km });
    if (e === email) { mioT = kt; mioM = km; }
  });
  tot.sort(function (a, b) { return b.km - a.km; }); mes.sort(function (a, b) { return b.km - a.km; });
  var f = function (a) { return a.slice(0, 20).map(function (r) { return { n: r.n, km: Math.round(r.km / 100) / 10 }; }); };
  return { ok: true, tot: f(tot), mese: f(mes), mioT: Math.round(mioT / 100) / 10, mioM: Math.round(mioM / 100) / 10 };
}
