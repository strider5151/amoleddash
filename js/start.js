'use strict';
/* =====================================================================
   Start
   ===================================================================== */
baueLayout();
zeigeModus();
ladePos();
zeichneAlles();
holeWetter();
holeBilder();
holeTermine();
holeFahrt();
setInterval(zeichneAlles, 1000);
setInterval(holeFahrt, CONFIG.fahrtAktualisierenMin * 60000);
setInterval(holeWetter, CONFIG.wetterAktualisierenMin * 60000);
setInterval(holeTermine, CONFIG.kalender.aktualisierenMin * 60000);
setInterval(holeBilder, 30 * 60000);      // lädt nur, wenn der Tagesvorrat abgelaufen ist oder fehlt
setInterval(pixelShift, CONFIG.pixelShift.sekunden * 1000);
setInterval(pruefeUpdate, CONFIG.updatePruefenMin * 60000);
setTimeout(pruefeUpdate, 15000);
pixelShift();
wachHalten();
stromStart();
modusEinrichten();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});   // Offline: zuletzt geladene Version
hashBefehl();                // zuletzt: ein fehlerhafter Befehl kann den Start nicht mehr abbrechen
