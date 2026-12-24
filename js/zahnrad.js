'use strict';
/* ---------- Einstellungs-Panel ---------- */
function fuelleFotos(){
  const c = rahmenCfg(); $('#eRFoto').checked = c.foto; $('#eRBild').checked = c.bild; $('#eRSek').value = String(c.sek);
  $('#fotoAnz').textContent = FOTO.items ? FOTO.items.length + ' Foto(s) auf diesem Gerät' : 'Fotos werden geladen …';
}
$('#fotoDatei').addEventListener('change', async e => {
  const d = [...e.target.files]; e.target.value = ''; if (!d.length) return;
  $('#fotoAnz').textContent = 'Speichere …'; const n = await speichereFotos(d); fuelleFotos(); toast(n + ' Foto(s) gespeichert');
});
$('#fotoWeg').addEventListener('click', async () => { if (confirm('Alle Fotos auf diesem Gerät löschen?')) { await loescheFotos(); fuelleFotos(); } });
function fuelleBild(){ const c = bildCfg(); $('#eBFlip').checked = c.flip; $('#eBKatze').checked = c.katze; $('#eBGaming').checked = c.gaming; $('#eBName').checked = c.name; }
function fuelleDev(){
  $('#eDev').checked = devAn(); $('#devBox').hidden = !devAn(); $('#eDevDemo').checked = !devAn() || EINST.dev.demo !== false;
  $('#devListe').innerHTML = CONFIG.aenderungen.slice(0, 3).map((a, i) =>
    `<div class="p-zeile"><span>${esc(a.titel)} <i class="k-dim">· v${esc(a.v)}</i><br><small class="k-dim">${esc(a.text)}</small></span><input type="checkbox" data-dev="${i}" ${devAn() && EINST.dev.aktiv === i ? 'checked' : ''} aria-label="${esc(a.titel)} ansehen"></div>`).join('');
  $('#devListe').querySelectorAll('input').forEach(c => c.addEventListener('change', () => { if (c.checked) $('#devListe').querySelectorAll('input').forEach(o => { if (o !== c) o.checked = false; }); }));
}
$('#eDev').addEventListener('change', () => { $('#devBox').hidden = !$('#eDev').checked; });
function uebernehmeDev(){
  if (!$('#eDev').checked) { EINST.dev = { an: false, sim: {}, bis: 0 }; return; }
  const c = $('#devListe').querySelector('input:checked'), a = c ? CONFIG.aenderungen[Number(c.dataset.dev)] : null;
  EINST.dev = { an: true, demo: $('#eDevDemo').checked, bis: devAn() ? EINST.dev.bis : Date.now() + 2 * 3600e3, sim: a ? Object.assign({}, a.sim) : {}, aktiv: a ? Number(c.dataset.dev) : null, titel: a ? a.titel : '' };
  KARUSSELL.id = null;
}
function fuelleFehler(){
  $('#eStreifen').checked = EINST.streifen !== false;
  const l = (EINST.fehlerLog || []).slice().reverse();
  $('#fehlerLog').innerHTML = l.length ? l.map(e => { const i = fehlerInfo(e.q, e.roh), d = new Date(e.t);
    return `<div class="cd-k"><span>${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}. ${hm(d)} · ${esc(i.titel)}<br><small>${esc(i.hinweis)}</small></span></div>`; }).join('') : '<p class="hinweis">Keine Fehler seit dem letzten Löschen.</p>';
}
$('#fehlerWeg').addEventListener('click', () => { EINST.fehlerLog = []; schreibEinst(EINST); fuelleFehler(); });
function fuelleSchlafen(){ const c = schlafCfg(); $('#eSchlStd').value = c.stunden; $('#eSchlFenster').value = c.fensterMin; $('#eSchlPs5').checked = c.ps5; }
function fuelleSpaetest(){
  const c = spaetestCfg();
  $('#eSpAn').checked = c.an; $('#eSpFuss').value = c.fussMin; $('#eSpPuffer').value = c.pufferMin; $('#eSpRunden').value = String(c.rundenMin);
  const f = DATEN.fahrt, h = tagesPlan(new Date(), modulDef('abfahrt').optionen);
  $('#spInfo').textContent = 'Los = Arbeitsbeginn − Puffer − (Fahrzeit mit Verkehr + Fußweg, aufgerundet). Ohne Fahrzeit (TomTom) oder Arbeitstermin gilt der Kalendertermin „Zur Arbeit fahren“.'
    + (f && h.arbeit && Date.now() - f.stand <= 2 * 3600e3 ? ` Jetzt: Fahrt ${Math.round(f.sek / 60)} Min → los um ${hm(fahrenZeit(h))}.` : '');
}
function cdZeile(liste, o = {}, urlaub = false){
  const d = document.createElement('div'); d.className = 'cd-zeile';
  d.innerHTML = `<input type="text" class="cd-n" maxlength="40" autocomplete="off" aria-label="Name" placeholder="${urlaub ? 'Name (optional)' : 'Name, z. B. Geburtstag'}" value="${esc(o.name || '')}">`
    + `<div class="cd-f"><small>von</small><input type="date" class="cd-v" aria-label="von" value="${esc(o.von || '')}"></div>`
    + `<div class="cd-f"><small>bis</small><input type="date" class="cd-b" aria-label="bis" value="${esc(o.bis || '')}"></div>`
    + `<button type="button" class="knopf cd-x" aria-label="Zeile löschen">✕</button>`;
  d.querySelector('.cd-x').addEventListener('click', () => d.remove());
  $(liste).appendChild(d);
}
const cdLese = liste => [...document.querySelectorAll(liste + ' .cd-zeile')].map(r => {
  const von = r.querySelector('.cd-v').value, bis = r.querySelector('.cd-b').value || von;
  return { name: r.querySelector('.cd-n').value.trim().slice(0, 40), von, bis: bis < von ? von : bis };
}).filter(x => x.von);
function fuelleCountdown(){
  $('#eCdEvent').checked = EINST.cdEvent; $('#eCdUrlaub').checked = EINST.cdUrlaub;
  $('#cdEvents').innerHTML = ''; (EINST.cdEvents || []).forEach(o => cdZeile('#cdEvents', o));
  $('#cdUrlaubeEigen').innerHTML = ''; (EINST.cdUrlaube || []).forEach(o => cdZeile('#cdUrlaubeEigen', o, true));
  const k = kalenderUrlaube().filter(u => tageBis(u.bis) >= 0);
  $('#cdUrlaubKalender').innerHTML = DATEN.demo ? '<p class="hinweis">Kein Kalender verbunden.</p>'
    : !Array.isArray(DATEN.urlaube) ? '<p class="hinweis">Das Apps Script ist noch alt und liefert nur die nächsten Stunden. Neue Vorlage <i>apps-script.gs</i> einspielen, dann erscheinen hier alle Urlaube.</p>' + k.map(zeileUrlaub).join('')
    : k.length ? k.map(zeileUrlaub).join('') : '<p class="hinweis">Keine kommenden Urlaube im Kalender (ganztägiger Termin mit „Urlaub“).</p>';
}
const zeileUrlaub = u => `<div class="cd-k"><span>${esc(u.name)}</span><b>${zeitraum(u.von, u.bis)}</b></div>`;
$('#cdEventNeu').addEventListener('click', () => cdZeile('#cdEvents'));
$('#cdUrlaubNeu').addEventListener('click', () => cdZeile('#cdUrlaubeEigen', {}, true));
function oeffnePanel(){
  $('#eUrl').value = EINST.url; $('#eToken').value = EINST.token;
  $('#eTomtom').value = EINST.tomtom; $('#eStart').value = EINST.start; $('#eZiel').value = EINST.ziel;
  $('#ePixel').checked = pixelAn();
  $('#eSchnee').checked = EINST.schnee ?? true; $('#eRuhig').checked = !!EINST.ruhig; $('#eSchneeAkku').checked = EINST.schneeAkku !== false;
  { const o = EINST.ort || { name: '', lat: '', lon: '' }; $('#eOrtName').value = o.name; $('#eOrtLat').value = o.lat; $('#eOrtLon').value = o.lon; }
  $('#eSek').checked = EINST.sek === null ? !!CONFIG.module.find(m => m.modul === 'uhr')?.optionen?.sekunden : EINST.sek;
  $('#eAbw').checked = EINST.abwTest;
  $('#eQr').checked = EINST.qr ?? CONFIG.teilen.qr;
  $('#eStrom').checked = stromAn();
  const s = STROM.laedt === null ? 'Ladezustand nicht lesbar (Browser unterstützt es nicht).'
    : (STROM.laedt ? 'Lädt' : 'Akku') + (STROM.akku !== null ? ` · ${Math.round(STROM.akku * 100)} %` : '');
  $('#stromInfo').textContent = `Ladekabel ab → nach ${CONFIG.strom.schwarzNachMin} Min schwarz, Kabel dran → sofort wieder an. Antippen zeigt ${CONFIG.strom.spickenSek} s lang an. Jetzt: ${s}`;
  const ne = nachtEnde(new Date());
  $('#nachtInfo').textContent = `Schalter oben: Auto, Nacht, Karussell oder Übersicht. Auto zeigt ab ${CONFIG.nacht.von} nur die große Uhr, gedimmt. Diese Nacht endet `
    + `${gleicherTag(ne.zeit, new Date()) ? 'heute' : 'morgen'} um ${hm(ne.zeit)} `
    + (ne.routine ? `(Beginn „${CONFIG.nacht.endeBeiTermin[0]}“).` : `(feste Zeit, kein Routine-Termin gefunden).`);
  $('#eTakt').innerHTML = CONFIG.karussell.wahl.map(v => `<option value="${v}">${v} s</option>`).join('');
  $('#eTakt').value = takt(); $('#eTag').value = tagBeiAuto();
  fuelleCountdown(); fuelleSpaetest(); fuelleSchlafen(); fuelleFehler(); fuelleDev(); fuelleBild(); if (!FOTO.items) ladeFotos().then(fuelleFotos); fuelleFotos();
  $('#eCdEvent').checked = EINST.cdEvent; $('#eCdUrlaub').checked = EINST.cdUrlaub;
  modiEntwurf = JSON.parse(JSON.stringify(modiAlle())); modiAktuell = 'standard';
  $('#eProfil').value = '';                 // keinen Zwischenstand der letzten Sitzung übernehmen
  fuelleModiListen();
  layoutReset = false;
  const akt = aktiverModusId(), h = EINST.hand, k = kalenderLage();   // erst prüfen (löscht abgelaufene Hand-Wahl), dann lesen
  $('#eProfil').value = h && h.id === akt && modiEntwurf[h.id] ? h.id : '';
  profilBeiOeffnen = $('#eProfil').value;
  listeUrlaub = urlaubAktiv(); zeigeModulTitel();
  zeigeModulListe(CONFIG.module.map(m => lage(m).an));
  $('#modusInfo').textContent = `Jetzt: ${modiAlle()[akt].name}`
    + (h && h.id === akt ? ` – von Hand, bis sich der Kalender ändert (Kalender: ${k.grund}).` : ` – nach Kalender (${k.grund}).`)
    + (EINST.fest ? ` Karussell zeigt nur die Seite „${SEITEN_NAMEN[EINST.fest] || EINST.fest}“ (per Befehl, bis zum nächsten Umschalten). Schalter „Karussell“ oder Speichern hebt das auf.` : '')
    + ` „Automatisch“ folgt dem Kalender: ganztägig „Urlaub“ oder „Modus <Name>“, Tag mit „Arbeit“ = Arbeit, sonst Standard.`
    + (DATEN.demo ? '' : ' Die Wahl gilt für alle Geräte mit diesem Kalender (Abgleich beim Kalenderabruf, alle 5 Min).');
  $('#eZufall').checked = !!EINST.zufall;
  const lb = EINST.letzterBefehl;
  $('#befehlInfo').textContent = (lb ? `Letzter Befehl: „${lb.roh}“ um ${hm(new Date(lb.zeit))}${lb.ok ? ' ✓' + (lb.ergebnis ? ' → ' + lb.ergebnis : '') : ' (unbekannt)'}.` : 'Noch kein Befehl von außen empfangen.')
    + (EINST.fremd ? ` Danach von einem anderen Gerät umgestellt auf „${EINST.fremd.name}“ um ${hm(new Date(EINST.fremd.zeit))}.` : '');
  $('#panel').classList.add('offen');
}
$('#zahnrad').addEventListener('click', oeffnePanel);
$('#schliessen').addEventListener('click', () => { $('#panel').classList.remove('offen'); ladeWennWartet(); });
function zeigeModulListe(an){
  $('#modulListe').innerHTML = CONFIG.module.map((m, i) =>
    `<div class="p-zeile"><span>${esc(m.name)}</span><input type="checkbox" data-mod="${m.modul}" aria-label="${esc(m.name)}" ${an[i] ? 'checked' : ''}></div>`).join('');
}
/* Welche Liste zeigt das Zahnrad gerade (Urlaub = eigene Liste nur für die Übersicht)? Danach wird auch gespeichert. */
let listeUrlaub = false, profilBeiOeffnen = '';
function zeigeModulTitel(){
  $('#modulTitel').textContent = listeUrlaub ? 'Module in der Übersicht (Urlaub)' : 'Module';
  $('#modulHinweis').textContent = listeUrlaub
    ? 'Im Urlaub gilt hier eine eigene Liste nur für die Übersicht. Welche Seiten das Karussell zeigt, stellst du unter „Modi verwalten“ ein.'
    : 'Ein/Aus gilt für die Übersicht und für die Seiten im Karussell.';
}
/* merkt nur, was vom Standard abweicht – so greifen spätere Änderungen am Standard-Layout */
function setzeLage(id, neu, urlaub = urlaubAktiv()){
  const m = CONFIG.module.find(x => x.modul === id);
  if (urlaub && 'an' in neu) {
    if (neu.an === CONFIG.urlaub.module.includes(id)) delete EINST.urlaubAn[id]; else EINST.urlaubAn[id] = neu.an;
    neu = Object.assign({}, neu); delete neu.an;
  }
  const l = Object.assign(lageNormal(m), neu), ab = {};
  if (l.an !== m.an) ab.an = l.an;
  if (l.pos !== m.pos) ab.pos = l.pos;
  if (l.s !== 1) ab.s = l.s;
  if (Object.keys(ab).length) EINST.layout[id] = ab; else delete EINST.layout[id];
}
/* Urlaub umschalten: die Modul-Haken zeigen sofort den passenden Stand */
const urlaubGewaehlt = () => { const v = $('#eProfil').value;
  return v ? v === 'urlaub' : kalenderBereit() ? kalenderLage().id === 'urlaub' : EINST.zuletztModus === 'urlaub'; };
