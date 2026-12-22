'use strict';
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
    zug.s0 = zug.s = lage(CONFIG.module.find(m => m.modul === zug.el.dataset.id)).s;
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
  if (zug.id2 !== undefined) setzeLage(zug.el.dataset.id, { s: zug.s });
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
  const s = lage(CONFIG.module.find(m => m.modul === el.dataset.id)).s;
  setzeLage(el.dataset.id, { s: begrenzt(s - Math.sign(e.deltaY) * 0.05) });
  schreibEinst(EINST); platziereModule();
});
