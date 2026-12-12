/* © 2026 Capofusnez Lab per Revved Up Rebels. Tutti i diritti riservati. Vedi il file LICENSE. */
// Modalità dimostrativa dell'area staff (codice DEMO): dati inventati, tutto resta sul telefono
(function(){
const today = new Date(); const iso = d => d.toISOString().slice(0, 10);
const plus = n => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d); };
const fid = i => 'demo' + i;
const persone = [
  ['Marco', 'Bianchi', 'Mazda RX-8', 'FA512KL', 'marco.rx8', 'Rotary Crew'],
  ['Giulia', 'Rossi', 'Subaru BRZ', 'GB204TT', 'giuly.brz', ''],
  ['Luca', 'Ferrari', 'BMW M3 E46', 'DK331MZ', 'luca_e46', 'Bimmer Friuli'],
  ['Sara', 'Colombo', 'VW Golf GTI', 'FX778RS', 'sara.gti', ''],
  ['Davide', 'Ricci', 'Honda Civic Type R', 'GD900HC', 'davide.typer', 'JDM Nordest'],
  ['Elena', 'Marino', 'Audi S3', 'FE221AU', 'elena.s3', ''],
  ['Matteo', 'Greco', 'Toyota GR86', 'GH186TY', 'matte.gr86', 'JDM Nordest'],
  ['Chiara', 'Bruno', 'Fiat 500 Abarth', 'FS595AB', 'chiara.abarth', ''],
  ['Simone', 'Gallo', 'Ford Focus RS', 'EY350RS', 'simo.focusrs', ''],
  ['Federica', 'Conti', 'Alfa Romeo Giulia QV', 'GA510QV', 'fede.qv', ''],
  ['Alessio', 'Costa', 'Nissan 350Z', 'DZ350NZ', 'ale.350z', 'JDM Nordest'],
  ['Martina', 'Fontana', 'Seat Leon Cupra', 'FL300CU', 'marti.cupra', ''],
  ['Nicola', 'Moretti', 'Hyundai i30 N', 'GN300HY', 'nico.i30n', ''],
  ['Valentina', 'Rizzo', 'Mini Cooper S', 'FM200CS', 'vale.minis', ''],
  ['Paolo', 'Esposito', 'Peugeot 208 GTi', 'EP208GT', 'paolo.208', ''],
];
// stato: entrato, pagato, scarichi, foto, ora, num, db
const stato = [
  [1, 1, 1, 1, '17:04', 1, '118.4'], [1, 1, 1, 0, '17:10', 2, '109.2'], [1, 1, 1, 1, '17:12', 3, '121.7'],
  [1, 0, 0, 1, '17:20', '', ''], [1, 1, 1, 0, '17:25', 4, ''], [0, 0, 0, 1, '', '', ''],
  [1, 1, 1, 0, '17:31', 5, '112.9'], [0, 0, 1, 0, '', '', ''], [1, 1, 0, 0, '17:40', '', ''],
  [0, 0, 0, 0, '', '', ''], [1, 1, 1, 1, '17:44', 6, ''], [0, 0, 0, 1, '', '', ''],
  [0, 0, 0, 0, '', '', ''], [0, 0, 1, 0, '', '', ''], [0, 0, 0, 0, '', '', ''],
];
const rows = persone.map((p, i) => {
  const s = stato[i];
  return { id: 'r' + i, nome: p[0], cognome: p[1], auto: p[2], targa: p[3], insta: p[4], gruppo: p[5],
    entrato: !!s[0], pagato: !!s[1], scarichi: !!s[2], foto: !!s[3], ora: s[4], num: String(s[5]), db: s[6],
    note: i === 11 ? 'Iscritto dallo stesso telefono di Giulia Rossi' : '', fotoAuto: 'demo/car' + (i % 12) + '.jpg', email: '',
    alim: ['Benzina', 'Diesel', 'Benzina', 'Diesel', 'Benzina', 'Diesel', 'Benzina', 'Benzina', 'Benzina', 'Diesel', 'Benzina', 'Benzina', '', '', ''][i] || '',
    stato: i === 12 || i === 13 ? 'ATTESA' : i === 14 ? 'ANNULLATO' : '', attesa: i === 12 ? 1 : i === 13 ? 2 : 0 };
});