$('#eProfil').addEventListener('change', () => {
  const u = urlaubGewaehlt(); if (u === listeUrlaub) return;     // gleiche Liste: Haken des Nutzers behalten
  listeUrlaub = u; zeigeModulTitel();
  zeigeModulListe(CONFIG.module.map(m => layoutReset ? (u ? CONFIG.urlaub.module.includes(m.modul) : m.an)
    : !u ? lageNormal(m).an : urlaubAktiv() ? imUrlaubAn(m) : CONFIG.urlaub.module.includes(m.modul)));
});
function uebernehmen(){
  const quelle = [EINST.url, EINST.token].join('|');
  EINST.url = $('#eUrl').value.trim(); EINST.token = $('#eToken').value.trim();
  if (quelle !== [EINST.url, EINST.token].join('|')) {     // neuer Kalender: Termine neu laden, Hand-Wahl an die neue Lage binden
    DATEN.termine = null; DATEN.demo = false; delete DATEN.fehler.kalender;
    if (EINST.hand && EINST.hand.id !== OHNE_URLAUB) EINST.hand.key = null;
  }
  const route = [EINST.tomtom, EINST.start, EINST.ziel].join('|');
  EINST.tomtom = $('#eTomtom').value.trim(); EINST.start = $('#eStart').value.trim(); EINST.ziel = $('#eZiel').value.trim();
  if (route !== [EINST.tomtom, EINST.start, EINST.ziel].join('|')) { DATEN.fahrt = null; delete DATEN.fehler.fahrt; }
  EINST.schnee = $('#eSchnee').checked; EINST.ruhig = $('#eRuhig').checked; EINST.schneeAkku = $('#eSchneeAkku').checked;
  { const zahl = id => parseFloat($(id).value.replace(',', '.')), la = zahl('#eOrtLat'), lo = zahl('#eOrtLon'), nm = $('#eOrtName').value.trim(), alt = JSON.stringify(ortCfg());
    if (Math.abs(la) <= 90 && Math.abs(lo) <= 180) EINST.ort = { name: nm || 'Standort', lat: la, lon: lo };
    else if (!nm && !$('#eOrtLat').value.trim() && !$('#eOrtLon').value.trim()) EINST.ort = null;
    else toast('Standort ungültig, nicht geändert', 5000);
    if (JSON.stringify(ortCfg()) !== alt) { DATEN.wetter = null; DATEN.wetterDemo = false; holeWetter(); } }
  EINST.pixel = $('#ePixel').checked; EINST.sek = $('#eSek').checked; EINST.qr = $('#eQr').checked === CONFIG.teilen.qr ? null : $('#eQr').checked;
  { const alt = bildKey(); EINST.bild = { flip: $('#eBFlip').checked, katze: $('#eBKatze').checked, gaming: $('#eBGaming').checked, name: $('#eBName').checked };
    if (bildKey() !== alt) { BILD.pool = null; BILD.wahl = null; BILD.versuch = 0; try { localStorage.removeItem(BILD_SPEICHER); } catch(e) {} } }
  EINST.rahmen = { foto: $('#eRFoto').checked, bild: $('#eRBild').checked, sek: Number($('#eRSek').value) || 60 }; RAHMEN.wahl = null;
  EINST.streifen = $('#eStreifen').checked; uebernehmeDev();
  EINST.schlaf = { stunden: Math.min(12, Math.max(4, Number($('#eSchlStd').value) || CONFIG.schlafen.stunden)), fenster: Math.min(180, Math.max(5, Number($('#eSchlFenster').value) || CONFIG.schlafen.fensterMin)), ps5: $('#eSchlPs5').checked };
  EINST.sp = { an: $('#eSpAn').checked, fuss: Math.max(0, Number($('#eSpFuss').value) || 0), puffer: Math.max(0, Number($('#eSpPuffer').value) || 0), runden: Number($('#eSpRunden').value) };
  EINST.cdEvents = cdLese('#cdEvents'); EINST.cdUrlaube = cdLese('#cdUrlaubeEigen');
  EINST.cdEvent = $('#eCdEvent').checked; EINST.cdUrlaub = $('#eCdUrlaub').checked;
  const t = Number($('#eTakt').value), tg = $('#eTag').value;
  EINST.takt = t === CONFIG.karussell.sekunden ? null : t;
  EINST.tag = tg === CONFIG.karussell.autoTag ? null : tg;
  speichereModus();
  const neuModi = {};
  for (const [id, m] of Object.entries(modiEntwurf)) {
    const o = CONFIG.profile[id], teile = { name: m.name, seiten: m.seiten, datum: m.datum, termineHeute: m.termineHeute, aufstehenNur: m.aufstehenNur };
    const gleich = o && [...m.seiten].sort().join() === [...o.seiten].sort().join() && (m.datum !== false) === (o.datum !== false)
      && !!m.termineHeute === !!o.termineHeute && !!m.aufstehenNur === !!o.aufstehenNur;
    if (!gleich) neuModi[id] = teile;
  }
  EINST.modi = neuModi;
  const pr = $('#eProfil').value, vorher = aktiverModusId();
  if (pr !== profilBeiOeffnen) setzeHand(pr || null);       // nur, wenn die Auswahl wirklich geändert wurde (sonst bleibt z. B. ein Alexa-Befehl)
  EINST.fest = null; KARUSSELL.id = null;
  const zf = $('#eZufall').checked; if (zf !== !!EINST.zufall) { EINST.zufall = zf; KARUSSELL.mix = null; }
  EINST.abwTest = $('#eAbw').checked; STROM.spickenBis = 0;
  const st = $('#eStrom').checked;
  EINST.strom = st === CONFIG.strom.an ? null : st;
  if (layoutReset) { EINST.layout = {}; if (listeUrlaub) EINST.urlaubAn = {}; layoutReset = false; }
  if (urlaubAktiv() && vorher !== 'urlaub') EINST.urlaubAn = {};   // neuer Urlaub startet in der Übersicht mit Uhr + Wetter
  document.querySelectorAll('#modulListe input').forEach(c => setzeLage(c.dataset.mod, { an: c.checked }, listeUrlaub));
  schreibEinst(EINST);
  $('#panel').classList.remove('offen');
  platziereModule(); pixelShift(); holeTermine(); holeFahrt(); zeichneAlles();
}
$('#speichern').addEventListener('click', () => { uebernehmen(); ladeWennWartet(); });

