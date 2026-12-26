'use strict';
/* ---------- Einstellungen aus dem Zahnrad-Menü (localStorage) ---------- */
const SPEICHER = 'opd.einst.v1';
function ladeEinst(){ try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch(e){ return {}; } }
function schreibEinst(o){ try { localStorage.setItem(SPEICHER, JSON.stringify(o)); } catch(e){} }
const EINST = Object.assign({ url:'', token:'', pixel:null, sek:null, qr:null, modus:null, takt:null, tag:null, v16:false, v28:false, abwTest:false, urlaubAn:{}, urlaubKey:null,
  strom:null, tomtom:'', start:'', ziel:'', layout:{}, modi:{}, hand:null, handT:0, handOffen:false, zuletztModus:null, fest:null, nachtAus:0, zufall:false, letzterBefehl:null, fern:null,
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
function einrichtungsLink(){
  if (!/[#&](kal|token|ort)=/.test(location.hash)) return false;
  const p = new URLSearchParams(location.hash.slice(1));
  if (p.get('ort')) { const [name, lat, lon] = p.get('ort').split(','), la = parseFloat(lat), lo = parseFloat(lon); if (name && isFinite(la) && isFinite(lo)) EINST.ort = { name: name.trim(), lat: la, lon: lo }; }   // #ort=Name,Breite,Länge
  if (p.get('kal')) EINST.url = p.get('kal').trim();
  if (p.get('token')) EINST.token = p.get('token').trim();
  schreibEinst(EINST);
  history.replaceState(null, '', location.pathname + location.search);
  return true;
}
einrichtungsLink();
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
const lageNormal = m => Object.assign({ an: m.an, pos: m.pos, s: 1 }, EINST.layout[m.modul]);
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
const imEditor = () => document.body.classList.contains('editor');

/* ---------- Hilfen ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const zwei = n => String(n).padStart(2, '0');
const hm = d => zwei(d.getHours()) + ':' + zwei(d.getMinutes());
/* schreibt nur bei Änderung (Vergleich mit dem zuletzt gesetzten Text: innerHTML liefert SVG anders zurück) */
const setzeHtml = (el, html) => { if (el._html === html) return; el._html = html; el.innerHTML = html; };
/* JSON mit Zeitlimit, damit ein hängender Abruf nichts blockiert */
async function holeJson(url, sek = 20){
  const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(sek * 1000) : undefined });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const mitToken = url => url + (url.includes('?') ? '&' : '?') + 'token=' + encodeURIComponent(kalToken());
const autoSvg = (klasse = '') => `<svg class="${klasse}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17v-5l2.2-5.2A2 2 0 0 1 7 5.5h10a2 2 0 0 1 1.8 1.3L21 12v5H3zM3 12h18M6 17v2M18 17v2M6.5 14.5h.01M17.5 14.5h.01"/></svg>`;
const minDesTages = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const gleicherTag = (a, b) => a.toDateString() === b.toDateString();
const TAGE = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const MONATE = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
