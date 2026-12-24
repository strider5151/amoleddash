'use strict';
/* =====================================================================
   Karussell: je eingeschaltetem Modul eine Vollbildseite mit mehr Infos
   ===================================================================== */
const modulDef = id => CONFIG.module.find(m => m.modul === id);
const langDatum = d => `${TAGE[d.getDay()]}, ${d.getDate()}. ${MONATE[d.getMonth()]}`;
const kommende = () => (DATEN.termine || []).filter(t => !t.ganztag && new Date(t.start) > new Date());
const tagKurz = d => gleicherTag(d, new Date()) ? '' : TAGE[d.getDay()].slice(0, 2).toUpperCase();

/* Modi: eingebaute (CONFIG.profile) plus Änderungen und eigene aus dem Zahnrad (EINST.modi) */
function modiAlle(){
  const m = {};
  for (const [id, p] of Object.entries(CONFIG.profile)) m[id] = Object.assign({}, p, EINST.modi[id] || {});
  for (const [id, p] of Object.entries(EINST.modi)) if (!CONFIG.profile[id]) m[id] = Object.assign({ name: id, seiten: [] }, p, { eigen: true });
  return m;
}
/* Welcher Modus gilt?
   1. Kalender: ganztägig „Urlaub“ → Urlaub · ganztägig „Modus <Name>“ → dieser Modus · Tag mit „Arbeit“ / „Zur Arbeit fahren“ → Arbeit · sonst frei.
   2. Von Hand (Alexa-Befehl oder Zahnrad, EINST.hand) geht vor, bis sich die Kalenderlage ändert (neuer Termin, neuer Arbeitstag,
      Urlaub beginnt/endet). Danach bestimmt wieder der Kalender. Ohne Kalenderangabe gilt Standard. */
const kalenderBereit = () => Array.isArray(DATEN.termine);
function modusPerName(n){
  const x = String(n).toLowerCase().trim(), alle = modiAlle();
  return Object.keys(alle).find(id => id === x || String(alle[id].name).toLowerCase() === x) || null;
}
let lageMemo = null;
function kalenderLage(ohneUrlaub = false){
  const mk = Math.floor(Date.now() / 1000) + '|' + ohneUrlaub + '|' + JSON.stringify(EINST.modi).length;
  if (!lageMemo || lageMemo.k !== mk || lageMemo.t !== DATEN.termine) lageMemo = { k: mk, t: DATEN.termine, v: kalenderLageNeu(ohneUrlaub) };
  return lageMemo.v;
}
function kalenderLageNeu(ohneUrlaub){
  if (!kalenderBereit() || DATEN.demo) return { id: null, key: 'frei', grund: 'kein Kalender' };
  const u = !ohneUrlaub && urlaubTermin();
  if (u) return { id: 'urlaub', key: 'urlaub|' + u.start, grund: `ganztägig „${u.titel}“` };
  const mt = ganztagJetzt(s => { const x = s.match(/^\s*modus\s+(.+?)\s*$/i); return !!x && !!modusPerName(x[1]) && (!ohneUrlaub || modusPerName(x[1]) !== 'urlaub'); });
  if (mt) { const id = modusPerName(mt.titel.match(/^\s*modus\s+(.+?)\s*$/i)[1]); return { id, key: 'modus|' + id + '|' + mt.start, grund: `ganztägig „${mt.titel}“` }; }
  const n = new Date(), p = tagesPlan(n, modulDef('abfahrt').optionen);
  if (p.arbeit || p.fahren) return { id: 'arbeit', key: 'arbeit|' + n.toDateString(), grund: 'Arbeitstag (Termin „Arbeit“)' };
  return { id: null, key: 'frei', grund: 'kein Urlaub, kein Arbeitstag' };
}
function setzeHand(id, bisKalenderwechsel = false){
  // key null = gilt, bis umgeschaltet wird; key gesetzt (nur „Urlaub aus“) = gilt bis zum nächsten Wechsel der Kalenderlage
  EINST.hand = id ? { id, key: bisKalenderwechsel && kalenderBereit() && !DATEN.demo ? kalenderLage().key : null, seit: Date.now() } : null;
  EINST.fest = null; KARUSSELL.id = null;
}
const OHNE_URLAUB = '@ohne-urlaub';   // „Urlaub aus“ kam vor dem Kalender: wird beim ersten Abruf aufgelöst
function aktiverModusId(){
  const alle = modiAlle(), h = EINST.hand;
  if (devSim().modus && alle[devSim().modus]) return devSim().modus;   // Vorschau: nur lokal, nie als gemeinsame Handwahl
  if (!kalenderBereit() || devDemo()) {  // Kalender noch nicht geladen (direkt nach dem Neuladen) oder Demo-Daten: letzten Stand weiterzeigen, nichts ändern
    if (h && alle[h.id]) return h.id;
    const z = EINST.zuletztModus;
    return z && alle[z] && !(h && h.id === OHNE_URLAUB && z === 'urlaub') ? z : 'standard';
  }
  const k = kalenderLage();
  if (h && h.id === OHNE_URLAUB) {
    EINST.hand = urlaubTermin() ? { id: kalenderLage(true).id || 'standard', key: k.key } : null; schreibEinst(EINST);
    return aktiverModusId();
  }
  if (h && alle[h.id] && (h.key === null || h.key === k.key)) return merkeModus(h.id);   // Handwahl gilt, bis umgeschaltet wird (Befehl, Zahnrad, „auto“/„kalender“)
  if (h && alle[h.id]) { EINST.hand = null; schreibEinst(EINST); }                         // nur „Urlaub aus“: Kalenderlage hat gewechselt
  // Modus, den nur ein anderes Gerät kennt (eigener Modus von dort): hier nach Kalender zeigen, die Wahl aber nicht löschen –
  // sonst ginge „keine Wahl“ als neuester Stand an alle Geräte zurück und überschriebe das andere Gerät.
  return merkeModus(k.id && alle[k.id] ? k.id : 'standard');
}
function merkeModus(id){ if (EINST.zuletztModus !== id) { EINST.zuletztModus = id; schreibEinst(EINST); } return id; }
const profilDef = () => modiAlle()[aktiverModusId()];
const toArr = x => Array.isArray(x) ? x : (x ? [x] : []);
const folie = (inner, klasse = '') => `<div class="k-fit"><div class="k-in ${klasse}">${inner}</div></div>`;
const dauerHtml = min => min < 60 ? `<b>${min}</b><small>Min</small>`
  : `<b>${Math.floor(min / 60)}</b><small>Std</small> <b>${min % 60}</b><small>Min</small>`;
