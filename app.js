'use strict';
/* =====================================================================
   CONFIG – alles, was du selbst anpassen willst
   ===================================================================== */
const CONFIG = {
  version: '0.46.0 · 22.12.2026',
  // Letzte Änderungen für den Entwickler-Modus (Zahnrad ganz oben). Neueste zuerst, die letzten 3 werden gezeigt.
  // sim = Vorschau, die nur lokal und zeitlich begrenzt gilt (modus, fenster = Losfahr-Zeitfenster, woche = Sonntagabend, fehler, seite)
  aenderungen: [
    { v: '0.46.0', titel: 'Zahnrad in Gruppen', text: 'Einklappbare Abschnitte, Sicherung (Export/Import), Standort einstellbar', sim: {} },
    { v: '0.46.0', titel: 'Ruhige Anzeige & Strom sparen', text: 'Schalter „Ruhige Anzeige“, Schnee aus bei leerem Akku, bei Stromverlust keine Animationen', sim: {} },
    { v: '0.45.0', titel: 'Losfahren-Overlay unten rechts', text: 'Zwei Zeilen (Auto + Uhrzeit, darunter „in x Min.“); entfällt, wo das Modul/die Seite Losfahren schon zu sehen ist', sim: { modus: 'arbeit', fenster: true, seite: 'uhr' } },
    { v: '0.44.0', titel: 'Entwickler-Modus mit Demo-Daten', text: 'Alle Schalter oben nutzbar, alle Module mit Beispielwerten gefüllt', sim: { modus: 'arbeit' } },
    { v: '0.44.0', titel: 'Übersicht: Uhr und Wetter größer', text: 'Ohne Module unten füllen Wetter und Uhr die Breite', sim: { modus: 'urlaub', seite: 'uebersicht' } },
    { v: '0.43.0', titel: 'Wochenübersicht in Spalten', text: 'Tag · Uhrzeit · Termin; ganztägig ohne Uhrzeit; nur Arbeit, Urlaub, frei', sim: { modus: 'arbeit', woche: true, seite: 'woche' } },
    { v: '0.43.0', titel: 'Fehlerbalken als Overlay', text: 'Größer, schiebt nichts mehr, liegt über der Seite', sim: { fehler: true, seite: 'uhr' } },
    { v: '0.43.0', titel: 'Losfahren überall', text: 'Größer, durchsichtiger, in jeder Ansicht außer Nacht (auch Übersicht)', sim: { modus: 'arbeit', fenster: true, seite: 'uebersicht' } },
    { v: '0.42.0', titel: 'Losfahren als Overlay', text: 'Groß, unten links, durchscheinend über jeder Seite', sim: { modus: 'arbeit', fenster: true, seite: 'uhr' } },
    { v: '0.42.0', titel: 'Fehlerbalken', text: 'Unten bis zu ¼ der Höhe, groß mit Hinweis', sim: { fehler: true, seite: 'uhr' } },
    { v: '0.42.0', titel: 'Wochenübersicht groß', text: 'Füllt den Bildschirm, Woche komplett sichtbar', sim: { modus: 'arbeit', woche: true, seite: 'woche' } },
    { v: '0.40.0', titel: 'Losfahren-Streifen', text: 'Rechts unten: Auto, Abfahrtszeit, „in x Min.“ (Arbeit, morgens)', sim: { modus: 'arbeit', fenster: true, seite: 'uhr' } },
    { v: '0.40.0', titel: 'Fehlerzeile mit Hinweis', text: 'Klartext, Grund und Lösung, links unten', sim: { fehler: true, seite: 'uhr' } },
    { v: '0.38.0', titel: 'Wochenübersicht Mo–Fr', text: 'Sonntagabend im Modus Arbeit', sim: { modus: 'arbeit', woche: true, seite: 'woche' } },
  ],
  ort: { name: 'Berlin', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' },   // nur Platzhalter; echter Standort im Zahnrad oder per Link #ort=Name,Breite,Länge

  // Google-Kalender über dein Apps Script (siehe apps-script.gs).
  // Kann auch im Zahnrad-Menü eingetragen werden (wird dann im Browser gespeichert).
  // Die Adresse darf öffentlich sein, ohne Token liefert sie nichts. Den Token NIE hier eintragen!
  kalender: { url: 'https://script.google.com/macros/s/AKfycbythDaAv2h36lXUe3nmRWogLnoJcw-bUBPCnSAcVwVcgpSumLLkLUVNfOAGxy4AGkaH/exec',
              token: '', aktualisierenMin: 5 },

  // Module wie beim MagicMirror. Das ist das Standard-Layout; im Zahnrad-Menü lässt sich
  // jedes Modul ein-/ausschalten und im Editor verschieben (wird auf dem Gerät gespeichert).
  // pos: o|m|u (oben, Mitte, unten) + l|m|r (links, Mitte, rechts)  ·  nacht: bleibt nachts sichtbar
  module: [
    { modul: 'uhr',     name: 'Uhrzeit & Datum', an: true,  pos: 'or', nacht: true,  optionen: { sekunden: false } },
    { modul: 'akku',    name: 'Akku immer zeigen', an: false, pos: 'ol', nacht: false, autoUnter: 30, optionen: { warnUnter: 15 } },   // unter 30 erscheint er von selbst
    { modul: 'wetter',  name: 'Wetter',          an: true,  pos: 'ol', nacht: false, optionen: { stunden: 4, schritt: 2, frostUnter: 5, goldenHourMin: 60 } },
    { modul: 'termine', name: 'Termine',         an: true,  pos: 'ur', nacht: false, optionen: { anzahl: 3, ganztaegig: false, ausblenden: [] } },
    { modul: 'abfahrt', name: 'Losfahren / Aufstehen', an: true, pos: 'ul', nacht: false, optionen: {
        vorlaufStunden: 14, pufferMin: 10, titel: ['Zur Arbeit fahren'],
        routine: ['Morgen Routine'], arbeit: ['Arbeit'],   // Kalender-Titel
        aufstehenAb: '19:00',                              // ab dann „Aufstehen in …“
        // Späteste Abfahrt = Arbeitsbeginn − Puffer − (Fahrzeit mit Verkehr + Fußweg), Summe auf Vielfache von rundenMin aufgerundet
        spaetest: { an: true, fussMin: 10, pufferMin: 5, rundenMin: 15 } } },
    { modul: 'fahrzeit', name: 'Fahrzeit mit Stau', an: true, pos: 'ul', nacht: false, optionen: { stauAbMin: 5, dichtAbMin: 15 } },
  ],

  // Anzeige: 'auto' | 'nacht' | 'karussell' | 'info' (Übersicht) – gilt, bis am Schalter etwas anderes gewählt wird
  standardModus: 'karussell',
  karussell: { sekunden: 13, wahl: [5, 8, 10, 13, 15, 20, 30, 60], autoTag: 'karussell',
    seiten: ['uhr', 'wetter', 'termine', 'abfahrt', 'fahrzeit', 'zitat', 'dank', 'positiv', 'kompliment', 'motivation', 'schlafen', 'woche', 'ps5', 'rahmen', 'countdown', 'foto', 'bild', 'uebersicht'],   // Foto, Bild und Übersicht bleiben immer die letzte Seite
    termine: 4, stunden: 3 },
  // Zusätzliche Karussell-Seiten (im Zahnrad abwählbar). abends = nur im Abendfenster.
  inhalte: {
    zitat:      { name: 'Zitat des Tages (mit QR-Code)', an: true },
    motivation: { name: 'Motivation', an: true },
    dank:       { name: 'Wofür bin ich heute dankbar?', an: true, abends: true },
    positiv:    { name: 'Was war heute positiv?', an: true, abends: true },
    kompliment: { name: 'Kompliment', an: true, abends: true },
    schlafen:   { name: 'Schlafen gehen in', an: true, abends: true },
    ps5:        { name: 'PS5 (Uhr + Schlafen gehen)', an: true },
    bild:       { name: 'Bild (Meme, Katze, Gaming)', an: true },
    foto:       { name: 'Eigenes Foto', an: true },
    woche:      { name: 'Wochenübersicht Mo–Fr (Sonntagabend)', an: true },
    rahmen:     { name: 'Bilderrahmen', an: true },
    countdown:  { name: 'Countdown', an: true },
    uebersicht: { name: 'Übersicht', an: true },
  },
  abend: { von: '20:00', bis: '02:00' },
  // Schlafen gehen = Beginn „Morgen Routine“ − Schlafdauer; ab da „Jetzt“ für die Fensterdauer
  schlafen: { stunden: 7.5, fensterMin: 60 },
  // Modi: Auswahl der Karussell-Seiten (im Zahnrad veränderbar, eigene Modi anlegbar). Befehl: #b=<id>
  //  datum: false = Uhr ohne Datum · termineHeute = nur heutige Termine, keine ganztägigen · aufstehenNur = bei „Aufstehen“ kein „Zur Arbeit fahren“
  profile: {
    standard: { name: 'Standard', seiten: ['uhr', 'wetter', 'termine', 'abfahrt', 'fahrzeit', 'zitat', 'motivation', 'dank', 'positiv', 'kompliment', 'schlafen', 'countdown', 'foto', 'bild', 'uebersicht'] },
    arbeit:   { name: 'Arbeit',   seiten: ['uhr', 'wetter', 'termine', 'abfahrt', 'fahrzeit', 'zitat', 'schlafen', 'woche', 'countdown', 'foto', 'bild', 'uebersicht'] },
    rahmen:   { name: 'Bilderrahmen', seiten: ['rahmen'] },   // Vollbild-Bilder im Wechsel; nachts gilt der normale Nachtmodus (nur Uhr)
    ps5:      { name: 'PS5',      seiten: ['ps5'], keineNacht: true },   // statisch: große Uhr + Schlafen gehen in, kein Karussell, kein Nachtmodus
    eigen:    { name: 'Eigen',    seiten: ['uhr', 'wetter', 'zitat'] },
    urlaub:   { name: 'Urlaub',   seiten: ['uhr', 'wetter', 'termine', 'abfahrt', 'zitat', 'motivation', 'dank', 'positiv', 'kompliment', 'countdown', 'foto', 'bild', 'uebersicht'],
                datum: false, termineHeute: true, aufstehenNur: true },
  },
  // QR-Code beim Zitat: führt auf t.html (gleiches Repo), dort Kopieren / Teilen
  teilen: { qr: true, url: 'https://strider5151.github.io/amoleddash/t.html',
            qrBibliothek: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js' },

  // Urlaubs-Schalter im Zahnrad: diese Module sind dann an, alle anderen erst nach Antippen
  // Er schaltet sich auch selbst, solange ein ganztägiger Kalendertermin mit diesem Wort läuft.
  urlaub: { module: ['uhr', 'wetter'], kalenderWort: 'Urlaub' },

  // Schnee: nur in diesen Monaten (12 = Dezember, 1 = Januar, 2 = Februar), im Zahnrad abschaltbar
  schnee: { monate: [12, 1, 2] },

  // OLED-Schutz
  pixelShift: { an: true, sekunden: 90, maxPx: 4, nachtMaxPx: 10 },   // nachts mehr, weil die große Uhr lange steht
  nacht: {
    von: '22:30',
    endeBeiTermin: ['Morgen Routine'],   // Nacht endet, wenn dieser Termin beginnt
    bis: '06:15',              // Ersatz, wenn es am Morgen keinen solchen Termin gibt
    helligkeit: 0.45,          // 1 = normal, 0.3 = sehr dunkel (schwarzes Overlay)
    abfahrtWeckt: 60,          // ohne Routine-Termin: so viele Minuten vor einer Abfahrt endet die Nacht
  },
  wetterAktualisierenMin: 15,
  fahrtAktualisierenMin: 5,     // TomTom-Abfrage (nur wenn das Modul an ist)
  updatePruefenMin: 10,        // sucht online nach einer neuen Version und lädt sie selbst

  // Automatik: Ladekabel ab (Strom zu Hause aus) = du bist weg
  strom: {
    an: true,
    schwarzNachMin: 2,         // so lange nach Stromverlust bis zum Abschalten
    spickenSek: 30,            // Antippen zeigt das Dashboard kurz wieder an
    bildschirmAus: true,       // in Fully Kiosk (JavaScript-Schnittstelle an): Display wirklich aus
  },
};

/* ---------- Einstellungen aus dem Zahnrad-Menü (localStorage) ---------- */
const SPEICHER = 'opd.einst.v1';
function ladeEinst(){ try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch(e){ return {}; } }
function schreibEinst(o){ try { localStorage.setItem(SPEICHER, JSON.stringify(o)); } catch(e){} }
const EINST = Object.assign({ url:'', token:'', pixel:null, sek:null, qr:null, modus:null, takt:null, tag:null, v16:false, v28:false, abwTest:false, urlaubAn:{}, urlaubKey:null,
  strom:null, tomtom:'', start:'', ziel:'', layout:{}, inhalte:{}, modi:{}, hand:null, handT:0, handOffen:false, zuletztModus:null, fest:null, festTag:null, nachtAus:0, zufall:false, letzterBefehl:null,
  ort:null, ruhig:false, schneeAkku:true, cdEvents:[], cdUrlaube:[], fehlerLog:[], dev:null, streifen:true, bild:null, bildGesehen:[], rahmen:null, schlaf:null, seitenMig:[], schnee:null, sp:null, cdEvent:true, cdUrlaub:true }, ladeEinst());
/* v0.22: alter Modus-Zustand (Urlaub-Schalter, Profil) wird durch EINST.hand ersetzt */
if (!EINST.v28) { if (EINST.hand) EINST.hand.key = null; EINST.v28 = true; schreibEinst(EINST); }   // v0.28: alte Handwahl läuft nicht mehr bei Kalenderwechsel ab
if (EINST.cdDatum) { EINST.cdEvents.push({ name: EINST.cdName || 'Event', von: EINST.cdDatum, bis: EINST.cdDatum }); schreibEinst(EINST); }   // v0.29: ein Event → Liste
delete EINST.cdName; delete EINST.cdDatum;
/* Neue Standard-Seiten (Countdown, Übersicht, Schlafen) auch in bereits im Zahnrad gespeicherten Modi ergänzen, einmalig je Seite */
{
  EINST.seitenMig = EINST.seitenMig || []; let neu = false;
  for (const id of ['countdown', 'uebersicht', 'schlafen', 'bild', 'foto', 'woche']) {
    if (EINST.seitenMig.includes(id)) continue;
    for (const [mid, o] of Object.entries(EINST.modi || {}))
      if (CONFIG.profile[mid] && CONFIG.profile[mid].seiten.includes(id) && Array.isArray(o.seiten) && !o.seiten.includes(id)) o.seiten.push(id);
    EINST.seitenMig.push(id); neu = true;
  }
  if (neu) schreibEinst(EINST);
}
for (const k of ['urlaub', 'urlaubIgnoriert', 'urlaubAus', 'profil', 'profilBis', 'vorModus']) delete EINST[k];
if (EINST.handStand === undefined) EINST.handStand = JSON.stringify(EINST.hand);   // v0.24: vorhandene Wahl nicht beim ersten Start hochladen

/* Einrichtungs-Link: …/amoleddash/#kal=<Apps-Script-Adresse>&token=<Token>
   speichert beides im Handy und entfernt es sofort wieder aus der Adresse. */
(function einrichtungsLink(){
  if (!/(kal|token|ort)=/.test(location.hash)) return;
  const p = new URLSearchParams(location.hash.slice(1));
  if (p.get('ort')) { const [name, lat, lon] = p.get('ort').split(','), la = parseFloat(lat), lo = parseFloat(lon); if (name && isFinite(la) && isFinite(lo)) EINST.ort = { name: name.trim(), lat: la, lon: lo }; }   // #ort=Name,Breite,Länge
  if (p.get('kal')) EINST.url = p.get('kal').trim();
  if (p.get('token')) EINST.token = p.get('token').trim();
  schreibEinst(EINST);
  history.replaceState(null, '', location.pathname + location.search);
})();
const ortCfg = () => Object.assign({}, CONFIG.ort, EINST.ort || {});
const kalUrl   = () => EINST.url   || CONFIG.kalender.url;
const kalToken = () => EINST.token || CONFIG.kalender.token;
const pixelAn  = () => EINST.pixel === null ? CONFIG.pixelShift.an : EINST.pixel;
const modus       = () => EINST.modus || CONFIG.standardModus;
const takt        = () => EINST.takt || CONFIG.karussell.sekunden;
const tagBeiAuto  = () => EINST.tag || CONFIG.karussell.autoTag;
const tagAnsicht  = () => modus() === 'auto' ? tagBeiAuto() : modus();
/* ab v0.16 ist das Karussell Standard: die frühere Wahl „Info“ einmalig zurücksetzen */
if (!EINST.v16) { if (EINST.modus === 'info') EINST.modus = null; EINST.v16 = true; schreibEinst(EINST); }
const stromAn     = () => EINST.strom === null ? CONFIG.strom.an : EINST.strom;
const lageNormal = m => Object.assign({ an: m.an, pos: m.pos, s: 1, sh: 1 }, EINST.layout[m.modul]);
/* Ein/Aus im Urlaub: eigene Liste, das normale Layout bleibt unberührt */
const imUrlaubAn = m => EINST.urlaubAn[m.modul] ?? CONFIG.urlaub.module.includes(m.modul);
/* Laufender ganztägiger Termin, dessen Titel zum Test passt */
function ganztagJetzt(test){
  if (DATEN.demo) return null;
  const jetzt = Date.now();
  return (DATEN.termine || []).find(t => t.ganztag && test(String(t.titel)) && new Date(t.start) <= jetzt && jetzt < new Date(t.ende)) || null;
}
function urlaubTermin(){
  const wort = new RegExp('\\b' + CONFIG.urlaub.kalenderWort + '\\b', 'i');
  return ganztagJetzt(s => wort.test(s));
}
/* Tage von heute (Mitternacht) bis zu einem Datum (Mitternacht), 0 = heute */
function tageBis(ziel){
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(ziel); b.setHours(0, 0, 0, 0);
  return Math.round((b - a) / 864e5);
}
const parseTag = t => new Date(t + 'T00:00:00');
const tagMonat = d => zwei(d.getDate()) + '.' + zwei(d.getMonth() + 1) + '.';
const zeitraum = (von, bis) => tagMonat(von) + (tageBis(bis) === tageBis(von) ? '' : '–' + tagMonat(bis));
/* Urlaube aus dem Kalender (ganztägig mit „Urlaub“; das Apps Script liefert sie weit voraus, ältere Skripte nur ca. 40 Stunden) */
function kalenderUrlaube(){
  if ((DATEN.demo && !devDemo()) || !DATEN.termine) return [];
  const wort = new RegExp('\\b' + CONFIG.urlaub.kalenderWort + '\\b', 'i');
  const quelle = Array.isArray(DATEN.urlaube) ? DATEN.urlaube : DATEN.termine.filter(t => t.ganztag);
  return quelle.filter(t => wort.test(String(t.titel)))
    .map(t => ({ name: String(t.titel), von: new Date(t.start), bis: new Date(new Date(t.ende) - 1) }))
    .sort((a, b) => a.von - b.von);
}
/* Kalender plus eigene Urlaube aus dem Zahnrad, nach Beginn sortiert */
const alleUrlaube = () => kalenderUrlaube()
  .concat((EINST.cdUrlaube || []).map(o => ({ name: o.name || 'Urlaub', von: parseTag(o.von), bis: parseTag(o.bis || o.von), eigen: true })))
  .sort((a, b) => a.von - b.von);
/* Nächster noch kommender Urlaub (der gerade laufende zählt nicht mehr) */
const naechsterUrlaub = () => alleUrlaube().find(u => tageBis(u.von) > 0) || null;
/* Die nächsten (oder gerade laufenden) Events aus der Zahnrad-Liste, höchstens zwei */
function eventCountdowns(){
  const l = (EINST.cdEvents && EINST.cdEvents.length) || !devDemo() ? EINST.cdEvents || [] : [{ name: 'Sommerfest', von: new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10) }];
  return l.map(o => ({ name: o.name || 'Event', von: parseTag(o.von), bis: parseTag(o.bis || o.von) }))
    .filter(o => tageBis(o.bis) >= 0).sort((a, b) => a.von - b.von).slice(0, 2).map(e => {
      const t = tageBis(e.von), rest = tageBis(e.bis);
      return { name: e.name, kopf: t > 0 ? 'Noch ' + t + (t === 1 ? ' Tag' : ' Tage') : t === 0 ? 'Heute' : rest === 0 ? 'Letzter Tag' : 'Läuft noch ' + rest + (rest === 1 ? ' Tag' : ' Tage') };
    });
}
const urlaubAktiv = () => aktiverModusId() === 'urlaub';
let urlaubWar = false;
function pruefeUrlaub(){
  const t = urlaubTermin();
  if (t && EINST.urlaubKey !== t.start) {             // neuer Urlaubstermin: wieder nur Uhr + Wetter
    EINST.urlaubKey = t.start; if (!(EINST.hand && EINST.hand.id === 'urlaub')) EINST.urlaubAn = {}; schreibEinst(EINST);
  }
  const u = urlaubAktiv();
  if (u !== urlaubWar) { urlaubWar = u; if (!u) holeFahrt(); }
}
const lage = m => { const l = lageNormal(m); if (urlaubAktiv()) l.an = imUrlaubAn(m); return l; };
/* sichtbar = eingeschaltet oder (Akku) Stand unter der Schwelle */
const sichtbar = m => lage(m).an || (devDemo() && m.modul === 'akku') || (!!m.autoUnter && STROM.akku !== null && STROM.akku * 100 < m.autoUnter);
const quer = () => innerWidth > innerHeight;
const massFeld = () => 's';        // nur Querformat (Hochformat wird nicht mehr unterstützt)
const imEditor = () => document.body.classList.contains('editor');

/* ---------- Hilfen ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const zwei = n => String(n).padStart(2, '0');
const hm = d => zwei(d.getHours()) + ':' + zwei(d.getMinutes());
const minDesTages = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const gleicherTag = (a, b) => a.toDateString() === b.toDateString();
const TAGE = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const MONATE = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];

/* =====================================================================
   Farbige Wetter-Icons (64er Raster), aus Bausteinen zusammengesetzt
   ===================================================================== */
const FARBE = { sonne:'#f7b733', strahl:'#f7b733', wolke:'#c9ced6', wolkeDunkel:'#8d939c', regen:'#4fa3f7',
                schnee:'#e8f2ff', blitz:'#ffd23f', mond:'#efe9d2', mondDunkel:'#2a2a2e', nebel:'#9aa0a8', abend:'#ff8a3d' };

/* Mondphase 0 … 1 (0 = Neumond, 0.5 = Vollmond), Referenz-Neumond 06.01.2000 18:14 UTC */
function mondphase(d = new Date()){
  const tage = (d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;
  return ((tage / 29.530588853) % 1 + 1) % 1;
}
/* Mond mit beleuchtetem Teil: Halbkreis + Ellipse als Schattengrenze */
function mondSvg(cx, cy, r, p){
  const k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r, zunehmend = p < 0.5;
  const oben = `${cx} ${cy - r}`, unten = `${cx} ${cy + r}`;
  // äußerer Rand auf der hellen Seite, dann Schattengrenze zurück
  const aussen = zunehmend ? 1 : 0;
  const innen  = zunehmend ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
  const hell = p > 0.03 && p < 0.97
    ? `<path d="M${oben} A${r} ${r} 0 0 ${aussen} ${unten} A${rx} ${r} 0 0 ${innen} ${oben}Z" fill="${FARBE.mond}"/>` : '';
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FARBE.mondDunkel}"/>${hell}`;
}
function sonneSvg(cx, cy, r){
  let s = '';
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, i1 = r * 1.35, i2 = r * 1.75;
    s += `<line x1="${(cx + Math.cos(a) * i1).toFixed(1)}" y1="${(cy + Math.sin(a) * i1).toFixed(1)}" x2="${(cx + Math.cos(a) * i2).toFixed(1)}" y2="${(cy + Math.sin(a) * i2).toFixed(1)}"/>`;
  }
  return `<g stroke="${FARBE.strahl}" stroke-width="${(r / 4).toFixed(1)}" stroke-linecap="round">${s}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${FARBE.sonne}"/>`;
}
const wolkeSvg = (dx = 0, dy = 0, farbe = FARBE.wolke) =>
  `<g transform="translate(${dx} ${dy})" fill="${farbe}"><rect x="12" y="32" width="42" height="16" rx="8"/><circle cx="26" cy="32" r="10"/><circle cx="39" cy="28" r="13"/></g>`;
