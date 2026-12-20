// Startet die Seite im Querformat (Pixel 915×412), prüft auf JavaScript-Fehler und macht Screenshots der Hauptansichten
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  fs.mkdirSync('bilder', { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 915, height: 412 } }), fehler = [];
  p.on('pageerror', e => fehler.push(e.message));
  await p.clock.install({ time: new Date(2026, 5, 15, 7, 40) });
  await p.goto('file://' + process.cwd() + '/index.html'); await p.waitForTimeout(800);
  const ansicht = async (name, js) => { await p.evaluate(js); await p.waitForTimeout(500); await p.screenshot({ path: `bilder/${name}.png` }); };
  await ansicht('uebersicht', () => { EINST.modus = 'info'; zeichneAlles(); });
  await ansicht('karussell', () => { EINST.modus = 'karussell'; KARUSSELL.id = null; zeichneAlles(); });
  await ansicht('nacht', () => { EINST.modus = 'nacht'; zeichneAlles(); });
  await ansicht('zahnrad', () => { EINST.modus = 'karussell'; oeffnePanel(); document.querySelector('#panel').classList.add('offen'); });
  const seiten = await p.evaluate(() => { EINST.modus = 'karussell'; EINST.fest = null; return Object.keys(SEITEN); });
  for (const id of seiten) { await p.evaluate(i => { EINST.fest = i; KARUSSELL.id = null; zeichneAlles(); }, id); await p.waitForTimeout(200); }
  await b.close();
  if (fehler.length) { console.error('JavaScript-Fehler:', fehler); process.exit(1); }
  console.log('Ansichten ok');
})();
