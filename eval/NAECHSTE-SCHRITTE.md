# Nächste Schritte

Stand 11.11.2026 (v19), Windbild nachgeführt am 14.11.2026 (v36), App aufgeräumt am 9.12.2026 (v49). Verlauf und Zahlen:
`eval/ITERATIONEN.md`. Ideen: `eval/IDEEN.md`.

## Was läuft

- Kurzfristprognose 1–6 h (v56): Die Push-Action sichert jeden Modelllauf (`laeufe/`). Am 1. jedes Monats misst der
  Lernlauf (`joran-lernen.yml`, `eval/lernlauf.cjs`) die Varianten K1 und K1b und schaltet die bessere nach den Regeln in
  `eval/kurzfrist.cjs` selbst ein oder aus (Push bei jedem Wechsel). Danach meldet der Claude-Messlauf (06:34) den Stand.
  Stand 11.12.2026: nicht aktiv (K1 bei 12 kn 11–12 % besser als AROME, nötig 20 % gesichert; 9 von 10 Tagen mit Wind;
  in der Mitte zu vorsichtig, Prognose 69 %, beobachtet 94 %). Seit v57 strengere Regeln R2 und R3 (`eval/ITERATIONEN.md`).
  **1.4.2027:** Ist dann keine Variante aktiv, legt der Messlauf Simon den Entscheid vor, ob neue Merkmale oder eine
  neue Variante (z. B. K2) gebaut werden, mit Vorschlag und Zahlen (Simon, 11.12.2026).

- Die Action archiviert die Seemessung täglich (Branch `live`, Ordner `archive`). Seit v17 wird auch die Richtungstreue
  gespeichert; vorher blieb sie wegen eines Lesefehlers leer.
- Die App zeigt den Höhenwind (850 hPa, ICON-EU) mit Schichtung als Hinweis.
- Vorbereitet, aber nicht aktiv (`MODEL.active = false` in `core/modell.js`): Stationsfaktoren je Windsystem (Modell v2),
  Kopplung der Luftschichten für Chasseral-Signale (H3), Höhenwind in der Prognose (H4).
- Seit v18 bestimmt die Messung auch die Grenze von H3 und den Faktor von H4 je Block, rechnet mit 10 min Lieferverzug
  der Stationsdaten und mit der Sturmsperre vom See.

## Überprüfung Modell v2 (nicht mehr geplant)

Die geplante Aufgabe für den 28.12.2026 ist am 11.12.2026 gelöscht (Simon: «löschen, wenn sie keine neuen Erkenntnisse
bringt»). Gründe: Ereignistage am 11.12. bei 12 kn West 5, Bise 4, alle anderen 0 (nötig 10 je System; seit 11.11. ein
West-Tag dazu), eine Aktivierung war bis 28.12. also ausgeschlossen. Seit v52 bestimmen Upwind-Signale das Wort nicht
mehr; die Suche nach Stationsschwellen macht `eval/signalsuche.cjs` monatlich mit Such- und Prüfteil. Ein neuer
Holdout über die jüngsten Tage hätte der Kurzfristprognose ihre Testwochen genommen. Die Schritte bleiben als
Anleitung, falls je System 10 Ereignistage vorliegen.

1. Daten holen: `git fetch origin live`, dann `node eval/measure.cjs --T 12` (holt SwissMetNet selbst).
2. `eval/split.json` neu festlegen: Entwicklungstage bis zum Datum, das rund 80 % der Tage abdeckt, Holdout danach.
   Die Tage 6.–10.11.2026 waren schon Holdout und dürfen in die Entwicklung wandern; der neue Holdout sind die jüngsten Tage.
3. Archivprognosen und Höhenwind für den neuen Zeitraum nachladen (`eval/data/prognose_vortag.json` löschen und
   `node eval/prognose.cjs` laufen lassen; `eval/data/hoehenwind_icon_eu.json` über die Historical Forecast API erneuern).
   Danach `node eval/zeitversatz.cjs`: Es bringt die Zeit aller abgelegten Open-Meteo-Reihen in Ortszeit (Open-Meteo
   beschriftet eine ganze Reihe mit dem Versatz vom Abruf; über den Wechsel auf Sommer- oder Winterzeit liegt sonst eine
   Stunde daneben). Schon umgerechnete Dateien lässt es stehen.
