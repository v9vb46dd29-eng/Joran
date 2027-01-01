# Memory code-improver (Joran)

## Projekt
- Joran: Wind-/Foil-Prognose Bielersee. Plain JS, kein Build, GitHub Pages. Sprache in Code, Kommentaren und Texten: Deutsch (Schweizer Schreibweise, kein ß). Berichte auf Deutsch.
- core/ = Rechen-Silos als UMD-Module (konstanten, helfer, modell, see, einstellungen, prognose, messung, kalibrierung, kurzfrist, daten), strikte Abhängigkeitsreihenfolge, `dep("name")`. core.js = nur Fassade (prüft fehlende/doppelte Namen). Regeln: ARCHITEKTUR.md ("Regeln", "Bewusst nicht gemacht"). Kein Bundler, kein TypeScript, Verhalten erhalten. Nur daten.js darf ins Netz.
- app/ = UI, klassische Skripte mit gemeinsamen globalen Namen, Reihenfolge index.html: basis, see, live, einstellungen, push, windbild, start. Nur JoranCore (C) nutzen; nur push.js spricht mit der GitHub-API. Keine harten Modulgrenzen in der UI mit Absicht.
- proxy/ = Cloudflare Worker: CORS-Proxy, Push-Takt (`*/10 4-20 * * *`) und seit v66 Absicherung des Lernlaufs (`15 4 1 * *`, LERN_CRON muss zeichengleich zu wrangler.toml sein).
- Stil: kurze Pfeilfunktionen, dichter Code, ausführliche deutsche Kommentare mit Datum und Begründung; Zeit in der App immer Europe/Zurich über Intl; Tage als "JJJJ-MM-TT"-Text. Worker und GitHub-Crons rechnen in UTC (Sommerzeit bei Ortszeit-Terminen mitprüfen).
- Funktionen im core nehmen `now` als Parameter (testbar/Nachspielen); ein Verstoss ist dort ein Befund (mergeLake, fetchLakeNow nutzen Date.now()/new Date()). In app/ ist Date.now() üblich und akzeptiert.
- Eingaben von users/*.json laufen durch sanitizeCfg; merge() validiert nicht.
- MODEL.active/LAGE.active bleiben bewusst false; kalibrierung.js ist nur eval/ und inaktiv, bis je Windsystem 10 Ereignistage vorliegen (ARCHITEKTUR.md). Die geplante Prüfung vom 28.12.2026 ist seit 11.12.2026 gestrichen (eval/NAECHSTE-SCHRITTE.md). Kein Termin, keine Dringlichkeit daraus ableiten.
- Windbild-Verhalten laut ARCHITEKTUR.md (Tabelle "Oberfläche") ist beabsichtigt und nicht als Fehler zu melden.
- Änderungen an Regeln, die das Live-Signal oder den Push beeinflussen, brauchen laut ARCHITEKTUR.md eval/measure.cjs und einen Reviewer: im Vorschlag immer erwähnen.
- UI-Escaping: `esc()` in app/basis.js (maskiert & < > "), Attribute immer in doppelten Anführungszeichen. Konstanten (Modell-/Spotnamen, URLs) werden unescaped eingesetzt, das ist ok. Seewerte steady/water/air sind per Regex-Zahl (core/see.js:28), kein XSS-Pfad.
- Token (G_KEY) liegt im Klartext in localStorage; geht nur an api.github.com (push.js gh()).
- Seit v65: Open-Meteo über getOM (2 x 8 s, kein zweiter Versuch bei 4xx), auch im Push (fetchAll). Fällt Open-Meteo ganz aus, behält die App den alten Modellstand samt D.mt (gewollt); D.err = Fehler des letzten Laufs; ausfall()/mtTxt()/altTxt() in live.js.

## Arbeitsweise
- Nur Read/Grep/Glob: `git diff` nicht möglich, auch wenn der Auftrag es verlangt. Aktuellen Stand prüfen und die Einschränkung im Bericht nennen.

## Befunde Review v66 (1.1.2027, Worker), Triage noch offen
- 0 hoch. mittel: lernen() in proxy/worker.js startet bei geworfenem fetch/json-Fehler nicht (try/catch fehlt).
- niedrig: fehlgeschlagener Lauf zählt als "lief"; Claude-Prüfung 06:10 Ortszeit liegt im Sommer vor dem Worker (04:15 UTC); kein [observability] in wrangler.toml (Annahme).
- Geprüft und ok: event.cron-Vergleich, created-Filter, Push-Takt, Doppellauf (concurrency, meldung() nur bei Wechsel).

## Befunde Review v65 (24.12.2026) mit Triage der Haupt-Session
- Umgesetzt: kfLine-Altersprüfung (M_ALT) nur mit Modellen und im Fenster; Hinweis auf den alten Stand auch in verdictHTML.
- Bewusst so: keine Obergrenze für das Alter des Modellstands; dayRow, abgleich und windbild ohne eigenen Hinweis; 8 s je Versuch (Nachteil bei dauerhaft langsamer Verbindung ist eine Annahme).
- Offen: kein automatischer Test für das Behalten in run(), ausfall(), kfLine (nur im Browser geprüft).

## Rohbefunde Review core/ (Stand 2026-12-17, siehe Triage unten)
- Rechenlogik (inArc, Sommerzeit/ortszeit, evalDay-Läufe, lakeDay, kfSeeStunde, kfJetzt-Fenster) geprüft und korrekt.
- Offene Befunde Lauf 1: WINS[x.win] lässt "constructor" durch (einstellungen.js:21); mergeLake Date.now(); Frische-Prüfung lässt Zukunftszeit zu (see.js, messung.fresh); pushCfg clone(undefined) wirft; Intl-Formatierer in fmtCH/localDay nicht gecached; mergeLake entdoppelt nach Text.
- Offene Befunde Lauf 2: parseSMN num() lässt NaN ("-") durch (daten.js:141, hoch); Live-Regeln (upwindNow/ruleE/frontCheck) prüfen keine Lücken zwischen den 3 Zeilen, fitModel schon (25 min); stationDayMax nimmt Einzelwert-Maximum statt 3er-Mittel, Kommentar sagt "Stunden-Mittelwind"; fetchAll schluckt fetchJura-Fehler ohne N.err; 4 fast gleiche Fetch-Wrapper in daten.js; CORS-Proxy-Daten ohne Plausibilitäts-/Altersprüfung; lageHint ohne mean!=null-Guard (nochKeinWind hat ihn); kfAktiv prüft Gewichte nicht auf endliche Zahlen; owner/repo in fetchLake nicht encodiert.

## Rohbefunde Review app/ (Stand 2026-12-17, siehe Triage unten)
- Geprüft: live, start, push, see, basis, einstellungen, windbild (+ Windbild-Regeln in app.css, Rest von app.css nicht gelesen). einstellungen.js, basis.js und app.css (Windbild-Teil) ohne Befund.
- Offene Befunde: push.js gh() gibt bei 404 null zurück, dadurch falsches "Gespeichert"/"Testlauf gestartet" bei PUT/dispatch (hoch); live.js:144-146 LERN.T-Schlüssel und `sum` ohne esc (mittel); see.js loadLake ohne try/finally, LKBUSY kann hängen (mittel); start.js run() setzt BUSY vor dem try, Fehler davor sperren Auto-Refresh (mittel); run als Click-Handler bekommt Event als `full`; readMine-Fehler zeigt "Noch nichts gespeichert", parallele readMine ohne Reihenfolge; owner/repo in push.js unkodiert, kein fetch-Timeout; abgleich/chartHTML prüfen r.mean==null nicht (seeMax schon); lastRun/lastLake (let) nach der Nutzung deklariert; Reset verliert pushForecast/pushLive; #detail wird bei Refresh komplett ersetzt (Scrollposition, Annahme).
- windbild.js (881 Zeilen, IIFE `WB`, build() einmalig, Listener sauber, XSS ok): wbUpdate()-catch und Lade-.catch ersetzen #wb per innerHTML bei gesetztem DATA, Karte danach dauerhaft tot (hoch); mittel()/messAnker.add() prüfen nur ==null, NaN vergiftet fieldAt und färbt Karte violett (mittel, hängt an parseSMN-NaN); fit() bei W/Hh=0 gibt k=0/ZMIN=NaN (mittel); Regler: heute() und statPos() mehrfach je update(), mehrere rAF-Neuzeichnungen nicht zusammengefasst (mittel); matchMedia in jedem tick() (niedrig); viele leere catch(e){} (niedrig); nur window.resize statt ResizeObserver (niedrig); statPos() löst via holeNeuv/holeExtra Netzabrufe aus (niedrig).
- Wiederkehrendes Muster: Objekt-Lookup mit Nutzer-/Dateieingabe ohne hasOwnProperty; Null/NaN-Werte aus Rohdaten nicht an der Eingangsstelle bereinigt (== null statt Number.isFinite); asynchrone Abläufe ohne try/catch/finally (Busy-Flags, Worker); Fehlerfälle werden als Erfolg oder leerer Zustand dargestellt oder zerstören die UI; leere catch-Blöcke.

## Triage durch die Haupt-Session (17.12.2026, CODE-REVIEW.md)
Von 33 Rohbefunden übernommen: 17, zusammengefasst in CODE-REVIEW.md Nr. 1–13. Verworfen: 16. Verworfene nicht erneut melden, ausser der Code an der Stelle hat sich geändert.
- Falsch: lageHint ohne mean-Guard (parseMeteobase wirft ohne Mittelwind); fetchAll schluckt Jura-Fehler (App nutzt fetchAll nicht, Push ruft es mit jura:false); fit() bei W/Hh=0 (#wb wird nie ausgeblendet); Fensterende 22 Uhr (gewollt).
- Theoretisch, kein realistischer Weg: WINS-Lookup mit "constructor" (users/*.json schreibt nur die App über sanitizeCfg); pushCfg mit fehlendem Feld; mergeLake entdoppelt nach Text (alle Quellen schreiben toISOString); kfAktiv-Gewichte ungeprüft (eigener Branch und Bot); Proxy-Daten ohne Plausibilität (Standard ist der eigene Worker); owner/repo nicht URL-kodiert (bleibt auf api.github.com).
- Steht so in ARCHITEKTUR.md: mergeLake nutzt Date.now() ("Nächste Schritte", Punkt 4).
- Geschmack oder unbelegt: Intl-Formatierer nicht gecached; let-Reihenfolge in start.js; Reset ohne Push-Schalter (gewollt); Scrollposition beim Auffrischen; ResizeObserver statt resize; Netzabruf in statPos().
- Lehre zur Schwere: "hoch" nur bei belegtem Schaden. Annahmen über Datenformate (z. B. NaN aus parseSMN) höchstens "mittel" und als Annahme kennzeichnen.

## Feedback des Nutzers
- Noch keines.
