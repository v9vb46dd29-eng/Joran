# Code-Review Joran

- **Datum:** 17.12.2026
- **Stand:** Commit `c88a81a` (main, v61)
- **Geprüft:** `core/` (10 Silos), `core.js`, `app/` (7 Skripte) und `app/app.css`, rund 3350 Zeilen
- **Vorgehen:** Der Subagent `code-improver` (Sonnet, nur Lesezugriff) hat in vier Durchgängen geprüft. Die Haupt-Session hat jeden Befund am Code nachgeprüft und gegen ARCHITEKTUR.md abgeglichen. Am Code ist nichts geändert.

Kurz: Die Rechenlogik (Richtungsbögen, Sommerzeit, Läufe, Seewahrheit, lernende Prognose) ist sauber. Die Schwächen liegen dort, wo etwas schiefgeht: Fehler werden als Erfolg angezeigt, eine Ausnahme legt eine Ansicht bis zum Neuladen lahm, oder ein kaputter Rohwert läuft ungefiltert durch.

## Angehen

| Nr | Datei:Zeile | Problem | Warum es zählt | Vorschlag | Aufwand | Priorität |
|---|---|---|---|---|---|---|
| 1 | `app/push.js:16` | `gh()` gibt bei HTTP 404 `null` zurück, auch beim `PUT` der Einstellungen und beim Start des Testlaufs. | Bei falschem Repo, falschem Besitzer oder fehlenden Token-Rechten antwortet GitHub mit 404. Die App meldet dann «Gespeichert» bzw. «Testlauf gestartet», obwohl nichts passiert ist. Bei einem Push-Schalter ist ein stiller Fehlschlag das schlechteste Ergebnis. | 404 nur dort als «fehlt» werten, wo das gemeint ist (`readMine`, sha in `sendMine`), sonst werfen. Siehe unten. | S | hoch |
| 2 | `app/windbild.js:881`, `:855–856` | `wbUpdate()` ersetzt bei jeder Ausnahme den ganzen Inhalt von `#wb` durch einen Fehlertext. Dasselbe tut der Lade-`.catch`, wenn `build()` nach `DATA = j` wirft. | `DATA` bleibt gesetzt, `build()` läuft nie wieder. Jedes weitere `update()` greift auf entfernte Knoten zu und wirft erneut. Ein einziger vorübergehender Fehler legt die Karte bis zum Neuladen lahm. Der Text «nicht abrufbar» ist dann auch falsch. | Bei gebauter Karte nur die Kopfzeile (`.wbtoday`) mit der Meldung füllen und `console.error` schreiben. Im Lade-Pfad `DATA` erst nach erfolgreichem `build()` setzen. | S | hoch |
| 3 | `app/see.js:62–73`, `app/start.js:25–48` | `loadLake` setzt `LKBUSY = true` ohne `try/finally`. `run()` setzt `BUSY = true` und sperrt den Knopf vor dem `try`. | Wirft `mergeLake` (z. B. bei kaputtem Browser-Speicher unter `joran.lake.v1`), zeigen die Seekacheln dauerhaft «lädt …». Wirft in `run()` etwas vor dem `try`, kehrt jeder spätere Aufruf sofort zurück: Auffrischen von Hand und alle 5 min ist tot. | Beide Abläufe in `try { … } finally { BUSY = false … }` fassen. Nebenbei `addEventListener("click", ()=>run())`, damit nicht das Click-Ereignis als `full` ankommt. | S | mittel |
| 4 | `core/messung.js:40` (`ruleE`), `:90` (`upwindNow`), `:21` (`frontCheck`) | Die Live-Regeln nehmen `rows.slice(-3)` als «30 min», ohne den Abstand der drei Zeilen zu prüfen. `fitModel` (`core/kalibrierung.js:111`) verlangt dafür höchstens 25 min. | `parseSMN` wirft Zeilen ohne Mittelwind weg. Fehlt ein 10-min-Wert, spannen die drei Zeilen mehr als 30 min, und die Regel urteilt auf einem Fenster, das die Kalibrierung nie gesehen hat. `fresh()` prüft nur die letzte Zeile. | `r.t - rows[rows.length-3].t <= 25*60000` als Bedingung ergänzen. Das ändert das Live-Signal und den Push. Nach ARCHITEKTUR.md also mit `eval/measure.cjs` und Reviewer, nicht als stiller Umbau. | M | mittel |
| 5 | `core/daten.js:141`; `app/windbild.js:262`, `:434–435`, `:454` | `num()` in `parseSMN` gibt für jeden nicht leeren Text `parseFloat` zurück, auch `NaN`. `mittel()` und `messAnker`/`add()` im Windbild prüfen nur `== null`. | Annahme: Kommt ein Platzhalter wie «-» statt eines leeren Felds, bleibt die Zeile als «gemessen» stehen, mit `NaN`. Danach ist jeder Vergleich falsch: Upwind-Signal und Böenfront fallen still aus. Im Windbild vergiftet ein `NaN`-Anker das ganze Feld, die Karte wird einheitlich violett. Ob SwissMetNet solche Platzhalter liefert, ist nicht geprüft. Die Absicherung kostet aber nur eine Zeile. | `const num = v => { if(v==null) return null; const x = parseFloat(v); return Number.isFinite(x) ? x : null; };` Im Windbild `Number.isFinite(r.kn) && Number.isFinite(r.dir)` statt `!= null`. | S | mittel |
| 6 | `core/kalibrierung.js:23–37` | `stationDayMax` nimmt das Maximum einzelner 10-min-Werte. Der Kommentar spricht von «bester Stunden-Mittelwind». Die Live-Regel und `fitModel` rechnen mit dem gerundeten Mittel aus drei Zeilen. | Eine einzelne Spitze zählt in der Kalibrierung als Treffer, in der Live-Regel nicht. Eine so bestimmte Schwelle hat live eine andere Trefferquote und Fehlalarmrate als gemessen. Heute ohne Wirkung, weil die Kalibrierung inaktiv ist. Spätestens vor einer Aktivierung klären. | Tagesmaximum über das Mittel aus drei Zeilen rechnen, wie in `fitModel`, oder den Kommentar korrigieren und begründen. | M | mittel |
| 7 | `app/live.js:144–145` | Die Schlüssel von `LERN.T` gehen ohne `esc()` in `sum` und `body` und damit in `innerHTML`. Alles andere in `kfHTML` ist maskiert. | `LERN` kommt aus `lernen/kurzfrist.json` im Branch `live`, also aus dem eigenen Repo. Das Risiko ist klein. Auf derselben Seite liegt aber der GitHub-Token im Browser-Speicher, und die Lücke ist die einzige in einer sonst konsequent maskierten Datei. | Liste einmal bilden und maskieren: `const nurFuer = esc(Object.keys(LERN.T).filter(…).join(" und "));` | S | tief |
| 8 | `app/push.js:20–27`, `:14` | Bei einem Lesefehler setzt `readMine` `MINE = null`. `renderPush` zeigt dann «Noch nichts gespeichert» neben der Fehlermeldung. Kein `fetch` in `push.js` hat eine Zeitgrenze. | Widersprüchliche Anzeige: Der Stand ist nicht «leer», sondern unbekannt. Hängt die GitHub-API, bleibt «Übertrage …» ohne Ende stehen. | Eigener Zustand für «nicht lesbar» (z. B. `MINE = undefined` plus Meldung). `signal: AbortSignal.timeout(20000)` in `gh()`. | S | tief |
| 9 | `core/see.js:47`, `:61–62`; `core/messung.js:34` | Die Frische-Prüfung `(now - t) < 40 min` gilt auch für Zeitstempel in der Zukunft. Sie steht dreimal fast gleich da. | `parseMeteobase` leitet den UTC-Versatz aus der Beschriftung ab (CEST = 2, sonst 1). Bei falscher Beschriftung oder falsch gehender Geräteuhr gilt ein Wert bis zu 1 h zu lange als frisch, und «Am See erreicht» und die Sturmsperre schauen auf ihn. Annahme, nicht beobachtet. | Eine Funktion `isFresh(t, now, max)` mit kleiner Toleranz nach vorn (`age > -5*60000`), an allen drei Stellen. | S | tief |
| 10 | `app/windbild.js:860–877` | Jedes `input` des Reglers ruft `update()` auf. Dabei läuft `heute()` jedes Mal neu, obwohl es nicht von `ST.h` abhängt, und jede neue Stellung reiht einen eigenen `requestAnimationFrame` mit vollem `drawBase` ein. `statPos()` läuft je Zeichnung zweimal. | Annahme: Auf schwachen Handys ruckelt der Regler. Nicht gemessen. | Ein ausstehender Frame (`if(!rafDraw) rafDraw = requestAnimationFrame(…)`), nur der letzte Stand wird gezeichnet. `heute()` nur bei `ST.h===0` neu rechnen. | M | tief |
| 11 | `app/windbild.js:348–349`, `:551–553` | `reduce()` und `isDark()` legen bei jedem Aufruf ein neues `matchMedia` an, im laufenden `tick()` also 60-mal pro Sekunde. | Unnötige Arbeit auf dem heissesten Pfad der Seite, solange die Strömung läuft. | Beide `MediaQueryList` einmal anlegen und nur `.matches` lesen. | S | tief |
| 12 | `app/windbild.js:270–282`, `:313–316`, `:876` | Mehr als zehn leere `catch(e){}` in `heute()` und `prognoseLage()`, dazu die Zeichnung im `requestAnimationFrame`. | Ein Programmierfehler sieht aus wie «Chasseral fehlt», und die Vorwahl fällt unbemerkt auf eine schwächere Quelle zurück. Das erschwert jede Fehlersuche im Windbild. | Mindestens `console.warn("windbild", was, e)` in einer kleinen Hilfsfunktion, in der Zeichnung `console.error`. | S | tief |
| 13 | `core/daten.js:13–37`, `:160–169`, `:202–206` | `getJSON`, `getText1252`, `getText` und die Proxy-Schleife in `fetchLakeNow` wiederholen dasselbe Muster aus AbortController, Zeitgrenze, `!r.ok`, Abbruchmeldung und `clearTimeout`. | Eine Korrektur am Abruf (z. B. eine HTML-Fehlerseite mit Status 200) muss an vier Stellen gleich gemacht werden. | Ein gemeinsamer `fetchT(url, ms, opts, read)`. `getJSON` behält das Lesen von `reason`. Rein formaler Umbau, mit `eval/gleich.cjs` absichern. | M | tief |

