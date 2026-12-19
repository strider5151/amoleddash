/**
 * AmoledDash – Kalender-Brücke (Google Apps Script)
 * v0.2.0 · 2026-12-04 (gemeinsamer Modus für alle Geräte)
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
 * Bilderrahmen aus Google Drive (optional): EINST.FOTO_ORDNER = ID des Ordners (Teil der Ordner-Adresse nach /folders/),
 * Ordner mit „Jeder mit dem Link“ (Betrachter) freigeben, dann `test` ausführen (Drive-Berechtigung erlauben) und neu bereitstellen.
 * Nach Code-Änderungen: „Bereitstellungen verwalten“ → Bearbeiten → Version „Neu“.
 *
 * Gemeinsamer Modus: Ein Gerät, das per Befehl oder Zahnrad den Modus wechselt, schickt
 * ?hand=<JSON> mit. Der Stand liegt in den Script-Eigenschaften und wird bei jedem
 * Abruf als „hand“ mitgeliefert, so schalten alle Geräte mit.
 */

const EINST = {
  TOKEN: 'BITTE-AENDERN',
  KALENDER: ['primary', 'DEINE-KALENDER-ID@group.calendar.google.com'],  // 'primary' = Hauptkalender, dazu Kalender-IDs („Arbeit“)
  STUNDEN: 40,                    // wie weit voraus (Termine)
  URLAUB_TAGE: 400,               // wie weit voraus für den Urlaubs-Countdown
  URLAUB_WORT: 'Urlaub',          // ganztägige Termine mit diesem Wort zählen als Urlaub
  FOTO_ORDNER: '',                // Google-Drive-Ordner-ID für den Bilderrahmen (leer = aus). Ordner: „Jeder mit dem Link“ → Betrachter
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
  const p = (e && e.parameter) || {};
  if ((p.token || '') !== EINST.TOKEN) return json_({ fehler: 'Token falsch' });
  if (p.hand) return json_(setzeHand_(p.hand));
  const cache = CacheService.getScriptCache();
  let s = cache.get('daten');
  if (!s) { s = JSON.stringify(sammle_()); cache.put('daten', s, EINST.CACHE_MIN * 60); }
  const d = JSON.parse(s);
  d.hand = leseHand_();                         // nie aus dem Zwischenspeicher: immer der aktuelle Modus
  return json_(d);
}

/* Gemeinsamer Modus: { hand: {id, key, seit, weiter} | null, t: Zeitpunkt der Änderung } */
function leseHand_() {
  const v = PropertiesService.getScriptProperties().getProperty('hand');
  try { return v ? JSON.parse(v) : null; } catch (err) { return null; }
}
function setzeHand_(roh) {
  let neu;
  try { neu = JSON.parse(roh); } catch (err) { return { fehler: 'hand ungültig' }; }
  if (!neu || typeof neu.t !== 'number') return { fehler: 'hand ungültig' };
  const h = neu.hand && typeof neu.hand.id === 'string' ? {
    id: String(neu.hand.id).slice(0, 40),
    key: typeof neu.hand.key === 'string' ? neu.hand.key.slice(0, 120) : null,
    seit: typeof neu.hand.seit === 'number' ? neu.hand.seit : neu.t,
    weiter: !!neu.hand.weiter,
  } : null;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const alt = leseHand_();
    if (!alt || neu.t > alt.t) PropertiesService.getScriptProperties().setProperty('hand', JSON.stringify({ hand: h, t: neu.t }));
    return { ok: true, hand: leseHand_() };
  } finally { lock.releaseLock(); }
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
  // Urlaube weit voraus (nur ganztägig, mit dem Wort im Titel) für den Countdown
  const urlaube = [], spaeter = new Date(jetzt.getTime() + EINST.URLAUB_TAGE * 864e5), wort = new RegExp('\\b' + EINST.URLAUB_WORT + '\\b', 'i');
  EINST.KALENDER.forEach(function (id) {
    const cal = id === 'primary' ? CalendarApp.getDefaultCalendar() : CalendarApp.getCalendarById(id);
    if (!cal) return;
    cal.getEvents(jetzt, spaeter, { search: EINST.URLAUB_WORT }).forEach(function (ev) {
      if (ev.isAllDayEvent() && wort.test(ev.getTitle())) urlaube.push({ titel: ev.getTitle(), start: ev.getStartTime().toISOString(), ende: ev.getEndTime().toISOString() });
    });
  });
  urlaube.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  return { erzeugt: jetzt.toISOString(), termine: termine, urlaube: urlaube, fahrt: EINST.FAHRT, fotos: fotos_(), woche: woche_() };
}

/** Alle Termine der nächsten 8 Tage (für die Wochenübersicht am Sonntagabend) */
function woche_() {
  const jetzt = new Date(), bis = new Date(jetzt.getTime() + 8 * 864e5), out = [];
  EINST.KALENDER.forEach(function (id) {
    const cal = id === 'primary' ? CalendarApp.getDefaultCalendar() : CalendarApp.getCalendarById(id);
    if (!cal) return;
    cal.getEvents(jetzt, bis).forEach(function (ev) {
      out.push({ titel: ev.getTitle(), start: ev.getStartTime().toISOString(), ende: ev.getEndTime().toISOString(), ganztag: ev.isAllDayEvent() });
    });
  });
  out.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  return out;
}

/** Bilder (nur Datei-IDs) aus genau einem Drive-Ordner, höchstens 300 */
function fotos_() {
  const out = [];
  if (!EINST.FOTO_ORDNER) return out;
  try {
    const it = DriveApp.getFolderById(EINST.FOTO_ORDNER).getFiles();
    while (it.hasNext() && out.length < 300) {
      const f = it.next();
      if (String(f.getMimeType()).indexOf('image/') === 0) out.push({ id: f.getId() });
    }
  } catch (err) { /* Ordner nicht lesbar */ }
  return out;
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