4. Parameter neu bestimmen (`node eval/measure.cjs --fit`): alle Werte in `core/modell.js` eintragen (`MODEL.f`,
   `MODEL.kopplung.min`, `MODEL.hoehe.f`, `MODEL.fitted`). Messen bei 10, 12 und 14 kn. Den Lieferverzug mit
   `node eval/verzug.cjs` nachprüfen (heute 10 min).
5. Ereignistage je Windsystem zählen (letzte Zeile der Messung). Die Regel gilt je Windsystem einzeln (Entscheid
   11.11.2026). Liegen für West mindestens 10 vor: Aktivierung **nur für West** vorschlagen, mit Reviewer-Entscheid und
   einmaliger Holdout-Messung. Dafür braucht es einen Schalter je Windsystem (heute schaltet `MODEL.active` alles
   zusammen): Stationsfaktoren nur für West; H3 gehört zu Joran und Nord und bleibt aus; H4 wirkt auf jede Richtung und
   bleibt aus, bis es je Richtung belegt ist.
6. H3 und H4 an den neuen Tagen prüfen: Hat die Kopplung einen foilbaren Abend gesperrt? Hält der Faktor auf 850 hPa?
   Die Zeile «H3/H4 je Block» zeigt, was die Daten je Block hergeben.
7. Vor dem PR: `node eval/aufbau.cjs` und `node eval/selftest.cjs`. Version in `index.html` an allen Stellen hochzählen.
8. `node eval/bucht.cjs` laufen lassen und die Tabelle zu H-B1 bis H-B8 in `eval/IDEEN.md` nachführen (Befund, Urteil,
   Stand). Die App zeigt die Hypothesen seit v49 nicht mehr.
9. `node eval/windbild.cjs --pruefen` laufen lassen: rechnet `data/windbild.json` für die Sektion «Windbild» neu (nach
   Schritt 2, damit der neue Holdout ungelesen bleibt) und vergleicht mit `eval/schichten.cjs`. Die Datei kommt in den PR.
   Hat eine Lage aus der Vorlage (`eval/windbild.vorlage.json`, «fest») inzwischen genug Tage, dort eine Regel eintragen.
10. `node eval/windbild-stunde.cjs` laufen lassen (vorher `eval/data/stunde_prognose.json` löschen): Lage je Stunde
    aus der Prognose (Regler im Windbild) gegen die Messung Chasseral. Stand 13.11.2026 (16.10.–5.11.): Bise 94 %,
    West 65 %, Nordlage 60 %, Süd 0 % (als West). Trifft Süd inzwischen, «West oder Süd» in `stunde()` aufheben.
    Seit v26 rechnet die App die Kammprognose mal `regeln.kammFaktor` (2). `--kamm F` multipliziert zusätzlich: `--kamm 1.25` entspricht Faktor 2,5.
11. `node eval/lage-vorlauf.cjs --schreiben`, danach nochmals `node eval/windbild.cjs --pruefen` (übernimmt die Quoten in
    `data/windbild.json`). Prüfen: Schlägt die Mischregel des Reglers weiterhin Messung und Prognose allein? Passt τ noch
    (13.11.2026: 2,5 h)? Erkennt «max(Mischung, Modell)» an Ipsach ab 12 kn mindestens so viele Stunden wie das Modell?
12. `node eval/regel-e.cjs`, danach `node eval/joran-prognose.cjs`. Das Anhängen der Läufe von ICON-CH2 an
    `eval/data/joran_prognose.json` läuft seit 12.12.2026 wöchentlich in `.github/workflows/joran-archiv.yml` (montags,
    02:17 UTC, `--nur-holen`, zusammen mit dem Stationsarchiv `eval/data/stationen/`); das Archiv der API reicht nur 92
    Tage zurück. Prüfen, ob der letzte Lauf grün war und die Datei
    wächst (`git log eval/data/joran_prognose.json`). Joran-Typ aus den Markierungen (`jt:` in `eval/truth.json`) mit
    `joranType` vergleichen. `eval/data/stunde_prognose.json` (`eval/windbild-stunde.cjs`) wird weiterhin von Hand und
    ersetzend geholt: Ältere Läufe als 92 Tage gehen dort verloren.