### Zu Nr. 1

```js
// vorher
async function gh(path, opt){
  …
  if(r.status===404) return null;

// nachher
async function gh(path, opt, missingOk){
  …
  if(r.status===404 && missingOk) return null;
  if(r.status===404) throw new Error("HTTP 404: Repo, Besitzer oder Token-Rechte prüfen");

// Aufrufe
const j   = await gh("contents/users/"+ME+".json", null, true);   // readMine
const cur = await gh("contents/users/"+ME+".json", null, true);   // sha in sendMine
await gh("contents/users/"+ME+".json", {method:"PUT", body:…});    // wirft bei 404
```

### Zu Nr. 2

```js
// vorher
function wbUpdate(){ try{ WB.update(); }catch(e){ const b = $("#wb"); if(b) b.innerHTML = `<div class="note">Windbild: ${esc(e.message)}</div>`; } }

// nachher: gebaute Karte stehen lassen
function wbUpdate(){ try{ WB.update(); }catch(e){ console.error("Windbild", e);
  const t = document.querySelector("#wb .wbtoday");
  if(t) t.innerHTML = `<span class="dim">Windbild: ${esc(e.message)}</span>`;
  else { const b = $("#wb"); if(b) b.innerHTML = `<div class="note">Windbild: ${esc(e.message)}</div>`; } } }
```

