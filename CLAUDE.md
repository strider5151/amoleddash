# AmoledDash

Dashboard für ein altes Android-Handy mit AMOLED-Display (Fully Kiosk), Prinzip MagicMirror. Läuft ohne PC. Vanilla JS, kein Build.
Live: https://strider5151.github.io/amoleddash/ · Repo **öffentlich** (GitHub Pages).

## Regeln
- **Nie Persönliches oder Geheimnisse eintragen** (Token, API-Schlüssel, Passwörter, E-Mail, Adressen, Namen, Kalender-IDs). Sie liegen nur auf dem Handy (Zahnrad) bzw. im Apps Script; im Code höchstens Platzhalter. Nur lokal am PC: `apps-script-mit-token.gs`, `NOTIZEN-PRIVAT.md`.
- **Jede Änderung:** `tools/version.sh x.y.z TT.MM.JJJJ`; bei sichtbaren Änderungen Eintrag (v, titel, text, sim) vorne in `CONFIG.aenderungen`, dort nur die letzten 3 behalten. Vor dem Commit `node tools/pruefen.js` und `NODE_PATH=$(npm root -g) node tools/ansichten.js` (Rückfall-Tests ohne Netz, Bilder in `bilder/`). Beides läuft auch als GitHub Action. Behobene Fehler dort als Test ergänzen.
- **Veröffentlichen = nach `main`** (ca. 1 min später live, Gerät lädt spätestens nach 10 min). Ist direktes Pushen nicht erlaubt: ohne Rückfrage PR anlegen und selbst mergen (`gh api -X PUT repos/strider5151/amoleddash/pulls/<n>/merge`).
- Anzeige wird aus ca. 2 m gelesen: **Größe und Lesbarkeit vor Informationsdichte**. OLED: schwarz, Pixel-Shift. Nur Querformat.
- Jede Funktion soll im Zahnrad einstellbar sein.
- **Token sparen:** nur die passende Datei aus der Tabelle öffnen, darin per Suche springen. Diese Datei kurz halten (Stand, keine Chronik).

## Dateien
Alle `js/`-Dateien teilen sich einen globalen Raum; Reihenfolge der Einbindung in `index.html` ist wichtig (`config` zuerst, `start` zuletzt). Neue Datei dort eintragen.

| Datei | Inhalt |
|---|---|
| `index.html` / `style.css` | Gerüst + Zahnrad-HTML / Aussehen |
| `js/config.js` | `CONFIG`: Module, Karussell, Modi (`profile`), Nacht, Strom, `aenderungen` |
| `js/einstellungen.js` | `EINST` (localStorage `opd.einst.v1`, geht vor `CONFIG`), Migration, Einrichtungs-Link, Urlaub/Events, Hilfen (`$`, `esc`, `hm`, `setzeHtml`, `holeJson`) |
| `js/icons.js` | Wetter-Icons, Mond |
| `js/daten.js` | `DATEN`; Entwickler-Modus/Demo (`devSim`, `devDaten`), Fehler (`meldeFehler`, `fehlerInfo`), `holeWetter`, `holeTermine`, `teileHand`, `tagesPlan`, `fahrtZeitfenster`, `holeFahrt` |
| `js/module.js` | Übersicht: `MODULE`, `zeichneAlles` (Takt 1 s), `zeichneBand` + `losfahrStreifen` (Overlays unten), `passeGross`, `passeUhr` |
| `js/modi.js` | Welcher Modus gilt (`kalenderLage`, `setzeHand`, `aktiverModusId`), `abfahrtInfo`/`fahrenZeit`, `wochenTage`, `schlafInfo` |
| `js/bilder.js` | Internet-Bilder `BILD`, eigene Fotos `FOTO` (IndexedDB), Drive, Bilderrahmen |
| `js/seiten.js` | `SEITEN`: Inhalt jeder Karussell-Seite, `desTages`, QR-Code |
| `js/karussell.js` | Reihenfolge, Blättern, `zeichneKarussell`, `passeSeite` (größte passende Schrift) |
| `js/befehle.js` | `befehl` (`?b=`/`#b=`), Modus-Link, Tippen/Wischen |
| `js/funk.js` | Verschlüsselter Kanal (MQTT über WebSocket, `FUNK_SERVER`), von Anzeige und `f.html` genutzt |
| `js/fern.js` · `f.html` | Fernbedienung: Kopplung/QR im Zahnrad, Befehle annehmen · Seite fürs Haupthandy (+ `fern.webmanifest`, `fern-icon.png`) |
| `js/schnee.js` · `js/geraet.js` | Schnee · Strom/Abwesenheit, Pixel-Shift, Nacht, Sicherung, `pruefeUpdate` |
| `js/zahnrad.js` · `js/editor.js` | Einstellungen (`oeffnePanel` füllt, `uebernehmen` speichert) · Drag & Drop |
| `js/texte.js` · `js/start.js` | Zitate & Texte (nur mit sicherer Zuordnung) · Start und Intervalle |
| `sw.js` · `t.html` | Offline-Kopie (Netz zuerst) · Teilen-Seite für Zitate |
| `apps-script.gs` | Vorlage der Google-Brücke; danach im echten Script: Bereitstellungen verwalten → Bearbeiten → Version „Neu“ |