13. `node eval/lage-faktor.cjs` und `node eval/lage-faktor.cjs --fest` (vorher `eval/data/prognose_vortag.json` und
    `stunde_prognose.json` neu laden): Lage-Faktor (`core.LAGE`, inaktiv). Recall darf in keiner Zeile sinken, auch
    nicht bei den Einstellungen der Nutzer (Stand 14.11.: bei 13 kn, Fenster Tag, geht der 2.11. verloren). Ist Südost
    auf dem Kamm (14.11.: Bise am See, Seemitte zu hoch) eine eigene Lage wert? Statt eines festen Faktors prüfen, ob
    ein Faktor auf die Spitze (stärkste Stunde) oder nur bei «Noch kein Wind» am Tag selbst besser trennt.
14. Grenze fest ab «wahrscheinlich» (v31) neu messen, Akzeptanz in `eval/README.md`. Ausnahme bisher nur der 22.10.
    (14 kn, Fenster Tag, Wind ab Fensterbeginn). Kommt ein zweiter verpasster Tag dazu, den Entscheid Simon vorlegen.
15. Bise am See im Windbild (v32): `node eval/windbild.cjs --pruefen` zählt, wo die Regel greift. Zusätzlich über das
    ganze Archiv zählen, wie oft Vingelz und Ipsach beide Bise ab `regeln.seeBiseMin` messen, während der Chasseral
    West, Süd oder Nordwest zeigt, und ob die Bise danach hielt. Bei der Einführung: 13 Werte, 10 davon am 14.11.
16. `node eval/kette.cjs`: Schlägt die Kette (Messung → Regeln → Prognose) die Prognose allein weiterhin bei +0 bis +3 h?
    Lagen nur vom See: Hat «fortgeschrieben 1 h» inzwischen auf Holdout und neuen Tagen einen Vorsprung (14.11.: nein)?
    Abendlage neben der Lage vom See (v36): Trifft sie bei Abweichung weiterhin deutlich öfter als die Lage vom See
    (14.11.: 71 gegen 15 %, 6 Tage)? Sonst die Anzeige wieder entfernen.
17. Weitere Seestationen (seit v47/v48 im Archiv, ab 29.11.2026): Biel Hafen, Mörigen, Twann, Erlach; Nidau Strandbad,
    Wingreis und La Neuveville, sobald sie Wind liefern (Stand 29.11.: keine Windwerte). Messen Wingreis oder La Neuveville,
    die Spots dort mit eigener Wahrheit prüfen (Entscheid Simon). Die Messung führt Erlach
    und Twann als Upwind-Stationen (`extra`, Werte aus dem Seearchiv). Prüfen: Vorlauf und Fehlalarme bei West (Erlach,
    Twann) und beim Front-Joran (Twann). Mörigen in `eval/bucht.cjs` aufnehmen (Biel Hafen und Nidau Strandbad sind seit v48 drin) (H-B1 Ast b Richtung Nidau,
    H-B3, H-B7). Mit genug Tagen auch in `eval/windbild.cjs` als gemessene Stützpunkte (`pt` in `LAKE_X`), dann stützen
    sie das Windbild. Ob eine Seestation je als Wahrheit zählt (heute nur Vingelz und Ipsach), entscheidet Simon.
18. Bericht mit Tabelle je Seestation und je Upwind-Station, PR auf `main`, nicht mergen.

## Aufräumen nach der Überprüfung (ab 28.12.2026)

Seit v49 rechnet die App wie der Push mit Faktor 1 und den Startwerten der Stationen. Das Modell v2 und alles, was nur
ihm dient, ist bis zur Überprüfung stehen geblieben. Wird dabei **nichts** davon aktiviert, kann weg (mit
`node eval/gleich.cjs --erlaubt …` und `node eval/measure.cjs` vor und nach dem Umbau):

- `MODEL` mit Stationsfaktoren, H3 (Kopplung) und H4 (Höhenwind in der Prognose) in `core/modell.js`, dazu `modelOf`,
  `modelF` und `hoeheOk` sowie die Zweige dafür in `core/messung.js` und `core/prognose.js`.
- `LAGE` (Lage-Faktor), `lageTag` und `eval/lage-faktor.cjs`; in `app/live.js` die Notiz «Lage-Faktor».
- `CAL` (Recall-Regel), `fitModel`, `calibrateStation`, `stationDayMax`, `isEv`, `evOf`, also das ganze Silo
  `kalibrierung`, und `--fit` in `eval/measure.cjs`.