const eventi = {
  ev1: { id: 'ev1', nome: 'Demo Xmas Meet', data: plus(7), ora: '17:00', luogo: 'Piazzale del Centro Commerciale, Pordenone', prezzo: 10, prezzoScarichi: 5,
    chiuse: false, locandina: 'locandina.jpg', info: 'Food truck: panini e birra artigianale\nSponsor: Officina Demo Motorsport\nProgramma: 17:00 ingresso · 19:00 gara scarichi · 21:00 premiazione',
    instagram: 'revveduprebels', fotografi: '', classifica: 'live', contest: 'voto', r: 'pubr1', maxIscritti: 12,
    sponsor: [{ n: 'Officina Demo Motorsport', u: 'https://example.com', logo: 'drive:SPONSOR0xxxxxxxxxxxxxxxxx' }, { n: 'Autolavaggio Splash', u: '', logo: 'drive:SPONSOR1xxxxxxxxxxxxxxxxx' }, { n: 'Bar La Sosta', u: 'https://example.com', logo: 'drive:SPONSOR2xxxxxxxxxxxxxxxxx' }] },
  ev2: { id: 'ev2', nome: 'Rebels Summer Night', data: plus(1), ora: '20:30', luogo: 'Parcheggio Fiera, Udine', prezzo: 5, prezzoScarichi: 0,
    chiuse: false, locandina: '', info: '', instagram: '', fotografi: '', classifica: 'off', contest: 'off', r: 'pubr2' },
  ev0: { id: 'ev0', nome: 'Rebels Autumn Meet', data: plus(-40), ora: '16:00', luogo: 'Area Eventi, Sacile', prezzo: 5, prezzoScarichi: 5,
    chiuse: true, locandina: '', info: '', instagram: 'DemoDemo', fotografi: 'https://drive.google.com/drive/folders/DEMOFOLDERxxxxxxxxxx', classifica: 'fine', contest: 'fine', r: 'pubr0', archiviato: true },
};
const pub = e => { const o = Object.assign({}, e); if (e.maxIscritti) o.occupati = rows.filter(r => !r.stato).length; o.classificaLive = e.classifica === 'live'; o.votoAttivo = e.contest === 'voto'; if (e.archiviato) o.chiuse = true; return o; };
const lista = (admin) => Object.values(eventi).filter(e => admin || !e.archiviato).map(e => Object.assign(pub(e), { iscritti: e.id === 'ev1' ? rows.length : e.id === 'ev0' ? 38 : 4, creato: 1 }));
const chi = r => '@' + r.insta;
const classifica = () => rows.filter(r => r.scarichi && !r.stato).map(r => ({ chi: chi(r), auto: r.auto, db: r.db ? +r.db : null, cat: r.alim })).sort((a, b) => (b.db ?? -1) - (a.db ?? -1));
const KEYS = { ADMINKEY123: 'admin', INGKEY12345: 'ingresso', GARAKEY1234: 'gara' };

eventi.ev1.locandina = 'locandina.jpg'; eventi.ev0.fotografi = ''; eventi.ev1.sponsor = [];
function riordina(){let n=0;rows.forEach(r=>{r.attesa=r.stato==='ATTESA'?++n:0})}
function promuovi(){const max=eventi.ev1.maxIscritti||0;let conf=rows.filter(r=>!r.stato).length;rows.forEach(r=>{if(r.stato==='ATTESA'&&(!max||conf<max)){r.stato='';conf++}});riordina()}
const acc = [{ id: 'd1', n: 'Tommy', r: 'ingresso', tipo: 'persona', c: Date.now() - 864e5, u: Date.now() - 6e5 },
  { id: 'd2', n: 'Luca', r: 'gara', tipo: 'persona', c: Date.now() - 864e5, u: 0 },
  { id: 'd3', n: 'organizzatore · app Android', r: 'admin', tipo: 'telefono', c: Date.now() - 3e5, u: Date.now() - 2e5 }];
