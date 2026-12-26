// Startet die Seite (915×412), prüft auf JavaScript-Fehler, testet frühere Fehler (Rückfall-Tests) und macht Screenshots nach bilder/
const { chromium } = require('playwright'); const fs = require('fs');
/* Fernbedienung: zwei Seiten über einen nachgebauten MQTT-Vermittler (zweiter Vermittler ausgefallen) */
async function fernTest(b, seite, pruefe, fehler) {
  const leitungen = new Set(), pakete = []; let zaehler = 0;
  const vermittler = p => p.routeWebSocket(/^wss:/, ws => {
    if (/hivemq/.test(ws.url())) return ws.close();
    const l = { ws, thema: null }; leitungen.add(l); zaehler++; ws.onClose(() => leitungen.delete(l));
    ws.onMessage(m => { const typ = m[0] >> 4; let i = 1; while (m[i] & 128) i++; i++;
      if (typ === 1) ws.send(Buffer.from([0x20, 2, 0, 0]));
      if (typ === 8) { l.thema = m.subarray(i + 4, i + 4 + m.readUInt16BE(i + 2)).toString(); ws.send(Buffer.from([0x90, 3, m[i], m[i + 1], 0])); }
      if (typ === 12) ws.send(Buffer.from([0xD0, 0]));
      if (typ === 3) { pakete.push(m); const t = m.subarray(i + 2, i + 2 + m.readUInt16BE(i)).toString(); for (const x of leitungen) if (x.thema === t) { x.ws.send(m.subarray(0, 3)); x.ws.send(m.subarray(3)); } } });   // geteilt: Pakete müssen zusammengesetzt werden
  });
  const bis = async (p, f, arg) => { for (let i = 0; i < 60; i++) { if (await p.evaluate(f, arg)) return true; await p.clock.runFor(200); await p.waitForTimeout(20); } return false; };
  const a = await seite(new Date(2026, 11, 14, 18, 0), '', vermittler);
  await a.clock.runFor(3000); pruefe('Fern: ohne Kopplung keine Verbindung', zaehler, 0);
  await a.evaluate(() => { oeffnePanel(); $('#fernKoppeln').closest('details').open = true; $('#fernKoppeln').click(); });
  pruefe('Fern: Anzeige bereit', await bis(a, () => FERN.kanal && FERN.kanal.bereit() && /Bereit/.test($('#fernStand').textContent)), true);
  const link = await a.evaluate(() => fernLink());
  const f = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage(); f.on('pageerror', e => fehler.push('f.html: ' + e.message));
  await vermittler(f); await f.clock.install({ time: new Date(2026, 11, 14, 18, 0, 20) }); await f.goto(link);
  const beide = async (w, g, arg) => { for (let i = 0; i < 60; i++) { if (await w.evaluate(g, arg)) return true; await a.clock.runFor(150); await f.clock.runFor(150); await f.waitForTimeout(15); } return false; };
  pruefe('Fern: verbunden', await beide(f, () => /^Verbunden/.test($('#lage').textContent)), true);
  await f.screenshot({ path: 'bilder/fernbedienung.png', fullPage: true });
  await a.evaluate(() => $('#schliessen').click());
  await f.click('[data-modus=ps5]');
  pruefe('Fern: Modus PS5 schaltet um', [await beide(f, () => $('#titel').textContent === 'PS5'), await a.evaluate(() => aktiverModusId())], [true, 'ps5']);
  await f.click('[data-b=auto]'); pruefe('Fern: Automatisch', [await beide(f, () => $('[data-b=auto]').getAttribute('aria-pressed') === 'true'), await a.evaluate(() => [EINST.hand, EINST.modus])], [true, [null, 'auto']]);
  const n = pakete.length; await a.evaluate(() => { window.zahl = 0; const alt = blaettern; blaettern = s => { zahl++; alt(s); }; });
  await f.evaluate(() => { tippe('weiter'); }); await beide(a, () => zahl > 0);
  const alt = pakete.slice(n).find(m => m.length < 260); for (const l of leitungen) l.ws.send(alt); await a.waitForTimeout(100); await a.clock.runFor(500);
  pruefe('Fern: Wiederholung wird nicht doppelt ausgeführt', await a.evaluate(() => zahl), 1);
  pruefe('Fern: Inhalt ist verschlüsselt', pakete.some(m => /weiter|ps5|auto"/.test(m.toString('latin1'))), false);
  await a.evaluate(async () => { const k = funkZufall(32); window.fremd = await funkKanal(k, 'fern', () => {}); const alt = EINST.modus; fernEmpfang({ n: 'x', t: 0, b: 'nacht' }, false); fernEmpfang({ n: 'y', b: '<img>' }, true); window.gleich = alt === EINST.modus; fremd.zu(); });
  pruefe('Fern: alte und ungültige Befehle verworfen', await a.evaluate(() => gleich), true);
  await a.evaluate(() => { EINST.abwTest = true; zeichneAlles(); }); await a.waitForTimeout(100);
  pruefe('Fern: ohne Strom keine Verbindung', [await a.evaluate(() => FERN.kanal), leitungen.size], [null, 1]);
  await f.evaluate(() => { tippe('weiter'); }); pruefe('Fern: Ausfall wird gemeldet', await beide(f, () => /antwortet nicht/.test($('#lage').textContent)), true);
  await a.evaluate(() => { EINST.abwTest = false; zeichneAlles(); }); pruefe('Fern: danach wieder da', await bis(a, () => FERN.kanal && FERN.kanal.bereit()), true);
}
(async () => {
  fs.mkdirSync('bilder', { recursive: true });
  const b = await chromium.launch(), fehler = [];
  const seite = async (zeit, hash = '', vor = () => {}) => {
    const p = await (await b.newContext({ viewport: { width: 915, height: 412 } })).newPage();
    p.on('pageerror', e => fehler.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load|CORS|ERR_/.test(m.text())) fehler.push(m.text()); });   // Seiten/Module fangen Fehler ab und melden sie hier
    await p.route(/^https?:/, r => r.abort());                         // ohne Netz: immer gleiches Ergebnis
    await vor(p); await p.clock.install({ time: zeit }); await p.goto('file://' + process.cwd() + '/index.html' + hash); await p.waitForTimeout(400);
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
  pruefe('Sicherung enthält die Kalender-Adresse', await q.evaluate(async () => { let b; const alt = URL.createObjectURL; URL.createObjectURL = x => { b = x; return 'blob:x'; }; const k = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = () => {}; EINST.url = ''; sicherungExport(); URL.createObjectURL = alt; HTMLAnchorElement.prototype.click = k; return JSON.parse(await b.text()).einst.url === CONFIG.kalender.url; }), true);
  pruefe('Danach wieder Schnee', await q.evaluate(() => { befehl('dash-standard'); return SCHNEE.lauf; }), true);
  await fernTest(b, seite, pruefe, fehler);
  await b.close();
  if (fehler.length) { console.error('FEHLER:', fehler); process.exit(1); }
  console.log('Ansichten und Rückfall-Tests ok');
})();
