'use strict';
/* =====================================================================
   Farbige Wetter-Icons (64er Raster), aus Bausteinen zusammengesetzt
   ===================================================================== */
const FARBE = { sonne:'#f7b733', strahl:'#f7b733', wolke:'#c9ced6', wolkeDunkel:'#8d939c', regen:'#4fa3f7',
                schnee:'#e8f2ff', blitz:'#ffd23f', mond:'#efe9d2', mondDunkel:'#2a2a2e', nebel:'#9aa0a8', abend:'#ff8a3d' };

/* Mondphase 0 … 1 (0 = Neumond, 0.5 = Vollmond), Referenz-Neumond 06.01.2000 18:14 UTC */
function mondphase(d = new Date()){
  const tage = (d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;
  return ((tage / 29.530588853) % 1 + 1) % 1;
}
/* Mond mit beleuchtetem Teil: Halbkreis + Ellipse als Schattengrenze */
function mondSvg(cx, cy, r, p){
  const k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r, zunehmend = p < 0.5;
  const oben = `${cx} ${cy - r}`, unten = `${cx} ${cy + r}`;
  // äußerer Rand auf der hellen Seite, dann Schattengrenze zurück
  const aussen = zunehmend ? 1 : 0;
  const innen  = zunehmend ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0);
  const hell = p > 0.03 && p < 0.97
    ? `<path d="M${oben} A${r} ${r} 0 0 ${aussen} ${unten} A${rx} ${r} 0 0 ${innen} ${oben}Z" fill="${FARBE.mond}"/>` : '';
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${FARBE.mondDunkel}"/>${hell}`;
}
function sonneSvg(cx, cy, r){
  let s = '';
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, i1 = r * 1.35, i2 = r * 1.75;
    s += `<line x1="${(cx + Math.cos(a) * i1).toFixed(1)}" y1="${(cy + Math.sin(a) * i1).toFixed(1)}" x2="${(cx + Math.cos(a) * i2).toFixed(1)}" y2="${(cy + Math.sin(a) * i2).toFixed(1)}"/>`;
  }
  return `<g stroke="${FARBE.strahl}" stroke-width="${(r / 4).toFixed(1)}" stroke-linecap="round">${s}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${FARBE.sonne}"/>`;
}
const wolkeSvg = (dx = 0, dy = 0, farbe = FARBE.wolke) =>
  `<g transform="translate(${dx} ${dy})" fill="${farbe}"><rect x="12" y="32" width="42" height="16" rx="8"/><circle cx="26" cy="32" r="10"/><circle cx="39" cy="28" r="13"/></g>`;
const regenSvg  = (n = 3) => `<g stroke="${FARBE.regen}" stroke-width="3.2" stroke-linecap="round">${[22, 33, 44].slice(0, n).map(x => `<line x1="${x}" y1="50" x2="${x - 3}" y2="59"/>`).join('')}</g>`;
const schneeSvg = () => `<g fill="${FARBE.schnee}">${[[22, 54], [33, 58], [44, 54], [27, 61], [39, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>`;
const blitzSvg  = () => `<path d="M35 44 L27 56 h7 l-4 9 l11-14 h-7 l4-7z" fill="${FARBE.blitz}"/>`;
const nebelSvg  = () => `<g stroke="${FARBE.nebel}" stroke-width="4" stroke-linecap="round"><line x1="10" y1="24" x2="54" y2="24"/><line x1="6" y1="34" x2="50" y2="34"/><line x1="14" y1="44" x2="58" y2="44"/></g>`;
function abendSvg(){   // Golden Hour: Sonne am Horizont
  let s = '';
  for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5;
    s += `<line x1="${(32 + Math.cos(a) * 19).toFixed(1)}" y1="${(42 + Math.sin(a) * 19).toFixed(1)}" x2="${(32 + Math.cos(a) * 26).toFixed(1)}" y2="${(42 + Math.sin(a) * 26).toFixed(1)}"/>`; }
  return `<g stroke="${FARBE.abend}" stroke-width="3.4" stroke-linecap="round">${s}</g>`
    + `<path d="M17 42 a15 15 0 0 1 30 0z" fill="${FARBE.abend}"/>`
    + `<g stroke="${FARBE.abend}" stroke-width="3.4" stroke-linecap="round" opacity=".8"><line x1="8" y1="47" x2="56" y2="47"/><line x1="18" y1="54" x2="46" y2="54"/></g>`;
}
const frostSvg = () => `<svg class="w-frost" viewBox="0 0 24 24" fill="none" stroke="#8fd3ff" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5M3.6 10.2L6.8 9 5.9 5.7M17.2 18.3L18.1 15l3.3-1.2M3.6 13.8L6.8 15l-.9 3.3M17.2 5.7l.9 3.3 3.3 1.2"/></svg>`;

/* WMO-Code → Icon. tag: Sonne oder Mond (mit echter Phase) als Begleiter */
function wetterIcon(code, tag, opt = {}){
  const himmelVoll  = tag ? sonneSvg(32, 32, 13) : mondSvg(32, 32, 18, mondphase(opt.zeit));
  const himmelKlein = tag ? sonneSvg(22, 20, 9)  : mondSvg(22, 20, 12, mondphase(opt.zeit));
  let inhalt;
  if (code <= 1)       inhalt = opt.golden && tag ? abendSvg() : himmelVoll;                 // klar
  else if (code === 2) inhalt = himmelKlein + wolkeSvg(4, 4);                                 // teils bewölkt
  else if (code === 3) inhalt = wolkeSvg(-6, -4, FARBE.wolkeDunkel) + wolkeSvg(2, 4);        // bedeckt
  else if (code <= 48) inhalt = nebelSvg();                                                   // Nebel
  else if (code <= 57) inhalt = wolkeSvg(0, -6) + regenSvg(2);                               // Niesel
  else if (code <= 67) inhalt = wolkeSvg(0, -6, FARBE.wolkeDunkel) + regenSvg(3);            // Regen
  else if (code <= 77) inhalt = wolkeSvg(0, -6) + schneeSvg();                                // Schnee
  else if (code <= 82) inhalt = himmelKlein + wolkeSvg(4, -2) + regenSvg(3);                  // Schauer
  else if (code <= 86) inhalt = himmelKlein + wolkeSvg(4, -2) + schneeSvg();                  // Schneeschauer
  else                 inhalt = wolkeSvg(0, -8, FARBE.wolkeDunkel) + regenSvg(1) + blitzSvg(); // Gewitter
  return `<svg class="${opt.klasse || ''}" viewBox="0 0 64 66">${inhalt}</svg>`;
}
