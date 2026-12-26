'use strict';
/* =====================================================================
   MODULE – eigenes Modul: MODULE.name = { render(opt) { return html } }
   ===================================================================== */
const MODULE = {
  uhr: {
    render(opt){
      const d = new Date();
      const sek = EINST.sek === null ? opt.sekunden : EINST.sek;
      return `<div class="uhr-zeit"><span class="std">${zwei(d.getHours())}</span><span>:</span><span class="min">${zwei(d.getMinutes())}</span>${sek ? `<span class="sek">${zwei(d.getSeconds())}</span>` : ''}</div>
        <div class="uhr-datum">${TAGE[d.getDay()].slice(0, 2).toUpperCase()} - ${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.</div>`;
    }
  },

  /* Umschalter: morgens (ab Routine bis Arbeitsbeginn) Losfahren, abends ab 19:00 Aufstehen */
  abfahrt: {
    render(opt){
      const i = abfahrtInfo(opt); if (!i) return '';
      const d = i.rest < 60 ? `${i.rest} Min` : `${Math.floor(i.rest / 60)}:${zwei(i.rest % 60)} Std`;
      const haupt = i.wecken ? `<b>${d}</b> <i>·</i> ${hm(i.zeit)}` : `${hm(i.zeit)} <i>·</i> <b>${i.rest <= 0 ? 'jetzt' : 'in ' + d}</b>`;
      return `<div class="abf ${i.klasse}"><div class="abf-label">${i.label}${DATEN.demo ? ' · Demo' : ''}</div><div class="abf-haupt">${haupt}</div></div>`;
    }
  },

  fahrzeit: {
    render(opt){
      if (!fahrtZeitfenster()) return '';
      if (!devDemo() && (!fahrtKonfig().key || !fahrtKonfig().ziel)) return '';   // Hinweis steht im Fehlerbalken
      const f = DATEN.fahrt;
      if (!f || Date.now() - f.stand > 20 * 60000) return '';          // veraltete Werte nicht anzeigen
      const klasse = f.stauMin >= opt.dichtAbMin ? 'fz-dicht' : f.stauMin >= opt.stauAbMin ? 'fz-stau' : 'fz-frei';
      return `<div class="fz">${autoSvg(klasse)}<b class="${klasse}">${Math.round(f.sek / 60)} Min</b>
        <span>${f.stauMin >= opt.stauAbMin ? `+${f.stauMin} Stau · ` : ''}Ankunft ${hm(new Date(Date.now() + f.sek * 1000))}</span></div>`;
    }
  },

  /* Akkustand: Symbol füllt sich passend, unter der Warnschwelle rot, Blitz = lädt */
  akku: {
    render(opt){
      const akku = STROM.akku ?? (devDemo() ? 0.72 : null);
      if (akku === null) return '';
      const p = Math.round(akku * 100), breite = Math.max(p ? 1.5 : 0, 38 * p / 100).toFixed(1);
      const blitz = STROM.laedt ? '<path d="M24 3 L16 13.5 h6 L19.5 21 L29 10 h-6 z" fill="#ffd23f" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/>' : '';
      return `<div class="akku${p < opt.warnUnter ? ' leer' : ''}">
        <svg viewBox="0 0 48 24"><rect x="1.5" y="3" width="42" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/>
        <rect x="44.5" y="8.5" width="3" height="7" rx="1.2" fill="currentColor"/>
        <rect x="3.5" y="5" width="${breite}" height="14" rx="2.2" fill="currentColor"/>${blitz}</svg><span>${p}</span></div>`;
    }
  },

  wetter: {
    render(opt){
      const w = DATEN.wetter;
      if (!w) return '';
      const c = w.current, d = w.daily, h = w.hourly, n = new Date();
      // Zeiten kommen in Ortszeit, z. B. "2026-11-30T14:00"
      const tagKey = `${n.getFullYear()}-${zwei(n.getMonth()+1)}-${zwei(n.getDate())}`;
      const di = Math.max(0, d.time.indexOf(tagKey));
      let i0 = h.time.indexOf(`${tagKey}T${zwei(n.getHours())}:00`); if (i0 < 0) i0 = 0;

      // Golden Hour: erste/letzte Stunde mit Sonne – Symbol nur bei klarem Himmel (siehe wetterIcon)
      const gh = (opt.goldenHourMin || 60) * 60000;
      const auf = new Date(d.sunrise[di]), unter = new Date(d.sunset[di]);
      const golden = (n >= unter - gh && n < unter) || (n >= auf && n < auf.getTime() + gh);

      const temp = Math.round(c.temperature_2m);
      const frost = c.temperature_2m < (opt.frostUnter ?? 5) ? frostSvg() : '';
      let std = '';
      for (let k = 1; k <= opt.stunden; k++) {
        const i = i0 + k * opt.schritt; if (i >= h.time.length) break;
        std += `<div><small>${h.time[i].slice(11, 13)} Uhr</small><p>${wetterIcon(h.weather_code[i], h.is_day[i], { zeit: new Date(h.time[i]) })}
          <span class="t">${Math.round(h.temperature_2m[i])}°</span></p></div>`;
      }
      return `<div class="w-jetzt">
          ${wetterIcon(c.weather_code, c.is_day, { klasse: 'w-icon', golden, zeit: n })}
          <div class="w-temp">${temp}</div>
          <div class="w-grad"><span>°</span>${frost}</div>
          <div class="w-daten">
            <span><span class="w-min">${Math.round(d.temperature_2m_min[di])}°</span> <span class="w-feucht">/</span> <span class="w-max">${Math.round(d.temperature_2m_max[di])}°</span></span>
            <span class="w-feucht">${Math.round(c.relative_humidity_2m)} %</span>
          </div>
        </div>
        <div class="w-std">${std}</div>`;
    }
  },

  termine: {
    render(opt){
      if (!DATEN.termine) return '';
      const jetzt = new Date(), aus = (opt.ausblenden || []).map(s => s.toLowerCase());
      const liste = DATEN.termine
        .filter(t => opt.ganztaegig || !t.ganztag)
        .filter(t => !aus.includes(String(t.titel).toLowerCase()))
        .filter(t => new Date(t.start) > jetzt)          // nur kommende Termine
        .filter(t => !fahrtZeitfenster() || gleicherTag(new Date(t.start), jetzt))   // morgens bis Arbeitsbeginn: nur heutige
        .slice(0, opt.anzahl);
      if (!liste.length) return '';
      let html = '<div class="t-liste">';
      liste.forEach((t, i) => {
        const s = new Date(t.start), kl = i === 0 ? ' erster' : '';
        // anderer Tag: Wochentag-Kürzel klein vor der Uhrzeit (z. B. „DI 06:00“)
        const tag = gleicherTag(s, jetzt) ? '' : `<small>${TAGE[s.getDay()].slice(0, 2).toUpperCase()}</small>`;
        html += `<div class="t-titel${kl}">${esc(t.titel)}</div><div class="t-zeit${kl}">${tag}${t.ganztag ? '' : hm(s)}</div>`;
      });
      return html + '</div>';
    }
  },
};

