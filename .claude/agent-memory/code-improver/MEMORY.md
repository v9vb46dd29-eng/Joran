# Memory code-improver (Joran)

## Projekt
- Joran: Wind-/Foil-Prognose Bielersee. Plain JS, kein Build, GitHub Pages. Sprache in Code, Kommentaren und Texten: Deutsch. Berichte auf Deutsch.
- core/ = Rechen-Silos als UMD-Module (konstanten, helfer, modell, see, einstellungen, prognose, messung, kalibrierung, kurzfrist, daten), strikte Abhängigkeitsreihenfolge, `dep("name")`. core.js = nur Fassade (prüft fehlende/doppelte Namen). Regeln: ARCHITEKTUR.md ("Regeln", "Bewusst nicht gemacht"). Kein Bundler, kein TypeScript, Verhalten erhalten. Nur daten.js darf ins Netz.
- app/ = UI, klassische Skripte mit gemeinsamen globalen Namen, Reihenfolge index.html: basis, see, live, einstellungen, push, windbild, start. Nur JoranCore (C) nutzen; nur push.js spricht mit der GitHub-API. Keine harten Modulgrenzen in der UI mit Absicht.
- Stil: kurze Pfeilfunktionen, dichter Code, ausführliche deutsche Kommentare mit Datum und Begründung; Zeit immer Europe/Zurich über Intl; Tage als "JJJJ-MM-TT"-Text.
- Funktionen im core nehmen `now` als Parameter (testbar/Nachspielen); ein Verstoss ist dort ein Befund (mergeLake, fetchLakeNow nutzen Date.now()/new Date()). In app/ ist Date.now() üblich und akzeptiert.
- Eingaben von users/*.json laufen durch sanitizeCfg; merge() validiert nicht.
- MODEL.active/LAGE.active bleiben bewusst false; kalibrierung.js ist nur eval/, inaktiv bis Prüfung 28.12.2026.
- UI-Escaping: `esc()` in app/basis.js (maskiert & < > "), Attribute immer in doppelten Anführungszeichen. Konstanten (Modell-/Spotnamen, URLs) werden unescaped eingesetzt, das ist ok. Seewerte steady/water/air sind per Regex-Zahl (core/see.js:28), kein XSS-Pfad.
- Token (G_KEY) liegt im Klartext in localStorage; geht nur an api.github.com (push.js gh()).

## Review core/ (Stand 2026-12-17)
- Rechenlogik (inArc, Sommerzeit/ortszeit, evalDay-Läufe, lakeDay, kfSeeStunde, kfJetzt-Fenster) geprüft und korrekt.
- Offene Befunde Lauf 1: WINS[x.win] lässt "constructor" durch (einstellungen.js:21); mergeLake Date.now(); Frische-Prüfung lässt Zukunftszeit zu (see.js, messung.fresh); pushCfg clone(undefined) wirft; Intl-Formatierer in fmtCH/localDay nicht gecached; mergeLake entdoppelt nach Text.
- Offene Befunde Lauf 2: parseSMN num() lässt NaN ("-") durch (daten.js:141, hoch); Live-Regeln (upwindNow/ruleE/frontCheck) prüfen keine Lücken zwischen den 3 Zeilen, fitModel schon (25 min); stationDayMax nimmt Einzelwert-Maximum statt 3er-Mittel, Kommentar sagt "Stunden-Mittelwind"; fetchAll schluckt fetchJura-Fehler ohne N.err; 4 fast gleiche Fetch-Wrapper in daten.js; CORS-Proxy-Daten ohne Plausibilitäts-/Altersprüfung; lageHint ohne mean!=null-Guard (nochKeinWind hat ihn); kfAktiv prüft Gewichte nicht auf endliche Zahlen; owner/repo in fetchLake nicht encodiert.

## Review app/ (Stand 2026-12-17)
- Geprüft: live, start, push, see, basis, einstellungen, windbild (+ Windbild-Regeln in app.css, Rest von app.css nicht gelesen). einstellungen.js, basis.js und app.css (Windbild-Teil) ohne Befund.
- Offene Befunde: push.js gh() gibt bei 404 null zurück, dadurch falsches "Gespeichert"/"Testlauf gestartet" bei PUT/dispatch (hoch); live.js:144-146 LERN.T-Schlüssel und `sum` ohne esc (mittel); see.js loadLake ohne try/finally, LKBUSY kann hängen (mittel); start.js run() setzt BUSY vor dem try, Fehler davor sperren Auto-Refresh (mittel); run als Click-Handler bekommt Event als `full`; readMine-Fehler zeigt "Noch nichts gespeichert", parallele readMine ohne Reihenfolge; owner/repo in push.js unkodiert, kein fetch-Timeout; abgleich/chartHTML prüfen r.mean==null nicht (seeMax schon); lastRun/lastLake (let) nach der Nutzung deklariert; Reset verliert pushForecast/pushLive; #detail wird bei Refresh komplett ersetzt (Scrollposition, Annahme).
- windbild.js (881 Zeilen, IIFE `WB`, build() einmalig, Listener sauber, XSS ok): wbUpdate()-catch und Lade-.catch ersetzen #wb per innerHTML bei gesetztem DATA, Karte danach dauerhaft tot (hoch); mittel()/messAnker.add() prüfen nur ==null, NaN vergiftet fieldAt und färbt Karte violett (mittel, hängt an parseSMN-NaN); fit() bei W/Hh=0 gibt k=0/ZMIN=NaN (mittel); Regler: heute() und statPos() mehrfach je update(), mehrere rAF-Neuzeichnungen nicht zusammengefasst (mittel); matchMedia in jedem tick() (niedrig); viele leere catch(e){} (niedrig); nur window.resize statt ResizeObserver (niedrig); statPos() löst via holeNeuv/holeExtra Netzabrufe aus (niedrig).
- Wiederkehrendes Muster: Objekt-Lookup mit Nutzer-/Dateieingabe ohne hasOwnProperty; Null/NaN-Werte aus Rohdaten nicht an der Eingangsstelle bereinigt (== null statt Number.isFinite); asynchrone Abläufe mit Busy-Flag ohne try/finally; Fehlerfälle werden als Erfolg oder leerer Zustand dargestellt oder zerstören die UI; leere catch-Blöcke.

## Feedback des Nutzers
- Noch keines. Windbild-Verhalten laut ARCHITEKTUR.md (Tabelle "Oberfläche") ist beabsichtigt und nicht als Fehler zu melden.