const regenSvg  = (n = 3) => `<g stroke="${FARBE.regen}" stroke-width="3.2" stroke-linecap="round">${[22, 33, 44].slice(0, n).map(x => `<line x1="${x}" y1="50" x2="${x - 3}" y2="59"/>`).join('')}</g>`;
const schneeSvg = () => `<g fill="${FARBE.schnee}">${[[22, 54], [33, 58], [44, 54], [27, 61], [39, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>`;
const blitzSvg  = () => `<path d="M35 44 L27 56 h7 l-4 9 l11-14 h-7 l4-7z" fill="${FARBE.blitz}"/>`;
const nebelSvg  = () => `<g stroke="${FARBE.nebel}" stroke-width="4" stroke-linecap="round"><line x1="10" y1="24" x2="54" y2="24"/><line x1="6" y1="34" x2="50" y2="34"/><line x1="14" y1="44" x2="58" y2="44"/></g>`;
function abendSvg(){   // Golden Hour: Sonne am Horizont
  let s = '';
  for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5;
    s += `<line x1="${(32 + Math.cos(a) * 19).toFixed(1)}" y1="${(42 + Math.sin(a) * 19).toFixed(1)}" x2="${(32 + Math.cos(a) * 26).toFixed(1)}" y2="${(42 + Math.sin(a) * 26).toFixed(1)}"/>`; }
  return `<g stroke="${FARBE.abend}" stroke-width="3.4" stroke-linecap="round">${s}</g>`
    + `<path d="M17 42 a15 15 0 0 1 30 0z" fill="${FARBE.abend}"/>`
    + `<g stroke="${FARBE.abend}" stroke-width="3.4" stroke-linecap="round" opacity=".8"><line x1="8" y1="47" x2="56" y2="47"/><line x1="18" y1="54" x2="46" y2="54"/></g>`;
}
const frostSvg = () => `<svg class="w-frost" viewBox="0 0 24 24" fill="none" stroke="#8fd3ff" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5M3.6 10.2L6.8 9 5.9 5.7M17.2 18.3L18.1 15l3.3-1.2M3.6 13.8L6.8 15l-.9 3.3M17.2 5.7l.9 3.3 3.3 1.2"/></svg>`;

/* WMO-Code → Icon. tag: Sonne oder Mond (mit echter Phase) als Begleiter */
function wetterIcon(code, tag, opt = {}){
  const himmelVoll  = tag ? sonneSvg(32, 32, 13) : mondSvg(32, 32, 18, mondphase(opt.zeit));
  const himmelKlein = tag ? sonneSvg(22, 20, 9)  : mondSvg(22, 20, 12, mondphase(opt.zeit));
  let inhalt;
  if (code <= 1)       inhalt = opt.golden && tag ? abendSvg() : himmelVoll;                 // klar
  else if (code === 2) inhalt = himmelKlein + wolkeSvg(4, 4);                                 // teils bewölkt
  else if (code === 3) inhalt = wolkeSvg(-6, -4, FARBE.wolkeDunkel) + wolkeSvg(2, 4);        // bedeckt
  else if (code <= 48) inhalt = nebelSvg();                                                   // Nebel
  else if (code <= 57) inhalt = wolkeSvg(0, -6) + regenSvg(2);                               // Niesel
  else if (code <= 67) inhalt = wolkeSvg(0, -6, FARBE.wolkeDunkel) + regenSvg(3);            // Regen
  else if (code <= 77) inhalt = wolkeSvg(0, -6) + schneeSvg();                                // Schnee
  else if (code <= 82) inhalt = himmelKlein + wolkeSvg(4, -2) + regenSvg(3);                  // Schauer
  else if (code <= 86) inhalt = himmelKlein + wolkeSvg(4, -2) + schneeSvg();                  // Schneeschauer
  else                 inhalt = wolkeSvg(0, -8, FARBE.wolkeDunkel) + regenSvg(1) + blitzSvg(); // Gewitter
  return `<svg class="${opt.klasse || ''}" viewBox="0 0 64 66">${inhalt}</svg>`;
}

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
    DEVSTAND.war = false; DATEN.demo = false; DATEN.termine = null; DATEN.urlaube = null; DATEN.woche = null; DATEN.fahrt = null;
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
  const r = String(roh || ''), netz = /failed to fetch|networkerror|load failed|network request failed|timeout|abort/i.test(r), http = (r.match(/HTTP (\d+)/) || [])[1];
  const x = (titel, hinweis) => ({ titel, hinweis });
  if (q === 'wetter') return netz ? x('Wetter nicht erreichbar', 'Kein Internet oder Wetterdienst gestört. Neuer Versuch jede Minute.')
    : http ? x('Wetterdienst meldet Fehler (' + http + ')', 'Meist kurz. Wird jede Minute neu versucht.') : x('Wetter: unbekannter Fehler', 'Meldung dem Entwickler nennen: ' + r);
  if (q === 'kalender') return /token/i.test(r) ? x('Kalender: Token falsch', 'Token im Zahnrad prüfen, er muss zum Apps Script passen.')
    : netz ? x('Kalender nicht erreichbar', 'WLAN prüfen; sonst Adresse (…/exec) im Zahnrad prüfen oder das Apps Script neu bereitstellen.')
    : http ? x('Kalender antwortet mit Fehler (' + http + ')', 'Apps Script: Bereitstellungen verwalten → Bearbeiten → Version „Neu“; Zugriff „Jeder“.') : x('Kalender: unbekannter Fehler', 'Meldung dem Entwickler nennen: ' + r);
  if (q === 'fahrt') return r === 'KONFIG' ? x('Fahrzeit nicht eingerichtet', 'TomTom-Schlüssel und Ziel im Zahnrad (oder im Apps Script) eintragen.')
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
    const r = await fetch(u, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    DATEN.wetter = await r.json(); DATEN.wetterDemo = false;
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
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(kalToken()), { cache: 'no-store' });
    const j = await r.json();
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
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(kalToken()) + '&hand=' + encodeURIComponent(daten), { cache: 'no-store' });
    const j = await r.json();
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
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? 'TomTom-Schlüssel abgelehnt' : 'HTTP ' + r.status);
  return r.json();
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
  if (!k.key || !k.ziel) { meldeFehler('fahrt', 'KONFIG'); return; }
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

/* =====================================================================
   MODULE – eigenes Modul: MODULE.name = { render(opt) { return html } }
   ===================================================================== */
const MODULE = {
  uhr: {
    render(opt){
      const d = new Date();
      const sek = EINST.sek === null ? opt.sekunden : EINST.sek;
      return `<div class="uhr-zeit"><span class="std">${zwei(d.getHours())}</span><span>:</span><span class="min">${zwei(d.getMinutes())}</span>${sek ? `<span class="sek">${zwei(d.getSeconds())}</span>` : ''}</div>
        <div class="uhr-datum">${TAGE[d.getDay()].slice(0, 2).toUpperCase()} - ${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.</div>`;
    }
  },

  /* Umschalter: morgens (ab Routine bis Arbeitsbeginn) Losfahren, abends ab 19:00 Aufstehen */
  abfahrt: {
    render(opt){
      if (!DATEN.termine) return '';
      const n = new Date(), heute = tagesPlan(n, opt);
      const morgenTag = new Date(n); morgenTag.setDate(n.getDate() + 1);
      const morgen = tagesPlan(morgenTag, opt);
      const dauer = min => min < 60 ? `${min} Min` : `${Math.floor(min / 60)}:${zwei(min % 60)} Std`;
      const kasten = (label, haupt, klasse = '') =>
        `<div class="abf ${klasse}"><div class="abf-label">${label}${DATEN.demo ? ' · Demo' : ''}</div><div class="abf-haupt">${haupt}</div></div>`;

      // Morgens: Routine hat begonnen, Arbeit noch nicht
      const fahren = fahrenZeit(heute);
      const start = heute.routine || (fahren && new Date(fahren - 90 * 60000));
      const ende = heute.arbeit || (fahren && new Date(+fahren + 60 * 60000));
      if (fahren && start && n >= start && n < ende) {
        const rest = Math.ceil((fahren - n) / 60000);
        return kasten('Zur Arbeit fahren',
          `${hm(fahren)} <i>·</i> <b>${rest <= 0 ? 'jetzt' : 'in ' + dauer(rest)}</b>`,
          rest <= 5 ? 'jetzt' : rest <= 15 ? 'bald' : '');
      }
      // Abends (ab 19:00) bis zum Beginn der Routine: Aufstehen
      let wecken = null;
      if (heute.routine && n < heute.routine && heute.routine.getHours() < 12) wecken = heute.routine;
      else if (n.getHours() * 60 + n.getMinutes() >= minDesTages(opt.aufstehenAb)) wecken = morgen.routine;
      if (!wecken) return '';
      return kasten('Aufstehen in', `<b>${dauer(Math.ceil((wecken - n) / 60000))}</b> <i>·</i> ${hm(wecken)}`);
    }
  },

  fahrzeit: {
    render(opt){
      if (!fahrtZeitfenster()) return '';
      if (!devDemo() && (!fahrtKonfig().key || !fahrtKonfig().ziel)) return '';   // Hinweis steht in der Fehlerzeile (meldeFahrtKonfig)
      const f = DATEN.fahrt;
      if (!f || Date.now() - f.stand > 20 * 60000) return '';          // veraltete Werte nicht anzeigen
      const klasse = f.stauMin >= opt.dichtAbMin ? 'fz-dicht' : f.stauMin >= opt.stauAbMin ? 'fz-stau' : 'fz-frei';
      const auto = `<svg class="${klasse}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17v-5l2.2-5.2A2 2 0 0 1 7 5.5h10a2 2 0 0 1 1.8 1.3L21 12v5H3zM3 12h18M6 17v2M18 17v2M6.5 14.5h.01M17.5 14.5h.01"/></svg>`;
      return `<div class="fz">${auto}<b class="${klasse}">${Math.round(f.sek / 60)} Min</b>
        <span>${f.stauMin >= opt.stauAbMin ? `+${f.stauMin} Stau · ` : ''}Ankunft ${hm(new Date(Date.now() + f.sek * 1000))}</span></div>`;
    }
  },

  /* Akkustand: Symbol füllt sich passend, unter der Warnschwelle rot, Blitz = lädt */
  akku: {
    render(opt){
      const akku = STROM.akku ?? (devDemo() ? 0.72 : null);
      if (akku === null) return '';
      const p = Math.round(akku * 100), breite = Math.max(p ? 1.5 : 0, 38 * p / 100).toFixed(1);
      const blitz = STROM.laedt ? '<path d="M24 3 L16 13.5 h6 L19.5 21 L29 10 h-6 z" fill="#ffd23f" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/>' : '';
      return `<div class="akku${p < opt.warnUnter ? ' leer' : ''}">
        <svg viewBox="0 0 48 24"><rect x="1.5" y="3" width="42" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/>
        <rect x="44.5" y="8.5" width="3" height="7" rx="1.2" fill="currentColor"/>
        <rect x="3.5" y="5" width="${breite}" height="14" rx="2.2" fill="currentColor"/>${blitz}</svg><span>${p}</span></div>`;
    }
  },

  wetter: {
    render(opt){
      const w = DATEN.wetter;
      if (!w) return '';
      const c = w.current, d = w.daily, h = w.hourly, n = new Date();
      // Zeiten kommen in Ortszeit, z. B. "2026-11-30T14:00"
      const tagKey = `${n.getFullYear()}-${zwei(n.getMonth()+1)}-${zwei(n.getDate())}`;
      const di = Math.max(0, d.time.indexOf(tagKey));
      let i0 = h.time.indexOf(`${tagKey}T${zwei(n.getHours())}:00`); if (i0 < 0) i0 = 0;

      // Golden Hour: erste/letzte Stunde mit Sonne – Symbol nur bei klarem Himmel (siehe wetterIcon)
      const gh = (opt.goldenHourMin || 60) * 60000;
      const auf = new Date(d.sunrise[di]), unter = new Date(d.sunset[di]);
      const golden = (n >= unter - gh && n < unter) || (n >= auf && n < auf.getTime() + gh);

      const temp = Math.round(c.temperature_2m);
      const frost = c.temperature_2m < (opt.frostUnter ?? 5) ? frostSvg() : '';
      let std = '';
      for (let k = 1; k <= opt.stunden; k++) {
        const i = i0 + k * opt.schritt; if (i >= h.time.length) break;
        std += `<div><small>${h.time[i].slice(11, 13)} Uhr</small><p>${wetterIcon(h.weather_code[i], h.is_day[i], { zeit: new Date(h.time[i]) })}
          <span class="t">${Math.round(h.temperature_2m[i])}°</span></p></div>`;
      }
      return `<div class="w-jetzt">
          ${wetterIcon(c.weather_code, c.is_day, { klasse: 'w-icon', golden, zeit: n })}
          <div class="w-temp">${temp}</div>
          <div class="w-grad"><span>°</span>${frost}</div>
          <div class="w-daten">
            <span><span class="w-min">${Math.round(d.temperature_2m_min[di])}°</span> <span class="w-feucht">/</span> <span class="w-max">${Math.round(d.temperature_2m_max[di])}°</span></span>
            <span class="w-feucht">${Math.round(c.relative_humidity_2m)} %</span>
          </div>
        </div>
        <div class="w-std">${std}</div>`;
    }
  },

  termine: {
    render(opt){
      if (!DATEN.termine) return '';
      const jetzt = new Date(), aus = (opt.ausblenden || []).map(s => s.toLowerCase());
      const liste = DATEN.termine
        .filter(t => opt.ganztaegig || !t.ganztag)
        .filter(t => !aus.includes(String(t.titel).toLowerCase()))
        .filter(t => new Date(t.start) > jetzt)          // nur kommende Termine
        .filter(t => !fahrtZeitfenster() || gleicherTag(new Date(t.start), jetzt))   // morgens bis Arbeitsbeginn: nur heutige
        .slice(0, opt.anzahl);
      if (!liste.length) return '';
      let html = '<div class="t-liste">';
      liste.forEach((t, i) => {
        const s = new Date(t.start), kl = i === 0 ? ' erster' : '';
        // anderer Tag: Wochentag-Kürzel klein vor der Uhrzeit (z. B. „DI 06:00“)
        const tag = gleicherTag(s, jetzt) ? '' : `<small>${TAGE[s.getDay()].slice(0, 2).toUpperCase()}</small>`;
        html += `<div class="t-titel${kl}">${esc(t.titel)}</div><div class="t-zeit${kl}">${tag}${t.ganztag ? '' : hm(s)}</div>`;
      });
      return html + '</div>';
    }
  },
};

