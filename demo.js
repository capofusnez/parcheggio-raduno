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
];
// stato: entrato, pagato, scarichi, foto, ora, num, db
const stato = [
  [1, 1, 1, 1, '17:04', 1, '118.4'], [1, 1, 1, 0, '17:10', 2, '109.2'], [1, 1, 1, 1, '17:12', 3, '121.7'],
  [1, 0, 0, 1, '17:20', '', ''], [1, 1, 1, 0, '17:25', 4, ''], [0, 0, 0, 1, '', '', ''],
  [1, 1, 1, 0, '17:31', 5, '112.9'], [0, 0, 1, 0, '', '', ''], [1, 1, 0, 0, '17:40', '', ''],
  [0, 0, 0, 0, '', '', ''], [1, 1, 1, 1, '17:44', 6, ''], [0, 0, 0, 1, '', '', ''],
];
const rows = persone.map((p, i) => {
  const s = stato[i];
  return { id: 'r' + i, nome: p[0], cognome: p[1], auto: p[2], targa: p[3], insta: p[4], gruppo: p[5],
    entrato: !!s[0], pagato: !!s[1], scarichi: !!s[2], foto: !!s[3], ora: s[4], num: String(s[5]), db: s[6],
    note: i === 11 ? 'Iscritto dallo stesso telefono di Giulia Rossi' : '', fotoAuto: 'demo/car' + i + '.jpg', email: '' };
});

const eventi = {
  ev1: { id: 'ev1', nome: 'Rebels Xmas Meet', data: plus(7), ora: '17:00', luogo: 'Piazzale del Centro Commerciale, Pordenone', prezzo: 10, prezzoScarichi: 5,
    chiuse: false, locandina: 'locandina.jpg', info: 'Food truck: panini e birra artigianale\nSponsor: Officina Demo Motorsport\nProgramma: 17:00 ingresso · 19:00 gara scarichi · 21:00 premiazione',
    instagram: 'revveduprebels', fotografi: '', classifica: 'live', contest: 'voto', r: 'pubr1' },
  ev2: { id: 'ev2', nome: 'Rebels Summer Night', data: plus(1), ora: '20:30', luogo: 'Parcheggio Fiera, Udine', prezzo: 5, prezzoScarichi: 0,
    chiuse: false, locandina: '', info: '', instagram: '', fotografi: '', classifica: 'off', contest: 'off', r: 'pubr2' },
  ev0: { id: 'ev0', nome: 'Rebels Autumn Meet', data: plus(-40), ora: '16:00', luogo: 'Area Eventi, Sacile', prezzo: 5, prezzoScarichi: 5,
    chiuse: true, locandina: '', info: '', instagram: 'revveduprebels', fotografi: 'https://drive.google.com/drive/folders/DEMOFOLDERxxxxxxxxxx', classifica: 'fine', contest: 'fine', r: 'pubr0', archiviato: true },
};
const pub = e => { const o = Object.assign({}, e); o.classificaLive = e.classifica === 'live'; o.votoAttivo = e.contest === 'voto'; if (e.archiviato) o.chiuse = true; return o; };
const lista = (admin) => Object.values(eventi).filter(e => admin || !e.archiviato).map(e => Object.assign(pub(e), { iscritti: e.id === 'ev1' ? rows.length : e.id === 'ev0' ? 38 : 4, creato: 1 }));
const chi = r => '@' + r.insta;
const classifica = () => rows.filter(r => r.scarichi).map(r => ({ chi: chi(r), auto: r.auto, db: r.db ? +r.db : null })).sort((a, b) => (b.db ?? -1) - (a.db ?? -1));
const KEYS = { ADMINKEY123: 'admin', INGKEY12345: 'ingresso', GARAKEY1234: 'gara' };


eventi.ev1.locandina = 'locandina.jpg'; eventi.ev0.fotografi = '';
function handle(p){
  const a = p.a, adm = true;
  if (a === 'chiavi') return { ok: true, chiavi: { ingresso: 'DEMOINGRESSO', gara: 'DEMOGARA' } };
  if (a === 'voti') return { ok: true, totale: 132, attivo: true, modo: 'voto', risultati: rows.filter(r => r.entrato).slice(0, 6).map((r, i) => ({ id: r.id, chi: chi(r), nome: r.nome, auto: r.auto, voti: [41, 33, 27, 18, 9, 4][i] })) };
  if (a === 'set') { const r = rows.find(x => x.id === p.id); if (r) { let v = p.v; const c = p.f; if (['entrato','pagato','scarichi','foto'].includes(c)) v = v === '1' || v === 1 || v === true; r[c] = v; if (c === 'entrato' && v && !r.ora) r.ora = new Date().toTimeString().slice(0,5); } return { ok: true }; }
  if (a === 'add') { const id = 'r' + rows.length; const v = Object.assign({}, p); delete v.a; delete v.k; delete v.e; rows.push(Object.assign({ id, cognome: '', entrato: false, pagato: false, scarichi: false, foto: false, ora: '', num: '', db: '', note: '', fotoAuto: '' }, v)); return { ok: true, id }; }
  if (a === 'evento' || a === 'elimina') return { ok: true, eventi: lista(adm) };
  const evx = eventi[p.e] || eventi.ev1;
  return { ok: true, ruolo: 'admin', rows: evx.id === 'ev1' ? rows : [], foglio: 'Evento demo', evento: evx.id, cfg: pub(evx), eventi: lista(adm),
    colonne: ['id','nome','cognome','auto','targa','insta','gruppo','entrato','pagato','scarichi','foto','ora','num','db','note','fotoAuto'] };
}
window.DEMO = { handle: p => JSON.parse(JSON.stringify(handle(p))) };
})();
