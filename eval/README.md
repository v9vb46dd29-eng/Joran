# Messung des Prognosemodells

Ziel: Kein foilbarer Abend an Vingelz oder Ipsach soll verpasst werden. Ein verpasster Abend wiegt schwerer als ein Fehlalarm.
Foilbar ist ein Abend, wenn an einer der beiden Seestationen im Zeitfenster der Einstellungen das 10-min-Mittel während
mindestens `minH` Stunden bei ≥ T kn liegt. T ist die Schwelle aus der App und hier ein Parameter.

```
git fetch origin live baseline-2026-11-10:refs/remotes/origin/baseline-2026-11-10
node eval/measure.cjs --T 12              # Hauptmass, Kontrolle bei 14 kn, Entwicklungstage mit Kreuzvalidierung
node eval/measure.cjs --T 14 --kontrolle 14
node eval/measure.cjs --T 12 --teil holdout   # Schlussmessung, nur einmal nach der letzten Codeänderung
node eval/measure.cjs --fit               # Modellparameter aus den Entwicklungstagen (für core/modell.js), mit Kopplung und Höhenwind
node eval/measure.cjs --T 12 --fest       # H3/H4 mit den hinterlegten Werten statt je Block bestimmt
node eval/measure.cjs --T 12 --verzug 0 --ohne-sturm   # Nachspielen wie vor dem 11.11.2026
node eval/verzug.cjs                      # Lieferverzug aus den echten Push-Zeiten bestimmen
node eval/selftest.cjs                    # prüft Messskript und Modell mit synthetischen Daten
node eval/aufbau.cjs                      # prüft die Regeln aus ARCHITEKTUR.md (Silos, Reihenfolge, Version)
node eval/gleich.cjs                      # rechnet der Rechenkern wie origin/main? Für Umbauten ohne Verhaltensänderung
node eval/windbild.cjs --pruefen          # rechnet data/windbild.json (Sektion «Windbild») neu, Abgleich mit eval/schichten.cjs
node eval/signalsuche.cjs --T 12          # sucht neue Signale: Station × Sektor × Schwelle gegen den See, Suchteil und Prüfteil (monatlich)
node eval/wind-kommt.cjs --T 12           # misst die Signale der App als Ankündigung (Wind innert 30–90 min?)
node eval/kurzfrist.cjs --T 12            # Kurzfristprognose 1–6 h: Modelle, Persistenz und die lernenden Varianten K1, K1b gegen den See (Kontrolle --T 14)
node eval/lernlauf.cjs --aus /tmp/k.json  # Lernlauf wie die Action joran-lernen.yml (monatlich): messen, nach Regeln einschalten, Gewichte für die App
node push/laeufe.cjs --ordner eval/cache/laeufe   # Modellläufe lokal holen, solange origin/live:laeufe noch Lücken hat (Tageslimit Open-Meteo)
```

Derselbe Befehl misst jeden Stand: `--neu git:REV` oder `--neu pfad/core.js` misst einen anderen Rechenkern, `--basis` ersetzt die
Baseline (Standard: Branch `baseline-2026-11-10`). `--offline` nutzt nur den Cache.

## Daten

- **Modellläufe:** Die Action sichert jeden archivierten Lauf der vier Modelle (Open-Meteo Single Runs API, seit
  2.4.2026) an den drei Spots als `laeufe/JJJJ-MM-TT.json` im Branch `live` (`push/laeufe.cjs`, 0–24 h ab Start).
  Grundlage für `eval/kurzfrist.cjs`.
- **Seemessung:** Die Action «Joran Push» legt Vingelz und Ipsach als `archive/JJJJ-MM-TT.json` im Branch `live` ab
  (`push/archive.cjs`), seit v47 (29.11.2026) auch Biel Hafen, Mörigen, Twann und Erlach (`LAKE_X`). Die Wahrheit
  kommt weiter nur aus Vingelz und Ipsach. Erlach und Twann sind zudem Upwind-Stationen (`see` in `UPWIND`): Das Skript
  liest ihre Reihen aus dem Archiv statt von SwissMetNet. Das Skript liest das Archiv aus der lokalen Kopie von `origin/live` (weitere Ordner mit `--archive`).
  Das Archiv beginnt am 15.10.2026. meteoBase gibt keine älteren Werte frei (Diagrammdaten nur 24 h und mit Schlüssel
  geschützt). Vor dem 16.10.2026 gibt es deshalb keine Wahrheit [OFFEN].
- **Upwind-Stationen:** SwissMetNet, 10-min-Werte (`t_recent` ab 1.1. des Jahres und `t_now`). Das Skript holt sie selbst und
  speichert sie in `eval/cache/` (nicht im Repo).
- **Markierungen:** `eval/truth.json` im Format `"JJJJ-MM-TT":"y"|"n"|"k"`, `"tl:JJJJ-MM-TT":1`,
  `"sys:JJJJ-MM-TT":"joran"|"w"|…`). Sie überstimmen die automatische Wahrheit, jede Abweichung wird ausgewiesen.
  Die Datei fehlt im Repo, bisher gilt nur die automatische Wahrheit. Ablegen: Der Besitzer nennt die Tage, Claude trägt sie
  ein (die App hat seit v49 keinen Rückblick mehr). Das Skript prüft die Einträge und meldet, was es nicht verwendet.
