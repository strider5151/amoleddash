'use strict';
/* Jede Seite liefert eine Folie (Text) oder mehrere (Liste); {h, s} = Folie mit eigener Dauer in Sekunden */
const SEITEN = {
  uhr(){
    const n = new Date();
    return folie(`<div class="uz"><span>${zwei(n.getHours())}</span><i>:</i><span>${zwei(n.getMinutes())}</span></div>${profilDef().datum === false ? '' : `<div class="ud">${langDatum(n)}</div>`}`);
  },
  wetter(){
    const w = DATEN.wetter; if (!w) return '';
    const c = w.current, d = w.daily, h = w.hourly, n = new Date(), opt = modulDef('wetter').optionen;
    const tagKey = `${n.getFullYear()}-${zwei(n.getMonth()+1)}-${zwei(n.getDate())}`;
    const di = Math.max(0, d.time.indexOf(tagKey));
    let i0 = h.time.indexOf(`${tagKey}T${zwei(n.getHours())}:00`); if (i0 < 0) i0 = 0;
    const gh = (opt.goldenHourMin || 60) * 60000, auf = new Date(d.sunrise[di]), unter = new Date(d.sunset[di]);
    const golden = (n >= unter - gh && n < unter) || (n >= auf && n < auf.getTime() + gh);
    const frost = c.temperature_2m < (opt.frostUnter ?? 5) ? `<span class="w1-fr">${frostSvg()}</span>` : '';
    const f = [];
    f.push(folie(`<div class="w1-z">${wetterIcon(c.weather_code, c.is_day, { klasse: 'k-wi', golden, zeit: n })}
      <div class="w1-t">${Math.round(c.temperature_2m)}°${frost}</div></div>
      <div class="w1-mm"><span class="w-min">${Math.round(d.temperature_2m_min[di])}°</span><i>/</i><span class="w-max">${Math.round(d.temperature_2m_max[di])}°</span></div>`));
    // Details mit Symbolen statt Text: gefühlt, Wind, Feuchte, Sonnenauf-/-untergang
    const ic = (k, p) => `<svg class="ic ic-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
    const IC = { t: ic('t', '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/>'),
      w: ic('w', '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5"/>'),
      d: ic('d', '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
      auf: ic('s', '<path d="M3 19h18M7 19a5 5 0 0 1 10 0M12 11V3M9 6l3-3 3 3"/>'),
      unter: ic('s', '<path d="M3 19h18M7 19a5 5 0 0 1 10 0M12 3v8M9 8l3 3 3-3"/>') };
    const ok = v => v !== undefined && v !== null;
    const zelle = (i, v) => `<div class="wd-z">${i}<b>${v}</b></div>`;
    const z = [ok(c.apparent_temperature) ? zelle(IC.t, Math.round(c.apparent_temperature) + '°') : '',
      ok(c.wind_speed_10m) ? zelle(IC.w, Math.round(c.wind_speed_10m) + '<u> km/h</u>') : '',
      ok(c.relative_humidity_2m) ? zelle(IC.d, Math.round(c.relative_humidity_2m) + '<u> %</u>') : ''].join('');
    f.push(folie(`<div class="wd">${z}</div>`));
    // Goldene Stunde: nach Sonnenaufgang und vor Sonnenuntergang (morgens heißt sie ebenfalls so)
    const ghMin = opt.goldenHourMin || 60, zeit = x => hm(new Date(x));
    const morgens = `${zeit(auf)} – ${zeit(auf.getTime() + ghMin * 60000)}`, abends = `${zeit(unter - ghMin * 60000)} – ${zeit(unter)}`;
    const gIc = r => `<svg class="ic ic-g" viewBox="0 0 64 64">${abendSvg()}<path d="${r ? 'M32 12V2M28 6l4-4 4 4' : 'M32 2v10M28 8l4 4 4-4'}" stroke="${FARBE.abend}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    f.push(folie(`<div class="k-label">Goldene Stunde</div><div class="gh"><div>${gIc(true)}<b>${morgens}</b></div><div>${gIc(false)}<b>${abends}</b></div></div>`));
    let std = '';
    for (let k = 1; k <= CONFIG.karussell.stunden; k++) {
      const i = i0 + k * opt.schritt; if (i >= h.time.length) break;
      const r = h.precipitation_probability ? h.precipitation_probability[i] : 0;
      std += `<div class="wh-s"><small>${h.time[i].slice(11, 13)} Uhr</small>${wetterIcon(h.weather_code[i], h.is_day[i], { zeit: new Date(h.time[i]) })}<b>${Math.round(h.temperature_2m[i])}°</b><em>${r >= 20 ? r + ' %' : ''}</em></div>`;
    }
    if (std) f.push(folie(`<div class="wh">${std}</div>`));
    const m = n.getHours() < 12 ? di : di + 1;       // nach Mitternacht ist „morgen“ der Tag, in den man aufwacht
    if (d.time[m] && istAbend()) f.push(folie(`<div class="k-label">Morgen</div><div class="wm">${d.weather_code ? wetterIcon(d.weather_code[m], 1) : ''}
      <b class="w-max">${Math.round(d.temperature_2m_max[m])}°</b><span class="w-min">${Math.round(d.temperature_2m_min[m])}°</span></div>`));
    return f;
  },
  /* vier Termine in drei Folien: je zwei Zeilen, die nach oben weiterrücken */
  termine(){
    if (!DATEN.termine) return '';
    const heuteNur = !!profilDef().termineHeute || fahrtZeitfenster(), jetzt = Date.now();   // morgens bis Arbeitsbeginn: nur heutige Termine
    const liste = kommende().filter(t => !heuteNur || gleicherTag(new Date(t.start), new Date())).slice(0, CONFIG.karussell.termine);
    const ganz = heuteNur ? [] : DATEN.termine.filter(t => t.ganztag && new Date(t.start) <= jetzt && jetzt < new Date(t.ende)).map(t => esc(t.titel));
    const zeile = t => { const d = new Date(t.start), tag = tagKurz(d);
      return `<div class="kt2-r"><b>${tag ? tag + ' ' : ''}${hm(d)}</b><span>${esc(t.titel)}</span></div>`; };
    const fenster = liste.length <= 2 ? (liste.length ? [liste] : []) : liste.slice(0, -1).map((_, i) => liste.slice(i, i + 2));
    const f = fenster.map(w => folie(`<div class="kt2">${w.map(zeile).join('')}</div>`));
    if (ganz.length) f.push(folie(`<div class="k-label">Heute</div><div class="kt2">${ganz.map(g => `<div class="kt2-r"><span>${g}</span></div>`).join('')}</div>`));
    return f;
  },
  abfahrt(){
    const i = abfahrtInfo(modulDef('abfahrt').optionen); if (!i || (profilDef().aufstehenNur && !i.wecken)) return '';
    const oben = i.wecken ? dauerHtml(Math.max(0, i.rest)) : (i.rest <= 0 ? '<b>jetzt</b>' : '<small>in</small>' + dauerHtml(i.rest));
    return [folie(`<div class="ab-l">${i.label}</div>`),
            folie(`<div class="ab-o dh ${i.klasse}">${oben}</div><div class="ab-u">${hm(i.zeit)} Uhr</div>`)];
  },
  fahrzeit(){
    const opt = modulDef('fahrzeit').optionen, f = DATEN.fahrt;
    if (!fahrtZeitfenster() || !f || (!devDemo() && !fahrtKonfig().key) || Date.now() - f.stand > 20 * 60000) return '';
    const klasse = f.stauMin >= opt.dichtAbMin ? 'fz-dicht' : f.stauMin >= opt.stauAbMin ? 'fz-stau' : 'fz-frei';
    const stau = f.stauMin ? `+${f.stauMin} Min durch Verkehr` : 'freie Fahrt';
    const km = f.meter ? ` · ${(f.meter / 1000).toFixed(1).replace('.', ',')} km` : '';
    return [folie(`<div class="k-label">Fahrt zur Arbeit</div><div class="fz1">${autoSvg('k-auto ' + klasse)}<b class="${klasse}">${Math.round(f.sek / 60)}<small>Min</small></b></div>`),
            folie(`<div class="k-label">Ankunft</div><div class="fz2 ${klasse}">${hm(new Date(Date.now() + f.sek * 1000))}</div><div class="fz3">${stau}${km}</div>`)];
  },
  /* Zitat: zwei Zeilen riesig nacheinander, dann die Person, am Ende der QR-Code im Vollbild */
  zitat(){
    const [text, autor, quelle] = desTages(ZITATE);
    const maxC = 15, pro = 2;
    const zeilen = []; let z = '';
    for (const w of text.split(' ')) { if (z && (z + ' ' + w).length > maxC) { zeilen.push(z); z = w; } else z = z ? z + ' ' + w : w; }
    if (z) zeilen.push(z);
    zeilen[0] = '„' + zeilen[0]; zeilen[zeilen.length - 1] += '“';
    const f = [];
    for (let i = 0; i < zeilen.length; i += pro) {
      const teil = zeilen.slice(i, i + pro), wörter = teil.join(' ').split(' ').length;
      f.push({ h: folie(`<div class="kz-t">${teil.map(esc).join('<br>')}</div>`), s: Math.max(4, Math.round(2.5 + wörter * 0.5)) });
    }
    f.push({ h: folie(`<div class="k-label">Zitat des Tages</div><div class="kza-n">${esc(autor)}</div>${quelle ? `<div class="kza-q">${esc(quelle)}</div>` : ''}`), s: 6 });
    if (EINST.qr ?? CONFIG.teilen.qr) {
      const link = teilenLink(text, autor, quelle); let svg = ''; try { svg = qrSvg(link); } catch(e) { console.error('QR', e); }
      if (svg) f.push({ h: folie(`<div class="kqr">${svg}</div>`), s: 5, qr: link });
    }
    return f;
  },
  motivation(){ return textFolie('Für heute', desTages(MOTIVATION, 5)); },
  dank(){ return [textFolie('Abendfrage', 'Wofür bin ich heute dankbar?', 8), textFolie('Denkhilfe', desTages(DANK_HINWEISE, 2), 7, 'kz-warm')]; },
  positiv(){ return [textFolie('Abendfrage', 'Was war heute positiv?', 8), textFolie('Denkhilfe', desTages(POSITIV_HINWEISE, 4), 7, 'kz-warm')]; },
  kompliment(){ return textFolie('Für dich', desTages(KOMPLIMENTE, 7), undefined, 'kz-warm'); },
  /* Ein Bild (oder im Querformat bei zwei Hochkant-Bildern zwei) am Ende jeder Runde: Meme-Vorlagen, Katzen, Gaming */
  bild(){
    if (!BILD.pool) { holeBilder(); return ''; }
    if (!BILD.wahl || !BILD.wahl.length) BILD.wahl = waehle(BILD.pool);
    if (!BILD.wahl.length) return '';
    return { h: folie(bildHtml(BILD.wahl)), bild: true, art: 'bild' };
  },
  /* Ein eigenes Foto pro Runde (Zahnrad: Fotos hinzufügen) */
  foto(){
    if (!FOTO.items) { if (!FOTO.laedt) ladeFotos(); return ''; }
    if (!fotoPool().length) return '';
    if (!FOTO.wahl || !FOTO.wahl.length) FOTO.wahl = waehle(fotoPool());
    return FOTO.wahl.length ? { h: folie(bildHtml(FOTO.wahl)), bild: true, art: 'foto' } : '';
  },
  /* Bilderrahmen-Modus: Vollbild, wechselt alle paar Sekunden (eigene Fotos bevorzugt, dazu Memes/Katzen) */
  rahmen(){
    if (!FOTO.items && !FOTO.laedt) ladeFotos();
    const w = rahmenWahl();
    return w.length ? { h: folie(bildHtml(w)), bild: true, art: 'rahmen' } : SEITEN.uhr();
  },
  /* PS5-Modus: nur die große Uhr; „Schlafen gehen in …“ darunter ist im Zahnrad zuschaltbar */
  ps5(){
    const n = new Date(), i = schlafCfg().ps5 ? schlafInfo() : null;
    const z = !i ? '' : i.rest <= 0 ? `Schlafen gehen: <b>jetzt</b>` : `Schlafen gehen in <b>${i.rest < 60 ? i.rest + ' Min' : Math.floor(i.rest / 60) + ':' + zwei(i.rest % 60) + ' Std'}</b> · ${hm(i.zeit)}`;
    return folie(`<div class="uz"><span>${zwei(n.getHours())}</span><i>:</i><span>${zwei(n.getMinutes())}</span></div>`
      + (z ? `<div class="ps5-s ab-o ${i.klasse}">${z}</div>` : ''));
  },
  /* Schlafen gehen: Beginn der nächsten „Morgen Routine“ − Schlafdauer; im Fenster danach „Jetzt“ (Farbe wie Losfahren) */
  schlafen(){
    const i = schlafInfo(); if (!i) return '';
    const oben = i.rest <= 0 ? '<b>jetzt</b>' : '<small>in</small>' + dauerHtml(i.rest);
    return [folie(`<div class="ab-l">Schlafen gehen</div>`),
            folie(`<div class="ab-o dh ${i.klasse}">${oben}</div><div class="ab-u">${hm(i.zeit)} Uhr</div>`)];
  },
  uebersicht(){ return { h: folie(''), uebersicht: true }; },
  /* Sonntagabend: die Woche Montag bis Freitag auf einen Blick */
  woche(){
    const n = new Date(); if (!devSim().woche && !devDemo() && (n.getDay() !== 0 || !istAbend())) return '';
    const w = wochenTage(); if (!w) return '';
    const zeile = d => {
      const tag = `<b class="wo-t">${TAGE[d.tag.getDay()].slice(0, 2)}</b>`, ganz = d.ganz.map(esc).join(', ');
      if (d.arbeit) return tag + `<span class="wo-z">${d.arbeit}</span><span class="wo-n"><b>Arbeit</b>${ganz ? ' · <i class="wo-g">' + ganz + '</i>' : ''}</span>`;
      if (ganz) return tag + `<span class="wo-n wo-voll"><b class="wo-g">${ganz}</b></span>`;
      return tag + `<span class="wo-n wo-voll wo-frei">frei</span>`;
    };
    return folie(`<div class="wo">${w.map(zeile).join('')}</div>`);
  },
  /* Countdown: eigenes Event und/oder nächster Urlaub, je einzeln im Zahnrad abwählbar */
  countdown(){
    const zeilen = [];
    if (EINST.cdEvent) zeilen.push(...eventCountdowns());
    if (EINST.cdUrlaub) { const u = naechsterUrlaub(); if (u) { const t = tageBis(u.von); zeilen.push({ kopf: 'Noch ' + t + (t === 1 ? ' Tag' : ' Tage'), name: 'Urlaub' }); } }
    if (!zeilen.length) return '';
    const zeile = z => `<div class="kt2-r"><b>${z.kopf}</b><span>${esc(z.name)}</span></div>`;
    return folie(`<div class="k-label">Countdown</div><div class="kt2">${zeilen.map(zeile).join('')}</div>`);
  },
};
const RICHTUNG = { termine: 'hoch' };   // Termine rücken von unten nach oben, alles andere gleitet von rechts

