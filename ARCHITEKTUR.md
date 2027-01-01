# Aufbau der App

Stand v61 (12.12.2026). Joran kommt ohne Build und ohne Abhängigkeiten aus: GitHub Pages liefert die Dateien, wie sie im
Repo liegen, die Action und die Auswertung laden denselben Rechenkern mit `require`.

## Wozu der Umbau

Bis v18 lag der Rechenkern in einer Datei (`core.js`, 973 Zeilen) und die Oberfläche in einer zweiten (`index.html`,
1130 Zeilen). Das hat drei Dinge erschwert:

- Wer eine Stelle ändern wollte, musste die ganze Datei lesen. Für die Arbeit mit Claude heisst das: Jede Sitzung lud
  60 bis 80 KB, auch für eine Änderung an fünf Zeilen.
- Im Rechenkern hingen die Teile im Kreis voneinander ab (Datenabruf ↔ Messung, Messung ↔ Kalibrierung). Regeln,
  Netzabrufe und die Parameter des Modells standen durcheinander.
- Es gab keine Prüfung, die einen Umbau absichert, ausser der Messung selbst.

## Rechenkern: zehn Silos und eine Fassade

Ein Silo ist eine Datei unter `core/` mit einer klaren Aufgabe. Es zeigt nach aussen nur, was andere brauchen. Die
Reihenfolge ist die der Abhängigkeit: Ein Silo darf nur Silos brauchen, die weiter oben stehen.

| Silo | Aufgabe | braucht | Zeilen |
|---|---|---|---|
| `konstanten` | Spots, Seestationen (`LAKE` Vingelz und Ipsach, `LAKE_X` weitere, `LAKE_ALL`), Upwind-Stationen (auch Seestationen mit `see`), Windsysteme, Zeitfenster, Grenzwerte, Standard-Einstellungen | – | 117 |
| `helfer` | Runden, Richtungen, Zeit in Europe/Zurich | konstanten | 42 |
| `modell` | Parameter des Prognosemodells (Modell v2, H3, H4, Lage-Faktor `LAGE`), `MODEL.active`, `LAGE.active` | – | 67 |
| `see` | Seemessung auswerten: Lage jetzt, Sturm, Wahrheit eines Tages (nur `LAKE`), weitere Seestationen jetzt (`lakeXNow`), Seestation als Upwind-Reihe (`seeStation`) | konstanten, helfer | 113 |
| `prognose` | Modellprognose auswerten: Stufe, Anzeichen für Joran, Höhenwind, Lage des Tages (`lageTag`), Restprognose für heute (`opt.ab`) | konstanten, helfer, modell | 163 |
| `messung` | Live-Signal: Upwind-Regel, Regel E, Böenfront, Kopplung, `nowcast`, `nochKeinWind`, Name des Signals (`sysName`) | konstanten, helfer, modell, see | 206 |
| `kalibrierung` | Parameter aus der Vergangenheit bestimmen: Modell v2 (`fitModel`) und Schwelle je Station (`calibrateStation`), beide nur für `eval/` und inaktiv, bis je Windsystem 10 Ereignistage vorliegen | alle oben | 178 |
| `kurzfrist` | Lernende Kurzfristprognose 1–6 h: Seestunde, Modellwert, Merkmale je Variante, Lernen (`kfFit`), Wahrscheinlichkeit, Schalter aus dem Lernstand (`kfAktiv`), Prognose der nächsten 6 h für die App (`kfJetzt`). Gleich in Messung, Lernlauf und App | konstanten, helfer | 132 |
| `daten` | Alles, was ins Netz geht (Open-Meteo, SwissMetNet, meteoBase, `data/windbild.json`, Lernstand `lernen/kurzfrist.json` aus dem Branch `live`); `ortszeit` stellt die Zeit der Open-Meteo-Reihen richtig | konstanten, see | 254 |
| `einstellungen` | Push-Einstellungen prüfen (`users/simon.json`) | konstanten, helfer | 38 |

`core.js` ist nur noch die Fassade. Sie führt die 113 öffentlichen Namen auf (84 Funktionen, 29 Konstanten) und fasst sie zu einem Objekt zusammen
(`JoranCore` im Browser, `require("./core.js")` in Node). `push/`, `eval/` und die Oberfläche kennen nur die Fassade.
Für sie hat sich nichts geändert.