/* ---------- Modi verwalten (Arbeitskopie bis „Speichern“) ---------- */
let modiEntwurf = {}, modiAktuell = 'standard';
const SEITEN_NAMEN = { uhr: 'Uhr', wetter: 'Wetter', termine: 'Termine', abfahrt: 'Aufstehen / Losfahren', fahrzeit: 'Fahrzeit', zitat: 'Zitat des Tages (mit QR-Code)',
  motivation: 'Motivation', dank: 'Wofür bin ich heute dankbar?', positiv: 'Was war heute positiv?', kompliment: 'Kompliment', schlafen: 'Schlafen gehen in', ps5: 'PS5 (nur Uhr)', bild: 'Bild (Meme, Katze, Gaming)', foto: 'Eigenes Foto', woche: 'Wochenübersicht Mo–Fr (Sonntagabend)', rahmen: 'Bilderrahmen', countdown: 'Countdown', uebersicht: 'Übersicht (alle Module)' };
function fuelleModiListen(){
  const opt = (id, m) => `<option value="${id}">${esc(m.name)}</option>`;
  $('#mModus').innerHTML = Object.entries(modiEntwurf).map(([id, m]) => opt(id, m)).join(''); $('#mModus').value = modiAktuell;
  const vorher = $('#eProfil').value;
  $('#eProfil').innerHTML = `<option value="">Automatisch (Kalender)</option>` + Object.entries(modiEntwurf).map(([id, m]) => opt(id, m)).join('');
  $('#eProfil').value = vorher && modiEntwurf[vorher] ? vorher : '';
  if ($('#eProfil').value !== vorher) $('#eProfil').dispatchEvent(new Event('change'));   // gelöschter Modus: zurück auf Automatisch
  ladeModus(modiAktuell);
}
function ladeModus(id){
  modiAktuell = id; const m = modiEntwurf[id];
  $('#mSeiten').innerHTML = CONFIG.karussell.seiten.map(s => `<div class="p-zeile"><span>${esc(SEITEN_NAMEN[s] || s)}${CONFIG.inhalte[s] && CONFIG.inhalte[s].abends ? ' <i class="k-dim">· abends</i>' : ''}</span>`
    + `<input type="checkbox" data-seite="${s}" aria-label="${esc(SEITEN_NAMEN[s] || s)}" ${m.seiten.includes(s) ? 'checked' : ''}></div>`).join('');
  $('#mDatum').checked = m.datum !== false; $('#mHeute').checked = !!m.termineHeute; $('#mAufstehen').checked = !!m.aufstehenNur;
  $('#mLoeschen').style.display = m.eigen ? '' : 'none'; $('#mReset').style.display = m.eigen ? 'none' : '';
  $('#mInfo').textContent = `Befehl für diesen Modus: …/amoleddash/#b=${id}`;
}
function speichereModus(){
  const m = modiEntwurf[modiAktuell]; if (!m) return;
  m.seiten = [...document.querySelectorAll('#mSeiten input:checked')].map(c => c.dataset.seite);
  m.datum = $('#mDatum').checked; m.termineHeute = $('#mHeute').checked; m.aufstehenNur = $('#mAufstehen').checked;
}
$('#mModus').addEventListener('change', e => { speichereModus(); ladeModus(e.target.value); });
$('#mNeu').addEventListener('click', () => {
  const name = $('#mName').value.trim(); if (!name) { $('#mName').focus(); return; }
  speichereModus();
  const reserviert = ['auto', 'nacht', 'karussell', 'info', 'big', 'uebersicht', 'urlaub', 'urlaub-aus', 'standard', 'morgen', 'weiter', 'zurueck', 'hell', 'kalender', 'zufall', 'zufall-aus'];
  let id = slug(name) || 'modus', n = 2;
  const frei = x => !modiEntwurf[x] && !reserviert.includes(x) && !SEITEN[x];
  const basis = id; while (!frei(id)) id = basis + '-' + n++;
  modiEntwurf[id] = { name, seiten: ['uhr', 'wetter'], datum: true, eigen: true };
  modiAktuell = id; $('#mName').value = ''; fuelleModiListen();
});
$('#mLoeschen').addEventListener('click', () => {
  if (!modiEntwurf[modiAktuell] || !modiEntwurf[modiAktuell].eigen) return;
  delete modiEntwurf[modiAktuell]; modiAktuell = 'standard'; fuelleModiListen();
});
$('#mReset').addEventListener('click', () => {
  const o = CONFIG.profile[modiAktuell]; if (!o) return;
  modiEntwurf[modiAktuell] = JSON.parse(JSON.stringify(o)); ladeModus(modiAktuell);
});
let layoutReset = false;   // „Standard-Layout“ wirkt erst beim Speichern
$('#standardKnopf').addEventListener('click', () => {
  layoutReset = true;
  zeigeModulListe(CONFIG.module.map(m => listeUrlaub ? CONFIG.urlaub.module.includes(m.modul) : m.an));
});