- Die Einstellungen `k`, `kDir` und `st` (`DEF`, `merge`, `sanitizeCfg`, `kFor`, `users/simon.json`) und in
  `app/basis.js` das Erzwingen von Faktor 1.
- Die Einstellungen `dirs`, `spots` und `minH`: In der App seit v49 fest auf alle Richtungen, alle drei Spots und
  1 Stunde (`app/basis.js`). Im Kern hängen daran `dirOn`, die Filter in `core/prognose.js`, `core/see.js` und
  `core/messung.js`, `PUSH_FIELDS` und `sanitizeCfg`; in eval die Variante «Nachmittag ohne West» in `eval/gleich.cjs`.
  Am besten im selben Umbau wie der Punkt davor, weil beide `DEF`, `merge` und `sanitizeCfg` ändern. `DIRS` bleibt,
  es beschreibt die Windsektoren.
- Die Erweiterungsstationen, die erst mit einer Kalibrierung zählen (`extra`: Chaumont, La Chaux-de-Fonds,
  Bullet/La Frétaz, La Brévine, Courtelary; `extraSys` Joran in Neuchâtel), wenn sie bis dahin nicht verlässlich sind.

Wird ein Teil aktiviert (zum Beispiel Modell v2 nur für West), bleibt genau dieser Teil, der Rest kann trotzdem weg.

## Windbild: offen nach v35 (Simon, 14.11.2026: «für später»)

Ziel von Simon: die Prognose kurzfristig schlagen, Kette Messung → Regeln → Prognose. Stand und Zahlen: `eval/ITERATIONEN.md`, v35.

1. **Abendlage neben der Lage vom See.** Umgesetzt in v36 (`heute()`, `head()`; Zahlen in `eval/ITERATIONEN.md`, v36).
   Bei der nächsten Überprüfung mit `eval/kette.cjs` (letzter Abschnitt) nachmessen, vor allem auf neuen Tagen.
   Ursprünglicher Vorschlag: Seit v35 zeigt die Kopfzeile bei schwachem Chasseral «Jetzt: …» aus der
   Seemessung. Die Abendlage aus der Prognose steht nur noch im Regler. Reviewer (Runde 2): An 16 Vormittagsstunden
   (6 Tage), an denen v35 anders wählt, traf die Abendlage aus der Prognose 14/16, die Lage vom See 0/16. Vorschlag:
   bei einer Lage vom See zusätzlich «Abend: X (Prognose)», wenn die Fensterprognose abweicht. Nur Anzeige, messbar
   mit `eval/kette.cjs` (Soll 16–21 Uhr).
2. **«Jetzt» ohne gemessene Lage.** Misst nichts eine Lage, zeigt die Karte bei «jetzt» die Lage fürs Abendfenster
   («Heute: …»). Gegen die Lage der laufenden Stunde trifft das 31 %, die Prognose der Stunde 83 % (`eval/kette.cjs`,
   Gruppe «ohne», 41 Stunden, 10 Tage). Entscheid offen: Soll die Karte bei «jetzt» die laufende Stunde zeigen und die
   Abendlage nur in der Kopfzeile stehen?
3. **Führungszeit je Lage.** Heute gilt `FUEHRT` = 2 h für jede Lage vom Chasseral. Die lange Chasseral-Reihe seit 2010
   (`eval/lage-vorlauf.cjs`, Abschnitt 1) zeigt grosse Unterschiede: nach 6 h stimmt fortgeschrieben Bise 75 %, West
   68 %, Joran 65 %, Südost 32 %; Süd schon nach 1 h nur 60 % (Prognose rund 75 %). Eine Führungszeit je Lage aus der
   langen Reihe bestimmen und mit `eval/kette.cjs` gegen Holdout prüfen. Eine feinere Abstimmung je Stunde (1, 3, 6,
   12 h) ist am 14.11. verworfen worden: zu wenige Tage, bei 1, 3 und 6 h ist die Regel schon die beste Variante.

## Prognosespots: Biel statt Seemitte? (Simon, 12.12.2026)

