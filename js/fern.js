'use strict';
/* =====================================================================
   Fernbedienung, Seite der Anzeige: Kopplung per QR-Code (Zahnrad), Befehle annehmen, Stand zurückmelden.
   Ohne Kopplung und ohne Strom (abwesend) gibt es keine Verbindung.
   ===================================================================== */
const FERN = { kanal: null, key: null, startet: false, qrBis: 0, zuletzt: 0 };
const fernLink = () => new URL('f.html', location.href.split(/[?#]/)[0]).href + '#k=' + EINST.fern.key;
/* läuft jede Sekunde mit zeichneAlles: Verbindung passend zu Kopplung und Strom auf- oder abbauen */
function fernPruefen(){
  const key = EINST.fern && !document.body.classList.contains('abwesend') && funkGeht() ? EINST.fern.key : null;
  if (FERN.kanal && FERN.key !== key) { FERN.kanal.zu(); FERN.kanal = null; }
  if (key && !FERN.kanal && !FERN.startet) {
    FERN.startet = true;
    funkKanal(key, 'anzeige', fernEmpfang).then(k => { FERN.kanal = k; FERN.key = key; }).catch(e => console.error('Fernbedienung', e)).finally(() => { FERN.startet = false; });
  }
  if ($('#panel').classList.contains('offen')) zeichneFern();
}
/* Nur Befehle wie von Alexa (befehl), nie Einstellungen oder Code. „?“ fragt nur den Stand ab. */
function fernEmpfang(o, frisch){
  let ok = true, text = '';
  if (!frisch) { ok = false; text = 'Datum und Uhrzeit der beiden Geräte weichen ab'; }
  else if (typeof o.b !== 'string' || !/^[a-z0-9:?-]{1,48}$/.test(o.b)) return;
  else {
    FERN.zuletzt = Date.now();
    if (o.b !== '?') { try { befehl(o.b); ok = !!(EINST.letzterBefehl && EINST.letzterBefehl.ok); text = ok ? EINST.letzterBefehl.ergebnis || '' : 'Unbekannter Befehl'; } catch(e) { console.error(e); ok = false; text = 'Befehl fehlgeschlagen'; } }
  }
  if (FERN.kanal) FERN.kanal.sende({ zu: o.n, ok, text, stand: fernStand() });
}
function fernStand(){
  const id = aktiverModusId(), alle = modiAlle();
  return { modus: id, name: (alle[id] || {}).name || '', hand: !!EINST.hand, ansicht: modus(), nacht: document.body.classList.contains('nacht'), fest: EINST.fest || null, zufall: !!EINST.zufall,
    fully: !!(window.fully && fully.setScreenBrightness), v: eigeneVersion,
    modi: Object.entries(alle).map(([i, m]) => [i, m.name]),
    seiten: Object.keys(SEITEN).filter(s => s !== 'uebersicht' && !alle[s]).map(s => [s, (SEITEN_NAMEN[s] || s).replace(/ \(.*/, '')]) };
}
/* ---------- Zahnrad ---------- */
function zeichneFern(){
  const an = !!EINST.fern, qr = an && Date.now() < FERN.qrBis;
  const stand = !funkGeht() ? 'Geht nur über die https-Adresse dieser Seite.' : !an ? 'Noch kein Handy gekoppelt.'
    : (FERN.kanal && FERN.kanal.bereit() ? '✓ Bereit' : 'Verbindung wird aufgebaut …') + (FERN.zuletzt ? ' · zuletzt benutzt um ' + hm(new Date(FERN.zuletzt)) : '');
  if ($('#fernStand').textContent !== stand) $('#fernStand').textContent = stand;
  $('#fernKoppeln').textContent = qr ? 'QR-Code ausblenden' : an ? 'QR-Code zeigen' : 'Handy koppeln';
  $('#fernKoppeln').disabled = !funkGeht(); $('#fernLoeschen').hidden = !an; $('#fernQr').hidden = !qr;
  let svg = ''; if (qr) { try { svg = qrSvg(fernLink()); } catch(e) { console.error('QR', e); } }
  setzeHtml($('#fernBild'), qr ? svg || 'QR-Code wird geladen …' : '');
}
$('#fernKoppeln').addEventListener('click', () => {
  if (!EINST.fern) { EINST.fern = { key: funkZufall(32) }; schreibEinst(EINST); }
  FERN.qrBis = Date.now() < FERN.qrBis ? 0 : Date.now() + 5 * 60000;           // nicht dauerhaft offen zeigen
  fernPruefen(); if (FERN.qrBis) $('#fernQr').scrollIntoView({ block: 'center' });
});
$('#fernLink').addEventListener('click', async () => toast(await kopiere(fernLink()) ? '✓ Link kopiert' : 'Kopieren nicht möglich'));
$('#fernLoeschen').addEventListener('click', () => {
  if (!confirm('Kopplung löschen? Alle gekoppelten Handys verlieren den Zugriff.')) return;
  EINST.fern = null; FERN.qrBis = 0; FERN.zuletzt = 0; schreibEinst(EINST); fernPruefen();
});
$('#schliessen').addEventListener('click', () => { FERN.qrBis = 0; });
$('#speichern').addEventListener('click', () => { FERN.qrBis = 0; });
