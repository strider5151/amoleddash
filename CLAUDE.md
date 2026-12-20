# AmoledDash

Dashboard für ein altes Android-Handy mit AMOLED-Display (Fully Kiosk), Prinzip MagicMirror. Läuft ohne PC.
Live: https://strider5151.github.io/amoleddash/ · Repo **öffentlich** (GitHub Pages) → siehe „Regeln“.

## Regeln
- **Öffentliches Repo: nie Persönliches oder Geheimnisse eintragen** (Token, API-Schlüssel, Passwörter, E-Mail, Adressen, Namen, Kalender-IDs). Geheimnisse liegen nur auf dem Handy (Zahnrad) bzw. im Apps Script; im Code höchstens Platzhalter.
- Lokal (nicht im Repo, nur am PC): `apps-script-mit-token.gs` (echte Werte), `NOTIZEN-PRIVAT.md` (vollständige alte Projektnotizen mit Hintergründen).
- **Bei jeder Änderung Version hochzählen mit `tools/version.sh x.y.z TT.MM.JJJJ`** (setzt `CONFIG.version` in `app.js` und die `?v=`/`app-version` in `index.html`). Vor dem Commit `node tools/pruefen.js` (Syntax, Versionen gleich, Eintrag in `CONFIG.aenderungen`, keine Geheimnisse); dasselbe plus Playwright-Screenshots (`tools/ansichten.js`) läuft als GitHub Action. Die Seite prüft alle 10 min `app-version` in `index.html` und lädt nur bei Abweichung neu.
- **Veröffentlichen = committen und pushen** (Branch `main`). GitHub Pages ist ca. 1 min später live, Fully lädt spätestens 10 min danach.
- **Vollautomatisch:** Ist direktes Pushen auf `main` nicht erlaubt (Cloud-Sitzung mit eigenem Branch), nach dem Push ohne Rückfrage PR anlegen und selbst mergen (`gh api -X PUT repos/strider5151/amoleddash/pulls/<n>/merge`). Freigaben dafür: `.claude/settings.json`.
- Anzeige wird aus ca. 2 m gelesen: **Größe und Lesbarkeit vor Informationsdichte**. OLED: schwarzer Hintergrund, Pixel-Shift.
- Diese Datei kurz halten (aktueller Stand, keine Chronik). Chronik = Git-Log.

## Dateien
- `index.html` – nur Gerüst + Zahnrad-HTML. `style.css`, `app.js` (Logik, ca. 2.100 Zeilen, nicht ganz einlesen: per Suche zu den Namen unten springen), `texte.js` (Zitate & Texte, lädt vor `app.js`), `sw.js` (Service Worker: Netz zuerst, offline die letzte Kopie). Alle Namen unten stehen in `app.js`, sofern nicht anders genannt.
- `t.html` – Teilen-Seite für Zitate (Ziel des QR-Codes: Kopieren, Teilen, WhatsApp).
- `apps-script.gs` – Vorlage der Google-Apps-Script-Brücke (Kalender als JSON, Fahrzeit-Daten). Nach Änderungen am echten Script: Bereitstellungen verwalten → Bearbeiten → Version „Neu“.