## Verhalten, das man kennen muss
- **Modus:** Kalender bestimmt (ganztägig „Urlaub“ / „Modus <Name>“ / Tag mit „Arbeit“ / Standard). Handwahl (Befehl, Zahnrad) gilt, bis umgeschaltet wird, und wird über das Apps Script mit allen Geräten geteilt; nur „Urlaub aus“ endet mit dem Wechsel der Kalenderlage. Entwickler-Modus darf nichts davon ändern.
- **Befehle** kommen über Sprachassistent → MacroDroid → Fully; **unverschlüsselte `?b=`-Adresse**, Präfix `dash-`. Karussell-Position übersteht das Neuladen (`merkePos`).
- **Neue Karussell-Seite:** `SEITEN`, `CONFIG.karussell.seiten`, `CONFIG.inhalte`, `profile`, `SEITEN_NAMEN` und die ID in der Migration `EINST.seitenMig`. Reihenfolge am Ende immer foto, bild, uebersicht. Feste Breiten vermeiden (blockieren `passeSeite`), `min-width` nutzen.
- **Losfahren** = Arbeitsbeginn − Puffer − aufgerundet(Fahrzeit + Fußweg); ohne Fahrzeit gilt „Zur Arbeit fahren“. Overlay nur im Modus Arbeit im Fahrtfenster, nicht nachts und nicht, wo Losfahren schon steht.
- **Schlafen gehen** = nächste „Morgen Routine“ − 7,5 h, nicht vor Urlaubstagen. **Nacht** endet mit „Morgen Routine“. `ps5` (`nurUhr`): nur die Uhr, kein Schnee, kein Fehlerbalken, kein Nachtmodus. `woche` nur Sonntagabend im Modus Arbeit.
- **Fernbedienung:** Schlüssel `EINST.fern.key` nur auf den Geräten und im QR-Code (`f.html#k=`); ruft nur `befehl()` auf, nie Einstellungen. Ohne Kopplung oder Strom keine Verbindung. Vermittler sind öffentliche Test-Server ohne Garantie: vor einem Store-Start eigenen nehmen.
- **Fehler** erscheinen nach 3 min als Balken; neue Fehlertexte in `fehlerInfo`.
- **Abwesend** (Ladekabel 2 min ab): schwarz, keine Abrufe, keine Animationen.
- **Standort** nur auf dem Gerät: Zahnrad oder Link `#ort=Name,Breite,Länge`; Kalender: `#kal=<Adresse>&token=<Token>`.
- Gerätespeicher heißt immer `opd.*.v1`; Namen nicht ändern.

## Offen
- Ziel des Nutzers: so einfach, dass es jeder ohne IT-Wissen einrichten kann (kein MacroDroid, keine feste IP, langfristig Play/App Store für alte OLED-Handys; davor vollständiges Code- und Sicherheits-Review). Nächste Ideen: Alexa-Skill über denselben Funkkanal, Einrichtung (Ort, Kalender) vom Haupthandy statt am A52.
- Aus dem Audit (v0.47), vorgemerkt, erst auf Zuruf: 1. Nacht kommt nur bei Schalter „Auto“, nach `dash-uhr` oder `dash-nacht` + `dash-morgen` bleibt es hell · 2. `woche` erscheint sonntags nie, weil da Modus Standard gilt · 3. Losfahren-Overlay überlappt Text (eigener Streifen unten?) · 4. Neuladen ohne Internet leert Wetter/Termine (letzte Daten merken) · 6. „Ruhige Anzeige“ stoppt `animate()` im Karussell nicht · 7. Nebentexte zu klein (14–26 px) · 8. Pixel-Shift zu gering · 9. Zahnrad: kleine Häkchen, fehlende Beschriftungen.
- Handy-Übersicht morgens fürs Haupt-Handy (`?b=handy`, geplant). Später optional Home Assistant.