Wunsch Simon: Die Prognosestufe soll je Stunde den stärksten Wert von Vingelz, Ipsach und Biel nehmen, nicht Seemitte,
weil in Seemitte niemand misst. Am 12.12. nicht umgesetzt: Das Tageskontingent von Open-Meteo war erschöpft, und die
Previous Runs API war in der Cloud-Umgebung gesperrt. Ohne Messung kein Tausch, denn er ändert Stufe, Push und Rückblick.

Was heute dagegen spricht:
- In der Stufe zählen Modellpunkte, keine Messstationen. Die Wahrheit kommt schon heute nur aus Vingelz und Ipsach.
- Ohne Seemitte geht der foilbare 17.10. verloren (v29 in `eval/ITERATIONEN.md`): Modelle an Ipsach 11 kn, in Seemitte
  13–14 kn, gemessen an Ipsach 11–15 kn.
- Biel Hafen liegt 1,6 km von Vingelz. In Modellen mit 1–2 km Gitter fällt der Punkt vermutlich in dieselbe Zelle wie
  Vingelz oder in die Nachbarzelle [Annahme, ungeprüft]. Dann wirkt der Tausch wie «Seemitte raus», und das ist verworfen.
- Was an Seemitte stört, ist bekannt: Bei Bise liegt der Punkt rund 40 % zu hoch (Fehlalarm 14.11.). Ein fester
  Abschlag hielt den foilbaren 2.11. nicht (v30).

Messplan:
1. Voraussetzungen: Host `previous-runs-api.open-meteo.com` in der Umgebung freigeben, Kontingent von Open-Meteo frei.
2. Modellzellen prüfen: Biel Hafen (47.133, 7.238, `cell_selection=sea`) für die vier Modelle abfragen und mit Vingelz
   vergleichen. Liegt Biel in mindestens drei Modellen in der Zelle von Vingelz, bringt der Punkt nichts Neues: Befund
   Simon vorlegen, bevor weitergemessen wird.
3. Vortagsprognosen (`_previous_day1`) der vier Modelle an Vingelz, Ipsach, Seemitte und Biel Hafen ab 16.10.2026 holen.
4. Stufe je Tag vergleichen: A = Vingelz, Ipsach, Seemitte (heute), B = Vingelz, Ipsach, Biel Hafen. Bei 12, 13 und
   14 kn, Fenster Abend und Tag, dazu `users/simon.json` (13 kn, Tag). Wahrheit wie heute (`lakeDay`, Vingelz und Ipsach).
5. Akzeptanz wie in v29 und v30: Der Recall darf in keiner Zeile sinken, auch nicht bei den Einstellungen der Nutzer.
   Prüffall ist der 17.10. Der erhoffte Gewinn sind weniger Fehlalarme wie am 14.11.
6. Getrennter Entscheid Simon: Soll Biel Hafen auch in der Wahrheit und in «Am See jetzt» zählen? Messwerte gibt es
   erst seit 29.11.2026.

Besteht B, im Code nachführen (`SPOTS[2]` trägt heute mehr als die Stufe):
- `core/konstanten.js`: `SPOTS` und `DEF.spots`. Seemitte bleibt als eigener Punkt für den Höhenwind (`fetchHoehe`) und
  den Druck am See (`fetchJura`, `eval/joran-prognose.cjs`).
- `core/modell.js`: `LAGE` senkt bei Bise `mit`. Neu messen oder streichen.
- `push/laeufe.cjs`: Das Archiv der Läufe speichert je Spot. Biel kommt als neuer Schlüssel dazu, `mit` bleibt in den
  alten Tagesdateien.
- `users/simon.json` (`spots`), `eval/selftest.cjs`, `eval/windbild-stunde.cjs`, `eval/lage-faktor.cjs`.
- Texte: Erklärungen in `index.html`, `README.md`, `PRODUCT.md`. Version hochzählen.

Besteht B nicht: Den Erklärtext in `index.html` präzisieren («der stärkste der drei Modellpunkte … in Seemitte misst
niemand»), damit «Spot» nicht als Messstation gelesen wird.

## Wartet auf mehr Daten