## Landkarte index.html (Reihenfolge im Script)
- `CONFIG` – Ort, Kalender-Adresse (darf öffentlich sein, ohne Token nutzlos), Module, Karussell, Modi (`profile`), Nacht, Strom, Pixel-Shift.
- `EINST` / `ladeEinst` / `schreibEinst` – Gerätezustand in localStorage (`opd.einst.v1`). Zahnrad-Werte gehen vor `CONFIG`.
- Daten: `holeWetter` (Open-Meteo, ohne Schlüssel), `holeTermine` (Apps Script + Token, sonst `demoTermine`), `holeFahrt` (TomTom, Schlüssel/Start/Ziel kommen vom Apps Script oder Zahnrad), `tagesPlan`, `fahrtZeitfenster`.
- Wetter-Icons: `wetterIcon`, `sonneSvg`, `mondSvg`/`mondphase`, `abendSvg` (goldene Stunde).
- `MODULE` – Übersichts-Ansicht (3×3-Raster, Positionen `o|m|u`+`l|m|r`), `baueLayout`, `platziereModule`, `zeichneAlles`.
- Modi: `modiAlle`, `kalenderLage` (Kalender bestimmt Modus: ganztägig „Urlaub“ / „Modus <Name>“ / Arbeitstag / Standard), `setzeHand` (Handwahl per Befehl/Zahnrad gilt, bis umgeschaltet wird: `auto`/`kalender`/anderer Modus; nur „Urlaub aus“ gilt bis zum nächsten Wechsel der Kalenderlage), `aktiverModusId`. `auto`/`automatisch` = Anzeige Auto und Modus wieder nach Kalender. Eigene Modi per Link: `#modus=<Name>&seiten=uhr,wetter` (`modusEinrichten`).
- `SEITEN` – Karussell-Folien je Seite (`folie(html)` oder `{h, s, qr}`), `baueFolge`, `blaettern`, `zeichneKarussell`, `passeSeite` (größte passende Schrift per Intervallhalbierung, Größen in `em`). `uebersicht` ist immer die letzte Seite (zeigt die Bühne statt einer Folie, Klasse `k-uebersicht`; je Modus abwählbar, auch bei Zufall am Ende). `countdown`: Events-Liste (Name, von, bis; Zahnrad, `EINST.cdEvents`) und/oder Tage bis zum nächsten Urlaub (Kalender `DATEN.urlaube` plus eigene `EINST.cdUrlaube`), beides einzeln abwählbar. Urlaube weit voraus liefert nur das neue Apps Script (`urlaube`, `URLAUB_TAGE`); ältere Skripte reichen nur ca. 40 h.
- `schlafen` (nur abends): `schlafInfo` = Beginn nächste „Morgen Routine“ − `CONFIG.schlafen.stunden` (7,5 h, Zahnrad `EINST.schlaf`); „Schlafen gehen in …“, im Fenster (60 min) „jetzt“ in Losfahren-Farben. Migration `EINST.seitenMig` ergänzt neue Standardseiten (countdown, uebersicht, schlafen) einmalig in schon gespeicherten Modi – bei weiteren neuen Seiten dort die ID eintragen.
- Modus `ps5` (Befehl `dash-ps5`, zurück mit `auto`): eine statische Folie `SEITEN.ps5` (große Uhr + „Schlafen gehen in“), `keineNacht: true` im Profil schaltet den Nachtmodus aus.
- `bild` (vorletzte Karussell-Seite vor der Übersicht, in Standard/Arbeit/Urlaub): Pool `BILD` aus Imgflip-Vorlagen, TheCatAPI, meme-api.com (Gaming, ohne NSFW, Namensfilter `BILD_SPERRE`), täglich gecacht (`opd.bilder.v1`); `waehleBilder` je Runde 1 Bild (Querformat: 2 Hochkant-Bilder nebeneinander), Name unten links. Quellen/Namen im Zahnrad (`EINST.bild`).
- Eigene Fotos: `FOTO` (IndexedDB `opd.fotos`, nur auf dem Gerät, auf 1600 px verkleinert, Upload im Zahnrad). Seite `foto` (1 Foto je Runde, vor `bild`) und Modus `rahmen` (Befehl `dash-rahmen`, `SEITEN.rahmen`: Vollbild, Wechsel alle `EINST.rahmen.sek`, Mischung aus Fotos (3× gewichtet) und Bild-Pool; nachts normaler Nachtmodus). Google Drive: Apps Script liefert `fotos` (Datei-IDs aus genau einem Ordner, `FOTO_ORDNER` nur im echten Script), App zeigt sie per `drive.google.com/thumbnail?id=…` (Ordner muss „Jeder mit dem Link“ sein); `driveFotos`/`fotoPool`.
- `woche` (nur Sonntagabend, im Modus Arbeit): Mo–Fr der kommenden Woche aus `DATEN.woche` (Apps Script `woche_()`, Termine der nächsten 8 Tage); Spalten Tag · Uhrzeit · Name, nur Arbeit/ganztägig (Urlaub)/frei; je Modus abwählbar.
- Fehler: `meldeFehler(quelle, roh)` → `fehlerInfo` (Klartext + Hinweis/Lösung, neue Fehlertexte dort ergänzen); Anzeige erst nach 3 min als Fehlerbalken unten (`#unten`, Overlay, bis 40 % Höhe) und darüber das Losfahren-Overlay `losfahrStreifen` (unten rechts, zweizeilig, halbtransparent, nur Modus Arbeit im Fahrtfenster, in jeder Ansicht außer Nacht, entfällt auf der Seite Losfahren und wo das Modul Losfahren sichtbar ist); Log `EINST.fehlerLog` im Zahnrad. **Hochformat wird nicht mehr unterstützt** (nur Querformat, Hochformat-CSS entfernt).
- Übersicht `passeGross`: nur Wetter (ol) + Uhr (or) sichtbar, unten leer → beide fast randbreit (`body.gross`).
- Entwickler-Modus `devDemo` (Standard an, Schalter im Dev-Feld): Beispieldaten für Wetter, Termine, Urlaub, Woche, Fahrzeit, Akku, Countdown (`devDaten`, `demoTermine(true)`), alle Seiten/Abend-Fenster offen; Schalter oben löschen die Seitenvorschau.
- Entwickler-Modus (Zahnrad ganz oben, `EINST.dev`, nur lokal, 2 h): zeigt Fehler sofort und macht die letzten 3 Einträge aus `CONFIG.aenderungen` als Vorschau schaltbar (`devSim`: erzwingt Modus/Fenster/Woche/Fehler/Seite ohne die gemeinsame Handwahl zu ändern). **Regel: bei jeder sichtbaren Änderung einen Eintrag (v, titel, text, sim) vorne in `CONFIG.aenderungen` ergänzen.**
- `befehl` / `hashBefehl` – Befehle per `?b=` oder `#b=` (z. B. `big`, `nacht`, `auto`, `uebersicht`, Modus-Namen, `kalender`, `weiter`, `zufall`, `hell:50`; Präfix `dash-` erlaubt, Umlaute und „modus <Name>“ werden umgesetzt, Seitenbefehl wie `uhr` gilt, bis umgeschaltet wird). Karussell-Position wird gemerkt (`merkePos`/`ladePos`), damit `weiter` nach dem Neuladen an der alten Stelle blättert. Werden von einer Sprachassistenten-Kette über Fully Remote Admin ausgelöst; **unverschlüsselte `?b=`-Adresse** verwenden.
- Losfahren: `fahrenZeit`/`spaetestCfg` (späteste Abfahrt = Arbeitsbeginn − Puffer − aufgerundet(Fahrzeit mit Verkehr + Fußweg); Werte im Zahnrad `EINST.sp`; ohne Fahrzeit gilt der Kalendertermin „Zur Arbeit fahren“).
- Nacht: `pruefeNacht`, `istNacht`, `nachtStart`, `nachtEnde` (Ende = Beginn Termin „Morgen Routine“, sonst `CONFIG.nacht.bis`).
- Strom-Automatik: `stromStart`, `pruefeStrom` (Ladekabel 2 min ab = abwesend → schwarz, keine Abrufe; Fully schaltet Display aus).
- Schnee: `schneePruefen`/`schneeRahmen` (Canvas `#schnee` hinter allem, nur in den Monaten `CONFIG.schnee.monate` (Dez–Feb), Schalter im Zahnrad `EINST.schnee`; pausiert bei Abwesenheit/Editor, nachts nie).
- Standort: `ortCfg()` (Zahnrad „Standort“ oder Link `#ort=Name,Breite,Länge`; `CONFIG.ort` ist nur Platzhalter). Sicherung: `sicherungExport`/`sicherungImport` (Zahnrad). Zahnrad-Abschnitte werden per `gruppen()` zu `<details>`. `EINST.ruhig` (Ruhige Anzeige: keine Animationen/Schnee), `akkuLeer` (Schnee aus unter 20 % ohne Kabel); bei `abwesend` gelten keine Animationen.
- `pruefeUpdate` – Selbst-Update über `app-version` in `index.html`.
- Zahnrad/Editor: `oeffnePanel`, `uebernehmen`, `fuelleModiListen`, `speichereModus`, Drag & Drop (`zugEnde`, `fertigGezogen`, `fingerHoch`).
- Texte am Ende: `ZITATE`, `MOTIVATION`, `KOMPLIMENTE`, `DANK_HINWEISE`, `POSITIV_HINWEISE` (`desTages` wählt täglich ohne Wiederholung). Zitate nur mit sicherer Zuordnung.

## Bedienung am Gerät
- Schalter Auto / Nacht / Karussell / Übersicht (oberer Rand antippen), Zahnrad daneben.
- Karussell: Tippen Mitte/rechts = weiter, linker Rand = zurück, Wischen blättert. Standard 13 s pro Seite.
- Einrichtungs-Link für Kalender: `…/amoleddash/#kal=<Adresse>&token=<Token>` (Fragment geht nicht an den Server, wird sofort entfernt).

## Offen
- Layouts feinjustieren. Später optional Home Assistant als Datenquelle.