Jedes Silo hat denselben Rahmen aus fünf Zeilen. Er lädt die gebrauchten Silos in Node mit `require` und im Browser aus
`Joran.<silo>`. So läuft dieselbe Datei an beiden Orten, ohne Build.

## Oberfläche

`index.html` enthält nur noch das Gerüst der Seite. Darstellung und Programm liegen unter `app/`:

| Datei | Inhalt | Zeilen |
|---|---|---|
| `app.css` | Darstellung (hell, dunkel, automatisch) | 309 |
| `basis.js` | Kurzformen, Speicher im Browser (einstellbar nur Schwelle und Zeitfenster; Modellfaktor 1, Stationsschwellen, Richtungen, Spots und Mindestdauer fest auf dem Startwert, wie im Push), Gesamt-Rendern | 47 |
| `see.js` | Karten «Am See jetzt», darunter die Zeile der weiteren Seestationen (`renderLakeX`) | 76 |
| `live.js` | Startseite: «Wind kommt?» (Urteil aus Modellen und Seemessung, Upwind-Signal als Hinweis) und die nächsten 4 Tage, kurz. Für heute ab Fensterbeginn die Restprognose (`restAb`, `vorbeiTxt`). Lernende Prognose je Stunde, wenn der Lernlauf sie eingeschaltet hat (`kfLine`). Blatt «Erklärungen»: Urteil mit Begründung, Diagramm, Stand der lernenden Prognose (`kfHTML`), Hinweise («Stimmen die Modelle gerade?», «Anzeichen für Joran», «Höhenwind»), Stationen, Quellen | 464 |
| `einstellungen.js` | Einstellungsblatt: Schwelle und Zeitfenster | 11 |
| `push.js` | Push für den Besitzer: Stand aus `users/simon.json`, mit Token speichern und Testlauf, GitHub-API | 79 |
| `windbild.js` | Sektion «Windbild»: Karte der Bieler Bucht auf der Startseite. Lage von jetzt, an den Messungen ausgerichtet, Zahlen nur, wo gemessen wird (Chasseral in See und Bucht); Ausschnitt Region mit allen Upwind-Stationen und Mathod, Feld über der ganzen Region (live mit allen gemessenen Stationen als Stützpunkten, `regionRef`); La Neuveville als Modellmittel (`fetchPunkt`, als «Modell» gekennzeichnet); weitere Spots ohne Messung (`SPOTS_KARTE`: Wingreis, St-Blaise) als Schätzung aus dem Feld (`spotsGeschaetzt`), sobald sie im Bild sind; Lage von jetzt zuerst aus der Messung (Chasseral, bei schwachem Chasseral der See), dann aus der Prognose; bei einer Lage vom See (Chasseral schwach) daneben die abweichende Lage fürs Zeitfenster aus der Prognose («Abend: … (Prognose)»); Regler 24 h in drei Phasen: Messung führt (`FUEHRT`: Chasseral 2 h, nur See 0 h), dann Kombination, dann Prognose (`mischLage`, `mischKn`, `quote`); seit v60 gehen Joran, Nord und Südost danach an die Prognose (`KURZLAGE`), West, Süd und Bise ab der ersten Stunde, in der die Prognose eine andere Lage nennt (`nimmtUeber`), und die Prognose bleibt dann (`uebernommen`: ein Wechsel, kein Zurück); die Quote ist die Trefferquote dessen, was der Regler zeigt (`vorlauf.regler`: m Messung, p Prognose nach der Übernahme), seit v61 monoton fallend geglättet und nie über der langen Reihe der gemessenen Startlage (`quote(v, aus, lage, h, start)`): Sie sinkt über den Regler oder bleibt, sie steigt nie. Zoom mit zwei Fingern, Trackpad oder Ctrl + Mausrad (`zoomen`, `Z`: Massstab und Mitte, `fit` zeichnet scharf neu), herauszoomen bis zur ganzen Region (`ZMIN`, Detailstufe `T.z` nach Massstab). Weitere Seestationen (`LAKE_X`) ersetzen live ihren geschätzten Stützpunkt (`pt`, `liveRef`) und stehen mit Zahl in See und Bucht (`seeX`), Erlach und Twann in der Region als Upwind-Stationen; misst Wingreis oder La Neuveville, zeigt der Spot die Messung statt Schätzung oder Modell (`spotsGeschaetzt`, `neuvGemessen`). Die Lage joran heisst nur mit Regel E «Joran», sonst nach der Quelle «Nordwest auf dem Kamm» oder «Nordwest» (`joranName`); ohne «Joran» zeichnet die Karte kein Muster (`ohneBild`); seit v61 trägt dann, wie ohne erkannte Lage, ein Feld nur aus den Werten (`nurMessfeld`, `messAnker`): jetzt alle frisch messenden Stationen am See und im Mittelland, ohne die Jura-Stationen (`JURA_ST`), im Regler Vingelz, Ipsach und La Neuveville; Spots ohne Messung bleiben dann ohne Wert. Messpunkte seit v58 in einem System (`statPos`, `hauptSpots`, `platziere`): Punkt am Ort, Beschriftung daneben, nie über einem Punkt; Vingelz und Ipsach zuerst und grösser; kein Wert, kein Punkt; passt der Name nicht, nur der Punkt; «~» und blass für nicht gemessen, eine Schätzung auf einem gemessenen Punkt fällt weg; unten links `stand()` (Stand der Messung, seit v61 «Feld aus Messungen» bzw. «Prognose · Feld aus den Werten an den Spots», «Prognose», «~ nicht gemessen», seit v59 «weitere Seestationen bis …», wenn keine der weiteren Seestationen mehr frisch misst, `seeAlt`), oben links der Chasseral nur mit Messung (`eckeText`) | 881 |
| `start.js` | Daten holen, auffrischen, Blätter Einstellungen und Erklärungen, Bedienelemente verdrahten | 145 |