/* ---------- Inhalte: täglich wechselnd, gleich für den ganzen Tag ---------- */
const ggt = (a, b) => b ? ggt(b, a % b) : a;
function desTages(liste, salz = 0){
  const d = new Date(), tag = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  let p = 37; while (ggt(p, liste.length) !== 1) p++;          // springt durch die ganze Liste, ohne Wiederholung
  return liste[(tag * p + salz) % liste.length];
}
function istAbend(){
  if (devDemo()) return true;
  const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), a = minDesTages(CONFIG.abend.von), b = minDesTages(CONFIG.abend.bis);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}
const seiteAn = id => CONFIG.inhalte[id] ? (!CONFIG.inhalte[id].abends || istAbend())
  : !!modulDef(id) && lageNormal(modulDef(id)).an;

/* QR-Code (Bibliothek wird erst beim ersten Zitat geladen): öffnet t.html zum Kopieren und Teilen */
let qrLaedtSeit = 0; const qrMemo = {};
const teilenLink = (text, autor, quelle) => CONFIG.teilen.url + '#' + new URLSearchParams(Object.assign({ t: text, a: autor }, quelle ? { q: quelle } : {}));
function qrSvg(inhalt){
  if (!window.qrcode) {
    if (Date.now() - qrLaedtSeit > 5 * 60000) {
      qrLaedtSeit = Date.now();
      const s = document.createElement('script'); s.src = CONFIG.teilen.qrBibliothek; s.onload = () => zeichneAlles();
      document.head.appendChild(s);
    }
    return '';
  }
  if (!qrMemo[inhalt]) {
    const q = qrcode(0, 'L'); q.addData(inhalt); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    qrMemo[inhalt] = `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" rx="1.5" fill="#e9e4da"/><path d="${d}" fill="#0b0b0a"/></svg>`;
  }
  return qrMemo[inhalt];
}
let toastZeit;
function toast(text, ms = 2500){
  const e = $('#toast'); e.textContent = text; e.classList.add('an');
  clearTimeout(toastZeit); toastZeit = setTimeout(() => e.classList.remove('an'), ms);
}
async function kopiere(text){
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    try { const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a);
      a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e2) { return false; }
  }
}