- **Modellprognosen:** nicht gemessen. Die Prognose-Stufe der App (Open-Meteo) liesse sich über die Previous Runs API
  nachspielen; am 10.11.2026 war das Tageskontingent von Open-Meteo erschöpft [OFFEN].

## Was gemessen wird

- **Wahrheit** (`core.lakeDay`): foilbar, wenn im Zeitfenster jeder 10-min-Wert (gerundet wie angezeigt) während `minH`
  Stunden ≥ T lag, Lücke höchstens 20 min. Ruhig nur, wenn eine Station das Fenster zu 80 % abdeckt, sonst unbekannt.
  Je Seestation zählt nur die eigene Messung.
- **Gesamtmodell:** Das Live-Signal der App wird in 10-min-Schritten nachgespielt (`core.nowcast`, Push-Bedingung wie
  `push/check.cjs`: eine Push-fähige Upwind-Station oder Regel E, keine Sturmwarnung, ab 2 h vor dem Zeitfenster).
  Beim Prüfschritt liegen nur Stationswerte vor, die mindestens 10 min alt sind (Lieferverzug, bestimmt mit
  `eval/verzug.cjs` aus den echten Push-Zeiten). Die Sturmsperre vom See zählt mit: Liegt die Seemessung über den eigenen
  Grenzen, kommt kein Push; solche Tage weist die Ausgabe aus.
  Je Seestation und für «Vingelz oder Ipsach»: Recall (Signal spätestens beim Beginn am See), FPR (Signal an ruhigen
  Abenden), Precision, mittlere Vorlaufzeit (erstes Signal bis erster Wert des foilbaren Zeitraums), Fallzahl.
  Der foilbare Zeitraum beginnt frühestens mit dem Zeitfenster. Weht es schon vorher, ist die Vorlaufzeit höchstens 2 h.
- **Upwind-Stationen:** je Station und Windsystem dasselbe. Ein foilbarer Abend zählt für die Zelle seines Windsystems
  (Taubenlöchler, Joran nach Regel E in Cressier, sonst Richtung am See), ein Fehlalarm für das System des Signals.
  Joran (Regel E) und Taubenlöchler (Courtelary) stehen in eigenen Zeilen.

## Aufteilung und Validierung

`eval/split.json` hält die Grenze fest: Entwicklungstage bis 5.11.2026, Holdout 6.–10.11.2026 (letzte rund 20 %).
Der Holdout wird nur mit `--teil holdout` gelesen. Auf den Entwicklungstagen misst das Skript in drei zeitlichen Blöcken;
Parameter (`core.fitModel`) werden je Block nur aus den Tagen davor bestimmt. Im Holdout gelten die Parameter, die im Stand
hinterlegt sind (`core.MODEL`). Das gilt seit dem 11.11.2026 auch für die Grenze der Kopplung (H3) und den Faktor des
Höhenwinds (H4); `--fest` misst mit den hinterlegten Werten.

## Akzeptanzregeln

Angenommen wird ein Stand, wenn gegenüber der Baseline bei T = 12 kn gilt: Recall je Seestation steigt oder bleibt gleich;
FPR steigt insgesamt um höchstens 10 Prozentpunkte; mittlere Vorlaufzeit ≥ 30 min; bei 14 kn sinkt der Recall nicht;
je Station und Windsystem liegen mindestens 10 Ereignistage vor. Fehlt nur der letzte Punkt, ist der Stand vorläufig: Er
wird committet, aber nicht aktiv gesetzt (`MODEL.active` bleibt `false`). Die 10 Ereignistage gelten je Windsystem einzeln
(Entscheid 11.11.2026): Ein System mit 10 Abenden kann für sich zur Aktivierung vorgeschlagen werden. Die letzte Zeile der
Ausgabe zeigt den Stand je System.

### Grenze der Stufe und Push am Vortag (seit 14.11.2026)

Ein Tag zählt fest ab «wahrscheinlich» (`FEST.cut` in `core/konstanten.js`), für Anzeige und Push am Vortag.
Eine Änderung an der Stufe oder an dieser Grenze wird angenommen, wenn gilt:

1. **Live (hart):** Der Recall des Live-Pushs («Upwind-Signal», bis v51 «Wind kommt»; «Am See erreicht») sinkt bei keiner Schwelle (12, 13, 14 kn)
   und in keinem Fenster.
2. **Vortag:** Bei der Einstellung des Besitzers (`users/simon.json`) sinkt der Recall nicht. Bei 12 und 14 kn darf ein Tag nur
   wegfallen, wenn der Live-Push ihn mindestens 30 min vor dem Wind am See erkennt. Jeder verlorene Tag steht mit Datum
   in `eval/ITERATIONEN.md`.
3. **Nutzen:** Die Fehlalarme sinken bei der Einstellung des Besitzers.
4. **Fallzahl:** Unter 10 foilbaren Tagen gilt das Ergebnis als vorläufig.

Vorrang bleibt: Ein verpasster Abend wiegt schwerer als ein Fehlalarm. Neu zählt, ob der Abend am Ende verpasst wird,
nicht nur, ob ihn die Prognose vom Vortag ankündigt.

Iterationen und Reviewer-Entscheide: `eval/ITERATIONEN.md`.