rows[0].staff = 'Check-in: Tommy 17:04 · Donazione: Tommy 17:04 · dB: Luca 19:12';
const funzDemo = { tessera: false, record: false, backup: false };
function handle(p){
  const a = p.a, adm = true;
  if (a === 'fotoIscritto') return { ok: true };
  if (a === 'manutenzione' || a === 'approvaFoto') return { ok: true };
  if (a === 'avvisaTutti' || a === 'messaggioLive') return { ok: true, dispositivi: 0, inviati: 0, falliti: 0 };
  if (a === 'mandaPass') return { ok: true, daInviare: 0, senzaEmail: 0, giaInviati: 0, esclusi: 0, quota: 100, inviati: 0, errori: 0, restano: 0 };
  if (a === 'fotoUtenti') return { ok: true, foto: [] };
  if (a === 'feedbackLista') return { ok: true, n: 0, media: 0, conti: [0, 0, 0, 0, 0], risposte: [] };
  if (a === 'funzApp') { if (p.set) try { Object.assign(funzDemo, JSON.parse(p.set)); } catch (x) {} return { ok: true, funz: funzDemo, ultimoBackup: 0 }; }
  if (a === 'confermaIscritto') { const r = rows.find(x => String(x.id) === String(p.id)); if (r) r.stato = String(p.ok) === '1' ? '' : 'RIFIUTATO'; return { ok: true, email: String(p.ok) === '1' }; }
  if (a === 'stats') return { ok: true, persone: 41, totAbituali: 9, eventi: [
      { id: 'ev1', nome: 'Rebels Xmas Meet', data: plus(7), iscritti: 12, presenti: 8, attesa: 2, annullati: 1, gara: 7, foto: 6, donazioni: 100, senzaDonazione: 1, record: 121.7, max: 12 },
      { id: 'ev2', nome: 'Rebels Summer Night', data: plus(1), iscritti: 4, presenti: 0, attesa: 0, annullati: 0, gara: 0, foto: 0, donazioni: 0, senzaDonazione: 0, record: null, max: 0 },
      { id: 'ev0', nome: 'Rebels Autumn Meet', data: plus(-40), iscritti: 38, presenti: 33, attesa: 0, annullati: 3, gara: 14, foto: 11, donazioni: 215, senzaDonazione: 2, record: 124.3, max: 0 }],
    marche: [{ marca: 'BMW', n: 9 }, { marca: 'Volkswagen', n: 7 }, { marca: 'Audi', n: 5 }, { marca: 'Honda', n: 4 }, { marca: 'Subaru', n: 3 }, { marca: 'Mazda', n: 3 }, { marca: 'Toyota', n: 2 }],
    abituali: [{ chi: '@marco.rx8', auto: 'Mazda RX-8', n: 3 }, { chi: '@luca_e46', auto: 'BMW M3 E46', n: 3 }, { chi: '@davide.typer', auto: 'Honda Civic Type R', n: 2 }, { chi: '@giuly.brz', auto: 'Subaru BRZ', n: 2 }] };
  if (a === 'accessi') return { ok: true, admin: ['organizzatore@example.com'], accessi: acc.map(x => Object.assign({}, x)) };
  if (a === 'accessoNuovo') { const x = { id: 'd' + acc.length, n: p.n, r: p.r, tipo: 'persona', c: Date.now(), u: 0 }; acc.unshift(x); return { ok: true, id: x.id, link: 'https://revveduprebels.pages.dev/#s=DEMO&k=demo' + acc.length }; }
  if (a === 'accessoVia') { const i = acc.findIndex(x => x.id === p.id); if (i >= 0) acc.splice(i, 1); return { ok: true }; }
  if (a === 'emailAdmin') return { ok: true, admin: String(p.lista || '').split(/[,\s;]+/).filter(Boolean) };
  if (a === 'sponsorLogo') return { ok: true, logo: '' };
  if (a === 'chiavi') return { ok: true, chiavi: { ingresso: 'DEMOINGRESSO', gara: 'DEMOGARA' } };
  if (a === 'voti') return { ok: true, totale: 132, attivo: true, modo: 'voto', risultati: rows.filter(r => r.entrato).slice(0, 6).map((r, i) => ({ id: r.id, chi: chi(r), nome: r.nome, auto: r.auto, voti: [41, 33, 27, 18, 9, 4][i] })) };
  if (a === 'set') { const r = rows.find(x => x.id === p.id); if (r) { let v = p.v; const c = p.f; if (['entrato','pagato','scarichi','foto'].includes(c)) v = v === '1' || v === 1 || v === true; r[c] = v; if (c === 'entrato' && v && !r.ora) r.ora = new Date().toTimeString().slice(0,5); if (c === 'stato') promuovi(); } return { ok: true }; }
  if (a === 'passUno') { const r = rows.find(x => x.id === p.id); if (!r || !r.email) return { ok: false, errore: 'Email mancante o scritta male' }; r.passInv = 'ora'; return { ok: true, passA: r.email }; }
  if (a === 'add') { const id = 'r' + rows.length; const v = Object.assign({}, p); delete v.a; delete v.k; delete v.e; rows.push(Object.assign({ id, cognome: '', entrato: false, pagato: false, scarichi: false, foto: false, ora: '', num: '', db: '', note: '', fotoAuto: '', stato: '' }, v)); return v.email ? { ok: true, id, passA: v.email } : { ok: true, id }; }
  if (a === 'evento' || a === 'elimina') { const e = eventi[p.id]; if (e) { if (p.maxIscritti !== undefined) e.maxIscritti = +p.maxIscritti || 0; if (p.funz !== undefined) try { e.funz = JSON.parse(p.funz); } catch (x) {} if (p.sponsor !== undefined) try { e.sponsor = JSON.parse(p.sponsor) } catch (x) {} promuovi(); } return { ok: true, id: p.id, eventi: lista(adm) }; }
  const evx = eventi[p.e] || eventi.ev1;
  return { ok: true, ruolo: 'admin', rows: evx.id === 'ev1' ? rows : [], foglio: 'Evento demo', evento: evx.id, cfg: pub(evx), eventi: lista(adm), maxIscritti: evx.maxIscritti || 0,
    colonne: ['id','nome','cognome','auto','targa','insta','gruppo','entrato','pagato','scarichi','foto','ora','num','db','note','fotoAuto','stato','alim'] };
}
window.DEMO = { handle: p => JSON.parse(JSON.stringify(handle(p))) };
})();
