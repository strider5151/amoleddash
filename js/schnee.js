'use strict';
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
/* ca. 30 Bilder/s: erst warten, dann einen Bildaufruf anfordern (statt 60 Aufrufe/s, von denen die Hälfte nichts tut) */
function schneeWeiter(ms){ clearTimeout(SCHNEE.zeit); SCHNEE.zeit = setTimeout(() => { if (!SCHNEE.warte) SCHNEE.warte = requestAnimationFrame(schneeRahmen); }, ms); }
function schneeRahmen(ts){
  SCHNEE.warte = 0;
  if (!SCHNEE.lauf) return;
  schneeWeiter(24);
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
  const soll = schneeAn() && !profilDef().nurUhr && !document.body.classList.contains('abwesend') && !document.body.classList.contains('nacht') && !imEditor();
  if (soll === SCHNEE.lauf) return;
  if (soll) {
    if (!SCHNEE.c) {
      SCHNEE.c = $('#schnee'); SCHNEE.x = SCHNEE.c.getContext('2d'); SCHNEE.sprite = [schneeSprite(0), schneeSprite(1)];
      addEventListener('resize', () => { if (SCHNEE.lauf) schneeGroesse(); });
    }
    schneeGroesse(); SCHNEE.c.style.display = 'block'; SCHNEE.lauf = true; SCHNEE.letzt = 0; schneeWeiter(0);
  } else {
    SCHNEE.lauf = false; clearTimeout(SCHNEE.zeit);
    if (SCHNEE.c) { SCHNEE.c.style.display = 'none'; SCHNEE.x.clearRect(0, 0, SCHNEE.w, SCHNEE.h); }
  }
}
