'use strict';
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
  document.body.classList.toggle('nur-uhr', !!profilDef().nurUhr);
  document.body.classList.toggle('k-bild', !!cur.bild);
  if (BILD.art !== (cur.art || null)) { if (BILD.art === 'bild') BILD.wahl = null; if (BILD.art === 'foto') FOTO.wahl = null; BILD.art = cur.art || null; }   // nach dem Bild beim nächsten Mal neues wählen
  document.body.classList.toggle('k-qr', !!cur.qr);        // QR-Code im Vollbild ohne Kopfzeile
  const akku = modulDef('akku');
  const akkuHtml = akku && sichtbar(akku) ? MODULE.akku.render(akku.optionen) : '';
  setzeHtml($('#k-akku'), akkuHtml);
  $('#k-uhr').textContent = cur.id === 'uhr' ? '' : hm(new Date());
  const punkte = folge.length > 1 ? folge.map((f, j) => j === k
    ? `<i class="an"><b data-s="${KARUSSELL.seit}" style="animation-duration:${dauer(f)}s"></b></i>` : `<i${j < k ? ' class="war"' : ''}></i>`).join('') : '';
  setzeHtml($('#k-punkte'), punkte);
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
  const key = [KARUSSELL.id, KARUSSELL.i, W, H, KARUSSELL.html].join('|');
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
