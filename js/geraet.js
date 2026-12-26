'use strict';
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
  if (laedt) { STROM.spickenBis = 0; zeichneAlles(); }      // war es abwesend, lädt pruefeStrom alles neu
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
    if (!abw) { holeWetter(); holeTermine(); holeFahrt(); holeBilder(); pruefeUpdate(); }
  }
  return abw;
}

/* =====================================================================
   OLED-Schutz: Pixel-Shift + Nachtmodus
   ===================================================================== */
function pixelShift(){
  if (document.body.classList.contains('abwesend')) return;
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
  if (t && !DATEN.demo && routineMemo[key] !== t.start) {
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
const SICHERUNG_OHNE = ['dev', 'fehlerLog', 'letzterBefehl', 'abwTest', 'fern'];   // fern: Kopplung gilt je Gerät
function sicherungExport(){
  const o = Object.assign({}, EINST); SICHERUNG_OHNE.forEach(k => delete o[k]);
  o.url = kalUrl();                                   // auch die Standard-Adresse mitnehmen (Umzug auf ein anderes Gerät)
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
  if (location.protocol !== 'https:' || istAbwesend()) return;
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
  // Liefert der Server die neue Datei noch nicht überall aus, höchstens alle 10 min neu laden statt in Schleife
  try {
    const u = JSON.parse(localStorage.getItem('opd.update.v1'));
    if (u && u.v === updateWartet && Date.now() - u.t < 10 * 60000) { updateWartet = null; return; }
    localStorage.setItem('opd.update.v1', JSON.stringify({ v: updateWartet, t: Date.now() }));
  } catch(e) {}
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
  if (devAn() && EINST.dev.sim && EINST.dev.sim.seite) { delete EINST.dev.sim.seite; EINST.dev.aktiv = null; EINST.dev.titel = ''; }   // Entwickler-Vorschau: Schalter oben gelten voll
  schreibEinst(EINST);
  zeigeModus(); zeichneAlles(); zeigeBedienung();
});