/* =====================================================================
   Modul-Loader
   ===================================================================== */
const instanzen = [];
const FELDER = ['ol','om','or','ml','mm','mr','ul','um','ur'];
function baueLayout(){
  for (const p of FELDER) {
    const s = document.createElement('div'); s.className = 'slot'; s.dataset.p = p; $('#buehne').appendChild(s);
    $('#raster').appendChild(document.createElement('div')).dataset.p = p;
  }
  for (const m of CONFIG.module) {
    if (!MODULE[m.modul]) { console.warn('Unbekanntes Modul:', m.modul); continue; }
    const el = document.createElement('section');
    el.className = 'modul modul-' + m.modul;
    el.dataset.id = m.modul;
    el.dataset.nacht = m.nacht ? 'an' : 'aus';
    instanzen.push({ el, def: m, html: null });
  }
  platziereModule();
}
function platziereModule(){
  for (const x of instanzen) {
    const l = lage(x.def);
    x.el.hidden = !sichtbar(x.def);
    x.el.style.setProperty('--s', l.s);
    $(`.slot[data-p="${FELDER.includes(l.pos) ? l.pos : x.def.pos}"]`).appendChild(x.el);
  }
  const belegt = new Set(instanzen.filter(x => sichtbar(x.def)).map(x => lage(x.def).pos));
  $('#leiste').dataset.p = ['ul','ml','um'].find(p => !belegt.has(p)) || 'mm';
}
function zeichneAlles(){
  const abw = pruefeStrom(); fernPruefen();
  if (abw) { schneePruefen(); return; }            // abwesend: nichts zeichnen, Schnee aus
  ruhigPruefen();
  devDaten();
  pruefeUrlaub();
  pruefeHandSync();
  pruefeFahrtFenster();
  pruefeNacht();
  schneePruefen();                      // nach der Nacht-Prüfung: nachts nie Schnee
  zeichneKarussell();
  if (buehneSichtbar()) zeichneModule();
  devPruefen();
  zeichneBand();
  { const pd = profilDef(), t = 'Modus: ' + (pd ? pd.name : '–'); if ($('#modusName').textContent !== t) $('#modusName').textContent = t; }
}
const buehneSichtbar = () => !document.body.classList.contains('karussell') || document.body.classList.contains('k-uebersicht');
function zeichneModule(){
  for (const x of instanzen) {
    let html;
    try { html = MODULE[x.def.modul].render(x.def.optionen || {}); }
    catch(e) { console.error(x.def.modul, e); html = ''; }
    if (!html && imEditor()) html = `<div class="platzhalter">${esc(x.def.name)}</div>`;
    if (html !== x.html) { x.el.innerHTML = html; x.html = html; }   // nur bei Änderung neu zeichnen
    x.el.hidden = !sichtbar(x.def);
  }
  passeGross();
  passeUhr();
}
/* Unten: Fehlerbalken und (morgens im Arbeitsmodus) Losfahren-Overlay */
function zeichneBand(){
  const alle = profilDef().nurUhr ? [] : sichtbareFehler(), e = alle[0];
  const fh = e ? `<div class="b-fehler"><b>${esc(e.titel)}${alle.length > 1 ? ' · +' + (alle.length - 1) + ' weitere (Zahnrad)' : ''}</b><span>${esc(e.hinweis)}</span></div>` : '';
  const st = losfahrStreifen();
  const html = (st ? `<div class="b-los ${st.klasse}">${st.html}</div>` : '') + fh;
  setzeHtml($('#unten'), html);
}
/* Losfahren-Overlay unten rechts; entfällt, wo Losfahren schon zu sehen ist */
function losfahrStreifen(){
  if (EINST.streifen === false || document.body.classList.contains('nacht') || document.body.classList.contains('abwesend') || imEditor()) return null;
  if (aktiverModusId() !== 'arbeit' || !fahrtZeitfenster()) return null;
  const k = !buehneSichtbar(), cur = aktuelleFolie();
  if (k && cur && cur.id === 'abfahrt') return null;                       // Seite „Losfahren“ zeigt es selbst
  if (!k) { const x = instanzen.find(i => i.def.modul === 'abfahrt'); if (x && !x.el.hidden && x.html) return null; }   // Übersicht: Modul unten links zeigt es schon
  const i = abfahrtInfo(modulDef('abfahrt').optionen); if (!i || i.wecken) return null;
  const rest = i.rest, dauer = rest >= 60 ? `${Math.floor(rest / 60)} Std ${rest % 60} Min.` : `${rest} Min.`;
  return { klasse: i.klasse, html: `<div class="l1">${autoSvg()}<b>${hm(i.zeit)}</b></div><span>${rest <= 0 ? 'jetzt' : 'in ' + dauer}</span>` };
}