const textFolie = (label, text, s, klasse = 'kz-weiss') =>
  ({ h: folie(`<div class="k-label">${label}</div><div class="kz-t kz-frei ${klasse}">${esc(text)}</div>`), s });

/* Losfahren / Aufstehen: gleiche Logik wie das Modul, aber als Daten */
/* Zahnrad-Werte gehen vor CONFIG */
function spaetestCfg(){
  const c = CONFIG.module.find(m => m.modul === 'abfahrt').optionen.spaetest, e = EINST.sp || {};
  return { an: e.an ?? c.an, fussMin: e.fuss ?? c.fussMin, pufferMin: e.puffer ?? c.pufferMin, rundenMin: e.runden ?? c.rundenMin };
}
/* Späteste Abfahrt aus Arbeitsbeginn und aktueller Fahrzeit; ohne Fahrzeit (kein TomTom, zu alt) gilt der Kalendertermin „Zur Arbeit fahren“ */
function fahrenZeit(heute){
  const c = spaetestCfg(), f = DATEN.fahrt;
  if (!c.an || !heute.arbeit || !f || Date.now() - f.stand > 2 * 3600e3) return heute.fahren;
  let min = Math.ceil(f.sek / 60) + c.fussMin;
  if (c.rundenMin > 0) min = Math.ceil(min / c.rundenMin) * c.rundenMin;
  return new Date(+heute.arbeit - (c.pufferMin + min) * 60000);
}
function abfahrtInfo(opt){
  if (devSim().fenster) { const z = new Date(Date.now() + 38 * 60000); return { label: 'Zur Arbeit fahren', zeit: z, rest: 38, wecken: false, klasse: '' }; }
  if (!DATEN.termine) return null;
  const n = new Date(), heute = tagesPlan(n, opt), m = new Date(n); m.setDate(n.getDate() + 1);
  const fahren = fahrenZeit(heute);
  const start = heute.routine || (fahren && new Date(fahren - 90 * 60000));
  const ende = heute.arbeit || (fahren && new Date(+fahren + 60 * 60000));
  if (fahren && start && n >= start && n < ende) {
    const rest = Math.ceil((fahren - n) / 60000);
    return { label: 'Zur Arbeit fahren', zeit: fahren, rest, wecken: false, klasse: rest <= 5 ? 'jetzt' : rest <= 15 ? 'bald' : '' };
  }
  let wecken = null;
  if (heute.routine && n < heute.routine && heute.routine.getHours() < 12) wecken = heute.routine;
  else if (n.getHours() * 60 + n.getMinutes() >= minDesTages(opt.aufstehenAb)) wecken = tagesPlan(m, opt).routine;
  if (!wecken) return null;
  return { label: 'Aufstehen in', zeit: wecken, rest: Math.ceil((wecken - n) / 60000), wecken: true, klasse: '' };
}