## Verworfen

Der Agent hat 33 Befunde gemeldet. 17 davon stecken in den 13 Einträgen oben (Nr. 3, 5 und 9 fassen je zwei zusammen). 16 sind verworfen:

| Anzahl | Grund |
|---|---|
| 4 | **Falsch.** Der Code zeigt etwas anderes: Seewerte ohne Mittelwind gibt es nicht, weil `parseMeteobase` dann wirft (`lageHint`). `fetchAll` braucht die App gar nicht, und der Push ruft es mit `jura:false` auf (Jura-Fehler). `#wb` wird nie ausgeblendet (Karte mit Breite 0). Das Fensterende «22 Uhr» hält auch der Agent für gewollt. |
| 6 | **Theoretisch, kein realistischer Weg dahin.** `"win":"constructor"` in `users/simon.json` (die Datei schreibt nur die App über `sanitizeCfg`, `push/check.cjs` fängt Fehler je Nutzer ab). `pushCfg` mit fehlendem Feld. Doppelte Zeilen in `mergeLake` durch andere Zeitschreibweisen (alle Quellen schreiben `toISOString`). Gewichte im Lernstand nicht geprüft (eigener Branch, eigener Bot). Plausibilität der Proxy-Daten (Standard ist der eigene Worker). Besitzer und Repo nicht URL-kodiert (bleibt auf `api.github.com`). |
| 1 | **Steht so in ARCHITEKTUR.md.** `mergeLake` nimmt die Uhr selbst. Das ist «Nächste Schritte», Punkt 4: Wer die Funktion anfasst, reicht die Zeit durch. Kein Nachspielen braucht `mergeLake`. |
| 5 | **Geschmack, Mikro-Optimierung oder unbelegt.** Intl-Formatierer bei jedem Aufruf neu. Reihenfolge der `let` in `start.js` und Zurücksetzen ohne Push-Schalter (Zurücksetzen auf den Startwert ist gewollt). Scrollposition im Blatt beim Auffrischen (nicht beobachtet). `ResizeObserver` statt `resize`. Netzabruf in `statPos()`. |

