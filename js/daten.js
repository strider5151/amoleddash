'use strict';
/* =====================================================================
   DATEN – werden von den Modulen gemeinsam genutzt
   ===================================================================== */
const DATEN = { wetter: null, termine: null, fahrt: null, demo: false, fehler: {} };

/* ---------- Entwickler-Modus: Vorschau-Situationen, nur lokal (EINST.dev), nie über das Apps Script geteilt, schaltet sich nach 2 Std. aus ---------- */
const devAn = () => !!(EINST.dev && EINST.dev.an);
const devSim = () => devAn() ? (EINST.dev.sim || {}) : {};
/* Demo-Daten: Wetter, Termine, Urlaub, Woche, Fahrzeit, Akku, Countdown mit Beispielwerten, damit alle Module und Seiten gefüllt sind */
const devDemo = () => devAn() && EINST.dev.demo !== false;
const DEVSTAND = { war: false, minute: -1 };
function demoWetter(){
  const n = new Date(), t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()), tag = d => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
  const h = { time: [], temperature_2m: [], weather_code: [], is_day: [], precipitation_probability: [] };
  for (let i = 0; i < 48; i++) {
    const d = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate(), i), st = d.getHours();
    h.time.push(tag(d) + 'T' + zwei(st) + ':00'); h.temperature_2m.push(Math.round(4 + 5 * Math.sin((st - 9) / 24 * 2 * Math.PI)));
    h.weather_code.push(st % 8 < 3 ? 0 : st % 8 < 6 ? 2 : 61); h.is_day.push(st >= 8 && st < 17 ? 1 : 0); h.precipitation_probability.push(st % 8 < 6 ? 5 : 60);
  }
  const m = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + 1);
  return { current: { temperature_2m: 4, apparent_temperature: 1, relative_humidity_2m: 78, weather_code: 2, is_day: n.getHours() >= 8 && n.getHours() < 17 ? 1 : 0, wind_speed_10m: 14 }, hourly: h,
    daily: { time: [tag(t0), tag(m)], sunrise: [tag(t0) + 'T08:15', tag(m) + 'T08:16'], sunset: [tag(t0) + 'T16:45', tag(m) + 'T16:46'], temperature_2m_min: [1, 0], temperature_2m_max: [8, 6], precipitation_probability_max: [30, 60], weather_code: [2, 61] } };
}
function devDaten(){
  if (!devDemo()) {
    if (!DEVSTAND.war) return;
    DEVSTAND.war = false; DATEN.demo = false; DATEN.termine = null; DATEN.urlaube = null; DATEN.woche = null; DATEN.fahrt = null; fensterWar = false;
    if (DATEN.wetterDemo) { DATEN.wetter = null; DATEN.wetterDemo = false; }
    holeWetter(); holeTermine(); return;
  }
  DEVSTAND.war = true;
  const min = Math.floor(Date.now() / 60000);
  if (DEVSTAND.minute !== min || !DATEN.demo) { DEVSTAND.minute = min; DATEN.termine = demoTermine(true); DATEN.demo = true; DATEN.urlaube = DATEN.termine.filter(t => t.ganztag); }
  if (!DATEN.wetter || DATEN.wetterDemo) { DATEN.wetter = demoWetter(); DATEN.wetterDemo = true; }
  DATEN.fahrt = { sek: 1680, stauMin: 7, meter: 21000, stand: Date.now() };
  delete DATEN.fehler.wetter; delete DATEN.fehler.kalender; delete DATEN.fehler.fahrt;
}
function devPruefen(){
  if (devAn() && Date.now() > (EINST.dev.bis || 0)) { EINST.dev = { an: false, sim: {}, bis: 0 }; schreibEinst(EINST); toast('Entwickler-Modus automatisch aus'); }
  document.body.classList.toggle('dev', devAn());
  const b = $('#devBadge'), t = devAn() ? 'ENTWICKLER' + (EINST.dev.titel ? ' · ' + EINST.dev.titel : '') : '';
  if (b.textContent !== t) b.textContent = t;
}