/* =====================================================================
   Modul-Loader
   ===================================================================== */
const instanzen = [];
const FELDER = ['ol','om','or','ml','mm','mr','ul','um','ur'];
function baueLayout(){
  for (const p of FELDER) {
    const s = document.createElement('div'); s.className = 'slot'; s.dataset.p = p; $('#buehne').appendChild(s);
    $('#raster').appendChild(document.createElement('div')).dataset.p = p;
  }
  for (const m of CONFIG.module) {
    if (!MODULE[m.modul]) { console.warn('Unbekanntes Modul:', m.modul); continue; }
    const el = document.createElement('section');
    el.className = 'modul modul-' + m.modul;
    el.dataset.id = m.modul;
    el.dataset.nacht = m.nacht ? 'an' : 'aus';
    instanzen.push({ el, def: m, html: null });
  }
  platziereModule();
}
function platziereModule(){
  for (const x of instanzen) {
    const l = lage(x.def);
    x.el.hidden = !sichtbar(x.def);
    x.el.style.setProperty('--s', l[massFeld()]);
    $(`.slot[data-p="${FELDER.includes(l.pos) ? l.pos : x.def.pos}"]`).appendChild(x.el);
  }
  const belegt = new Set(instanzen.filter(x => sichtbar(x.def)).map(x => lage(x.def).pos));
  $('#leiste').dataset.p = ['ul','ml','um'].find(p => !belegt.has(p)) || 'mm';
}
function zeichneAlles(){
  ruhigPruefen();
  schneePruefen();
  if (pruefeStrom()) return;            // abwesend: nichts zeichnen
  devDaten();
  pruefeUrlaub();
  pruefeHandSync();
  pruefeFahrtFenster();
  for (const x of instanzen) {
    let html;
    try { html = MODULE[x.def.modul].render(x.def.optionen || {}); }
    catch(e) { console.error(x.def.modul, e); html = ''; }
    if (!html && imEditor()) html = `<div class="platzhalter">${esc(x.def.name)}</div>`;
    if (html !== x.html) { x.el.innerHTML = html; x.html = html; }   // nur bei Änderung neu zeichnen
    x.el.hidden = !sichtbar(x.def);
  }
  pruefeNacht();
  schneePruefen();                      // nach der Nacht-Prüfung: nachts nie Schnee
  zeichneKarussell();
  passeGross();
  passeUhr();
  devPruefen();
  zeichneBand();
  { const pd = profilDef(), t = 'Modus: ' + (pd ? pd.name : '–'); if ($('#modusName').textContent !== t) $('#modusName').textContent = t; }
}
/* Unten: Fehlerbalken und (morgens im Arbeitsmodus) Losfahren-Overlay */
function zeichneBand(){
  const alle = sichtbareFehler(), e = alle[0];
  const fh = e ? `<div class="b-fehler"><b>${esc(e.titel)}${alle.length > 1 ? ' · +' + (alle.length - 1) + ' weitere (Zahnrad)' : ''}</b><span>${esc(e.hinweis)}</span></div>` : '';
  const st = losfahrStreifen();
  const html = (st ? `<div class="b-los ${st.klasse}">${st.html}</div>` : '') + fh;
  const u = $('#unten');
  if (u.innerHTML !== html) u.innerHTML = html;
  const bar = u.querySelector('.b-fehler');
  document.documentElement.style.setProperty('--fh', (bar ? bar.offsetHeight : 0) + 'px');
  document.body.classList.toggle('fehler-an', !!fh);
}
/* Losfahren-Overlay unten links auf jeder Karussell-Seite (außer Losfahren selbst und Übersicht) */
function losfahrStreifen(){
  if (EINST.streifen === false || document.body.classList.contains('nacht') || document.body.classList.contains('abwesend') || imEditor()) return null;
  if (aktiverModusId() !== 'arbeit' || !fahrtZeitfenster()) return null;
  const k = document.body.classList.contains('karussell') && !document.body.classList.contains('k-uebersicht'), cur = aktuelleFolie();
  if (k && cur && cur.id === 'abfahrt') return null;                       // Seite „Losfahren“ zeigt es selbst
  if (!k) { const x = instanzen.find(i => i.def.modul === 'abfahrt'); if (x && !x.el.hidden && x.el.innerHTML.trim()) return null; }   // Übersicht: Modul unten links zeigt es schon
  const i = abfahrtInfo(modulDef('abfahrt').optionen); if (!i || i.wecken) return null;
  const rest = i.rest, dauer = rest >= 60 ? `${Math.floor(rest / 60)} Std ${rest % 60} Min.` : `${rest} Min.`;
  const auto = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17v-5l2.2-5.2A2 2 0 0 1 7 5.5h10a2 2 0 0 1 1.8 1.3L21 12v5H3zM3 12h18M6 17v2M18 17v2M6.5 14.5h.01M17.5 14.5h.01"/></svg>`;
  return { klasse: i.klasse, html: `<div class="l1">${auto}<b>${hm(i.zeit)}</b></div><span>${rest <= 0 ? 'jetzt' : 'in ' + dauer}</span>` };
}

/* =====================================================================
   Karussell: je eingeschaltetem Modul eine Vollbildseite mit mehr Infos
   ===================================================================== */