## Beobachtungen zum Agenten

- **Rundenbudget:** Alle vier Durchgänge kamen mit 7 bis 9 Werkzeugaufrufen aus, weit unter `maxTurns: 20`. Kein Durchgang musste geteilt werden, auch nicht der mit `windbild.js` (881 Zeilen, in drei Stücken gelesen). Die Stapel könnten grösser sein.
- **Format:** Alle vier Berichte halten die Vorlage ein (Schwere, Datei:Zeile, Kategorie, Problem, Warum, Vorschlag mit Code, Zusammenfassung, höchstens 10 Befunde). Fakten und Annahmen sind meist sauber getrennt («Annahme», «nicht geprüft»).
- **Sprache:** Lauf 2 hat auf Englisch berichtet, obwohl das Gedächtnis «Sprache: Deutsch» festhielt. Erst mit dem ausdrücklichen Hinweis im Auftrag kam Deutsch. Die Regel «Bericht auf Deutsch» steht seit Lauf 3 im Gedächtnis.
- **Gedächtnis-Übergabe:** Hat funktioniert. Lauf 1 meldete «Found at start: no», die Läufe 2 bis 4 «yes» und bauten auf dem Stand auf. Der Agent hat Befunde über Dateien hinweg verknüpft (NaN aus `parseSMN` → `NaN` im Windbild-Feld). Zwei Schwächen:
  - Lauf 4 hat einen Hinweis aus dem Auftrag der Haupt-Session unter «Feedback des Nutzers» eingetragen. Das war kein Nutzer-Feedback.
  - Ungeprüfte Annahmen wandern ins Gedächtnis und gelten dann als Fakt. Beispiel: «kalibrierung.js inaktiv bis Prüfung 28.12.2026». Diese Aufgabe ist laut `eval/NAECHSTE-SCHRITTE.md` seit dem 11.12. gelöscht, und Lauf 2 hat darauf eine Dringlichkeit begründet.
- **Treffsicherheit:** 16 von 33 Befunden verworfen (rund 48 %). Wirklich falsch waren 4 (rund 12 %). Der Rest war theoretisch oder Geschmack. Die Schwere war eher zu hoch angesetzt: Der einzige «hoch» aus dem Kern (NaN in `parseSMN`) beruht auf einer unbelegten Annahme über das CSV-Format. Ein Befund, der eine Regel des Push-Laufs ändert (Nr. 4), kam ohne Hinweis auf die Messpflicht aus ARCHITEKTUR.md.
- **Umfang:** Lauf 1 hat ARCHITEKTUR.md nach eigener Aussage nicht gelesen. Lauf 4 hat von `app.css` nur den Windbild-Teil gelesen. Für die übrigen rund 250 Zeilen CSS gibt es also kein Urteil.
