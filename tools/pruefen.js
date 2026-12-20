// Prüfung: Syntax, Versionen gleich, keine Geheimnisse (läuft lokal und in GitHub Actions)
const fs = require('fs'); let fehler = 0; const f = (m) => { console.error('FEHLER:', m); fehler++; };
for (const d of ['app.js', 'texte.js', 'sw.js']) { try { new Function(fs.readFileSync(d, 'utf8')); } catch (e) { f(d + ': ' + e.message); } }
const app = fs.readFileSync('app.js', 'utf8'), html = fs.readFileSync('index.html', 'utf8');
const v = (app.match(/^  version: '(\d+\.\d+\.\d+)/m) || [])[1];
const hv = [...html.matchAll(/(?:\?v=|app-version" content=")(\d+\.\d+\.\d+)/g)].map(m => m[1]);
if (!v) f('Version in app.js fehlt'); if (hv.length !== 4 || hv.some(x => x !== v)) f(`Versionen in index.html (${hv}) passen nicht zu app.js (${v})`);
if (!new RegExp(`v: '${v.replace(/\./g, '\\.')}'`).test(app)) f(`Kein CONFIG.aenderungen-Eintrag für ${v}`);
const verbot = [/AIza[0-9A-Za-z_-]{30,}/, /[a-f0-9]{32}/i, /@gmail\.|@googlemail\./i, /token\s*:\s*'[^']{6,}'/];
for (const d of ['app.js', 'texte.js', 'index.html', 'apps-script.gs', 't.html']) { const t = fs.readFileSync(d, 'utf8');
  for (const r of verbot) { const m = t.match(r); if (m) f(`${d}: verdächtig (${r}) → ${m[0].slice(0, 20)}…`); } }
console.log(fehler ? fehler + ' Fehler' : 'Alles in Ordnung (Version ' + v + ')'); process.exit(fehler ? 1 : 0);
