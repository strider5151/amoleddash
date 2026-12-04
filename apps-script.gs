/**
 * AmoledDash – Kalender-Brücke (Google Apps Script)
 * v0.1.0 · 2026-11-30
 *
 * Liefert die nächsten Termine aus deinem Google Kalender als JSON und
 * berechnet für Termine mit Ort die Fahrzeit (Google Maps, ohne API-Key).
 * Läuft komplett bei Google – kein PC und kein Home Assistant nötig.
 *
 * EINRICHTUNG (einmalig, ca. 5 Minuten)
 *  1. https://script.google.com → „Neues Projekt“ → diesen Code einfügen.
 *  2. Unten bei EINST den TOKEN auf ein eigenes, langes Zufallswort ändern.
 *  3. Oben „Ausführen“ mit Funktion `test` → Berechtigungen erlauben (Kalender, Maps).
 *  4. „Bereitstellen“ → „Neue Bereitstellung“ → Typ „Web-App“
 *       Ausführen als: Ich · Zugriff: Jeder
 *  5. Die Adresse (…/exec) und den Token im Dashboard unter Zahnrad → Google Kalender eintragen.
 *
 * Hinweis: „Zugriff: Jeder“ heißt, wer Adresse UND Token kennt, kann deine
 * Termine der nächsten Stunden lesen. Token also nicht weitergeben.
 * Nach Code-Änderungen: „Bereitstellungen verwalten“ → Bearbeiten → Version „Neu“.
 */

const EINST = {
  TOKEN: 'BITTE-AENDERN',
  KALENDER: ['primary', 'DEINE-KALENDER-ID@group.calendar.google.com'],  // 'primary' = Hauptkalender, dazu Kalender-IDs („Arbeit“)
  STUNDEN: 40,                    // wie weit voraus
  HEIM: 'Musterstadt, Deutschland', // Startadresse für die Fahrzeit
  CACHE_MIN: 4,
  // Fahrzeit-Modul im Dashboard (TomTom). Wird nur zusammen mit dem richtigen Token ausgeliefert.
  FAHRT: {
    key: '',     // API-Key von developer.tomtom.com
    start: '',   // Adresse oder "Breite,Länge"
    ziel: '',
  },
};

function doGet(e) {
  if (((e && e.parameter && e.parameter.token) || '') !== EINST.TOKEN) return json_({ fehler: 'Token falsch' });
  const cache = CacheService.getScriptCache();
  const c = cache.get('daten');
  if (c) return text_(c);
  const s = JSON.stringify(sammle_());
  cache.put('daten', s, EINST.CACHE_MIN * 60);
  return text_(s);
}

function sammle_() {
  const jetzt = new Date(), bis = new Date(jetzt.getTime() + EINST.STUNDEN * 3600e3);
  const termine = [];
  EINST.KALENDER.forEach(function (id) {
    const cal = id === 'primary' ? CalendarApp.getDefaultCalendar() : CalendarApp.getCalendarById(id);
    if (!cal) return;
    cal.getEvents(jetzt, bis).forEach(function (ev) {
      const t = {
        titel: ev.getTitle(),
        start: ev.getStartTime().toISOString(),
        ende: ev.getEndTime().toISOString(),
        ganztag: ev.isAllDayEvent(),
        ort: ev.getLocation() || '',
      };
      if (t.ort && !t.ganztag) t.fahrtMin = fahrzeit_(t.ort, ev.getStartTime());
      termine.push(t);
    });
  });
  termine.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  return { erzeugt: jetzt.toISOString(), termine: termine, fahrt: EINST.FAHRT };
}

/** Fahrzeit in Minuten (Auto), 30 Min zwischengespeichert. */
function fahrzeit_(ort, start) {
  const cache = CacheService.getScriptCache();
  const key = 'f:' + Utilities.base64Encode(ort).slice(0, 200);
  const c = cache.get(key);
  if (c) return Number(c) || null;
  try {
    const df = Maps.newDirectionFinder().setOrigin(EINST.HEIM).setDestination(ort)
      .setMode(Maps.DirectionFinder.Mode.DRIVING);
    // Für Verkehrslage: Abfahrt grob eine Stunde vor Termin, nie in der Vergangenheit
    const abfahrt = new Date(Math.max(Date.now() + 60000, start.getTime() - 3600e3));
    df.setDepart(abfahrt);
    const r = df.getDirections();
    const leg = r.routes && r.routes[0] && r.routes[0].legs[0];
    if (!leg) { cache.put(key, '0', 1800); return null; }
    const sek = (leg.duration_in_traffic || leg.duration).value;
    const min = Math.round(sek / 60);
    cache.put(key, String(min), 1800);
    return min;
  } catch (err) {
    return null;
  }
}

function json_(o) { return text_(JSON.stringify(o)); }
function text_(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON); }

/** Zum Testen im Editor: zeigt die Daten im Protokoll. */
function test() { Logger.log(JSON.stringify(sammle_(), null, 2)); }
