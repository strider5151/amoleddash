// Prüfung: Syntax, Versionen gleich, keine Geheimnisse (läuft lokal und in GitHub Actions)
const fs = require('fs'); let fehler = 0; const f = (m) => { console.error('FEHLER:', m); fehler++; };
const JS = fs.readdirSync('js').map(d => 'js/' + d);
for (const d of [...JS, 'sw.js']) { try { new Function(fs.readFileSync(d, 'utf8')); } catch (e) { f(d + ': ' + e.message); } }
const app = fs.readFileSync('js/config.js', 'utf8'), html = fs.readFileSync('index.html', 'utf8');
const v = (app.match(/^  version: '(\d+\.\d+\.\d+)/m) || [])[1];
const hv = [...html.matchAll(/(?:\?v=|app-version" content=")(\d+\.\d+\.\d+)/g)].map(m => m[1]);
if (!v) f('Version in js/config.js fehlt'); if (hv.length !== JS.length + 2 || hv.some(x => x !== v)) f(`Versionen in index.html (${hv}) passen nicht zu js/config.js, oder eine Datei ist nicht eingebunden (${v})`);
{ const t = fs.readFileSync('f.html', 'utf8'), fv = [...t.matchAll(/\?v=(\d+\.\d+\.\d+)|version: '(\d+\.\d+\.\d+)'/g)].map(m => m[1] || m[2]);
  if (fv.length !== 2 || fv.some(x => x !== v)) f(`Versionen in f.html (${fv}) passen nicht (${v})`);
  for (const m of t.matchAll(/<script>([\s\S]*?)<\/script>/g)) { try { new Function(m[1]); } catch (e) { f('f.html: ' + e.message); } } }
if (!new RegExp(`v: '${v.replace(/\./g, '\\.')}'`).test(app)) f(`Kein CONFIG.aenderungen-Eintrag für ${v}`);
const verbot = [/AIza[0-9A-Za-z_-]{30,}/, /[a-f0-9]{32}/i, /@gmail\.|@googlemail\./i, /token\s*:\s*'[^']{6,}'/];
for (const d of [...JS, 'CLAUDE.md', 'index.html', 'apps-script.gs', 't.html', 'f.html']) { const t = fs.readFileSync(d, 'utf8');
  for (const r of verbot) { const m = t.match(r); if (m) f(`${d}: verdächtig (${r}) → ${m[0].slice(0, 20)}…`); } }
console.log(fehler ? fehler + ' Fehler' : 'Alles in Ordnung (Version ' + v + ')'); process.exit(fehler ? 1 : 0);