/* ---------- Fehler: Klartext, Hinweis, Lösung; Log im Zahnrad (ohne Adressen/Schlüssel) ---------- */
const FEHLER_SEIT = {};
function fehlerInfo(q, roh){
  const r = String(roh || ''), netz = /failed to fetch|networkerror|load failed|network request failed|timeout|timed out|abort/i.test(r), http = (r.match(/HTTP (\d+)/) || [])[1];
  const x = (titel, hinweis) => ({ titel, hinweis });
  if (q === 'wetter') return netz ? x('Wetter nicht erreichbar', 'Kein Internet oder Wetterdienst gestört. Neuer Versuch jede Minute.')
    : http ? x('Wetterdienst meldet Fehler (' + http + ')', 'Meist kurz. Wird jede Minute neu versucht.') : x('Wetter: unbekannter Fehler', 'Meldung dem Entwickler nennen: ' + r);
  if (q === 'kalender') return /json|unexpected/i.test(r) ? x('Kalender: keine gültige Antwort', 'Google antwortet mit einer Webseite statt Daten. Zugriff „Jeder“ prüfen, Apps Script neu bereitstellen.')
    : /token/i.test(r) ? x('Kalender: Token falsch', 'Token im Zahnrad prüfen, er muss zum Apps Script passen.')
    : netz ? x('Kalender nicht erreichbar', 'WLAN prüfen; sonst Adresse (…/exec) im Zahnrad prüfen oder das Apps Script neu bereitstellen.')
    : http ? x('Kalender antwortet mit Fehler (' + http + ')', 'Apps Script: Bereitstellungen verwalten → Bearbeiten → Version „Neu“; Zugriff „Jeder“.') : x('Kalender: unbekannter Fehler', 'Meldung dem Entwickler nennen: ' + r);
  if (q === 'fahrt') return r === 'KONFIG' ? x('Fahrzeit nicht eingerichtet', 'TomTom-Schlüssel, Ziel und Start (oder Standort) im Zahnrad oder Apps Script eintragen.')
    : /abgelehnt/i.test(r) ? x('Fahrzeit: Schlüssel abgelehnt', 'TomTom-Schlüssel im Zahnrad oder Apps Script prüfen.')
    : /adresse/i.test(r) ? x('Fahrzeit: Adresse nicht gefunden', 'Start oder Ziel genauer eintragen (Straße, Ort) oder als „Breite,Länge“.')
    : http === '429' ? x('Fahrzeit: Tageslimit erreicht', 'Das kostenlose TomTom-Kontingent ist aufgebraucht, morgen wieder.')
    : netz ? x('Fahrzeit nicht erreichbar', 'Internet prüfen. Neuer Versuch jede Minute.') : x('Fahrzeit: unbekannter Fehler', 'Meldung dem Entwickler nennen: ' + r);
  return x(q + ': Fehler', r);
}
function meldeFehler(q, roh){
  const neu = DATEN.fehler[q] !== roh;
  DATEN.fehler[q] = roh; FEHLER_SEIT[q] = FEHLER_SEIT[q] || Date.now();
  if (!neu) return;
  const l = EINST.fehlerLog = (EINST.fehlerLog || []).concat({ t: Date.now(), q, roh: String(roh).slice(0, 120) }).slice(-20);
  try { schreibEinst(EINST); } catch(e) {}
}
/* Auf dem Bildschirm erst, wenn ein Fehler 3 Minuten anhält (kurze Aussetzer, WLAN-Wechsel) */
function sichtbareFehler(){
  for (const k of Object.keys(FEHLER_SEIT)) if (!DATEN.fehler[k]) delete FEHLER_SEIT[k];
  if (devSim().fehler) return ['wetter', 'kalender'].map(q => Object.assign({ q }, fehlerInfo(q, 'Failed to fetch')));
  return Object.entries(DATEN.fehler).filter(([q]) => Date.now() - (FEHLER_SEIT[q] || Date.now()) >= 180000 || devAn())
    .map(([q, roh]) => Object.assign({ q }, fehlerInfo(q, roh)));
}

