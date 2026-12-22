'use strict';
/* ---------- Bilder: Meme-Vorlagen (Imgflip), Katzen (TheCatAPI), Gaming-Memes (meme-api.com, ohne NSFW) ----------
   Pool wird täglich geladen und gemerkt; je Runde ein Bild, die letzten 40 kommen nicht wieder. Fehlende Quellen werden still übersprungen. */
const BILD = { pool: null, laedt: false, versuch: 0, wahl: null, art: null, bad: {} };
const bildKaputt = id => Date.now() - (BILD.bad[id] || 0) < 3600e3;      // nach 1 Std. wieder versuchen (war evtl. nur das WLAN)
const BILD_SPEICHER = 'opd.bilder.v1', BILD_SPERRE = /sex|porn|nud[ei]|nsfw|naked|tits|boob|\bass\b|penis|dick|cock|vagina|hentai|lewd|thicc|onlyfans|gore|rape|erotic|fetish|strip/i;
function bildCfg(){ const e = EINST.bild || {}; return { flip: e.flip ?? true, katze: e.katze ?? true, gaming: e.gaming ?? true, name: e.name ?? true }; }
const bildKey = () => { const c = bildCfg(); return [c.flip, c.katze, c.gaming].join(); };
async function holeBilder(){
  if (BILD.laedt || istAbwesend()) return;
  try {
    const c = JSON.parse(localStorage.getItem(BILD_SPEICHER));
    if (c && c.key === bildKey() && Date.now() - c.t < 24 * 3600e3 && c.items.length) { BILD.pool = c.items; return; }
  } catch(e) {}
  if (Date.now() - BILD.versuch < 10 * 60000) return;     // nach Fehlschlag nicht jede Sekunde neu
  BILD.laedt = true; BILD.versuch = Date.now();
  const cfg = bildCfg(), items = [];
  const quellen = [];
  if (cfg.flip) quellen.push(holeJson('https://api.imgflip.com/get_memes').then(j => j.data.memes.forEach(m =>
    items.push({ id: 'f' + m.id, q: 'flip', url: m.url, name: m.name, w: m.width, h: m.height }))));
  if (cfg.katze) quellen.push(holeJson('https://api.thecatapi.com/v1/images/search?limit=10&mime_types=jpg,png').then(j => j.forEach(m =>
    items.push({ id: 'k' + m.id, q: 'katze', url: m.url, name: '', w: m.width, h: m.height }))));
  if (cfg.gaming) quellen.push(holeJson('https://meme-api.com/gimme/gamingmemes/20').then(j => (j.memes || []).forEach(m => {
    if (!m.nsfw && !m.spoiler && /^https:\/\/i\.(redd\.it|imgur\.com)\/[\w.\/-]+$/.test(m.url || '')) items.push({ id: 'g' + m.url, q: 'gaming', url: m.url, name: m.title || '' });
  })));
  await Promise.allSettled(quellen);
  BILD.laedt = false;
  const ok = items.filter(x => !BILD_SPERRE.test(x.name || '') && !bildKaputt(x.id));
  if (!ok.length) return;
  BILD.pool = ok;
  try { localStorage.setItem(BILD_SPEICHER, JSON.stringify({ key: bildKey(), t: Date.now(), items: ok })); } catch(e) {}
  zeichneAlles();
}
function waehle(alle, gewicht = {}){
  const gesehen = EINST.bildGesehen || [], frei = alle.filter(x => !bildKaputt(x.id) && !gesehen.includes(x.id));
  const pool = frei.length ? frei : alle.filter(x => !bildKaputt(x.id));
  if (!pool.length) return [];
  const quellen = [...new Set(pool.map(x => x.q))].flatMap(q => Array(gewicht[q] || 1).fill(q)), q = quellen[Math.floor(Math.random() * quellen.length)];
  const liste = pool.filter(x => x.q === q), a = liste[Math.floor(Math.random() * liste.length)], wahl = [a];
  const hoch = x => x.w && x.h && x.h > x.w * 1.1;
  if (quer() && hoch(a)) { const rest = pool.filter(x => x !== a && hoch(x)); if (rest.length) wahl.push(rest[Math.floor(Math.random() * rest.length)]); }
  EINST.bildGesehen = gesehen.concat(wahl.map(x => x.id)).slice(-40); schreibEinst(EINST);
  wahl.forEach(x => { const i = new Image(); i.referrerPolicy = 'no-referrer'; i.src = x.url; });
  return wahl;
}
function bildFehler(id){ BILD.bad[id] = Date.now(); BILD.wahl = null; FOTO.wahl = null; RAHMEN.wahl = null; zeichneAlles(); }
function bildGroesse(id, img){ const x = fotoPool().concat(BILD.pool || []).find(y => y.id === id); if (x && !x.w) { x.w = img.naturalWidth; x.h = img.naturalHeight; } }
const bildHtml = wahl => `<div class="bild-r">` + wahl.map(x => `<div class="bild-b"><img src="${esc(x.url)}" alt="" referrerpolicy="no-referrer" data-bild="${esc(x.id)}">`
  + (bildCfg().name && x.name ? `<div class="bild-n">${esc(x.name)}</div>` : '') + `</div>`).join('') + `</div>`;

for (const art of ['load', 'error']) $('#k-seite').addEventListener(art, e => {      // Bild-Ereignisse steigen nicht auf: Erfassungsphase
  const id = e.target.dataset && e.target.dataset.bild; if (!id) return;
  if (art === 'load') bildGroesse(id, e.target); else bildFehler(id);
}, true);

/* ---------- Eigene Fotos: nur auf diesem Gerät (IndexedDB, verkleinert auf max. 1600 px), nie im Repo ---------- */
const FOTO = { items: null, wahl: null, dim: {} };
const RAHMEN = { wahl: null, t: 0 };
function fotoDb(){
  return new Promise((ok, fehl) => { const r = indexedDB.open('opd.fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('f', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => ok(r.result); r.onerror = () => fehl(r.error); });
}
const fotoOp = async (modus, fn) => { const db = await fotoDb(); return new Promise((ok, fehl) => { const t = db.transaction('f', modus), r = fn(t.objectStore('f')); t.oncomplete = () => { db.close(); ok(r && r.result); }; t.onerror = () => fehl(t.error); }); };
async function ladeFotos(){
  FOTO.laedt = true;
  try {
    const alle = await fotoOp('readonly', st => st.getAll());
    (FOTO.items || []).forEach(x => URL.revokeObjectURL(x.url));
    FOTO.items = alle.map(f => ({ id: 'p' + f.id, q: 'foto', url: URL.createObjectURL(f.blob), name: '', w: f.w, h: f.h }));
  } catch(e) { FOTO.items = []; }
  FOTO.laedt = false; FOTO.wahl = null; RAHMEN.wahl = null; zeichneAlles();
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
  if (RAHMEN.wahl && RAHMEN.wahl.length && Date.now() - RAHMEN.t < c.sek * 1000) return RAHMEN.wahl;
  if (!BILD.pool && c.bild) holeBilder();
  const pool = (c.foto ? fotoPool() : []).concat(c.bild ? BILD.pool || [] : []);
  RAHMEN.wahl = pool.length ? waehle(pool, { foto: 3 }) : []; RAHMEN.t = Date.now();
  return RAHMEN.wahl;
}