Das sind klassische Skripte. Sie teilen sich ihre Namen und werden in dieser Reihenfolge geladen. Die Grenzen sind hier
also Ordnung und keine Mauer: Eine Datei kann auf Funktionen einer anderen zugreifen.

## Regeln

`node eval/aufbau.cjs` prüft sie in unter einer Sekunde:

1. Ein Silo braucht nur Silos, die in der Fassade weiter oben stehen. Kreise gibt es nicht. Es holt sie nur über
   `const {…} = dep("name")`, und jeder geholte Name steht im `return` des anderen Silos.
2. Nur `daten` geht ins Netz. Der Rechenkern kennt weder Seite noch Browser-Speicher.
3. Action, Auswertung und Oberfläche brauchen nur die Fassade, nie ein Silo direkt.
4. `index.html` lädt die Silos in der Reihenfolge der Fassade, danach `core.js`, danach `app/`, `start.js` zuletzt.
5. Alle Dateien und die Kopfzeile tragen dieselbe Version (`?v=61`, «v61»). Bei jeder Änderung an allen Stellen
   gleich hochzählen, sonst mischt der Browser alte und neue Dateien.
6. Nur `app/push.js` spricht mit der GitHub-API. Wetterdaten holt die Oberfläche nur über den Rechenkern.
7. `MODEL.active` und `LAGE.active` sind `false`, bis der Besitzer eine Aktivierung mergt.

## Wo ändere ich was

