// Startet die Seite (915×412), prüft auf JavaScript-Fehler, testet frühere Fehler (Rückfall-Tests) und macht Screenshots nach bilder/
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  fs.mkdirSync('bilder', { recursive: true });
  const b = await chromium.launch(), fehler = [];
  const seite = async (zeit, hash = '') => {
    const p = await (await b.newContext({ viewport: { width: 915, height: 412 } })).newPage();
    p.on('pageerror', e => fehler.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load|CORS|ERR_/.test(m.text())) fehler.push(m.text()); });   // Seiten/Module fangen Fehler ab und melden sie hier
    await p.route(/^https?:/, r => r.abort());                         // ohne Netz: immer gleiches Ergebnis
    await p.clock.install({ time: zeit }); await p.goto('file://' + process.cwd() + '/index.html' + hash); await p.waitForTimeout(400);
    return p;
  };
  const pruefe = (name, ist, soll) => { if (JSON.stringify(ist) !== JSON.stringify(soll)) fehler.push(`${name}: ${JSON.stringify(ist)} statt ${JSON.stringify(soll)}`); };

  const p = await seite(new Date(2026, 5, 14, 20, 40));
  const bild = async (name, js, arg) => { await p.evaluate(js, arg); await p.waitForTimeout(150); await p.screenshot({ path: `bilder/${name}.png` }); };
  await p.evaluate(() => { EINST.dev = { an: true, bis: Date.now() + 7e6, sim: { modus: 'arbeit' } }; });   // Demo-Daten füllen alles
  for (const [n, m] of [['uebersicht', 'info'], ['karussell', 'karussell'], ['nacht', 'nacht']]) await bild(n, m => { EINST.modus = m; zeichneAlles(); }, m);
  for (const id of await p.evaluate(() => { EINST.modus = 'karussell'; return Object.keys(SEITEN); }))
    await bild('seite-' + id, i => { EINST.fest = i; KARUSSELL.id = null; zeichneAlles(); }, id);
  pruefe('Fahrzeit-Seite mit Demo-Daten', await p.evaluate(() => seiteFolien('fahrzeit').length), 2);
  await bild('zahnrad', () => { EINST.fest = null; oeffnePanel(); });
  await p.evaluate(() => uebernehmen());

  // Rückfall-Tests
  const q = await seite(new Date(2026, 11, 20, 20, 30));
  pruefe('Demo ändert Handwahl nicht', await q.evaluate(() => { EINST.hand = { id: 'eigen', key: 'x', seit: 1 }; EINST.dev = { an: true, bis: Date.now() + 7e6, sim: {} }; zeichneAlles(); return EINST.hand && EINST.hand.id; }), 'eigen');
  pruefe('Demo merkt keine Routine', await q.evaluate(() => { nachtEnde(new Date()); return localStorage.getItem(ROUTINE_SPEICHER); }), null);
  pruefe('Mehrtägiger Urlaub in der Woche', await q.evaluate(() => { EINST.dev = null; zeichneAlles(); DATEN.demo = false; DATEN.termine = [];
    DATEN.woche = [{ titel: 'Urlaub', ganztag: true, start: new Date(2026, 11, 19).toISOString(), ende: new Date(2026, 11, 24).toISOString() }]; return wochenTage().map(t => t.ganz.length); }), [1, 1, 1, 0, 0]);
  pruefe('Kalender liefert Webseite', await q.evaluate(() => fehlerInfo('kalender', `Unexpected token '<', "<!DOCTYPE" is not valid JSON`).titel), 'Kalender: keine gültige Antwort');
  pruefe('Keine Bild-Abrufe im Sekundentakt', await q.evaluate(async () => { let n = 0; const f = window.fetch; window.fetch = (...a) => { n++; return f(...a); }; BILD.pool = null; BILD.versuch = 0;
    for (let i = 0; i < 5; i++) { seiteFolien('bild'); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); await Promise.resolve(); BILD.laedt = false; } window.fetch = f; return n; }), 3);
  pruefe('Standort mit Komma', await q.evaluate(() => { oeffnePanel(); $('#eOrtName').value = 'Test'; $('#eOrtLat').value = '50,5'; $('#eOrtLon').value = '7,25'; uebernehmen(); return [ortCfg().lat, ortCfg().lon]; }), [50.5, 7.25]);
  pruefe('Ohne Start kein Fahrweg ab Platzhalter', await q.evaluate(async () => { EINST.ort = null; EINST.tomtom = 'k'; EINST.ziel = '1,1'; const alt = fahrtZeitfenster; fahrtZeitfenster = () => true; await holeFahrt(); fahrtZeitfenster = alt; return DATEN.fehler.fahrt; }), 'KONFIG');
  await Promise.all([q.waitForEvent('load'), q.evaluate(() => { location.hash = '#ort=Neu,51.5,8.5'; })]); await q.waitForTimeout(300);
  pruefe('Standort-Link in offener Seite', await q.evaluate(() => [EINST.ort && EINST.ort.lat, location.hash]), [51.5, '']);
  pruefe('Befehl', await q.evaluate(() => { befehl('dash-ps5'); return aktiverModusId(); }), 'ps5');
  pruefe('PS5: nur Uhr, kein Schnee', await q.evaluate(() => { EINST.modus = null; EINST.schnee = true; DATEN.fehler.wetter = 'x'; FEHLER_SEIT.wetter = 1; zeichneAlles();
    return [schneeAn(), SCHNEE.lauf, $('#unten').textContent, $('#k-seite').innerText.replace(/\s/g, ''), getComputedStyle($('#k-kopf')).display]; }), [true, false, '', await q.evaluate(() => hm(new Date())), 'none']);
  await q.screenshot({ path: 'bilder/ps5.png' });
  pruefe('Danach wieder Schnee', await q.evaluate(() => { befehl('dash-standard'); return SCHNEE.lauf; }), true);
  await b.close();
  if (fehler.length) { console.error('FEHLER:', fehler); process.exit(1); }
  console.log('Ansichten und Rückfall-Tests ok');
})();