let wetterNeu = null, termineNeu = null, termineNr = 0;
async function holeWetter(){
  clearTimeout(wetterNeu);
  if (istAbwesend()) return;
  const o = ortCfg();
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${o.lat}&longitude=${o.lon}`
    + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m'
    + '&hourly=temperature_2m,precipitation_probability,weather_code,is_day'
    + '&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,weather_code'
    + `&timezone=${encodeURIComponent(o.tz)}&forecast_days=2`;
  try {
    DATEN.wetter = await holeJson(u); DATEN.wetterDemo = false;
    delete DATEN.fehler.wetter;
  } catch(e) {
    if (!devDemo()) meldeFehler('wetter', e.message);
    wetterNeu = setTimeout(holeWetter, 60000);          // z. B. WLAN nach Neustart noch nicht da
  }
  zeichneAlles();
}

function demoTermine(voll){
  const j = new Date(), t = (tage, h, m) => { const d = new Date(j); d.setDate(d.getDate() + tage); d.setHours(h, m, 0, 0); return d; };
  const bald = new Date(j.getTime() + 38 * 60000); bald.setSeconds(0, 0);
  const iso = d => d.toISOString();
  return [
    { titel: 'Zur Arbeit fahren', start: iso(bald), ende: iso(new Date(bald.getTime() + 45 * 60000)) },
    { titel: 'Meeting Showroom', start: iso(new Date(bald.getTime() + 75 * 60000)), ende: iso(new Date(bald.getTime() + 135 * 60000)), ort: 'Ort A' },
    { titel: 'Zahnarzt', start: iso(t(1, 9, 30)), ende: iso(t(1, 10, 15)), ort: 'Ort B', fahrtMin: 14 },
    { titel: 'Paket abholen', start: iso(t(1, 17, 0)), ende: iso(t(1, 17, 30)) },
    { titel: 'Müll rausstellen', start: iso(t(1, 0, 0)), ende: iso(t(2, 0, 0)), ganztag: true },
  ].concat(voll ? [
    { titel: 'Arbeit', start: iso(new Date(bald.getTime() + 47 * 60000)), ende: iso(new Date(bald.getTime() + 47 * 60000 + 8.5 * 3600e3)) },
    { titel: 'Morgen Routine', start: iso(t(1, 6, 30)), ende: iso(t(1, 7, 30)) },
    { titel: 'Arbeit', start: iso(t(1, 8, 0)), ende: iso(t(1, 16, 30)) },
    { titel: 'Urlaub', start: iso(t(21, 0, 0)), ende: iso(t(28, 0, 0)), ganztag: true },
  ] : []);
}

async function holeTermine(){
  clearTimeout(termineNeu);
  if (istAbwesend()) return;
  const url = kalUrl(), nr = ++termineNr;
  if (!url || !kalToken()) { DATEN.termine = demoTermine(); DATEN.demo = true; delete DATEN.fehler.kalender; zeichneAlles(); return; }
  try {
    const j = await holeJson(mitToken(url), 45);
    if (nr !== termineNr) return;                 // inzwischen lief ein neuerer Abruf
    if (j.fehler) throw new Error(j.fehler);
    DATEN.termine = j.termine || []; DATEN.urlaube = Array.isArray(j.urlaube) ? j.urlaube : null; DATEN.fotos = Array.isArray(j.fotos) ? j.fotos : null; DATEN.woche = Array.isArray(j.woche) ? j.woche : null; DATEN.demo = false;
    if ('hand' in j) {                            // Apps Script mit gemeinsamem Modus (ab v0.2.0)
      if (j.hand && j.hand.t > EINST.handT) uebernimmHand(j.hand);
      else if (EINST.handOffen) teileHand();
    }
    if (j.fahrt && JSON.stringify(j.fahrt) !== JSON.stringify(fernFahrt)) { fernFahrt = j.fahrt; holeFahrt(); }
    delete DATEN.fehler.kalender;
  } catch(e) {
    if (nr !== termineNr) return;
    meldeFehler('kalender', e.message);
    termineNeu = setTimeout(holeTermine, 60000);
  }
  zeichneAlles();
}

/* ---------- Gemeinsamer Modus: alle Geräte mit derselben Kalender-Adresse schalten mit ----------
   Jede Änderung von EINST.hand (Befehl, Zahnrad, Ablauf) geht mit Zeitpunkt ans Apps Script.
   Beim Kalenderabruf kommt der Stand zurück; ist er neuer als der eigene, wird er übernommen. */
function pruefeHandSync(){
  const s = JSON.stringify(EINST.hand);
  if (s === EINST.handStand) return;
  EINST.handStand = s; EINST.handT = Math.max(Date.now(), EINST.handT + 1); EINST.handOffen = true; schreibEinst(EINST);   // immer neuer als der zuletzt gesehene Stand (Uhren der Geräte gehen nie ganz gleich)
  teileHand();
}
let handSendet = false;
async function teileHand(){
  const url = kalUrl();
  if (!url || !kalToken() || handSendet) return;
  handSendet = true;
  const t = EINST.handT, daten = JSON.stringify({ hand: EINST.hand, t });
  try {
    const j = await holeJson(mitToken(url) + '&hand=' + encodeURIComponent(daten), 45);
    if (j.ok && EINST.handT === t) { EINST.handOffen = false; schreibEinst(EINST); }
  } catch(e) { /* nächster Kalenderabruf versucht es wieder */ }
  finally { handSendet = false; }
  if (EINST.handOffen && EINST.handT !== t) teileHand();   // während des Sendens schon wieder geändert
}
function uebernimmHand(r){
  const q = r.hand, vorher = aktiverModusId();
  const h = q && typeof q.id === 'string'
    ? Object.assign({ id: q.id, key: typeof q.key === 'string' ? q.key : null, seit: q.seit || r.t }, q.weiter ? { weiter: true } : {}) : null;
  EINST.hand = h; EINST.handT = r.t; EINST.handOffen = false; EINST.handStand = JSON.stringify(h);
  if (h && h.id === 'urlaub' && vorher !== 'urlaub') EINST.urlaubAn = {};   // neuer Urlaub: Übersicht wieder mit Uhr + Wetter
  schreibEinst(EINST);
  const jetzt = aktiverModusId();
  if (jetzt !== vorher) {
    KARUSSELL.id = null; KARUSSELL.seit = 0; KARUSSELL.ziel = null;
    EINST.fremd = { zeit: Date.now(), name: modiAlle()[jetzt].name }; schreibEinst(EINST);
    platziereModule(); toast('✓ Modus ' + modiAlle()[jetzt].name + ' (von einem anderen Gerät)', 5000);
  }
}

/* Nächste Abfahrt aus den Terminen berechnen */
function naechsteAbfahrt(opt){
  if (!DATEN.termine) return null;
  const jetzt = Date.now(), grenze = jetzt + opt.vorlaufStunden * 3600e3;
  const titel = (opt.titel || []).map(s => s.toLowerCase());
  let best = null;
  for (const t of DATEN.termine) {
    if (t.ganztag) continue;
    const start = new Date(t.start).getTime();
    let abfahrt = null, art;
    if (titel.includes(String(t.titel).toLowerCase())) { abfahrt = start; art = 'titel'; }
    else if (t.fahrtMin) { abfahrt = start - (t.fahrtMin + opt.pufferMin) * 60000; art = 'fahrt'; }
    if (abfahrt === null || abfahrt < jetzt - 5 * 60000 || abfahrt > grenze) continue;
    if (!best || abfahrt < best.abfahrt) best = { abfahrt, art, termin: t };
  }
  return best;
}

/* Tagesplan aus dem Kalender: Beginn von Routine, Losfahren und Arbeit je Tag.
   Wird auf dem Gerät gemerkt, weil beendete Termine nicht mehr geliefert werden. */
const PLAN_SPEICHER = 'opd.plan.v1';
let planMemo = null;
function tagesPlan(tag, opt){
  if (planMemo === null) { try { planMemo = JSON.parse(localStorage.getItem(PLAN_SPEICHER)) || {}; } catch(e) { planMemo = {}; } }
  const key = tag.toDateString(), plan = {};
  for (const [name, titel] of [['routine', opt.routine], ['fahren', opt.titel], ['arbeit', opt.arbeit]]) {
    const gesucht = (titel || []).map(s => s.toLowerCase());
    const t = (DATEN.termine || []).find(x => !x.ganztag && gesucht.includes(String(x.titel).toLowerCase())
      && gleicherTag(new Date(x.start), tag));
    if (t) { plan[name] = t.start; plan[name + 'Ende'] = t.ende; }
  }
  // Gemerkt wird nur Beendetes (beendete Termine liefert der Kalender nicht mehr). Was noch läuft oder kommt, gilt nur, solange es im Kalender steht.
  const alt = planMemo[key] || {}, echt = kalenderBereit() && !DATEN.demo, jetzt = Date.now(), behalte = {};
  if (echt) for (const n of ['routine', 'fahren', 'arbeit'])
    if (alt[n] && new Date(alt[n + 'Ende'] || alt[n]) <= jetzt) { behalte[n] = alt[n]; if (alt[n + 'Ende']) behalte[n + 'Ende'] = alt[n + 'Ende']; }
  const neu = Object.assign({}, echt ? behalte : alt, plan);
  if (!DATEN.demo && JSON.stringify(neu) !== JSON.stringify(alt)) {
    planMemo[key] = neu;
    for (const k of Object.keys(planMemo)) if (Date.now() - new Date(k) > 3 * 864e5) delete planMemo[k];
    try { localStorage.setItem(PLAN_SPEICHER, JSON.stringify(planMemo)); } catch(e) {}
  }
  const als = v => v ? new Date(v) : null;
  return { routine: als(neu.routine), fahren: als(neu.fahren), arbeit: als(neu.arbeit), arbeitEnde: als(neu.arbeitEnde) };
}
/* Fahrzeit und Losfahren nur von „Morgen Routine“ bis Beginn von „Arbeit“ – danach bis zur nächsten Routine kein Thema */
let fensterWar = null;
function pruefeFahrtFenster(){
  const f = fahrtZeitfenster(), neu = f && fensterWar === false;
  fensterWar = f; if (neu) holeFahrt();
}
function fahrtZeitfenster(){
  if (devSim().fenster || devDemo()) return true;
  const opt = modulDef('abfahrt').optionen, n = new Date(), p = tagesPlan(n, opt);
  const beginn = p.routine || (p.fahren && new Date(p.fahren - 90 * 60000)) || (p.arbeit && new Date(p.arbeit - 3 * 3600e3));
  const ende = p.arbeit || (p.fahren && new Date(+p.fahren + 60 * 60000));
  return !!(beginn && ende && n >= beginn && n < ende);
}

/* ---------- Fahrzeit mit Verkehr (TomTom) ---------- */
const geoMemo = {};
let fernFahrt = {};          // Schlüssel/Start/Ziel aus dem Apps Script
/* Eintrag im Zahnrad geht vor, sonst gilt, was das Apps Script liefert */
const fahrtKonfig = () => ({ key: EINST.tomtom || fernFahrt.key || '',
  start: EINST.start || fernFahrt.start || '', ziel: EINST.ziel || fernFahrt.ziel || '' });
async function tomtomJson(url){
  try { return await holeJson(url); }
  catch(e) { throw /HTTP 40[13]/.test(e.message) ? new Error('TomTom-Schlüssel abgelehnt') : e; }
}
async function koordinate(adresse){
  const direkt = adresse.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);   // "50.7,7.1"
  if (direkt) return direkt[1] + ',' + direkt[2];
  if (!geoMemo[adresse]) {
    const j = await tomtomJson(`https://api.tomtom.com/search/2/geocode/${encodeURIComponent(adresse)}.json`
      + `?limit=1&countrySet=DE&key=${encodeURIComponent(fahrtKonfig().key)}`);
    const p = j.results && j.results[0] && j.results[0].position;
    if (!p) throw new Error('Adresse nicht gefunden');
    geoMemo[adresse] = p.lat + ',' + p.lon;
  }
  return geoMemo[adresse];
}
let fahrtNeu = null;
async function holeFahrt(){
  clearTimeout(fahrtNeu);
  const m = CONFIG.module.find(x => x.modul === 'fahrzeit');
  if (istAbwesend()) return;
  const k = fahrtKonfig();
  if (!m || !lage(m).an || !fahrtZeitfenster() || devSim().fenster || devDemo()) { delete DATEN.fehler.fahrt; return; }
  if (!k.key || !k.ziel || !(k.start || EINST.ort)) {     // ohne Start und Standort nie ab dem Platzhalter-Ort rechnen
    if (kalenderBereit()) meldeFehler('fahrt', 'KONFIG');  // vorher fehlen evtl. nur die Werte aus dem Apps Script
    return;
  }
  try {
    const von = k.start ? await koordinate(k.start) : ortCfg().lat + ',' + ortCfg().lon;
    const nach = await koordinate(k.ziel);
    const j = await tomtomJson(`https://api.tomtom.com/routing/1/calculateRoute/${von}:${nach}/json`
      + `?traffic=true&travelMode=car&computeTravelTimeFor=all&key=${encodeURIComponent(k.key)}`);
    const z = j.routes[0].summary;
    const ohne = z.noTrafficTravelTimeInSeconds ?? (z.travelTimeInSeconds - (z.trafficDelayInSeconds || 0));
    DATEN.fahrt = { sek: z.travelTimeInSeconds, stauMin: Math.max(0, Math.round((z.travelTimeInSeconds - ohne) / 60)), meter: z.lengthInMeters, stand: Date.now() };
    delete DATEN.fehler.fahrt;
  } catch(e) {
    meldeFehler('fahrt', e.message);
    fahrtNeu = setTimeout(holeFahrt, 60000);
  }
  zeichneAlles();
}