| Vorhaben | Ort |
|---|---|
| Neue Upwind-Station, neues Windsystem, anderer Grenzwert | `core/konstanten.js` |
| Neue Seestation (meteoBase): in `LAKE_X` eintragen; als Upwind-Station zusätzlich in `UPWIND` mit `see` und `extra` | `core/konstanten.js` |
| Neue Parameter nach einer Modellprüfung (`--fit`) | `core/modell.js` |
| Regel des Live-Signals ändern oder ergänzen | `core/messung.js` |
| Regel der Prognose-Stufe, Höhenwind | `core/prognose.js` |
| Wie Parameter bestimmt werden | `core/kalibrierung.js` |
| Neue Datenquelle, anderer Abruf | `core/daten.js` |
| Text oder Anzeige der Startseite und der Erklärungen | `app/live.js` |
| Text «Methode und Quellen» | `index.html`, Blatt `#info` |
| Markierungen der Tage (Wahrheit für die Kalibrierung) | `eval/truth.json`, von Hand oder mit Claude |
| Windbild: Karte, Vorwahl der Lage, Texte der Sektion | `app/windbild.js` |
| Windbild: Zahlen und Stützpunkte je Lage | nie von Hand: `node eval/windbild.cjs` schreibt `data/windbild.json` |
| Windbild: Texte, geschätzte Lagen, Faktoren der geschätzten Stützpunkte, Chasseral-Sektoren je Lage | `eval/windbild.vorlage.json` |
| Farben, Abstände | `app/app.css` |
| Wann welcher Push kommt | `push/check.cjs` |
| Modellläufe sichern (Branch `live`, `laeufe/`): Spots 0–24 h für die Kurzfristmessung; in denselben Dateien `lage` (Kamm, Cressier, Genf, Kloten, Besançon, Neuchâtel, Jura, Seemitte, Lugano) und `see` (Spots ab 25 h) für die Erklärung der Wetterlage | `push/laeufe.cjs`; die Spots gemessen mit `eval/kurzfrist.cjs` |
| Joran-Zeichen der Modelle sichern (ICON-CH2, `eval/data/joran_prognose.json` auf main) | `eval/joran-prognose.cjs --nur-holen` mit `.github/workflows/joran-archiv.yml` (wöchentlich) |
| Stationsarchiv für die lernende Prognose (Cressier, Chasseral; Satz k3) | `eval/stationen.cjs` schreibt `eval/data/stationen/`, wöchentlich und am 31.12. in `joran-archiv.yml`, vor jedem Lernlauf lokal in `joran-lernen.yml`; nur der Bot schreibt dorthin |
| Kündigen Druck und Temperatur den Joran an? (SwissMetNet 2020–heute, Regel E als Wahrheit) | `eval/joran-druck.cjs`, Regeln im Kopf, Aufteilung `eval/split.json` (`joranDruck`) |
| Lernende Kurzfristprognose: Merkmale, Lernen, Anzeige-Schalter | `core/kurzfrist.js`; Regeln und Varianten in `eval/kurzfrist.cjs` (Kopf), monatlicher Lernlauf `eval/lernlauf.cjs` mit `.github/workflows/joran-lernen.yml` (schreibt `live:lernen/kurzfrist.json`) |

Ein neuer öffentlicher Name kommt ins `return` seines Silos und in die Liste der Fassade. Ein neues Silo bekommt eine
Zeile in der Fassade und ein `<script>` in `index.html`.

## Prüfungen vor einem PR