const modulDef = id => CONFIG.module.find(m => m.modul === id);
const langDatum = d => `${TAGE[d.getDay()]}, ${d.getDate()}. ${MONATE[d.getMonth()]}`;
function kalenderwoche(d){
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}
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
  if (!kalenderBereit()) {               // Kalender noch nicht geladen (direkt nach dem Neuladen): letzten Stand weiterzeigen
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
function schlafCfg(){ const e = EINST.schlaf || {}; return { stunden: e.stunden ?? CONFIG.schlafen.stunden, fensterMin: e.fenster ?? CONFIG.schlafen.fensterMin }; }
/* Wochenübersicht: Montag bis Freitag der kommenden Woche, nur am Sonntagabend (Apps Script liefert `woche`) */
const WOCHE_INTERN = ['morgen routine', 'zur arbeit fahren', 'schlafen gehen!', 'schlafen gehen'];
function wochenTage(){
  const n = new Date(), mo = new Date(n.getFullYear(), n.getMonth(), n.getDate() + (((8 - n.getDay()) % 7) || 7));
  let quelle = DATEN.woche;
  if ((devSim().woche || devDemo()) && (!Array.isArray(quelle) || !quelle.length)) {         // Vorschau ohne echte Daten: Beispielwoche
    const t = (i, h, m) => new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + i, h, m).toISOString();
    quelle = [{ titel: 'Arbeit', start: t(0, 8, 0), ende: t(0, 16, 30) }, { titel: 'Arbeit', start: t(1, 9, 0), ende: t(1, 17, 0) }, { titel: 'Zahnarzt', start: t(1, 17, 30), ende: t(1, 18, 0) },
      { titel: 'Urlaub', ganztag: true, start: t(2, 0, 0), ende: t(3, 0, 0) }, { titel: 'Arbeit', start: t(4, 8, 0), ende: t(4, 15, 0) }, { titel: 'Sport', start: t(4, 18, 0), ende: t(4, 19, 0) }];
  }
  if (!Array.isArray(quelle) || (DATEN.demo && !devSim().woche && !devDemo())) return null;
  const arbeit = (modulDef('abfahrt').optionen.arbeit || ['Arbeit']).map(x => x.toLowerCase());
  return [0, 1, 2, 3, 4].map(i => {
    const tag = new Date(mo.getFullYear(), mo.getMonth(), mo.getDate() + i);
    const ev = quelle.filter(t => gleicherTag(new Date(t.start), tag) && !WOCHE_INTERN.includes(String(t.titel).toLowerCase()));
    const ganz = ev.filter(t => t.ganztag).map(t => String(t.titel));
    const zeit = ev.filter(t => !t.ganztag).sort((a, b) => new Date(a.start) - new Date(b.start));
    const a = zeit.find(t => arbeit.includes(String(t.titel).toLowerCase()));
    return { tag, ganz, arbeit: a ? hm(new Date(a.start)) + '–' + hm(new Date(a.ende)) : '',
             sonst: zeit.filter(t => t !== a).map(t => hm(new Date(t.start)) + ' ' + String(t.titel)) };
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

/* ---------- Bilder: Meme-Vorlagen (Imgflip), Katzen (TheCatAPI), Gaming-Memes (meme-api.com, ohne NSFW) ----------
   Pool wird täglich geladen und gemerkt; je Runde ein Bild, die letzten 40 kommen nicht wieder. Fehlende Quellen werden still übersprungen. */
const BILD = { pool: null, laedt: false, wahl: null, art: null, bad: {} };
const BILD_SPEICHER = 'opd.bilder.v1', BILD_SPERRE = /sex|porn|nud[ei]|nsfw|naked|tits|boob|\bass\b|penis|dick|cock|vagina|hentai|lewd|thicc|onlyfans|gore|rape|erotic|fetish|strip/i;
function bildCfg(){ const e = EINST.bild || {}; return { flip: e.flip ?? true, katze: e.katze ?? true, gaming: e.gaming ?? true, name: e.name ?? true }; }
const bildKey = () => { const c = bildCfg(); return [c.flip, c.katze, c.gaming].join(); };
async function bildJson(url){
  const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
async function holeBilder(){
  if (BILD.laedt) return;
  try {
    const c = JSON.parse(localStorage.getItem(BILD_SPEICHER));
    if (c && c.key === bildKey() && Date.now() - c.t < 24 * 3600e3 && c.items.length) { BILD.pool = c.items; return; }
  } catch(e) {}
  BILD.laedt = true;
  const cfg = bildCfg(), items = [];
  const quellen = [];
  if (cfg.flip) quellen.push(bildJson('https://api.imgflip.com/get_memes').then(j => j.data.memes.forEach(m =>
    items.push({ id: 'f' + m.id, q: 'flip', url: m.url, name: m.name, w: m.width, h: m.height }))));
  if (cfg.katze) quellen.push(bildJson('https://api.thecatapi.com/v1/images/search?limit=10&mime_types=jpg,png').then(j => j.forEach(m =>
    items.push({ id: 'k' + m.id, q: 'katze', url: m.url, name: '', w: m.width, h: m.height }))));
  if (cfg.gaming) quellen.push(bildJson('https://meme-api.com/gimme/gamingmemes/20').then(j => (j.memes || []).forEach(m => {
    if (!m.nsfw && !m.spoiler && /^https:\/\/i\.(redd\.it|imgur\.com)\//.test(m.url || '')) items.push({ id: 'g' + m.url, q: 'gaming', url: m.url, name: m.title || '' });
  })));
  await Promise.allSettled(quellen);
  BILD.laedt = false;
  const ok = items.filter(x => !BILD_SPERRE.test(x.name || '') && !BILD.bad[x.id]);
  if (!ok.length) return;
  BILD.pool = ok;
  try { localStorage.setItem(BILD_SPEICHER, JSON.stringify({ key: bildKey(), t: Date.now(), items: ok })); } catch(e) {}
  zeichneAlles();
}
const waehleBilder = () => waehle(BILD.pool);
function waehle(alle, gewicht = {}){
  const gesehen = EINST.bildGesehen || [], frei = alle.filter(x => !BILD.bad[x.id] && !gesehen.includes(x.id));
  const pool = frei.length ? frei : alle.filter(x => !BILD.bad[x.id]);
  if (!pool.length) return [];
  const quellen = [...new Set(pool.map(x => x.q))].flatMap(q => Array(gewicht[q] || 1).fill(q)), q = quellen[Math.floor(Math.random() * quellen.length)];
  const liste = pool.filter(x => x.q === q), a = liste[Math.floor(Math.random() * liste.length)], wahl = [a];
  const hoch = x => x.w && x.h && x.h > x.w * 1.1;
  if (quer() && hoch(a)) { const rest = pool.filter(x => x !== a && hoch(x)); if (rest.length) wahl.push(rest[Math.floor(Math.random() * rest.length)]); }
  EINST.bildGesehen = gesehen.concat(wahl.map(x => x.id)).slice(-40); schreibEinst(EINST);
  wahl.forEach(x => { const i = new Image(); i.referrerPolicy = 'no-referrer'; i.src = x.url; });
  return wahl;
}
function bildFehler(id){ BILD.bad[id] = 1; BILD.wahl = null; RAHMEN.wahl = null; zeichneAlles(); }
function bildGroesse(id, img){ const x = fotoPool().concat(BILD.pool || []).find(y => y.id === id); if (x && !x.w) { x.w = img.naturalWidth; x.h = img.naturalHeight; } }
const bildHtml = wahl => `<div class="bild-r">` + wahl.map(x => `<div class="bild-b"><img src="${esc(x.url)}" alt="" referrerpolicy="no-referrer" onerror="bildFehler('${esc(x.id)}')" onload="bildGroesse('${esc(x.id)}',this)">`
  + (bildCfg().name && x.name ? `<div class="bild-n">${esc(x.name)}</div>` : '') + `</div>`).join('') + `</div>`;

/* ---------- Eigene Fotos: nur auf diesem Gerät (IndexedDB, verkleinert auf max. 1600 px), nie im Repo ---------- */
const FOTO = { items: null, wahl: null, dim: {} };
const RAHMEN = { wahl: null, t: 0 };
function fotoDb(){
  return new Promise((ok, fehl) => { const r = indexedDB.open('opd.fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => ok(r.result); r.onerror = () => fehl(r.error); });
}
const fotoOp = async (modus, fn) => { const db = await fotoDb(); return new Promise((ok, fehl) => { const t = db.transaction('f', modus), r = fn(t.objectStore('f')); t.oncomplete = () => { db.close(); ok(r && r.result); }; t.onerror = () => fehl(t.error); }); };
async function ladeFotos(){
  try {
    const alle = await fotoOp('readonly', st => st.getAll());
    (FOTO.items || []).forEach(x => URL.revokeObjectURL(x.url));
    FOTO.items = alle.map(f => ({ id: 'p' + f.id, q: 'foto', url: URL.createObjectURL(f.blob), name: '', w: f.w, h: f.h }));
  } catch(e) { FOTO.items = []; }
  FOTO.wahl = null; RAHMEN.wahl = null; zeichneAlles();
}
async function speichereFotos(dateien){
  let n = 0;
  for (const d of dateien) {
    try {
      const bm = await createImageBitmap(d), f = Math.min(1, 1600 / Math.max(bm.width, bm.height)), w = Math.round(bm.width * f), h = Math.round(bm.height * f);
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bm, 0, 0, w, h);
      const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85));
      await fotoOp('readwrite', st => st.add({ blob, w, h })); n++;
    } catch(e) { console.error('Foto', d.name, e); }
  }
  await ladeFotos(); return n;
}
/* Fotos aus dem freigegebenen Google-Drive-Ordner (Liste vom Apps Script, Bild per Drive-Vorschau-Adresse) */
const driveFotos = () => (DATEN.fotos || []).map(f => { const k = 'd' + f.id; return FOTO.dim[k] || (FOTO.dim[k] = { id: k, q: 'foto', url: `https://drive.google.com/thumbnail?id=${encodeURIComponent(f.id)}&sz=w1920`, name: '', w: 0, h: 0 }); });
const fotoPool = () => (FOTO.items || []).concat(driveFotos());
const loescheFotos = async () => { await fotoOp('readwrite', st => st.clear()); await ladeFotos(); };
function rahmenCfg(){ const e = EINST.rahmen || {}; return { foto: e.foto ?? true, bild: e.bild ?? true, sek: e.sek ?? 60 }; }
function rahmenWahl(){
  const c = rahmenCfg();
  if (RAHMEN.wahl && Date.now() - RAHMEN.t < c.sek * 1000) return RAHMEN.wahl;
  if (!BILD.pool && c.bild) holeBilder();
  const pool = (c.foto ? fotoPool() : []).concat(c.bild ? BILD.pool || [] : []);
  RAHMEN.wahl = pool.length ? waehle(pool, { foto: 3 }) : []; RAHMEN.t = Date.now();
  return RAHMEN.wahl;
}

/* Jede Seite liefert eine Folie (Text) oder mehrere (Liste); {h, s} = Folie mit eigener Dauer in Sekunden */
const SEITEN = {
  uhr(){
    const n = new Date();
    return folie(`<div class="uz"><span>${zwei(n.getHours())}</span><i>:</i><span>${zwei(n.getMinutes())}</span></div>${profilDef().datum === false ? '' : `<div class="ud">${langDatum(n)}</div>`}`);
  },
  wetter(){
    const w = DATEN.wetter; if (!w) return '';
    const c = w.current, d = w.daily, h = w.hourly, n = new Date(), opt = modulDef('wetter').optionen;
    const tagKey = `${n.getFullYear()}-${zwei(n.getMonth()+1)}-${zwei(n.getDate())}`;
    const di = Math.max(0, d.time.indexOf(tagKey));
    let i0 = h.time.indexOf(`${tagKey}T${zwei(n.getHours())}:00`); if (i0 < 0) i0 = 0;
    const gh = (opt.goldenHourMin || 60) * 60000, auf = new Date(d.sunrise[di]), unter = new Date(d.sunset[di]);
    const golden = (n >= unter - gh && n < unter) || (n >= auf && n < auf.getTime() + gh);
    const frost = c.temperature_2m < (opt.frostUnter ?? 5) ? `<span class="w1-fr">${frostSvg()}</span>` : '';
    const f = [];
    f.push(folie(`<div class="w1-z">${wetterIcon(c.weather_code, c.is_day, { klasse: 'k-wi', golden, zeit: n })}
      <div class="w1-t">${Math.round(c.temperature_2m)}°${frost}</div></div>
      <div class="w1-mm"><span class="w-min">${Math.round(d.temperature_2m_min[di])}°</span><i>/</i><span class="w-max">${Math.round(d.temperature_2m_max[di])}°</span></div>`));
    // Details mit Symbolen statt Text: gefühlt, Wind, Feuchte, Sonnenauf-/-untergang
    const ic = (k, p) => `<svg class="ic ic-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    const IC = { t: ic('t', '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/>'),
      w: ic('w', '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5"/>'),
      d: ic('d', '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
      auf: ic('s', '<path d="M3 19h18M7 19a5 5 0 0 1 10 0M12 11V3M9 6l3-3 3 3"/>'),
      unter: ic('s', '<path d="M3 19h18M7 19a5 5 0 0 1 10 0M12 3v8M9 8l3 3 3-3"/>') };
    const ok = v => v !== undefined && v !== null;
    const zelle = (i, v) => `<div class="wd-z">${i}<b>${v}</b></div>`;
    const z = [ok(c.apparent_temperature) ? zelle(IC.t, Math.round(c.apparent_temperature) + '°') : '',
      ok(c.wind_speed_10m) ? zelle(IC.w, Math.round(c.wind_speed_10m) + '<u> km/h</u>') : '',
      ok(c.relative_humidity_2m) ? zelle(IC.d, Math.round(c.relative_humidity_2m) + '<u> %</u>') : ''].join('');
    f.push(folie(`<div class="wd">${z}</div>`));
    // Goldene Stunde: nach Sonnenaufgang und vor Sonnenuntergang (morgens heißt sie ebenfalls so)
    const ghMin = opt.goldenHourMin || 60, zeit = x => hm(new Date(x));
    const morgens = `${zeit(auf)} – ${zeit(auf.getTime() + ghMin * 60000)}`, abends = `${zeit(unter - ghMin * 60000)} – ${zeit(unter)}`;
    const gIc = r => `<svg class="ic ic-g" viewBox="0 0 64 64">${abendSvg()}<path d="${r ? 'M32 12V2M28 6l4-4 4 4' : 'M32 2v10M28 8l4 4 4-4'}" stroke="${FARBE.abend}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    f.push(folie(`<div class="k-label">Goldene Stunde</div><div class="gh"><div>${gIc(true)}<b>${morgens}</b></div><div>${gIc(false)}<b>${abends}</b></div></div>`));
    let std = '';
    for (let k = 1; k <= CONFIG.karussell.stunden; k++) {
      const i = i0 + k * opt.schritt; if (i >= h.time.length) break;
      const r = h.precipitation_probability ? h.precipitation_probability[i] : 0;
      std += `<div class="wh-s"><small>${h.time[i].slice(11, 13)} Uhr</small>${wetterIcon(h.weather_code[i], h.is_day[i], { zeit: new Date(h.time[i]) })}<b>${Math.round(h.temperature_2m[i])}°</b><em>${r >= 20 ? r + ' %' : ''}</em></div>`;
    }
    if (std) f.push(folie(`<div class="wh">${std}</div>`));
    const m = n.getHours() < 12 ? di : di + 1;       // nach Mitternacht ist „morgen“ der Tag, in den man aufwacht
    if (d.time[m] && istAbend()) f.push(folie(`<div class="k-label">Morgen</div><div class="wm">${d.weather_code ? wetterIcon(d.weather_code[m], 1) : ''}
      <b class="w-max">${Math.round(d.temperature_2m_max[m])}°</b><span class="w-min">${Math.round(d.temperature_2m_min[m])}°</span></div>`));
    return f;
  },
  /* vier Termine in drei Folien: je zwei Zeilen, die nach oben weiterrücken */
  termine(){
    if (!DATEN.termine) return '';
    const heuteNur = !!profilDef().termineHeute || fahrtZeitfenster(), jetzt = Date.now();   // morgens bis Arbeitsbeginn: nur heutige Termine
    const liste = kommende().filter(t => !heuteNur || gleicherTag(new Date(t.start), new Date())).slice(0, CONFIG.karussell.termine);
    const ganz = heuteNur ? [] : DATEN.termine.filter(t => t.ganztag && new Date(t.start) <= jetzt && jetzt < new Date(t.ende)).map(t => esc(t.titel));
    const zeile = t => { const d = new Date(t.start), tag = tagKurz(d);
      return `<div class="kt2-r"><b>${tag ? tag + ' ' : ''}${hm(d)}</b><span>${esc(t.titel)}</span></div>`; };
    const fenster = liste.length <= 2 ? (liste.length ? [liste] : []) : liste.slice(0, -1).map((_, i) => liste.slice(i, i + 2));
    const f = fenster.map(w => folie(`<div class="kt2">${w.map(zeile).join('')}</div>`));
    if (ganz.length) f.push(folie(`<div class="k-label">Heute</div><div class="kt2">${ganz.map(g => `<div class="kt2-r"><span>${g}</span></div>`).join('')}</div>`));
    return f;
  },
  abfahrt(){
    const i = abfahrtInfo(modulDef('abfahrt').optionen); if (!i || (profilDef().aufstehenNur && !i.wecken)) return '';
    const oben = i.wecken ? dauerHtml(Math.max(0, i.rest)) : (i.rest <= 0 ? '<b>jetzt</b>' : '<small>in</small>' + dauerHtml(i.rest));
    return [folie(`<div class="ab-l">${i.label}</div>`),
            folie(`<div class="ab-o dh ${i.klasse}">${oben}</div><div class="ab-u">${hm(i.zeit)} Uhr</div>`)];
  },
  fahrzeit(){
    const opt = modulDef('fahrzeit').optionen, f = DATEN.fahrt;
    if (!fahrtZeitfenster() || !f || !fahrtKonfig().key || Date.now() - f.stand > 20 * 60000) return '';
    const klasse = f.stauMin >= opt.dichtAbMin ? 'fz-dicht' : f.stauMin >= opt.stauAbMin ? 'fz-stau' : 'fz-frei';
    const auto = `<svg class="k-auto ${klasse}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17v-5l2.2-5.2A2 2 0 0 1 7 5.5h10a2 2 0 0 1 1.8 1.3L21 12v5H3zM3 12h18M6 17v2M18 17v2M6.5 14.5h.01M17.5 14.5h.01"/></svg>`;
    const stau = f.stauMin ? `+${f.stauMin} Min durch Verkehr` : 'freie Fahrt';
    const km = f.meter ? ` · ${(f.meter / 1000).toFixed(1).replace('.', ',')} km` : '';
    return [folie(`<div class="k-label">Fahrt zur Arbeit</div><div class="fz1">${auto}<b class="${klasse}">${Math.round(f.sek / 60)}<small>Min</small></b></div>`),
            folie(`<div class="k-label">Ankunft</div><div class="fz2 ${klasse}">${hm(new Date(Date.now() + f.sek * 1000))}</div><div class="fz3">${stau}${km}</div>`)];
  },
  /* Zitat: zwei Zeilen riesig nacheinander, dann die Person, am Ende der QR-Code im Vollbild */
  zitat(){
    const [text, autor, quelle] = desTages(ZITATE);
    const maxC = 15, pro = 2;
    const zeilen = []; let z = '';
    for (const w of text.split(' ')) { if (z && (z + ' ' + w).length > maxC) { zeilen.push(z); z = w; } else z = z ? z + ' ' + w : w; }
    if (z) zeilen.push(z);
    zeilen[0] = '„' + zeilen[0]; zeilen[zeilen.length - 1] += '“';
    const f = [];
    for (let i = 0; i < zeilen.length; i += pro) {
      const teil = zeilen.slice(i, i + pro), wörter = teil.join(' ').split(' ').length;
      f.push({ h: folie(`<div class="kz-t">${teil.map(esc).join('<br>')}</div>`), s: Math.max(4, Math.round(2.5 + wörter * 0.5)) });
    }
    f.push({ h: folie(`<div class="k-label">Zitat des Tages</div><div class="kza-n">${esc(autor)}</div>${quelle ? `<div class="kza-q">${esc(quelle)}</div>` : ''}`), s: 6 });
    if (EINST.qr ?? CONFIG.teilen.qr) {
      const link = teilenLink(text, autor, quelle); let svg = ''; try { svg = qrSvg(link); } catch(e) { console.error('QR', e); }
      if (svg) f.push({ h: folie(`<div class="kqr">${svg}</div>`), s: 5, qr: link });
    }
    return f;
  },
  motivation(){ return textFolie('Für heute', desTages(MOTIVATION, 5)); },
  dank(){ return [textFolie('Abendfrage', 'Wofür bin ich heute dankbar?', 8), textFolie('Denkhilfe', desTages(DANK_HINWEISE, 2), 7, 'kz-warm')]; },
  positiv(){ return [textFolie('Abendfrage', 'Was war heute positiv?', 8), textFolie('Denkhilfe', desTages(POSITIV_HINWEISE, 4), 7, 'kz-warm')]; },
  kompliment(){ return textFolie('Für dich', desTages(KOMPLIMENTE, 7), undefined, 'kz-warm'); },
  /* Schlafen gehen: Beginn der nächsten „Morgen Routine“ − Schlafdauer; im Fenster danach „Jetzt“ (Farbe wie Losfahren) */
  /* Ein Bild (oder im Querformat bei zwei Hochkant-Bildern zwei) am Ende jeder Runde: Meme-Vorlagen, Katzen, Gaming */
  bild(){
    if (!BILD.pool) { holeBilder(); return ''; }
    if (!BILD.wahl) BILD.wahl = waehleBilder();
    if (!BILD.wahl.length) return '';
    return { h: folie(bildHtml(BILD.wahl)), bild: true, art: 'bild' };
  },
  /* Ein eigenes Foto pro Runde (Zahnrad: Fotos hinzufügen) */
  foto(){
    if (!FOTO.items) { ladeFotos(); return ''; }
    if (!fotoPool().length) return '';
    if (!FOTO.wahl) FOTO.wahl = waehle(fotoPool());
    return FOTO.wahl.length ? { h: folie(bildHtml(FOTO.wahl)), bild: true, art: 'foto' } : '';
  },
  /* Bilderrahmen-Modus: Vollbild, wechselt alle paar Sekunden (eigene Fotos bevorzugt, dazu Memes/Katzen) */
  rahmen(){
    if (!FOTO.items) ladeFotos();
    const w = rahmenWahl();
    return w.length ? { h: folie(bildHtml(w)), bild: true, art: 'rahmen' } : SEITEN.uhr();
  },
  /* PS5-Modus: eine feste Ansicht (große Uhr, darunter „Schlafen gehen in …“) */
  ps5(){
    const n = new Date(), i = schlafInfo();
    const z = !i ? '' : i.rest <= 0 ? `Schlafen gehen: <b>jetzt</b>` : `Schlafen gehen in <b>${i.rest < 60 ? i.rest + ' Min' : Math.floor(i.rest / 60) + ':' + zwei(i.rest % 60) + ' Std'}</b> · ${hm(i.zeit)}`;
    return folie(`<div class="uz"><span>${zwei(n.getHours())}</span><i>:</i><span>${zwei(n.getMinutes())}</span></div>`
      + (z ? `<div class="ps5-s ab-o ${i.klasse}">${z}</div>` : ''));
  },
  schlafen(){
    const i = schlafInfo(); if (!i) return '';
    const oben = i.rest <= 0 ? '<b>jetzt</b>' : '<small>in</small>' + dauerHtml(i.rest);
    return [folie(`<div class="ab-l">Schlafen gehen</div>`),
            folie(`<div class="ab-o dh ${i.klasse}">${oben}</div><div class="ab-u">${hm(i.zeit)} Uhr</div>`)];
  },
  /* Countdown: eigenes Event und/oder nächster Urlaub, je einzeln im Zahnrad abwählbar */
  uebersicht(){ return { h: folie(''), uebersicht: true }; },
  /* Sonntagabend: die Woche Montag bis Freitag auf einen Blick */
  woche(){
    const n = new Date(); if (!devSim().woche && !devDemo() && (n.getDay() !== 0 || !istAbend())) return '';
    const w = wochenTage(); if (!w) return '';
    const zeile = d => {
      const tag = `<b class="wo-t">${TAGE[d.tag.getDay()].slice(0, 2)}</b>`, ganz = d.ganz.map(esc).join(', ');
      if (d.arbeit) return tag + `<span class="wo-z">${d.arbeit}</span><span class="wo-n"><b>Arbeit</b>${ganz ? ' · <i class="wo-g">' + ganz + '</i>' : ''}</span>`;
      if (ganz) return tag + `<span class="wo-n wo-voll"><b class="wo-g">${ganz}</b></span>`;
      return tag + `<span class="wo-n wo-voll wo-frei">frei</span>`;
    };
    return folie(`<div class="wo">${w.map(zeile).join('')}</div>`);
  },
  countdown(){
    const zeilen = [];
    if (EINST.cdEvent) zeilen.push(...eventCountdowns());
    if (EINST.cdUrlaub) { const u = naechsterUrlaub(); if (u) { const t = tageBis(u.von); zeilen.push({ kopf: 'Noch ' + t + (t === 1 ? ' Tag' : ' Tage'), name: 'Urlaub' }); } }
    if (!zeilen.length) return '';
    const zeile = z => `<div class="kt2-r"><b>${z.kopf}</b><span>${esc(z.name)}</span></div>`;
    return folie(`<div class="k-label">Countdown</div><div class="kt2">${zeilen.map(zeile).join('')}</div>`);
  },
};
const RICHTUNG = { termine: 'hoch' };   // Termine rücken von unten nach oben, alles andere gleitet von rechts

/* ---------- Inhalte: täglich wechselnd, gleich für den ganzen Tag ---------- */
const ggt = (a, b) => b ? ggt(b, a % b) : a;
function desTages(liste, salz = 0){
  const d = new Date(), tag = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  let p = 37; while (ggt(p, liste.length) !== 1) p++;          // springt durch die ganze Liste, ohne Wiederholung
  return liste[(tag * p + salz) % liste.length];
}
const inhaltAn = id => EINST.inhalte[id] ?? CONFIG.inhalte[id].an;
function istAbend(){
  if (devDemo()) return true;
  const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), a = minDesTages(CONFIG.abend.von), b = minDesTages(CONFIG.abend.bis);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}
const seiteAn = id => CONFIG.inhalte[id] ? (!CONFIG.inhalte[id].abends || istAbend())
  : !!modulDef(id) && lageNormal(modulDef(id)).an;

/* QR-Code (Bibliothek wird erst beim ersten Zitat geladen): öffnet t.html zum Kopieren und Teilen */
let qrLaedtSeit = 0; const qrMemo = {};
const teilenLink = (text, autor, quelle) => CONFIG.teilen.url + '#' + new URLSearchParams(Object.assign({ t: text, a: autor }, quelle ? { q: quelle } : {}));
function qrSvg(inhalt){
  if (!window.qrcode) {
    if (Date.now() - qrLaedtSeit > 5 * 60000) {
      qrLaedtSeit = Date.now();
      const s = document.createElement('script'); s.src = CONFIG.teilen.qrBibliothek; s.onload = () => zeichneAlles();
      document.head.appendChild(s);
    }
    return '';
  }
  if (!qrMemo[inhalt]) {
    const q = qrcode(0, 'L'); q.addData(inhalt); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    qrMemo[inhalt] = `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" rx="1.5" fill="#e9e4da"/><path d="${d}" fill="#0b0b0a"/></svg>`;
  }
  return qrMemo[inhalt];
}
let toastZeit;
function toast(text, ms = 2500){
  const e = $('#toast'); e.textContent = text; e.classList.add('an');
  clearTimeout(toastZeit); toastZeit = setTimeout(() => e.classList.remove('an'), ms);
}
async function kopiere(text){
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    try { const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a);
      a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e2) { return false; }
  }
}

/* ---------- Ablauf: alle Folien aller eingeschalteten Seiten hintereinander ---------- */
const KARUSSELL = { id: null, i: 0, seit: 0, html: '', folge: [], fitKey: '', mix: null };
/* Zufällige Reihenfolge: jede Runde neu mischen; die eben gezeigte Seite kommt ans Ende (nie zweimal hintereinander) */
function mische(zuletzt){
  const ENDE = ['foto', 'bild', 'uebersicht'], a = CONFIG.karussell.seiten.filter(s => s !== zuletzt && !ENDE.includes(s));
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (zuletzt && !ENDE.includes(zuletzt)) a.push(zuletzt);
  for (const e of ENDE) if (CONFIG.karussell.seiten.includes(e)) a.push(e);
  KARUSSELL.mix = a;
}
function neueRunde(){
  if (!EINST.zufall) return false;
  mische(KARUSSELL.id); KARUSSELL.folge = baueFolge(); return true;
}
const imKarussell = () => !imEditor() && !document.body.classList.contains('nacht') && tagAnsicht() === 'karussell';
const teilSek = () => Math.max(5, Math.round(takt() / 2));
const dauer = f => f.s ?? (f.n > 1 ? teilSek() : takt());
function seiteFolien(id){
  try { const a = toArr(SEITEN[id]()); return a.map((x, i) => Object.assign({ id, i, n: a.length }, typeof x === 'string' ? { h: x } : x)); }
  catch(e) { console.error('Karussell', id, e); return []; }
}
function baueFolge(){
  const f = [];
  const fest = devSim().seite || EINST.fest;
  if (fest && SEITEN[fest]) f.push(...seiteFolien(fest));          // „Alexa, Uhr groß“: nur diese Seite (oder Vorschau)
  else {
    const pd = profilDef();
    if (EINST.zufall && !KARUSSELL.mix) mische(null);
    const ids = EINST.zufall ? KARUSSELL.mix : CONFIG.karussell.seiten;
    for (const id of ids) if (pd.seiten.includes(id) && seiteAn(id)) f.push(...seiteFolien(id));
  }
  return f.length ? f : seiteFolien('uhr');
}
/* nächste Folie in der alten Reihenfolge, die es in der neuen noch gibt (Index in folge oder -1) */
function naechsteVorhandene(alt, folge, key, dir = 1){
  const keys = folge.map(f => f.id + '|' + f.i), a = alt.indexOf(key), n = alt.length;
  if (a >= 0) for (let s = 1; s < n; s++) { const j = keys.indexOf(alt[((a + dir * s) % n + n) % n]); if (j >= 0) return j; }
  return -1;
}
const POS_SPEICHER = 'opd.pos.v1';
function merkePos(folge){
  try { localStorage.setItem(POS_SPEICHER, JSON.stringify({ id: KARUSSELL.id, i: KARUSSELL.i, mix: KARUSSELL.mix, folge: folge.map(f => f.id + '|' + f.i), t: Date.now() })); } catch(e) {}
}
/* Nach dem Neuladen (Befehl per ?b=, Update) an der alten Stelle weitermachen, sobald die Daten da sind */
function ladePos(){
  try {
    const p = JSON.parse(localStorage.getItem(POS_SPEICHER));
    if (!p || !p.id || Date.now() - p.t > 15 * 60000) return;
    if (EINST.zufall && Array.isArray(p.mix)) KARUSSELL.mix = p.mix;
    KARUSSELL.ziel = { id: p.id, i: p.i, alt: p.folge || [], schritt: 0, bis: Date.now() + 10000 };
  } catch(e) {}
}
const aktuelleFolie = () => KARUSSELL.folge.find(f => f.id === KARUSSELL.id && f.i === KARUSSELL.i) || null;
function blaettern(schritt){
  const l = KARUSSELL.folge; if (!l.length) return;
  const k = Math.max(0, l.findIndex(f => f.id === KARUSSELL.id && f.i === KARUSSELL.i));
  if (schritt > 0 && k + 1 >= l.length && neueRunde()) { const f = KARUSSELL.folge[0]; KARUSSELL.id = f.id; KARUSSELL.i = f.i; KARUSSELL.seit = Date.now(); return; }
  const f = l[(k + schritt + l.length) % l.length];
  KARUSSELL.id = f.id; KARUSSELL.i = f.i; KARUSSELL.seit = Date.now();
}
function zeichneKarussell(){
  const an = imKarussell(), vorher = document.body.classList.contains('karussell');
  document.body.classList.toggle('karussell', an);
  if (an !== vorher) pixelShift();
  if (!an) return;
  const alt = KARUSSELL.folge.map(f => f.id + '|' + f.i);
  let folge = KARUSSELL.folge = baueFolge();
  const z = KARUSSELL.ziel;
  if (z) {                                               // gemerkte Stelle vor dem Neuladen
    const j = folge.findIndex(f => f.id === z.id && f.i === z.i);
    if (j >= 0 || Date.now() > z.bis) {
      KARUSSELL.ziel = null;
      const w = j >= 0 ? j : naechsteVorhandene(z.alt, folge, z.id + '|' + z.i, 1), f = folge[Math.max(0, w)];
      KARUSSELL.id = f.id; KARUSSELL.i = f.i; KARUSSELL.seit = Date.now();
      const rest = j < 0 && z.schritt > 0 ? z.schritt - 1 : z.schritt;
      for (let s = 0; s < Math.abs(rest); s++) blaettern(Math.sign(rest));
      folge = KARUSSELL.folge;
    }
  }
  let k = folge.findIndex(f => f.id === KARUSSELL.id && f.i === KARUSSELL.i);
  if (k < 0) {                                           // aktuelle Folie gibt es nicht mehr: mit der nächsten weitermachen
    const w = naechsteVorhandene(alt, folge, KARUSSELL.id + '|' + KARUSSELL.i, 1);
    k = w >= 0 ? w : Math.max(0, folge.findIndex(f => f.id === KARUSSELL.id));
    KARUSSELL.id = folge[k].id; KARUSSELL.i = folge[k].i; KARUSSELL.seit = Date.now();
  } else if (Date.now() - KARUSSELL.seit >= dauer(folge[k]) * 1000 - 200) {
    if (k + 1 >= folge.length && neueRunde()) { folge = KARUSSELL.folge; k = 0; } else k = (k + 1) % folge.length;
    KARUSSELL.id = folge[k].id; KARUSSELL.i = folge[k].i; KARUSSELL.seit = Date.now();
  }
  const cur = folge[k];
  document.body.classList.toggle('k-uebersicht', !!cur.uebersicht);
  document.body.classList.toggle('k-bild', !!cur.bild);
  if (BILD.art !== (cur.art || null)) { if (BILD.art === 'bild') BILD.wahl = null; if (BILD.art === 'foto') FOTO.wahl = null; BILD.art = cur.art || null; }   // nach dem Bild beim nächsten Mal neues wählen
  document.body.classList.toggle('k-qr', !!cur.qr);        // QR-Code im Vollbild ohne Kopfzeile
  const akku = modulDef('akku');
  const akkuHtml = akku && sichtbar(akku) ? MODULE.akku.render(akku.optionen) : '';
  if ($('#k-akku').innerHTML !== akkuHtml) $('#k-akku').innerHTML = akkuHtml;
  $('#k-uhr').textContent = cur.id === 'uhr' ? '' : hm(new Date());
  const punkte = folge.length > 1 ? folge.map((f, j) => j === k
    ? `<i class="an"><b data-s="${KARUSSELL.seit}" style="animation-duration:${dauer(f)}s"></b></i>` : `<i${j < k ? ' class="war"' : ''}></i>`).join('') : '';
  if ($('#k-punkte').innerHTML !== punkte) $('#k-punkte').innerHTML = punkte;
  const el = $('#k-seite'), key = cur.id + '|' + cur.i;
  if (el.dataset.key !== key || cur.h !== KARUSSELL.html) {
    const neu = el.dataset.key !== key, gleicheSeite = neu && el.dataset.key && el.dataset.key.split('|')[0] === cur.id;
    KARUSSELL.html = cur.h; el.dataset.key = key; el.innerHTML = cur.h;
    if (neu) merkePos(folge);
    if (neu && el.firstChild.animate) {                      // weich einblenden: Termine von unten, Folien einer Seite von rechts, neue Seite leicht von unten
      const von = gleicheSeite ? (RICHTUNG[cur.id] === 'hoch' ? 'translateY(45%)' : 'translateX(14%)') : 'translateY(5%)';
      el.firstChild.animate([{ opacity: 0, transform: von }, { opacity: 1, transform: 'none' }], { duration: gleicheSeite ? 650 : 900, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
  }
  passeSeite();
}
/* Schrift (Fraunces) kommt erst nach der ersten Messung an: dann neu einpassen */
const neuEinpassen = () => { KARUSSELL.fitKey = ''; passeSeite(); };
if (document.fonts) { document.fonts.addEventListener?.('loadingdone', neuEinpassen); document.fonts.ready.then(neuEinpassen); }
/* Big Mode: größte Schrift suchen, bei der die Folie noch ganz in den Platz passt */
const passt = (inn, H) => inn.offsetHeight <= H && ![inn, ...inn.querySelectorAll('*')].some(x => x.scrollWidth > x.clientWidth + 1);
function passeSeite(){
  const el = $('#k-seite'), f = $('#k-flaeche'), fit = el.firstElementChild;
  if (!fit) return;
  const W = f.clientWidth - 8, H = f.clientHeight - 6;
  if (W <= 0 || H <= 0) return;
  const key = [KARUSSELL.id, KARUSSELL.i, W, H, fit.innerHTML].join('|');
  if (key === KARUSSELL.fitKey) return;
  el.style.width = W + 'px'; fit.style.height = H + 'px';
  const inn = fit.firstElementChild;
  let lo = 24, hi = 900;
  for (let n = 0; n < 14; n++) { const m = (lo + hi) / 2; fit.style.fontSize = m + 'px'; if (passt(inn, H)) lo = m; else hi = m; }
  fit.style.fontSize = Math.floor(lo) + 'px'; KARUSSELL.fitKey = key;
  // ragt die Folie in den Streifen der Kopfzeile, Kopfzeile ausblenden (die Folie bekommt die volle Höhe)
  const oben = (f.clientHeight - inn.offsetHeight) / 2;
  document.body.classList.toggle('k-kopf-weg', oben < $('#k-kopf').offsetHeight + 2);
}
/* ---------- Befehle von außen: …/amoleddash/#b=<befehl> (Alexa → MacroDroid → Fully, oder Browser) ----------
   big, uebersicht, auto, nacht · Modi: urlaub, urlaub-aus, arbeit, eigen, standard, eigene, kalender (= wieder nach Kalender)
   morgen (beendet nur die Nacht), zufall, zufall-aus,
   uhr / wetter / termine / zitat … (nur diese Seite, groß), weiter, zurueck, hell:50 (nur in Fully) */
const MODUS_NAMEN = { big: 'Big Modus', karussell: 'Big Modus', uebersicht: 'Übersicht', info: 'Übersicht', auto: 'Auto', nacht: 'Nacht' };
/* „Gäste“ → „gaeste“: so heißen Modus-Kennungen und Befehle */
const slug = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/* Modus aus einem Befehl: Kennung, „modus-<name>“ oder der Name selbst (auch mit Umlauten) */
function modusAusBefehl(b){
  const alle = modiAlle(), x = b.replace(/^modus-/, '');
  if (alle[x]) return x;
  return Object.keys(alle).find(id => slug(alle[id].name) === x) || null;
}
/* ---------- Schnee im Winter (Dezember bis Februar): langsam fallend, drei Tiefenebenen (feine, mittlere und große weiche Flocken) ----------
   Eigenes Canvas hinter allem, ca. 30 Bilder/s, vorgezeichnete Flocken; pausiert bei Abwesenheit, im Editor und wenn die Seite verdeckt ist. */
const SCHNEE = { c: null, x: null, flocken: [], lauf: false, letzt: 0, w: 0, h: 0, u: 1, sprite: [] };
const SCHNEE_EBENEN = [   // Anteil, Radius px, Fallgeschwindigkeit px/s, Schwingung px, Deckkraft, weich
  { anteil: .50, r: [1.4, 2.4],  v: [16, 26], sw: [6, 14],  a: [.6, .95],  weich: 0 },
  { anteil: .36, r: [2.8, 5],    v: [26, 40], sw: [10, 22], a: [.55, .9],  weich: 0 },
  { anteil: .14, r: [9, 20],     v: [40, 62], sw: [18, 36], a: [.2, .4],   weich: 1 },
];
const akkuLeer = () => EINST.schneeAkku !== false && STROM.akku !== null && STROM.laedt === false && STROM.akku < 0.2;   // ohne Kabel und unter 20 %
const schneeAn = () => (EINST.schnee ?? true) && !EINST.ruhig && !akkuLeer() && CONFIG.schnee.monate.includes(new Date().getMonth() + 1);
function schneeSprite(weich){
  const d = 64, c = document.createElement('canvas'); c.width = c.height = d;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 31);
  if (weich) { g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.4, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  x.fillStyle = g; x.fillRect(0, 0, d, d);
  return c;
}
const zw = ([a, b]) => a + Math.random() * (b - a);
function schneeNeu(ebene, anfang){
  const e = SCHNEE_EBENEN[ebene];
  const u = SCHNEE.u, r = zw(e.r) * u;
  return { e: ebene, x: Math.random() * SCHNEE.w, y: anfang ? Math.random() * SCHNEE.h : -r * 2, r, v: zw(e.v) * u, sw: zw(e.sw) * u, f: .25 + Math.random() * .5, p: Math.random() * 6.28, a: zw(e.a) };
}
function schneeGroesse(){
  const c = SCHNEE.c, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  SCHNEE.w = innerWidth; SCHNEE.h = innerHeight;
  SCHNEE.u = Math.max(.9, Math.min(2, Math.min(SCHNEE.w, SCHNEE.h) / 420));   // Flockengröße wächst mit dem Bildschirm
  c.width = Math.round(SCHNEE.w * dpr); c.height = Math.round(SCHNEE.h * dpr);
  SCHNEE.x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = Math.max(60, Math.min(170, Math.round(SCHNEE.w * SCHNEE.h / 6000)));
  SCHNEE.flocken = [];
  SCHNEE_EBENEN.forEach((e, i) => { for (let k = 0, m = Math.round(n * e.anteil); k < m; k++) SCHNEE.flocken.push(schneeNeu(i, true)); });
  SCHNEE.flocken.sort((a, b) => a.e - b.e);   // große Flocken zuletzt = vorne
}
function schneeRahmen(ts){
  if (!SCHNEE.lauf) return;
  requestAnimationFrame(schneeRahmen);
  if (ts - SCHNEE.letzt < 32) return;
  const dt = Math.min(.1, (ts - SCHNEE.letzt) / 1000); SCHNEE.letzt = ts;
  const x = SCHNEE.x, t = ts / 1000, wind = Math.sin(t * .13) * 5;
  x.clearRect(0, 0, SCHNEE.w, SCHNEE.h);
  for (let i = 0; i < SCHNEE.flocken.length; i++) {
    const f = SCHNEE.flocken[i];
    f.y += f.v * dt; f.p += f.f * dt;
    const px = f.x + Math.sin(f.p) * f.sw;
    f.x += wind * dt * (1 + f.e * .5);
    if (f.y - f.r > SCHNEE.h || f.x < -40 || f.x > SCHNEE.w + 40) { SCHNEE.flocken[i] = schneeNeu(f.e, false); continue; }
    x.globalAlpha = f.a;
    x.drawImage(SCHNEE.sprite[SCHNEE_EBENEN[f.e].weich], px - f.r, f.y - f.r, f.r * 2, f.r * 2);
  }
  x.globalAlpha = 1;
}
function schneePruefen(){
  const soll = schneeAn() && !document.body.classList.contains('abwesend') && !document.body.classList.contains('nacht') && !imEditor();
  if (soll === SCHNEE.lauf) return;
  if (soll) {
    if (!SCHNEE.c) {
      SCHNEE.c = $('#schnee'); SCHNEE.x = SCHNEE.c.getContext('2d'); SCHNEE.sprite = [schneeSprite(0), schneeSprite(1)];
      addEventListener('resize', () => { if (SCHNEE.lauf) schneeGroesse(); });
    }
    schneeGroesse(); SCHNEE.c.style.display = 'block'; SCHNEE.lauf = true; SCHNEE.letzt = 0; requestAnimationFrame(schneeRahmen);
  } else {
    SCHNEE.lauf = false;
    if (SCHNEE.c) { SCHNEE.c.style.display = 'none'; SCHNEE.x.clearRect(0, 0, SCHNEE.w, SCHNEE.h); }
  }
}

/* Einrichtungs-Link für einen eigenen Modus (Name bleibt nur im Handy, nicht im Code):
   …/amoleddash/#modus=<Name>&seiten=uhr,wetter,…  · wiederholter Aufruf ändert denselben Modus erneut. */
function modusEinrichten(){
  if (!/[#&]modus=/.test(location.hash)) return;
  const p = new URLSearchParams(location.hash.slice(1));
  const name = (p.get('modus') || '').trim();
  if (!name) return;
  const seiten = (p.get('seiten') || 'uhr,wetter').split(',').map(s => s.trim()).filter(Boolean);
  const reserviert = ['auto', 'nacht', 'karussell', 'info', 'big', 'uebersicht', 'urlaub', 'urlaub-aus', 'standard', 'morgen', 'weiter', 'zurueck', 'hell', 'kalender', 'zufall', 'zufall-aus'];
  let id = slug(name) || 'modus';
  if (!(EINST.modi[id] && EINST.modi[id].name === name)) {
    const basis = id; let n = 2;
    while ((CONFIG.profile[id] && CONFIG.profile[id].name !== name) || reserviert.includes(id) || (SEITEN[id] && !EINST.modi[id])) id = basis + '-' + n++;
  }
  EINST.modi[id] = Object.assign({}, EINST.modi[id], { name, seiten, datum: true, eigen: true });
  schreibEinst(EINST);
  history.replaceState(null, '', location.pathname);
  toast('✓ Modus „' + name + '“ eingerichtet (Befehl: dash-' + id + ')', 5000);
}
function befehl(roh){
  // mehrere Alexa-Meldungen in einem Text: die letzte zählt; „dash urlaub aus“ = „urlaub-aus“, „dash hell 50“ = „hell:50“
  const alle = [...String(roh).toLowerCase().replace(/\+/g, ' ').matchAll(/\bdash[\s:_-]*([a-z0-9äöüß]+(?:[\s:=-]+[a-z0-9äöüß]+)*)/g)];
  if (alle.length) roh = alle[alle.length - 1][1];
  roh = String(roh).trim().replace(/^(hell)[\s-]+(\d+)/, '$1:$2').replace(/\s+/g, '-');
  EINST.letzterBefehl = { roh: String(roh).slice(0, 40), zeit: Date.now(), ok: true };
  const teile = String(roh).toLowerCase().trim().replace(/^dash[\s:_-]*/, '').replace(/[.!\s]+$/, '').split(/[:=]/);   // „dash-big“ von Alexa = „big“
  let b = slug(teile[0] || '').replace(/^modus-(?=.)/, '');       // „übersicht“ = „uebersicht“, „zurück“ = „zurueck“, „modus uhr“ = „uhr“
  if (b === 'automatisch') b = 'auto';
  const wert = teile[1];
  const nachtWeg = () => { if (EINST.modus === 'info' || EINST.modus === 'nacht') EINST.modus = null; };   // Modus-Befehl beendet Nacht/Übersicht von Hand
  let text = '', mid;
  if (MODUS_NAMEN[b]) {
    EINST.fest = null; EINST.modus = b === 'big' ? 'karussell' : b === 'uebersicht' ? 'info' : b; text = MODUS_NAMEN[b];
    if (b === 'auto') { setzeHand(null); text = 'Auto (Modus nach Kalender)'; }
  }
  else if (b === 'urlaub-aus') {         // ohne Urlaubstermin: zurück zum Kalender; mit: dessen Modus ohne Urlaub
    nachtWeg();
    if (!kalenderBereit()) { setzeHand(null); EINST.hand = { id: OHNE_URLAUB, key: null }; }
    else if (urlaubTermin()) setzeHand(kalenderLage(true).id || 'standard', true); else setzeHand(null);
    text = 'Urlaub aus';
  }
  else if (b === 'kalender') { nachtWeg(); setzeHand(null); text = 'Modus nach Kalender'; }
  else if ((mid = modusAusBefehl(b))) {
    if (mid === 'urlaub' && aktiverModusId() !== 'urlaub') EINST.urlaubAn = {};   // neuer Urlaub: Übersicht wieder mit Uhr + Wetter
    setzeHand(mid); nachtWeg(); text = 'Modus ' + modiAlle()[mid].name;
  }
  else if (b === 'morgen') {            // Guten Morgen: nur die Nacht beenden, danach gilt der heutige Modus
    if (EINST.modus === 'nacht') EINST.modus = null;
    const n = new Date(), s = nachtStart(n); if (s <= n) s.setDate(s.getDate() + 1);   // Kalendertag, nicht 24 h (Zeitumstellung)
    EINST.nachtAus = +s; text = 'Guten Morgen';
  }
  else if (b === 'zufall' || b === 'zufall-aus') { EINST.fest = null; EINST.zufall = b === 'zufall'; KARUSSELL.mix = null; text = EINST.zufall ? 'Zufällige Reihenfolge' : 'Feste Reihenfolge'; }
  else if (b === 'weiter' || b === 'zurueck') {
    schreibEinst(EINST); const s = b === 'weiter' ? 1 : -1;
    if (KARUSSELL.ziel) KARUSSELL.ziel.schritt += s;       // nach dem Neuladen: ab der alten Stelle blättern
    else { blaettern(s); zeichneAlles(); }
    return;
  }
  else if (b === 'hell') {
    schreibEinst(EINST);
    if (!(Number(wert) > 0)) { toast('Helligkeit: Zahl fehlt (z. B. hell:50)'); return; }
    const v = Math.min(100, Math.max(1, Number(wert)));
    if (window.fully && fully.setScreenBrightness) { fully.setScreenBrightness(Math.round(v * 2.55)); toast('✓ Helligkeit ' + v + ' %'); }
    else toast('Helligkeit geht nur in Fully');
    return;
  }
  else if (SEITEN[b]) { EINST.fest = b; EINST.festTag = new Date().toDateString(); EINST.modus = 'karussell'; text = 'Nur diese Seite (bis zum nächsten Umschalten)'; }
  else { EINST.letzterBefehl.ok = false; schreibEinst(EINST); toast('Unbekannter Befehl: ' + b); return; }
  EINST.letzterBefehl.ergebnis = text; EINST.fremd = null;
  schreibEinst(EINST); KARUSSELL.id = null; KARUSSELL.seit = 0; KARUSSELL.ziel = null;
  zeigeModus(); platziereModule(); zeichneAlles(); toast('✓ ' + text, 5000);
}
function hashBefehl(){
  const m = location.hash.match(/[#&]b=([^&]+)/) || location.search.match(/[?&]b=([^&]+)/);   // #b=… oder ?b=… (falls das # unterwegs verloren geht)
  if (!m) return;
  history.replaceState(null, '', location.pathname);
  let s = m[1].replace(/\+/g, ' ');                  // Leerzeichen kommen in Adressen auch als „+“
  try { s = decodeURIComponent(s); } catch(e) {}      // kaputte %-Kodierung: Rohtext nehmen
  try { befehl(s); } catch(e) { console.error(e); toast('Befehl fehlerhaft: ' + s.slice(0, 30)); }
}
window.addEventListener('hashchange', hashBefehl);

/* Antippen: Mitte und rechts = weiter, linker Rand = zurück (wie bei Status-Meldungen), oberer Rand = Bedienung.
   Auf der QR-Folie kopiert ein Tipp in die Mitte den Link. Wischen blättert ebenfalls. */
let tippStart = null;
document.addEventListener('pointerdown', e => { tippStart = imKarussell() && !document.body.classList.contains('abwesend') && !e.target.closest('#bedienung,#panel') ? { x: e.clientX, y: e.clientY } : null; });
document.addEventListener('pointerup', async e => {
  if (!tippStart) return;
  const dx = e.clientX - tippStart.x, dy = e.clientY - tippStart.y, y0 = tippStart.y; tippStart = null;
  if (Math.abs(dx) > 60) { blaettern(dx < 0 ? 1 : -1); zeichneAlles(); return; }
  if (Math.hypot(dx, dy) > 20 || y0 < innerHeight * 0.2) return;     // oben öffnet die Bedienung (anderer Handler)
  const x = e.clientX / innerWidth, cur = aktuelleFolie();
  if (cur && cur.qr && x > 0.25 && x < 0.75) { toast(await kopiere(cur.qr) ? '✓ Link kopiert' : 'Kopieren nicht möglich'); KARUSSELL.seit = Date.now(); return; }
  blaettern(x < 0.25 ? -1 : 1); zeichneAlles();
});

/* Uhr so groß wie möglich (halbe Breite bzw. Bildschirmhöhe), Datum deutlich kleiner darunter */
/* Übersicht nur mit Wetter (oben links) und Uhr (oben rechts), unten nichts: beide so groß, dass sie fast aneinander grenzen */
function passeGross(){
  const sicht = id => { const x = instanzen.find(i => i.def.modul === id); return x && !x.el.hidden && x.el.innerHTML.trim() ? x : null; };
  const uhr = sicht('uhr'), wetter = sicht('wetter'), b = $('#buehne');
  const an = !!(uhr && wetter && instanzen.every(x => x === uhr || x === wetter || x.def.modul === 'akku' || x.el.hidden || !x.el.innerHTML.trim())
    && lage(uhr.def).pos === 'or' && lage(wetter.def).pos === 'ol' && !imEditor() && !document.body.classList.contains('nacht') && innerWidth > innerHeight);
  document.body.classList.toggle('gross', an);
  if (!wetter) return;
  const basis = lage(wetter.def).s;
  if (!an) { wetter.el.style.setProperty('--s', basis); return; }
  wetter.el.style.setProperty('--s', 1);
  const ow = wetter.el.offsetWidth, oh = wetter.el.offsetHeight;
  if (!ow || !oh) return;
  const f = Math.min(b.clientWidth * 0.485 / ow, b.clientHeight * 0.62 / oh);
  wetter.el.style.setProperty('--s', Math.max(basis, f).toFixed(3));
}
let uhrStand = '';
function passeUhr(){
  const z = $('.uhr-zeit'), d = $('.uhr-datum');
  if (!z || !d || !z.offsetWidth) return;             // ausgeblendet: später messen
  const nacht = document.body.classList.contains('nacht');
  const gross = document.body.classList.contains('gross');
  const spalte = $('#buehne').clientWidth * (innerWidth > innerHeight ? (gross ? 0.485 : 0.47) : 1);
  // nur neu messen, wenn sich etwas geändert hat (der Text wird dabei neu erzeugt → style ist leer)
  const stand = [nacht, gross, innerWidth, innerHeight, spalte, z.textContent].join('|');
  if (stand === uhrStand && (nacht || z.style.fontSize)) return;
  uhrStand = stand;
  z.style.fontSize = d.style.fontSize = '';
  z.style.width = 'max-content';
  z.style.fontSize = '100px';
  if (nacht) {                  // so groß, dass alle Ziffern auch mit Pixel-Shift sichtbar bleiben
    const b = $('#buehne'), cs = getComputedStyle(b), rand = 2 * CONFIG.pixelShift.nachtMaxPx;
    const breit = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - rand;
    z.style.fontSize = Math.floor(Math.min(100 * breit / z.offsetWidth, (innerHeight - rand) / 0.86)) + 'px';
    return;
  }
  const hoehe = innerHeight * (innerWidth > innerHeight ? (gross ? 0.6 : 0.42) : 0.22);
  const f = Math.min(100 * spalte / z.offsetWidth, hoehe);
  z.style.fontSize = f + 'px';
  d.style.fontSize = (f * 0.23) + 'px';
}
addEventListener('resize', () => { platziereModule(); zeichneAlles(); });

/* =====================================================================
   Automatik: Strom weg → Dashboard aus, Strom da → Dashboard an
   ===================================================================== */
const STROM = { laedt: null, akku: null, seit: Date.now(), spickenBis: 0, warAbwesend: false };

async function stromStart(){
  try {
    if (navigator.getBattery) {
      const b = await navigator.getBattery();
      const upd = () => stromStatus(b.charging, b.level);
      b.addEventListener('chargingchange', upd); b.addEventListener('levelchange', upd);
      upd(); return;
    }
  } catch(e) {}
  // Ersatz: JavaScript-Schnittstelle von Fully Kiosk
  if (window.fully && typeof fully.isPlugged === 'function') {
    const upd = () => { try { stromStatus(!!fully.isPlugged(), fully.getBatteryLevel() / 100); } catch(e) {} };
    upd(); setInterval(upd, 20000);
  }
}
function stromStatus(laedt, akku){
  STROM.akku = akku;
  if (laedt === STROM.laedt) return;
  STROM.laedt = laedt; STROM.seit = Date.now();
  if (laedt) { STROM.spickenBis = 0; zeichneAlles(); holeWetter(); holeTermine(); }
}
function istAbwesend(){
  if (imEditor()) return false;
  if (Date.now() < STROM.spickenBis) return false;
  if (EINST.abwTest) return true;
  if (!stromAn() || STROM.laedt !== false) return false;
  return Date.now() - STROM.seit > CONFIG.strom.schwarzNachMin * 60000;
}
/* setzt den Zustand, gibt true zurück, wenn abwesend */
function pruefeStrom(){
  const abw = istAbwesend();
  document.body.classList.toggle('abwesend', abw);
  if (abw !== STROM.warAbwesend) {
    STROM.warAbwesend = abw;
    if (CONFIG.strom.bildschirmAus && window.fully) {
      try { abw ? fully.turnScreenOff(true) : fully.turnScreenOn(); } catch(e) {}
      if (!abw) setTimeout(querFest, 1500);
    }
    if (!abw) { holeWetter(); holeTermine(); holeFahrt(); }
  }
  return abw;
}

/* =====================================================================
   OLED-Schutz: Pixel-Shift + Nachtmodus
   ===================================================================== */
function pixelShift(){
  const b = $('#buehne'), k = $('#karussell');
  if (!pixelAn() || imEditor()) { b.style.transform = k.style.transform = ''; return; }
  const m = document.body.classList.contains('nacht') ? CONFIG.pixelShift.nachtMaxPx : CONFIG.pixelShift.maxPx, r = () => Math.round((Math.random() * 2 - 1) * m);
  b.style.transform = k.style.transform = `translate(${r()}px, ${r()}px)`;
}

/* Ende der aktuellen Nacht: Beginn des Routine-Termins (z. B. „Morgen Routine“),
   sonst die feste Zeit CONFIG.nacht.bis. Die Routine wird gemerkt, weil sie nach
   ihrem Ende nicht mehr in den Kalenderdaten steht. */
const ROUTINE_SPEICHER = 'opd.routine.v1';
let routineMemo = null;
function morgenDerNacht(n){
  const m = new Date(n); if (n.getHours() >= 12) m.setDate(m.getDate() + 1);
  m.setHours(0, 0, 0, 0); return m;
}
function nachtEnde(n){
  const morgen = morgenDerNacht(n), key = morgen.toDateString();
  const titel = (CONFIG.nacht.endeBeiTermin || []).map(s => s.toLowerCase());
  const t = (DATEN.termine || []).find(x => !x.ganztag && titel.includes(String(x.titel).toLowerCase())
    && gleicherTag(new Date(x.start), morgen) && new Date(x.start).getHours() < 12);
  if (routineMemo === null) {
    try { routineMemo = JSON.parse(localStorage.getItem(ROUTINE_SPEICHER)) || {}; } catch(e) { routineMemo = {}; }
  }
  if (t && routineMemo[key] !== t.start) {
    routineMemo = { [key]: t.start };
    try { localStorage.setItem(ROUTINE_SPEICHER, JSON.stringify(routineMemo)); } catch(e) {}
  }
  const gemerkt = routineMemo;
  if (gemerkt[key]) return { zeit: new Date(gemerkt[key]), routine: true };
  const e = new Date(morgen), b = minDesTages(CONFIG.nacht.bis);
  e.setHours(Math.floor(b / 60), b % 60); return { zeit: e, routine: false };
}
function nachtStart(n){
  const s = morgenDerNacht(n), a = minDesTages(CONFIG.nacht.von);
  if (a >= 12 * 60) s.setDate(s.getDate() - 1);
  s.setHours(Math.floor(a / 60), a % 60); return s;
}
function istNacht(){
  if (imEditor()) return false;
  if (modus() !== 'auto') return modus() === 'nacht';
  if ((profilDef() || {}).keineNacht) return false;
  if (Date.now() < EINST.nachtAus) return false;          // „Guten Morgen“ hat die Nacht beendet
  const n = new Date(), ende = nachtEnde(n);
  if (n < nachtStart(n) || n >= ende.zeit) return false;
  if (!ende.routine) {   // ohne Routine-Termin: Abfahrt weckt als Sicherheit
    const abf = CONFIG.module.find(m => m.modul === 'abfahrt');
    const x = abf && naechsteAbfahrt(abf.optionen);
    if (x && x.abfahrt - Date.now() < CONFIG.nacht.abfahrtWeckt * 60000) return false;
  }
  return true;
}
function pruefeNacht(){
  const n = istNacht(), gewechselt = n !== document.body.classList.contains('nacht');
  document.body.classList.toggle('nacht', n);
  if (gewechselt) pixelShift();
  $('#dimmer').style.opacity = n ? String(1 - CONFIG.nacht.helligkeit) : '0';
}

/* =====================================================================
   Bildschirm wach halten, Vollbild, Zahnrad
   ===================================================================== */
let wakeLock = null;
/* Quer festhalten: nach dem Einschalten (Sperrbildschirm hochkant) dreht Android sonst manchmal nicht zurück */
function querFest(){ try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch(e) {} }
async function wachHalten(){
  querFest();
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } }
  catch(e) { /* nur über https/localhost möglich */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { wachHalten(); holeTermine(); holeWetter(); holeFahrt(); pruefeUpdate(); } });
window.addEventListener('online', () => { holeWetter(); holeTermine(); holeFahrt(); });   // WLAN wieder da → nicht bis zu 60 s auf die nächste Wiederholung warten

/* ---------- Ruhige Anzeige: keine Animationen, kein Schnee (Zahnrad). Ohne Strom (abwesend) gilt es immer ---------- */
function ruhigPruefen(){ document.body.classList.toggle('ruhig', !!EINST.ruhig); }

/* ---------- Sicherung: alle Einstellungen als Datei (enthält Token und Schlüssel: nicht weitergeben, nicht ins Repo) ---------- */
const SICHERUNG_OHNE = ['dev', 'fehlerLog', 'letzterBefehl', 'abwTest'];
function sicherungExport(){
  const o = Object.assign({}, EINST); SICHERUNG_OHNE.forEach(k => delete o[k]);
  const a = document.createElement('a'), d = new Date();
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ amoleddash: 1, einst: o }, null, 1)], { type: 'application/json' }));
  a.download = `amoleddash-sicherung-${d.getFullYear()}${zwei(d.getMonth() + 1)}${zwei(d.getDate())}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast('Sicherung gespeichert');
}
async function sicherungImport(datei){
  try {
    const j = JSON.parse(await datei.text());
    if (!j || j.amoleddash !== 1 || !j.einst || typeof j.einst !== 'object') throw new Error('Keine Sicherung');
    if (!confirm('Alle Einstellungen aus der Sicherung übernehmen? Die aktuellen werden ersetzt.')) return;
    const neu = Object.assign({}, j.einst); SICHERUNG_OHNE.forEach(k => delete neu[k]);
    for (const k of SICHERUNG_OHNE) if (EINST[k] !== undefined) neu[k] = EINST[k];
    schreibEinst(neu); location.reload();
  } catch(e) { toast('Sicherung nicht lesbar'); }
}
$('#sicherungExport').addEventListener('click', sicherungExport);
$('#sicherungDatei').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) sicherungImport(f); });

/* ---------- Zahnrad: Abschnitte einklappbar (jede Überschrift mit allem bis zur nächsten) ---------- */
(function gruppen(){
  const box = document.querySelector('#panel .p-box'), fuss = box.querySelector('.fuss');
  let det = null;
  for (const el of [...box.children]) {
    if (el === fuss) break;
    if (el.tagName === 'H3') {
      det = document.createElement('details'); det.className = 'gruppe';
      const sm = document.createElement('summary'); box.insertBefore(det, el); det.appendChild(sm); sm.appendChild(el);
    } else if (det) det.appendChild(el);
  }
})();

/* Automatisches Update: neue Version online? → selbst neu laden (am Cache vorbei) */
const eigeneVersion = CONFIG.version.split(' ')[0];
let updateWartet = null;
async function pruefeUpdate(){
  if (location.protocol !== 'https:') return;
  if (updateWartet) return ladeWennWartet();
  try {
    const r = await fetch(location.pathname + '?pruefen=' + Date.now(), { cache: 'no-store' });
    const m = (await r.text()).match(/name="app-version" content="(\d+\.\d+\.\d+)/);
    if (m && m[1] !== eigeneVersion) { updateWartet = m[1]; ladeWennWartet(); }
  } catch(e) {}
}
/* Zahnrad offen oder Layout-Editor aktiv: erst danach neu laden, sonst gehen Eingaben verloren */
function ladeWennWartet(){
  if (!updateWartet || $('#panel').classList.contains('offen') || imEditor()) return;
  location.replace(location.pathname + '?v=' + updateWartet);
}

function vollbild(){
  const d = document.documentElement;
  if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}

let zeigerTimer;
document.addEventListener('pointerdown', e => {
  wachHalten();
  if (document.body.classList.contains('abwesend')) {   // kurz spicken
    STROM.spickenBis = Date.now() + CONFIG.strom.spickenSek * 1000;
    zeichneAlles(); return;
  }
  if ($('#panel').classList.contains('offen') || imEditor()) return;
  if (imKarussell() && e.clientY > innerHeight * 0.2 && !e.target.closest('#bedienung')) return;   // Karussell: nur der obere Rand öffnet die Bedienung
  zeigeBedienung();
});
document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') zeigeBedienung(); });   // nur echte Maus (Tipps auf dem Handy erzeugen auch Mausereignisse)
function zeigeBedienung(){
  document.body.classList.add('zeiger');
  clearTimeout(zeigerTimer);
  zeigerTimer = setTimeout(() => document.body.classList.remove('zeiger'), 5000);
}
function zeigeModus(){
  const pd = profilDef(); $('#modusName').textContent = 'Modus: ' + (pd ? pd.name : '–');
  document.querySelectorAll('#modus button').forEach(b => b.setAttribute('aria-pressed', b.dataset.modus === modus()));
}
$('#modus').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  EINST.modus = b.dataset.modus; EINST.fest = null; KARUSSELL.id = null;
  if (devAn() && EINST.dev.sim && EINST.dev.sim.seite) { delete EINST.dev.sim.seite; EINST.dev.aktiv = null; }   // Entwickler-Vorschau: Schalter oben gelten voll
  schreibEinst(EINST);
  zeigeModus(); zeichneAlles(); zeigeBedienung();
});

/* ---------- Einstellungs-Panel ---------- */
function fuelleFotos(){
  const c = rahmenCfg(); $('#eRFoto').checked = c.foto; $('#eRBild').checked = c.bild; $('#eRSek').value = String(c.sek);
  $('#fotoAnz').textContent = FOTO.items ? FOTO.items.length + ' Foto(s) auf diesem Gerät' : 'Fotos werden geladen …';
}
$('#fotoDatei').addEventListener('change', async e => {
  const d = [...e.target.files]; e.target.value = ''; if (!d.length) return;
  $('#fotoAnz').textContent = 'Speichere …'; const n = await speichereFotos(d); fuelleFotos(); toast(n + ' Foto(s) gespeichert');
});
$('#fotoWeg').addEventListener('click', async () => { if (confirm('Alle Fotos auf diesem Gerät löschen?')) { await loescheFotos(); fuelleFotos(); } });
function fuelleBild(){ const c = bildCfg(); $('#eBFlip').checked = c.flip; $('#eBKatze').checked = c.katze; $('#eBGaming').checked = c.gaming; $('#eBName').checked = c.name; }
function fuelleDev(){
  $('#eDev').checked = devAn(); $('#devBox').hidden = !devAn(); $('#eDevDemo').checked = !devAn() || EINST.dev.demo !== false;
  $('#devListe').innerHTML = CONFIG.aenderungen.slice(0, 3).map((a, i) =>
    `<div class="p-zeile"><span>${esc(a.titel)} <i class="k-dim">· v${esc(a.v)}</i><br><small class="k-dim">${esc(a.text)}</small></span><input type="checkbox" data-dev="${i}" ${devAn() && EINST.dev.aktiv === i ? 'checked' : ''} aria-label="${esc(a.titel)} ansehen"></div>`).join('');
  $('#devListe').querySelectorAll('input').forEach(c => c.addEventListener('change', () => { if (c.checked) $('#devListe').querySelectorAll('input').forEach(o => { if (o !== c) o.checked = false; }); }));
}
$('#eDev').addEventListener('change', () => { $('#devBox').hidden = !$('#eDev').checked; });
function uebernehmeDev(){
  if (!$('#eDev').checked) { EINST.dev = { an: false, sim: {}, bis: 0 }; return; }
  const c = $('#devListe').querySelector('input:checked'), a = c ? CONFIG.aenderungen[Number(c.dataset.dev)] : null;
  EINST.dev = { an: true, demo: $('#eDevDemo').checked, bis: devAn() ? EINST.dev.bis : Date.now() + 2 * 3600e3, sim: a ? a.sim : {}, aktiv: a ? Number(c.dataset.dev) : null, titel: a ? a.titel : '' };
  KARUSSELL.id = null;
}
function fuelleFehler(){
  $('#eStreifen').checked = EINST.streifen !== false;
  const l = (EINST.fehlerLog || []).slice().reverse();
  $('#fehlerLog').innerHTML = l.length ? l.map(e => { const i = fehlerInfo(e.q, e.roh), d = new Date(e.t);
    return `<div class="cd-k"><span>${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}. ${hm(d)} · ${esc(i.titel)}<br><small>${esc(i.hinweis)}</small></span></div>`; }).join('') : '<p class="hinweis">Keine Fehler seit dem letzten Löschen.</p>';
}
$('#fehlerWeg').addEventListener('click', () => { EINST.fehlerLog = []; schreibEinst(EINST); fuelleFehler(); });
function fuelleSchlafen(){ const c = schlafCfg(); $('#eSchlStd').value = c.stunden; $('#eSchlFenster').value = c.fensterMin; }
function fuelleSpaetest(){
  const c = spaetestCfg();
  $('#eSpAn').checked = c.an; $('#eSpFuss').value = c.fussMin; $('#eSpPuffer').value = c.pufferMin; $('#eSpRunden').value = String(c.rundenMin);
  const f = DATEN.fahrt, h = tagesPlan(new Date(), modulDef('abfahrt').optionen);
  $('#spInfo').textContent = 'Los = Arbeitsbeginn − Puffer − (Fahrzeit mit Verkehr + Fußweg, aufgerundet). Ohne Fahrzeit (TomTom) oder Arbeitstermin gilt der Kalendertermin „Zur Arbeit fahren“.'
    + (f && h.arbeit && Date.now() - f.stand <= 2 * 3600e3 ? ` Jetzt: Fahrt ${Math.round(f.sek / 60)} Min → los um ${hm(fahrenZeit(h))}.` : '');
}
function cdZeile(liste, o = {}, urlaub = false){
  const d = document.createElement('div'); d.className = 'cd-zeile';
  d.innerHTML = `<input type="text" class="cd-n" maxlength="40" autocomplete="off" aria-label="Name" placeholder="${urlaub ? 'Name (optional)' : 'Name, z. B. Geburtstag'}" value="${esc(o.name || '')}">`
    + `<div class="cd-f"><small>von</small><input type="date" class="cd-v" aria-label="von" value="${esc(o.von || '')}"></div>`
    + `<div class="cd-f"><small>bis</small><input type="date" class="cd-b" aria-label="bis" value="${esc(o.bis || '')}"></div>`
    + `<button type="button" class="knopf cd-x" aria-label="Zeile löschen">✕</button>`;
  d.querySelector('.cd-x').addEventListener('click', () => d.remove());
  $(liste).appendChild(d);
}
const cdLese = liste => [...document.querySelectorAll(liste + ' .cd-zeile')].map(r => {
  const von = r.querySelector('.cd-v').value, bis = r.querySelector('.cd-b').value || von;
  return { name: r.querySelector('.cd-n').value.trim().slice(0, 40), von, bis: bis < von ? von : bis };
}).filter(x => x.von);
function fuelleCountdown(){
  $('#eCdEvent').checked = EINST.cdEvent; $('#eCdUrlaub').checked = EINST.cdUrlaub;
  $('#cdEvents').innerHTML = ''; (EINST.cdEvents || []).forEach(o => cdZeile('#cdEvents', o));
  $('#cdUrlaubeEigen').innerHTML = ''; (EINST.cdUrlaube || []).forEach(o => cdZeile('#cdUrlaubeEigen', o, true));
  const k = kalenderUrlaube().filter(u => tageBis(u.bis) >= 0);
  $('#cdUrlaubKalender').innerHTML = DATEN.demo ? '<p class="hinweis">Kein Kalender verbunden.</p>'
    : !Array.isArray(DATEN.urlaube) ? '<p class="hinweis">Das Apps Script ist noch alt und liefert nur die nächsten Stunden. Neue Vorlage <i>apps-script.gs</i> einspielen, dann erscheinen hier alle Urlaube.</p>' + k.map(zeileUrlaub).join('')
    : k.length ? k.map(zeileUrlaub).join('') : '<p class="hinweis">Keine kommenden Urlaube im Kalender (ganztägiger Termin mit „Urlaub“).</p>';
}
const zeileUrlaub = u => `<div class="cd-k"><span>${esc(u.name)}</span><b>${zeitraum(u.von, u.bis)}</b></div>`;
$('#cdEventNeu').addEventListener('click', () => cdZeile('#cdEvents'));
$('#cdUrlaubNeu').addEventListener('click', () => cdZeile('#cdUrlaubeEigen', {}, true));
function oeffnePanel(){
  $('#eUrl').value = EINST.url; $('#eToken').value = EINST.token;
  $('#eTomtom').value = EINST.tomtom; $('#eStart').value = EINST.start; $('#eZiel').value = EINST.ziel;
  $('#ePixel').checked = pixelAn();
  $('#eSchnee').checked = EINST.schnee ?? true; $('#eRuhig').checked = !!EINST.ruhig; $('#eSchneeAkku').checked = EINST.schneeAkku !== false;
  { const o = ortCfg(); $('#eOrtName').value = o.name; $('#eOrtLat').value = o.lat; $('#eOrtLon').value = o.lon; }
  $('#eSek').checked = EINST.sek === null ? !!CONFIG.module.find(m => m.modul === 'uhr')?.optionen?.sekunden : EINST.sek;
  $('#eAbw').checked = EINST.abwTest;
  $('#eQr').checked = EINST.qr ?? CONFIG.teilen.qr;
  $('#eStrom').checked = stromAn();
  const s = STROM.laedt === null ? 'Ladezustand nicht lesbar (Browser unterstützt es nicht).'
    : (STROM.laedt ? 'Lädt' : 'Akku') + (STROM.akku !== null ? ` · ${Math.round(STROM.akku * 100)} %` : '');
  $('#stromInfo').textContent = `Ladekabel ab → nach ${CONFIG.strom.schwarzNachMin} Min schwarz, Kabel dran → sofort wieder an. Antippen zeigt ${CONFIG.strom.spickenSek} s lang an. Jetzt: ${s}`;
  const ne = nachtEnde(new Date());
  $('#nachtInfo').textContent = `Schalter oben: Auto, Nacht, Karussell oder Übersicht. Auto zeigt ab ${CONFIG.nacht.von} nur die große Uhr, gedimmt. Diese Nacht endet `
    + `${gleicherTag(ne.zeit, new Date()) ? 'heute' : 'morgen'} um ${hm(ne.zeit)} `
    + (ne.routine ? `(Beginn „${CONFIG.nacht.endeBeiTermin[0]}“).` : `(feste Zeit, kein Routine-Termin gefunden).`);
  $('#eTakt').innerHTML = CONFIG.karussell.wahl.map(v => `<option value="${v}">${v} s</option>`).join('');
  $('#eTakt').value = takt(); $('#eTag').value = tagBeiAuto();
  fuelleCountdown(); fuelleSpaetest(); fuelleSchlafen(); fuelleFehler(); fuelleDev(); fuelleBild(); if (!FOTO.items) ladeFotos().then(fuelleFotos); fuelleFotos();
  $('#eCdEvent').checked = EINST.cdEvent; $('#eCdUrlaub').checked = EINST.cdUrlaub;
  modiEntwurf = JSON.parse(JSON.stringify(modiAlle())); modiAktuell = 'standard';
  $('#eProfil').value = '';                 // keinen Zwischenstand der letzten Sitzung übernehmen
  fuelleModiListen();
  layoutReset = false;
  const akt = aktiverModusId(), h = EINST.hand, k = kalenderLage();   // erst prüfen (löscht abgelaufene Hand-Wahl), dann lesen
  $('#eProfil').value = h && h.id === akt && modiEntwurf[h.id] ? h.id : '';
  profilBeiOeffnen = $('#eProfil').value;
  listeUrlaub = urlaubAktiv(); zeigeModulTitel();
  zeigeModulListe(CONFIG.module.map(m => lage(m).an));
  $('#modusInfo').textContent = `Jetzt: ${modiAlle()[akt].name}`
    + (h && h.id === akt ? ` – von Hand, bis sich der Kalender ändert (Kalender: ${k.grund}).` : ` – nach Kalender (${k.grund}).`)
    + (EINST.fest ? ` Karussell zeigt nur die Seite „${SEITEN_NAMEN[EINST.fest] || EINST.fest}“ (per Befehl, bis zum nächsten Umschalten). Schalter „Karussell“ oder Speichern hebt das auf.` : '')
    + ` „Automatisch“ folgt dem Kalender: ganztägig „Urlaub“ oder „Modus <Name>“, Tag mit „Arbeit“ = Arbeit, sonst Standard.`
    + (DATEN.demo ? '' : ' Die Wahl gilt für alle Geräte mit diesem Kalender (Abgleich beim Kalenderabruf, alle 5 Min).');
  $('#eZufall').checked = !!EINST.zufall;
  const lb = EINST.letzterBefehl;
  $('#befehlInfo').textContent = (lb ? `Letzter Befehl: „${lb.roh}“ um ${hm(new Date(lb.zeit))}${lb.ok ? ' ✓' + (lb.ergebnis ? ' → ' + lb.ergebnis : '') : ' (unbekannt)'}.` : 'Noch kein Befehl von außen empfangen.')
    + (EINST.fremd ? ` Danach von einem anderen Gerät umgestellt auf „${EINST.fremd.name}“ um ${hm(new Date(EINST.fremd.zeit))}.` : '');
  $('#panel').classList.add('offen');
}
$('#zahnrad').addEventListener('click', oeffnePanel);
$('#schliessen').addEventListener('click', () => { $('#panel').classList.remove('offen'); ladeWennWartet(); });
function zeigeModulListe(an){
  $('#modulListe').innerHTML = CONFIG.module.map((m, i) =>
    `<div class="p-zeile"><span>${esc(m.name)}</span><input type="checkbox" data-mod="${m.modul}" aria-label="${esc(m.name)}" ${an[i] ? 'checked' : ''}></div>`).join('');
}
/* Welche Liste zeigt das Zahnrad gerade (Urlaub = eigene Liste nur für die Übersicht)? Danach wird auch gespeichert. */
let listeUrlaub = false, profilBeiOeffnen = '';
function zeigeModulTitel(){
  $('#modulTitel').textContent = listeUrlaub ? 'Module in der Übersicht (Urlaub)' : 'Module';
  $('#modulHinweis').textContent = listeUrlaub
    ? 'Im Urlaub gilt hier eine eigene Liste nur für die Übersicht. Welche Seiten das Karussell zeigt, stellst du unter „Modi verwalten“ ein.'
    : 'Ein/Aus gilt für die Übersicht und für die Seiten im Karussell.';
}
/* merkt nur, was vom Standard abweicht – so greifen spätere Änderungen am Standard-Layout */
function setzeLage(id, neu, urlaub = urlaubAktiv()){
  const m = CONFIG.module.find(x => x.modul === id);
  if (urlaub && 'an' in neu) {
    if (neu.an === CONFIG.urlaub.module.includes(id)) delete EINST.urlaubAn[id]; else EINST.urlaubAn[id] = neu.an;
    neu = Object.assign({}, neu); delete neu.an;
  }
  const l = Object.assign(lageNormal(m), neu), ab = {};
  if (l.an !== m.an) ab.an = l.an;
  if (l.pos !== m.pos) ab.pos = l.pos;
  if (l.s !== 1) ab.s = l.s;
  if (l.sh !== 1) ab.sh = l.sh;
  if (Object.keys(ab).length) EINST.layout[id] = ab; else delete EINST.layout[id];
}
/* Urlaub umschalten: die Modul-Haken zeigen sofort den passenden Stand */
const urlaubGewaehlt = () => { const v = $('#eProfil').value;
  return v ? v === 'urlaub' : kalenderBereit() ? kalenderLage().id === 'urlaub' : EINST.zuletztModus === 'urlaub'; };
$('#eProfil').addEventListener('change', () => {
  const u = urlaubGewaehlt(); if (u === listeUrlaub) return;     // gleiche Liste: Haken des Nutzers behalten
  listeUrlaub = u; zeigeModulTitel();
  zeigeModulListe(CONFIG.module.map(m => layoutReset ? (u ? CONFIG.urlaub.module.includes(m.modul) : m.an)
    : !u ? lageNormal(m).an : urlaubAktiv() ? imUrlaubAn(m) : CONFIG.urlaub.module.includes(m.modul)));
});
function uebernehmen(){
  const quelle = [EINST.url, EINST.token].join('|');
  EINST.url = $('#eUrl').value.trim(); EINST.token = $('#eToken').value.trim();
  if (quelle !== [EINST.url, EINST.token].join('|')) {     // neuer Kalender: Termine neu laden, Hand-Wahl an die neue Lage binden
    DATEN.termine = null; DATEN.demo = false; delete DATEN.fehler.kalender;
    if (EINST.hand && EINST.hand.id !== OHNE_URLAUB) EINST.hand.key = null;
  }
  const route = [EINST.tomtom, EINST.start, EINST.ziel].join('|');
  EINST.tomtom = $('#eTomtom').value.trim(); EINST.start = $('#eStart').value.trim(); EINST.ziel = $('#eZiel').value.trim();
  if (route !== [EINST.tomtom, EINST.start, EINST.ziel].join('|')) { DATEN.fahrt = null; delete DATEN.fehler.fahrt; }
  EINST.schnee = $('#eSchnee').checked; EINST.ruhig = $('#eRuhig').checked; EINST.schneeAkku = $('#eSchneeAkku').checked;
  { const la = parseFloat($('#eOrtLat').value), lo = parseFloat($('#eOrtLon').value), nm = $('#eOrtName').value.trim(), alt = JSON.stringify(ortCfg());
    EINST.ort = nm && isFinite(la) && isFinite(lo) && la >= -90 && la <= 90 && lo >= -180 && lo <= 180 ? { name: nm, lat: la, lon: lo } : null;
    if (JSON.stringify(ortCfg()) !== alt) { DATEN.wetter = null; DATEN.wetterDemo = false; holeWetter(); } }
  EINST.pixel = $('#ePixel').checked; EINST.sek = $('#eSek').checked; EINST.qr = $('#eQr').checked === CONFIG.teilen.qr ? null : $('#eQr').checked;
  { const alt = bildKey(); EINST.bild = { flip: $('#eBFlip').checked, katze: $('#eBKatze').checked, gaming: $('#eBGaming').checked, name: $('#eBName').checked };
    if (bildKey() !== alt) { BILD.pool = null; BILD.wahl = null; try { localStorage.removeItem(BILD_SPEICHER); } catch(e) {} } }
  EINST.rahmen = { foto: $('#eRFoto').checked, bild: $('#eRBild').checked, sek: Number($('#eRSek').value) || 60 }; RAHMEN.wahl = null;
  EINST.streifen = $('#eStreifen').checked; uebernehmeDev();
  EINST.schlaf = { stunden: Math.min(12, Math.max(4, Number($('#eSchlStd').value) || CONFIG.schlafen.stunden)), fenster: Math.min(180, Math.max(5, Number($('#eSchlFenster').value) || CONFIG.schlafen.fensterMin)) };
  EINST.sp = { an: $('#eSpAn').checked, fuss: Math.max(0, Number($('#eSpFuss').value) || 0), puffer: Math.max(0, Number($('#eSpPuffer').value) || 0), runden: Number($('#eSpRunden').value) };
  EINST.cdEvents = cdLese('#cdEvents'); EINST.cdUrlaube = cdLese('#cdUrlaubeEigen');
  EINST.cdEvent = $('#eCdEvent').checked; EINST.cdUrlaub = $('#eCdUrlaub').checked;
  const t = Number($('#eTakt').value), tg = $('#eTag').value;
  EINST.takt = t === CONFIG.karussell.sekunden ? null : t;
  EINST.tag = tg === CONFIG.karussell.autoTag ? null : tg;
  speichereModus();
  const neuModi = {};
  for (const [id, m] of Object.entries(modiEntwurf)) {
    const o = CONFIG.profile[id], teile = { name: m.name, seiten: m.seiten, datum: m.datum, termineHeute: m.termineHeute, aufstehenNur: m.aufstehenNur };
    const gleich = o && [...m.seiten].sort().join() === [...o.seiten].sort().join() && (m.datum !== false) === (o.datum !== false)
      && !!m.termineHeute === !!o.termineHeute && !!m.aufstehenNur === !!o.aufstehenNur;
    if (!gleich) neuModi[id] = teile;
  }
  EINST.modi = neuModi;
  const pr = $('#eProfil').value, vorher = aktiverModusId();
  if (pr !== profilBeiOeffnen) setzeHand(pr || null);       // nur, wenn die Auswahl wirklich geändert wurde (sonst bleibt z. B. ein Alexa-Befehl)
  EINST.fest = null; KARUSSELL.id = null;
  const zf = $('#eZufall').checked; if (zf !== !!EINST.zufall) { EINST.zufall = zf; KARUSSELL.mix = null; }
  EINST.abwTest = $('#eAbw').checked; STROM.spickenBis = 0;
  const st = $('#eStrom').checked;
  EINST.strom = st === CONFIG.strom.an ? null : st;
  if (layoutReset) { EINST.layout = {}; if (listeUrlaub) EINST.urlaubAn = {}; layoutReset = false; }
  if (urlaubAktiv() && vorher !== 'urlaub') EINST.urlaubAn = {};   // neuer Urlaub startet in der Übersicht mit Uhr + Wetter
  document.querySelectorAll('#modulListe input').forEach(c => setzeLage(c.dataset.mod, { an: c.checked }, listeUrlaub));
  schreibEinst(EINST);
  $('#panel').classList.remove('offen');
  platziereModule(); pixelShift(); holeTermine(); holeFahrt(); zeichneAlles();
}
$('#speichern').addEventListener('click', () => { uebernehmen(); ladeWennWartet(); });

/* ---------- Modi verwalten (Arbeitskopie bis „Speichern“) ---------- */
let modiEntwurf = {}, modiAktuell = 'standard';
const SEITEN_NAMEN = { uhr: 'Uhr', wetter: 'Wetter', termine: 'Termine', abfahrt: 'Aufstehen / Losfahren', fahrzeit: 'Fahrzeit', zitat: 'Zitat des Tages (mit QR-Code)',
  motivation: 'Motivation', dank: 'Wofür bin ich heute dankbar?', positiv: 'Was war heute positiv?', kompliment: 'Kompliment', schlafen: 'Schlafen gehen in', ps5: 'PS5 (Uhr + Schlafen gehen)', bild: 'Bild (Meme, Katze, Gaming)', foto: 'Eigenes Foto', woche: 'Wochenübersicht Mo–Fr (Sonntagabend)', rahmen: 'Bilderrahmen', countdown: 'Countdown', uebersicht: 'Übersicht (alle Module)' };
function fuelleModiListen(){
  const opt = (id, m) => `<option value="${id}">${esc(m.name)}</option>`;
  $('#mModus').innerHTML = Object.entries(modiEntwurf).map(([id, m]) => opt(id, m)).join(''); $('#mModus').value = modiAktuell;
  const vorher = $('#eProfil').value;
  $('#eProfil').innerHTML = `<option value="">Automatisch (Kalender)</option>` + Object.entries(modiEntwurf).map(([id, m]) => opt(id, m)).join('');
  $('#eProfil').value = vorher && modiEntwurf[vorher] ? vorher : '';
  if ($('#eProfil').value !== vorher) $('#eProfil').dispatchEvent(new Event('change'));   // gelöschter Modus: zurück auf Automatisch
  ladeModus(modiAktuell);
}
function ladeModus(id){
  modiAktuell = id; const m = modiEntwurf[id];
  $('#mSeiten').innerHTML = CONFIG.karussell.seiten.map(s => `<div class="p-zeile"><span>${esc(SEITEN_NAMEN[s] || s)}${CONFIG.inhalte[s] && CONFIG.inhalte[s].abends ? ' <i class="k-dim">· abends</i>' : ''}</span>`
    + `<input type="checkbox" data-seite="${s}" aria-label="${esc(SEITEN_NAMEN[s] || s)}" ${m.seiten.includes(s) ? 'checked' : ''}></div>`).join('');
  $('#mDatum').checked = m.datum !== false; $('#mHeute').checked = !!m.termineHeute; $('#mAufstehen').checked = !!m.aufstehenNur;
  $('#mLoeschen').style.display = m.eigen ? '' : 'none'; $('#mReset').style.display = m.eigen ? 'none' : '';
  $('#mInfo').textContent = `Befehl für diesen Modus: …/amoleddash/#b=${id}`;
}
function speichereModus(){
  const m = modiEntwurf[modiAktuell]; if (!m) return;
  m.seiten = [...document.querySelectorAll('#mSeiten input:checked')].map(c => c.dataset.seite);
  m.datum = $('#mDatum').checked; m.termineHeute = $('#mHeute').checked; m.aufstehenNur = $('#mAufstehen').checked;
}
$('#mModus').addEventListener('change', e => { speichereModus(); ladeModus(e.target.value); });
$('#mNeu').addEventListener('click', () => {
  const name = $('#mName').value.trim(); if (!name) { $('#mName').focus(); return; }
  speichereModus();
  const reserviert = ['auto', 'nacht', 'karussell', 'info', 'big', 'uebersicht', 'urlaub', 'urlaub-aus', 'standard', 'morgen', 'weiter', 'zurueck', 'hell', 'kalender', 'zufall', 'zufall-aus'];
  let id = slug(name) || 'modus', n = 2;
  const frei = x => !modiEntwurf[x] && !reserviert.includes(x) && !SEITEN[x];
  const basis = id; while (!frei(id)) id = basis + '-' + n++;
  modiEntwurf[id] = { name, seiten: ['uhr', 'wetter'], datum: true, eigen: true };
  modiAktuell = id; $('#mName').value = ''; fuelleModiListen();
});
$('#mLoeschen').addEventListener('click', () => {
  if (!modiEntwurf[modiAktuell] || !modiEntwurf[modiAktuell].eigen) return;
  delete modiEntwurf[modiAktuell]; modiAktuell = 'standard'; fuelleModiListen();
});
$('#mReset').addEventListener('click', () => {
  const o = CONFIG.profile[modiAktuell]; if (!o) return;
  modiEntwurf[modiAktuell] = JSON.parse(JSON.stringify(o)); ladeModus(modiAktuell);
});
let layoutReset = false;   // „Standard-Layout“ wirkt erst beim Speichern
$('#standardKnopf').addEventListener('click', () => {
  layoutReset = true;
  zeigeModulListe(CONFIG.module.map(m => listeUrlaub ? CONFIG.urlaub.module.includes(m.modul) : m.an));
});

/* ---------- Editor-Modus (Drag & Drop) ---------- */
$('#editorKnopf').addEventListener('click', () => {
  EINST.abwTest = $('#eAbw').checked = false;
  uebernehmen();
  document.body.classList.add('editor'); document.body.classList.remove('zeiger');
  pixelShift(); zeichneAlles();
});
$('#editorFertig').addEventListener('click', () => {
  finger.clear(); zugEnde(); document.body.classList.remove('editor'); zeichneAlles(); pixelShift(); holeFahrt(); ladeWennWartet();
});
$('#editorStandard').addEventListener('click', () => {
  EINST.layout = {}; EINST.urlaubAn = {}; schreibEinst(EINST); platziereModule(); zeichneAlles();
});
const feldBei = (x, y) => 'omu'[Math.min(2, Math.max(0, Math.floor(y / innerHeight * 3)))]
                        + 'lmr'[Math.min(2, Math.max(0, Math.floor(x / innerWidth * 3)))];
const markiere = p => document.querySelectorAll('#raster div').forEach(d => d.classList.toggle('ziel', d.dataset.p === p));
/* 1 Finger = verschieben, 2. Finger dazu = Größe ändern (Abstand der Finger) */
const finger = new Map();            // pointerId → {x, y}
let zug = null;                      // { el, x, y, id, id2?, abstand?, s0?, s? }
const abstand = () => { const a = finger.get(zug.id), b = finger.get(zug.id2); return Math.hypot(a.x - b.x, a.y - b.y); };
const begrenzt = s => Math.round(Math.min(2.5, Math.max(0.4, s)) * 100) / 100;
function zugEnde(){
  if (!zug) return;
  zug.el.classList.remove('zieht');
  zug.el.style.removeProperty('--dx'); zug.el.style.removeProperty('--dy');
  zug = null; markiere('');
}
function fertigGezogen(){ schreibEinst(EINST); zugEnde(); platziereModule(); zeichneAlles(); }
document.addEventListener('pointerdown', e => {
  if (!imEditor() || e.target.closest('#leiste')) return;
  finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!zug) {
    const el = e.target.closest('.modul');
    if (!el) return;
    e.preventDefault();
    zug = { el, x: e.clientX, y: e.clientY, id: e.pointerId };
    el.classList.add('zieht'); markiere(feldBei(e.clientX, e.clientY));
  } else if (zug.id2 === undefined) {
    e.preventDefault();
    zug.id2 = e.pointerId; zug.abstand = Math.max(20, abstand());
    zug.s0 = zug.s = lage(CONFIG.module.find(m => m.modul === zug.el.dataset.id))[massFeld()];
    zug.el.style.removeProperty('--dx'); zug.el.style.removeProperty('--dy'); markiere('');
  }
});
document.addEventListener('pointermove', e => {
  if (!finger.has(e.pointerId)) return;
  finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!zug) return;
  if (zug.id2 !== undefined) {
    zug.s = begrenzt(zug.s0 * abstand() / zug.abstand);
    zug.el.style.setProperty('--s', zug.s);
  } else if (e.pointerId === zug.id && quer()) {
    zug.el.style.setProperty('--dx', (e.clientX - zug.x) + 'px');
    zug.el.style.setProperty('--dy', (e.clientY - zug.y) + 'px');
    markiere(feldBei(e.clientX, e.clientY));
  }
});
function fingerHoch(e){
  if (!finger.delete(e.pointerId) || !zug) return;
  if (e.pointerId !== zug.id && e.pointerId !== zug.id2) return;
  if (zug.id2 !== undefined) setzeLage(zug.el.dataset.id, { [massFeld()]: zug.s });
  else if (e.type === 'pointerup' && quer() && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) > 12)   // Antippen ändert nichts
    setzeLage(zug.el.dataset.id, { pos: feldBei(e.clientX, e.clientY) });
  fertigGezogen();
}
document.addEventListener('pointerup', fingerHoch);
document.addEventListener('pointercancel', fingerHoch);
/* am PC: Mausrad über einem Modul ändert die Größe */
document.addEventListener('wheel', e => {
  const el = imEditor() && e.target.closest('.modul');
  if (!el) return;
  const s = lage(CONFIG.module.find(m => m.modul === el.dataset.id))[massFeld()];
  setzeLage(el.dataset.id, { [massFeld()]: begrenzt(s - Math.sign(e.deltaY) * 0.05) });
  schreibEinst(EINST); platziereModule();
});