/* Übersicht nur mit Wetter (oben links) und Uhr (oben rechts), unten nichts: beide so groß, dass sie fast aneinander grenzen */
function passeGross(){
  const sicht = id => { const x = instanzen.find(i => i.def.modul === id); return x && !x.el.hidden && x.html ? x : null; };
  const uhr = sicht('uhr'), wetter = sicht('wetter'), b = $('#buehne');
  const an = !!(uhr && wetter && instanzen.every(x => x === uhr || x === wetter || x.def.modul === 'akku' || x.el.hidden || !x.html)
    && lage(uhr.def).pos === 'or' && lage(wetter.def).pos === 'ol' && !imEditor() && !document.body.classList.contains('nacht') && innerWidth > innerHeight);
  document.body.classList.toggle('gross', an);
  if (!wetter) return;
  let s = lage(wetter.def).s;
  const ow = wetter.el.offsetWidth, oh = wetter.el.offsetHeight;      // ohne Skalierung (transform zählt nicht mit)
  if (an && ow && oh) s = Math.max(s, Math.min(b.clientWidth * 0.485 / ow, b.clientHeight * 0.62 / oh));
  s = String(Math.round(s * 1000) / 1000);
  if (wetter.el.style.getPropertyValue('--s') !== s) wetter.el.style.setProperty('--s', s);
}
/* Uhr so groß wie möglich (halbe Breite bzw. Bildschirmhöhe), Datum deutlich kleiner darunter */
let uhrStand = '';
function passeUhr(){
  const z = $('.uhr-zeit'), d = $('.uhr-datum');
  if (!z || !d || !z.offsetWidth) return;             // ausgeblendet: später messen
  const nacht = document.body.classList.contains('nacht');
  const gross = document.body.classList.contains('gross');
  const spalte = $('#buehne').clientWidth * (innerWidth > innerHeight ? (gross ? 0.485 : 0.47) : 1);
  // nur neu messen, wenn sich etwas geändert hat (der Text wird dabei neu erzeugt → style ist leer)
  const stand = [nacht, gross, innerWidth, innerHeight, spalte, z.textContent].join('|');
  if (stand === uhrStand && (nacht || z.style.fontSize)) return;
  uhrStand = stand;
  z.style.fontSize = d.style.fontSize = '';
  z.style.width = 'max-content';
  z.style.fontSize = '100px';
  if (nacht) {                  // so groß, dass alle Ziffern auch mit Pixel-Shift sichtbar bleiben
    const b = $('#buehne'), cs = getComputedStyle(b), rand = 2 * CONFIG.pixelShift.nachtMaxPx;
    const breit = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - rand;
    z.style.fontSize = Math.floor(Math.min(100 * breit / z.offsetWidth, (innerHeight - rand) / 0.86)) + 'px';
    return;
  }
  const hoehe = innerHeight * (innerWidth > innerHeight ? (gross ? 0.6 : 0.42) : 0.22);
  const f = Math.min(100 * spalte / z.offsetWidth, hoehe);
  z.style.fontSize = f + 'px';
  d.style.fontSize = (f * 0.23) + 'px';
}
addEventListener('resize', () => { platziereModule(); zeichneAlles(); });