| Befehl | Prüft | Wann |
|---|---|---|
| `node eval/aufbau.cjs` | Regeln oben | immer |
| `node eval/selftest.cjs` | Modell und Messskript mit künstlichen Daten | immer |
| `node eval/gleich.cjs` | rechnet der Kern wie `origin/main`? Quelltext und rund 390'000 Ergebnisse auf echten Daten | bei Umbauten, die nichts ändern sollen |
| `node eval/measure.cjs --T 12` | Recall, FPR, Vorlauf gegen die Baseline | bei Modelländerungen, mit Reviewer |
| `node eval/windbild.cjs --pruefen` | `data/windbild.json` neu rechnen, Abgleich mit `eval/schichten.cjs`, Vorwahl der App gegen das Archiv | bei jeder Modellprüfung und nach Änderungen an Skript oder Vorlage |
| `node eval/lage-vorlauf.cjs` | Regler: Messung fortgeschrieben gegen Prognose und Mischregel, je Vorlauf; Abschnitt 2b: Regler wie in der App (Lauf, den die App um t0 hat, Soll mit «schwach») mit Trefferquote je Zweig; `--schreiben` legt die Quoten für `data/windbild.json` ab (`regler`, `prog`, über `eval/windbild.cjs`), seit v61 monoton fallend geglättet (`pav`, Rohwerte als `roh`) | bei Änderungen an `stunde()`, `mischLage()`, `mischKn()` und bei jeder Modellprüfung |
| `node eval/kette.cjs` | Kette Messung → Regeln → Prognose: Lage von jetzt und Regler gegen die Prognose allein und gegen `origin/main` (`mainH`: Regel von main mit Vorlauf, seit v60), je Quelle der Messung, Entwicklung, Holdout und danach getrennt; letzter Abschnitt: Abendlage neben der Lage vom See | bei Änderungen an `vorwahl()` (Reihenfolge), `mischLage()`, `FUEHRT` oder der Abendlage in `heute()` |
| `node eval/windbild-stunde.cjs` | Lage je Stunde aus der Prognose (Regler) gegen die Messung auf dem Chasseral | bei Änderungen an `stunde()` oder `vorwahl()` und bei jeder Modellprüfung |
| `node eval/kamm-modelle.cjs` | Kamm je Modell aus dem Archiv der Modellläufe: Faktor für den Wind und Trefferquote der Richtung auf dem Chasseral | vor dem Bau der Spec v3 und wenn sich `kammFaktor` ändern soll |
| `python3 eval/windbild-test.py` | Sektion «Windbild» im Browser (390×844, hell und dunkel, künstliche Daten), seit v58 auch die Ordnung der Messpunkte (`ORDNUNG`: kein Punkt unter einer Beschriftung, keine Zahl ohne Namen, kein Strich ausser Vingelz und Ipsach, keine Überlappung) | bei Änderungen an `app/windbild.js`; braucht Python-Playwright und Chrome (Umgebungsvariable `CHROME`). Szenario P (Regel E) läuft mit fester Uhr um 17 Uhr, weil die App das Upwind-Signal nur im Zeitfenster rechnet; `UHR=HH:MM` stellt alle anderen Szenarien auf eine Uhrzeit, um Abhängigkeiten von der Tageszeit zu finden |

Ändert sich der Quelltext eines öffentlichen Namens mit Absicht, nennt man ihn: `node eval/gleich.cjs --erlaubt nowcast`.
Rechnet er auch anders, meldet die Prüfung das weiterhin, und alles andere muss gleich bleiben. Ihre Grenzen stehen im
Kopf des Skripts: Datenabruf, Parser und Joran-Zweige deckt sie kaum ab.

## Bewusst nicht gemacht

- **Kein Build, kein Bundler, kein TypeScript.** Die App läuft so, wie sie im Repo liegt, und das soll so bleiben. Der
  Preis: Beim ersten Laden holt der Browser 20 Dateien statt 2. GitHub Pages liefert sie parallel und hält sie im
  Zwischenspeicher. Fällt eine einzelne Datei aus, bleibt die Seite heute stumm stehen.
- **Keine festen Grenzen in der Oberfläche.** Dafür bräuchte es Module mit `import`. Das lohnt sich erst, wenn die
  Oberfläche weiter wächst oder Tests bekommt.
- **Kein Umbau im Push-Lauf.** `push/check.cjs` ist unverändert. Die Bedingung «Wind kommt» steht dort und noch einmal
  im Nachspielen von `eval/measure.cjs`.
- **Kein Verhalten geändert.** Jede Funktion steht Zeichen für Zeichen so im Silo, wie sie in v18 stand.

## Nächste Schritte, erst wenn sie gebraucht werden

1. Eine sichtbare Meldung, wenn ein Skript nicht lädt. Bei 18 Skripten statt 2 ist ein Teilausfall wahrscheinlicher.
2. Reine Parser an einen Ort: `parseSMN` liegt in `daten`, `parseMeteobase` in `see`; `merge` gehört eher zu
   `einstellungen` als zu `helfer`.
3. Die Push-Bedingung als eine Funktion im Silo `messung`, die Action und Messung gemeinsam brauchen. Dann misst die
   Messung sicher dasselbe, was die Action tut. Braucht einen Reviewer, weil es den Push-Lauf berührt.
4. Die Uhr als Parameter: Einige Funktionen holen sich die Zeit selbst (`new Date()`). Das hat am 11.11.2026 die
   Sturmsperre im Nachspielen unsichtbar gemacht. Wer eine solche Funktion anfasst, reicht die Zeit durch.
5. Ein Schalter je Windsystem im Silo `modell`, sobald West 10 Ereignistage hat (siehe `eval/NAECHSTE-SCHRITTE.md`).
