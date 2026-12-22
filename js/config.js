'use strict';
/* =====================================================================
   CONFIG – alles, was du selbst anpassen willst
   ===================================================================== */
const CONFIG = {
  version: '0.47.0 · 22.12.2026',
  // Letzte Änderungen für den Entwickler-Modus (Zahnrad ganz oben). Neueste zuerst, die letzten 3 werden gezeigt.
  // sim = Vorschau, die nur lokal und zeitlich begrenzt gilt (modus, fenster = Losfahr-Zeitfenster, woche = Sonntagabend, fehler, seite)
  aenderungen: [
    { v: '0.47.0', titel: 'Woche: mehrtägiger Urlaub', text: 'Urlaub steht jetzt an jedem Tag, nicht nur am ersten', sim: { modus: 'arbeit', woche: true, seite: 'woche' } },
    { v: '0.46.0', titel: 'Übersicht: Uhr und Wetter größer', text: 'Ohne Module unten füllen Wetter und Uhr die Breite', sim: { modus: 'urlaub', seite: 'uebersicht' } },
    { v: '0.45.0', titel: 'Losfahren-Overlay unten rechts', text: 'Zwei Zeilen; entfällt, wo Losfahren schon zu sehen ist', sim: { modus: 'arbeit', fenster: true, seite: 'uhr' } },
  ],
  ort: { name: 'Berlin', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin' },   // nur Platzhalter; echter Standort im Zahnrad oder per Link #ort=Name,Breite,Länge

  // Google-Kalender über dein Apps Script (siehe apps-script.gs).
  // Kann auch im Zahnrad-Menü eingetragen werden (wird dann im Browser gespeichert).
  // Die Adresse darf öffentlich sein, ohne Token liefert sie nichts. Den Token NIE hier eintragen!
  kalender: { url: 'https://script.google.com/macros/s/AKfycbythDaAv2h36lXUe3nmRWogLnoJcw-bUBPCnSAcVwVcgpSumLLkLUVNfOAGxy4AGkaH/exec',
              token: '', aktualisierenMin: 5 },

  // Module wie beim MagicMirror. Das ist das Standard-Layout; im Zahnrad-Menü lässt sich
  // jedes Modul ein-/ausschalten und im Editor verschieben (wird auf dem Gerät gespeichert).
  // pos: o|m|u (oben, Mitte, unten) + l|m|r (links, Mitte, rechts)  ·  nacht: bleibt nachts sichtbar
  module: [
    { modul: 'uhr',     name: 'Uhrzeit & Datum', an: true,  pos: 'or', nacht: true,  optionen: { sekunden: false } },
    { modul: 'akku',    name: 'Akku immer zeigen', an: false, pos: 'ol', nacht: false, autoUnter: 30, optionen: { warnUnter: 15 } },   // unter 30 erscheint er von selbst
    { modul: 'wetter',  name: 'Wetter',          an: true,  pos: 'ol', nacht: false, optionen: { stunden: 4, schritt: 2, frostUnter: 5, goldenHourMin: 60 } },
    { modul: 'termine', name: 'Termine',         an: true,  pos: 'ur', nacht: false, optionen: { anzahl: 3, ganztaegig: false, ausblenden: [] } },
    { modul: 'abfahrt', name: 'Losfahren / Aufstehen', an: true, pos: 'ul', nacht: false, optionen: {
        vorlaufStunden: 14, pufferMin: 10, titel: ['Zur Arbeit fahren'],
        routine: ['Morgen Routine'], arbeit: ['Arbeit'],   // Kalender-Titel
        aufstehenAb: '19:00',                              // ab dann „Aufstehen in …“
        // Späteste Abfahrt = Arbeitsbeginn − Puffer − (Fahrzeit mit Verkehr + Fußweg), Summe auf Vielfache von rundenMin aufgerundet
        spaetest: { an: true, fussMin: 10, pufferMin: 5, rundenMin: 15 } } },
    { modul: 'fahrzeit', name: 'Fahrzeit mit Stau', an: true, pos: 'ul', nacht: false, optionen: { stauAbMin: 5, dichtAbMin: 15 } },
  ],

  // Anzeige: 'auto' | 'nacht' | 'karussell' | 'info' (Übersicht) – gilt, bis am Schalter etwas anderes gewählt wird
  standardModus: 'karussell',
  karussell: { sekunden: 13, wahl: [5, 8, 10, 13, 15, 20, 30, 60], autoTag: 'karussell',
    seiten: ['uhr', 'wetter', 'termine', 'abfahrt', 'fahrzeit', 'zitat', 'dank', 'positiv', 'kompliment', 'motivation', 'schlafen', 'woche', 'ps5', 'rahmen', 'countdown', 'foto', 'bild', 'uebersicht'],   // Foto, Bild und Übersicht bleiben immer die letzte Seite
    termine: 4, stunden: 3 },
  // Zusätzliche Karussell-Seiten (im Zahnrad abwählbar). abends = nur im Abendfenster.
  inhalte: {
    zitat:      { name: 'Zitat des Tages (mit QR-Code)', an: true },
    motivation: { name: 'Motivation', an: true },
    dank:       { name: 'Wofür bin ich heute dankbar?', an: true, abends: true },
    positiv:    { name: 'Was war heute positiv?', an: true, abends: true },
    kompliment: { name: 'Kompliment', an: true, abends: true },
    schlafen:   { name: 'Schlafen gehen in', an: true, abends: true },
    ps5:        { name: 'PS5 (Uhr + Schlafen gehen)', an: true },
    bild:       { name: 'Bild (Meme, Katze, Gaming)', an: true },
    foto:       { name: 'Eigenes Foto', an: true },
    woche:      { name: 'Wochenübersicht Mo–Fr (Sonntagabend)', an: true },
    rahmen:     { name: 'Bilderrahmen', an: true },
    countdown:  { name: 'Countdown', an: true },
    uebersicht: { name: 'Übersicht', an: true },
  },
  abend: { von: '20:00', bis: '02:00' },
  // Schlafen gehen = Beginn „Morgen Routine“ − Schlafdauer; ab da „Jetzt“ für die Fensterdauer
  schlafen: { stunden: 7.5, fensterMin: 60 },
  // Modi: Auswahl der Karussell-Seiten (im Zahnrad veränderbar, eigene Modi anlegbar). Befehl: #b=<id>
  //  datum: false = Uhr ohne Datum · termineHeute = nur heutige Termine, keine ganztägigen · aufstehenNur = bei „Aufstehen“ kein „Zur Arbeit fahren“
  profile: {
    standard: { name: 'Standard', seiten: ['uhr', 'wetter', 'termine', 'abfahrt', 'fahrzeit', 'zitat', 'motivation', 'dank', 'positiv', 'kompliment', 'schlafen', 'countdown', 'foto', 'bild', 'uebersicht'] },
    arbeit:   { name: 'Arbeit',   seiten: ['uhr', 'wetter', 'termine', 'abfahrt', 'fahrzeit', 'zitat', 'schlafen', 'woche', 'countdown', 'foto', 'bild', 'uebersicht'] },
    rahmen:   { name: 'Bilderrahmen', seiten: ['rahmen'] },   // Vollbild-Bilder im Wechsel; nachts gilt der normale Nachtmodus (nur Uhr)
    ps5:      { name: 'PS5',      seiten: ['ps5'], keineNacht: true },   // statisch: große Uhr + Schlafen gehen in, kein Karussell, kein Nachtmodus
    eigen:    { name: 'Eigen',    seiten: ['uhr', 'wetter', 'zitat'] },
    urlaub:   { name: 'Urlaub',   seiten: ['uhr', 'wetter', 'termine', 'abfahrt', 'zitat', 'motivation', 'dank', 'positiv', 'kompliment', 'countdown', 'foto', 'bild', 'uebersicht'],
                datum: false, termineHeute: true, aufstehenNur: true },
  },
  // QR-Code beim Zitat: führt auf t.html (gleiches Repo), dort Kopieren / Teilen
  teilen: { qr: true, url: 'https://strider5151.github.io/amoleddash/t.html',
            qrBibliothek: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js' },

  // Urlaubs-Schalter im Zahnrad: diese Module sind dann an, alle anderen erst nach Antippen
  // Er schaltet sich auch selbst, solange ein ganztägiger Kalendertermin mit diesem Wort läuft.
  urlaub: { module: ['uhr', 'wetter'], kalenderWort: 'Urlaub' },

  // Schnee: nur in diesen Monaten (12 = Dezember, 1 = Januar, 2 = Februar), im Zahnrad abschaltbar
  schnee: { monate: [12, 1, 2] },

  // OLED-Schutz
  pixelShift: { an: true, sekunden: 90, maxPx: 4, nachtMaxPx: 10 },   // nachts mehr, weil die große Uhr lange steht
  nacht: {
    von: '22:30',
    endeBeiTermin: ['Morgen Routine'],   // Nacht endet, wenn dieser Termin beginnt
    bis: '06:15',              // Ersatz, wenn es am Morgen keinen solchen Termin gibt
    helligkeit: 0.45,          // 1 = normal, 0.3 = sehr dunkel (schwarzes Overlay)
    abfahrtWeckt: 60,          // ohne Routine-Termin: so viele Minuten vor einer Abfahrt endet die Nacht
  },
  wetterAktualisierenMin: 15,
  fahrtAktualisierenMin: 5,     // TomTom-Abfrage (nur wenn das Modul an ist)
  updatePruefenMin: 10,        // sucht online nach einer neuen Version und lädt sie selbst

  // Automatik: Ladekabel ab (Strom zu Hause aus) = du bist weg
  strom: {
    an: true,
    schwarzNachMin: 2,         // so lange nach Stromverlust bis zum Abschalten
    spickenSek: 30,            // Antippen zeigt das Dashboard kurz wieder an
    bildschirmAus: true,       // in Fully Kiosk (JavaScript-Schnittstelle an): Display wirklich aus
  },
};