$('#vollbildKnopf').addEventListener('click', () => { vollbild(); $('#panel').classList.remove('offen'); });
$('#version').textContent = 'Version ' + CONFIG.version;

/* ---------- Als App speichern ---------- */
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#000"/><circle cx="256" cy="256" r="150" fill="none" stroke="#f0b46a" stroke-width="22"/><path d="M256 160v100l64 40" fill="none" stroke="#e9e4da" stroke-width="22" stroke-linecap="round"/></svg>`;
const ICON_URL = 'data:image/svg+xml,' + encodeURIComponent(ICON_SVG);
(function manifest(){
  const basis = location.href.split('#')[0];
  const m = { name: 'AmoledDash', short_name: 'AmoledDash', start_url: basis, scope: basis.replace(/[^/]*$/, ''),
    display: 'fullscreen', orientation: 'landscape', background_color: '#000000', theme_color: '#000000',
    icons: [{ src: ICON_URL, sizes: 'any', type: 'image/svg+xml', purpose: 'any' }] };
  const l = document.createElement('link'); l.rel = 'manifest';
  l.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify(m));
  document.head.appendChild(l);
  const a = document.createElement('link'); a.rel = 'apple-touch-icon'; a.href = ICON_URL; document.head.appendChild(a);
  const f = document.createElement('link'); f.rel = 'icon'; f.href = ICON_URL; document.head.appendChild(f);
})();
let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
$('#installKnopf').addEventListener('click', async () => {
  const h = $('#installHinweis');
  if (installPrompt) { installPrompt.prompt(); await installPrompt.userChoice.catch(() => {}); installPrompt = null; return; }
  h.style.display = 'block';
  h.innerHTML = location.protocol === 'file:'
    ? 'Als Datei geöffnet: Installation geht nur über https oder localhost. Alternativ Browser-Menü → <b>Zum Startbildschirm hinzufügen</b>.'
    : 'Samsung Internet / Chrome: Menü (☰ bzw. ⋮) → <b>Seite hinzufügen zu → Startbildschirm</b> bzw. <b>Zum Startbildschirm hinzufügen</b>. Am PC: Symbol „App installieren“ in der Adressleiste.';
});