$('#vollbildKnopf').addEventListener('click', () => { vollbild(); $('#panel').classList.remove('offen'); });
$('#version').textContent = 'Version ' + CONFIG.version;

/* ---------- Als App speichern ---------- */
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#000"/><circle cx="256" cy="256" r="150" fill="none" stroke="#f0b46a" stroke-width="22"/><path d="M256 160v100l64 40" fill="none" stroke="#e9e4da" stroke-width="22" stroke-linecap="round"/></svg>`;
const ICON_URL = 'data:image/svg+xml,' + encodeURIComponent(ICON_SVG);
(function manifest(){
  const basis = location.href.split('#')[0];
  const m = { name: 'AmoledDash', short_name: 'AmoledDash', start_url: basis, scope: basis.replace(/[^/]*$/, ''),
    display: 'fullscreen', orientation: 'landscape', background_color: '#000000', theme_color: '#000000',
    icons: [{ src: ICON_URL, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }] };
  const l = document.createElement('link'); l.rel = 'manifest';
  l.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify(m));
  document.head.appendChild(l);
  const a = document.createElement('link'); a.rel = 'apple-touch-icon'; a.href = ICON_URL; document.head.appendChild(a);
  const f = document.createElement('link'); f.rel = 'icon'; f.href = ICON_URL; document.head.appendChild(f);
})();
let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
$('#installKnopf').addEventListener('click', async () => {
  const h = $('#installHinweis');
  if (installPrompt) { installPrompt.prompt(); await installPrompt.userChoice.catch(() => {}); installPrompt = null; return; }
  h.style.display = 'block';
  h.innerHTML = location.protocol === 'file:'
    ? 'Als Datei geöffnet: Installation geht nur über https oder localhost. Alternativ Browser-Menü → <b>Zum Startbildschirm hinzufügen</b>.'
    : 'Samsung Internet / Chrome: Menü (☰ bzw. ⋮) → <b>Seite hinzufügen zu → Startbildschirm</b> bzw. <b>Zum Startbildschirm hinzufügen</b>. Am PC: Symbol „App installieren“ in der Adressleiste.';
});

/* =====================================================================
   Start
   ===================================================================== */
baueLayout();
zeigeModus();
ladePos();
zeichneAlles();
holeWetter();
holeBilder();
holeTermine();
holeFahrt();
ruhigPruefen();
setInterval(zeichneAlles, 1000);
setInterval(holeFahrt, CONFIG.fahrtAktualisierenMin * 60000);
setInterval(holeWetter, CONFIG.wetterAktualisierenMin * 60000);
setInterval(holeTermine, CONFIG.kalender.aktualisierenMin * 60000);
setInterval(() => { if (!BILD.pool) holeBilder(); }, 30 * 60000);
setInterval(pixelShift, CONFIG.pixelShift.sekunden * 1000);
setInterval(pruefeUpdate, CONFIG.updatePruefenMin * 60000);
setTimeout(pruefeUpdate, 15000);
pixelShift();
wachHalten();
stromStart();
modusEinrichten();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});   // Offline: zuletzt geladene Version
hashBefehl();                // zuletzt: ein fehlerhafter Befehl kann den Start nicht mehr abbrechen
