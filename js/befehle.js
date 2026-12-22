'use strict';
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
  else if (SEITEN[b]) { EINST.fest = b; EINST.modus = 'karussell'; text = 'Nur diese Seite (bis zum nächsten Umschalten)'; }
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
window.addEventListener('hashchange', () => {      // Link in schon offener Seite: kein Neuladen durch den Browser
  if (einrichtungsLink()) { location.reload(); return; }
  modusEinrichten(); hashBefehl();
});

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