/* Schlafenszeit zur nächsten Routine; null = keine Routine bekannt oder Fenster vorbei */
function schlafCfg(){ const e = EINST.schlaf || {}; return { stunden: e.stunden ?? CONFIG.schlafen.stunden, fensterMin: e.fenster ?? CONFIG.schlafen.fensterMin, ps5: !!e.ps5 }; }
/* Wochenübersicht: Montag bis Freitag der kommenden Woche, nur am Sonntagabend (Apps Script liefert `woche`) */
const WOCHE_INTERN = ['morgen routine', 'zur arbeit fahren', 'schlafen gehen!', 'schlafen gehen'];
function wochenTage(){
  const n = new Date(), mo = new Date(n.getFullYear(), n.getMonth(), n.getDate() + (((8 - n.getDay()) % 7) || 7));
  let quelle = DATEN.woche;
  if ((devSim().woche || devDemo()) && (!Array.isArray(quelle) || !quelle.length)) {         // Vorschau ohne echte Daten: Beispielwoche
    const t = (i, h, m) => new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + i, h, m).toISOString();
    quelle = [{ titel: 'Arbeit', start: t(0, 8, 0), ende: t(0, 16, 30) }, { titel: 'Arbeit', start: t(1, 9, 0), ende: t(1, 17, 0) }, { titel: 'Zahnarzt', start: t(1, 17, 30), ende: t(1, 18, 0) },
      { titel: 'Urlaub', ganztag: true, start: t(2, 0, 0), ende: t(4, 0, 0) }, { titel: 'Arbeit', start: t(4, 8, 0), ende: t(4, 15, 0) }, { titel: 'Sport', start: t(4, 18, 0), ende: t(4, 19, 0) }];
  }
  if (!Array.isArray(quelle) || (DATEN.demo && !devSim().woche && !devDemo())) return null;
  const arbeit = (modulDef('abfahrt').optionen.arbeit || ['Arbeit']).map(x => x.toLowerCase());
  return [0, 1, 2, 3, 4].map(i => {
    const tag = new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + i);
    const morgen = new Date(tag.getFullYear(), tag.getMonth(), tag.getDate() + 1);
    const ev = quelle.filter(t => (t.ganztag ? new Date(t.start) < morgen && new Date(t.ende) > tag : gleicherTag(new Date(t.start), tag)) && !WOCHE_INTERN.includes(String(t.titel).toLowerCase()));
    const ganz = ev.filter(t => t.ganztag).map(t => String(t.titel));
    const zeit = ev.filter(t => !t.ganztag).sort((a, b) => new Date(a.start) - new Date(b.start));
    const a = zeit.find(t => arbeit.includes(String(t.titel).toLowerCase()));
    return { tag, ganz, arbeit: a ? hm(new Date(a.start)) + '–' + hm(new Date(a.ende)) : '' };
  });
}
function schlafInfo(){
  if (!DATEN.termine) return null;
  const opt = modulDef('abfahrt').optionen, c = schlafCfg(), n = new Date(), m = new Date(n); m.setDate(n.getDate() + 1);
  const heute = tagesPlan(n, opt), r = (heute.routine && n < +heute.routine + 3600e3 && heute.routine.getHours() < 12) ? heute.routine : tagesPlan(m, opt).routine;
  if (!r) return null;
  if (alleUrlaube().some(u => tageBis(u.von) <= tageBis(r) && tageBis(r) <= tageBis(u.bis))) return null;   // Urlaub am Tag der Routine
  const zeit = new Date(+r - c.stunden * 3600e3), rest = Math.ceil((zeit - n) / 60000);
  if (n >= +zeit + c.fensterMin * 60000 || n >= r) return null;
  return { zeit, rest, klasse: rest <= 5 ? 'jetzt' : rest <= 15 ? 'bald' : '' };
}