| Thema | Braucht | Erwartet |
|---|---|---|
| Modell v2 für West aktivieren | 10 West-Abende (11.12.2026: 5, ein Tag pro Monat dazu) | frühestens Frühling 2027 |
| Bise: eigener Faktor, Fehlalarme senken | 10 Bise- oder Nord-Abende (heute 1) | Sommer 2027 |
| Lage-Faktor aktivieren (`core.LAGE`, `node eval/lage-faktor.cjs`): Bise senkt Seemitte, Nordlage hebt Ipsach | Recall in jeder Zeile und jeder Nutzer-Einstellung unverändert (heute nicht erfüllt: 2.11. bei 13 kn, Tag); Nordlage 10 Tage (heute 2). Vor der Aktivierung Kammprognose überall übergeben: Push-Lauf (`fetchAll` mit `jura`) | offen |
| Joran: Faktoren, H3 im Sommer prüfen, Drehung Vingelz/Ipsach (`node eval/joran.cjs`) | 10 Joran-Episoden (heute 1) | Juni bis Juli 2027 |
| Taubenlöchler | Markierungen `tl:` in `eval/truth.json` und Abende mit Nord/Bise am See | offen |
| Bieler Bucht: Joran-Äste, Taubenloch, Nordlage, Seewind (H-B1 bis H-B8 in `eval/IDEEN.md`, `node eval/bucht.cjs`) | Joran-Episoden je Typ, Nordlage-Abende, Seemessung im Sommer | Sommer 2027 |
| Joran in der Prognose: Kamm-Schwelle und Druckzeichen kalibrieren (`node eval/joran-prognose.cjs`) | 15–20 Abende mit Regel E im Archiv der Läufe (heute 7) | Sommer 2027 |
| Lernende Prognose: K3 mit Schichtung (eingefroren 12.12.2026, v62) besteht R1–R5? Der Lernlauf prüft monatlich (`node eval/kurzfrist.cjs --T 12`) | unabhängige Wochen ab 14.12.2026; R1 braucht 10 Tage mit Wind und 40 foilbare Stunden je Vorlaufgruppe | laufend, frühestens Februar 2027 |
| Schichtung und Joran-Zeichen der Modelle am See prüfen (`eval/IDEEN.md`, Kurzfristprognose Punkt 7) | 10 Joran-Episoden mit Seemessung (heute 1) | Sommer 2027 |
| Südost: eigene Werte am See statt der Schätzung (heute 3 Tage) | 4 Tage Südost auf dem Chasseral | laufend |
| H4: Grenze je Windrichtung | mehr Abende je Richtung; echte Vortagesprognose auf 850 hPa | laufend |

## Offene Entscheide (Simon)

- Entschieden am 11.11.2026: Die Regel «10 Ereignistage» gilt je Windsystem einzeln. Simon hat den Entscheid delegiert;
  er lässt sich jederzeit umstossen. Aktiviert wird weiterhin nur über einen PR und Simons «merge».
- Markierungen ablegen: Simon nennt foilbare Tage, Claude trägt sie in `eval/truth.json` ein (Format in
  `eval/README.md`). Sie gehen der automatischen Wahrheit vor. Vor allem Joran- und Taubenlöchler-Abende helfen.

## Technische Restpunkte

- Der Lieferverzug (10 min) ist aus 18 Push-Tagen bestimmt, an denen mehrere App-Versionen liefen. Seit dem 29.10.
  trifft er an allen sieben Tagen auf 10 min genau.
- In H4 bleibt die Grenze «durchmischt ab 4 K je km» (2 m bis 850 hPa) fest; je Block bestimmt wird nur der Faktor.
- Die Vorlaufzeit ist an Tagen, an denen es schon vor dem Zeitfenster weht, wenig aussagekräftig.
- Hinweis «In La Chaux-de-Fonds ist der Druck … als in Neuchâtel» (`app/live.js`, Joran-Zeichen, nur live) erscheint nie:
  La Chaux-de-Fonds liefert keinen QFF (seit 2020 kein Wert), die Bedingung verlangt ihn. Mit QNH ginge es; `parseSMN`
  liest QNH heute nicht. Eigene App-Änderung, erst wenn der Hinweis gebraucht wird (`eval/joran-druck.cjs`: der Druck
  Jura gegen See kündigt den Joran allein nicht an).
- Höhenwind-Archiv: ICON-CH2 liefert keine Druckflächen, Previous Runs auch nicht. Die Auswertung nutzt die jüngsten
  Läufe von ICON-EU und ist damit eher zu günstig.
