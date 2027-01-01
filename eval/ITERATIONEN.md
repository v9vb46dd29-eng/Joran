# Iterationslog Prognosemodell (Branch opt/modell)

Massstab ist die Baseline: `main` auf Commit 6efe43b (10.11.2026), gesichert als Branch `baseline-2026-11-10`.
Der Tag liess sich aus der Arbeitsumgebung nicht pushen (nur Branches möglich); der Besitzer hat den Branch als Ersatz gewählt.

## Stand 10.11.2026: Bestandsaufnahme

### Was schon besteht (aus opt/upwind, opt/v14, opt/joran-typ, alles in main)

- Archiv: Die Action legt die Seemessung als `archive/JJJJ-MM-TT.json` im Branch `live` ab. 27 Tagesdateien, 15.10. bis 10.11.2026.
- Messskript `eval/measure.cjs` mit Selbsttest. Es vergleicht Peirce-Regel und Recall-Regel je Upwind-Station und Windsystem.
  Die Schwelle T kommt bisher aus `users/simon.json` und ist kein Parameter. Eine Auswertung pro Seestation fehlt,
  ebenso Holdout und zeitliche Kreuzvalidierung (bisher fester Schnitt 60/40).
- Recall-Regel in `core.js` vorbereitet, aktiv bleibt `CAL.rule = "pss"`. Reviewer-Entscheid vom 16.10.: ABLEHNEN, weil damals
  kein Archivtag im Abendfenster lag.
- `eval/truth.json` gibt es nicht. Es liegen keine Markierungen im Repo.

### Wahrheit aus dem Archiv (Fenster Abend 16–21, minH 1 h, Vingelz oder Ipsach)

| Schwelle | bekannte Tage | foilbar | ruhig | foilbare Tage |
|---|---|---|---|---|
| 12 kn | 26 | 5 | 21 | 17., 21., 23., 24., 25.10. |
| 14 kn | 26 | 4 | 22 | 21., 23., 24., 25.10. |

Der 15.10. ist unbekannt (zu wenige Werte). Nach der Richtung am See: 4 Tage West, 1 Tag Bise. Kein Joran- und kein
Taubenlöchler-Tag, soweit das ohne Upwind-Daten erkennbar ist [OFFEN: Zuordnung mit Stationsdaten prüfen].

### Beobachtungen

- `push/state.json` zeigt die Push-Nachricht «Wind kommt — Messung» am 31.10. sowie am 1., 2., 3. und 4.11. Alle fünf Abende
  waren am See ruhig. Das sind fünf Fehlalarme in elf Tagen [OFFEN: mit Stationsdaten nachspielen, welche Station auslöste].
- Am 1.11. meldete die App zusätzlich «Am See: 12 kn erreicht». Der Wert hielt keine Stunde, der Abend zählt als ruhig.
- Die letzten rund 20 % der Tage (6.–10.11.) enthalten keinen foilbaren Abend. Der Recall ist im Holdout nicht messbar.
- Die Datenhosts waren zuerst gesperrt; der Besitzer hat sie in den Netzwerkeinstellungen freigegeben.

### Datenquellen: Kosten und Nutzen

| Quelle | Nutzen | Kosten | Entscheid |
|---|---|---|---|
| Seearchiv im Branch `live` (meteoBase über die Action) | einzige Wahrheit, 27 Tagesdateien seit 15.10. | keine, läuft schon | genutzt |
| meteoBase rückwirkend | würde die Wahrheit bis 1.1. füllen | Diagrammdaten nur 24 h und mit Schlüssel geschützt | nicht möglich [OFFEN] |
| SwissMetNet `t_recent` + `t_now` | 10-min-Werte aller 12 Upwind-Stationen ab 1.1.2026 | frei, 12 Abrufe je Messlauf, Cache lokal | genutzt |
| Open-Meteo Previous Runs (archivierte Prognosen) | Prognose-Stufe der App nachspielen | frei, aber Tageskontingent am 10.11. erschöpft | nicht gemessen [OFFEN] |
| Neue Upwind-Stationen | mehr Vorlauf bei Bise oder Joran | je Station ein Abruf pro Refresh, dazu Pflege | nicht aufgenommen: Mit 1 Bise- und 0 Joran-Abenden lässt sich keine Station prüfen |
| Ersatzwahrheit aus Nachbarstationen vor dem 16.10. | mehr Tage | wäre aus 26 Tagen abgeleitet und damit zirkulär | verworfen |

Die Wahrheit reicht deshalb vom 16.10. bis 10.11.2026: 26 auswertbare Tage, alle automatisch, keine Markierung, keine Abweichung.

### Baseline, nachgespielt (T = 12 kn, Entwicklungstage 16.10.–5.11.)

- Alle 5 foilbaren Abende erhielten ein Live-Signal vor Beginn. An 12 der 16 ruhigen Abende kam ebenfalls eines (FPR 0.75).
- Auslöser der Fehlalarme: Grenchen und Wynau bei Bise an 7 Abenden (29.10.–4.11., See höchstens 8–14 kn), Chasseral an 3,
  Cressier an 1, Grenchen spät am 19.10. Das Nachspielen trifft die fünf echten Fehl-Pushes vom 31.10. bis 4.11.
- Vingelz hatte bei 12 kn keinen foilbaren Abend, alle fünf fanden an Ipsach statt. Bei West mass der See rund doppelt so
  viel wie Cressier und Neuchâtel, bei Bise etwa gleich viel wie Grenchen.
- Der Bise-Abend vom 17.10. (Ipsach 15 kn aus NNO) wurde nur vom Chasseral gemeldet. Grenchen und Wynau blieben still.

## Hypothesen

### H1: Stationsfaktor je Windsystem aus der Seemessung, unzuverlässige Stationen zählen nicht (Commit ff6eeac)

Idee: Die Stationsschwelle ist T × Faktor. Der Faktor ist der höchste Wert, mit dem die Station über 8/10/12/14 kn gemeinsam
85 % der foilbaren Abende rechtzeitig meldet, davon 90 %. Stationen über 30 % Fehlalarmen oder ohne solchen Faktor lösen keinen
Push aus. Kosten: keine neue Datenquelle, ein Parametersatz in `core.js`. Nutzen: Schwellen passen zu jeder Einstellung.

Messung (`node eval/measure.cjs --offline --T 12`, Kreuzvalidierung): 12 kn Recall Ipsach 1.00 → 1.00, FPR 0.75 → 0.75,
Vorlauf 101 → 101 min; 14 kn Recall 0.75 → 0.75, FPR 0.58 → 0.42. Bei 10 kn stieg die FPR von 0.78 auf 0.89.

Reviewer Runde 1: **ANNEHMEN, vorläufig.** Keine Regel verletzt, aber: Mit den Parametern aller Entwicklungstage fallen
Grenchen und Wynau weg, bei 10 kn blieben der 1. und 2.11. ohne Push (Recall 1.00 → 0.75). Bullet/La Frétaz erhielt aus drei
Tagen den Faktor 0.32. Beides widerspricht dem Vorrang verpasster Abende. Als eigene Regel **verworfen**, in H2 überarbeitet.

### H2: Modell v2 – wie H1, aber keine Station wird stummgeschaltet (Commits 57fae30, 11370b8, 66caa94)

Änderungen gegenüber H1: mindestens 4 Ereignistage; Faktor mindestens das 0.5-Fache des Startwerts; eine Station, die heute
Push auslöst, behält Startwert und Push, wenn sich kein brauchbarer Faktor findet, und bekommt nie eine höhere Schwelle;
Erweiterungsstationen zählen nur mit brauchbarem Faktor; eine eigene Kalibrierung im Rückblick geht vor; für den
Taubenlöchler zählen nur Abende mit Nord oder Bise am See.

Parameter aus den Entwicklungstagen (`node eval/measure.cjs --offline --fit`, hinterlegt in `core.MODEL.f`):
West: Cressier 0.81, Neuchâtel 0.81, La Brévine 0.86, La Chaux-de-Fonds 0.72, Chaumont 0.63; Süd: Payerne 0.63.
Kein brauchbarer Faktor: Grenchen/Bise (FPR 0.67), Wynau/Bise (FPR 0.35). Kein Eintrag: Joran, Taubenlöchler, Nord, Südost.

| Messung | Schwelle | Recall See | FPR See | Vorlauf | Fälle EV/NEV |
|---|---|---|---|---|---|
| Kreuzvalidierung (`--T 12`) | 12 kn | 1.00 → 1.00 | 0.75 → 0.75 | 101 → 101 min | 4/12 |
| Kreuzvalidierung | 14 kn | 0.75 → 0.75 | 0.58 → 0.58 | 86 → 86 min | 4/12 |
| Anpassung (`--teil anpassung`, zu günstig) | 12 kn | 1.00 → 1.00 | 0.75 → 0.75 | 106 → 122 min | 5/16 |
| Anpassung | 14 kn | 0.75 → 1.00 | 0.53 → 0.59 | 86 → 119 min | 4/17 |
| Holdout (`--teil holdout`, einmal, `eval/HOLDOUT.txt`) | 12 und 14 kn | – → – | 0.00 → 0.00 | – | 0/5 |

Reviewer Runde 2 (57fae30): **ANNEHMEN, vorläufig.** Keine blockierenden Defekte; inaktiv 40'320 Vergleiche gegen die
Baseline ohne Abweichung, aktiviert geht kein Baseline-Signal verloren. Hinweise übernommen: Startwert als Obergrenze,
eigene Kalibrierung geht vor, Taubenlöchler nur bei Nord/Bise am See.

Reviewer Runde 3 (11370b8): **ANNEHMEN, vorläufig.** Keine Regel verletzt, keine blockierenden Defekte. Eine Aktivierung
kann keinen bisherigen Push entfernen, das Risiko liegt allein bei den Fehlalarmen. Die Kreuzvalidierung belegt aber keinen
Nutzen: Alle West-Abende liegen im ersten Testblock, dessen Trainingsteil keinen enthält. Danach wurde nur noch der Wortlaut
einer Ausgabezeile geändert (66caa94), dann der Holdout einmal gemessen.

**Status: vorläufig.** `MODEL.active` bleibt `false`, die App rechnet wie die Baseline. Aktivieren: `MODEL.active = true`.

### Nicht weiterverfolgt

- Chasseral nicht mehr Push-fähig: drei Fehlalarme weniger, aber der Bise-Abend vom 17.10. wäre verpasst worden.
- Grenchen und Wynau mit höherem Bise-Faktor: Die Bise-Abende lagen am See bei 10–14 kn, also an der Schwelle. Kein Faktor
  trennt sie; bei 10 kn waren der 1. und 2.11. foilbar.
- Bestätigung durch die Seemessung vor dem Push: nähme dem Joran den Vorlauf.

## Entscheidungen und Annahmen

- Baseline als Branch statt Tag (Tag-Push aus der Arbeitsumgebung gesperrt), mit dem Besitzer abgesprochen.
- Workflow nicht geändert: Das Archivieren läuft seit dem 16.10. fehlerfrei und abgefangen.
- Die Baseline ist die App, wie sie für den Besitzer rechnet: `users/simon.json` ohne eigene Stationsschwellen, also Startwerte.
- Aufteilung fest in `eval/split.json`: Entwicklung 16.10.–5.11., Holdout 6.–10.11.
- Gesamtmodell = Live-Signal (Upwind-Stationen und Regel E). Die Prognose-Stufe ist nicht gemessen [OFFEN].
- Die Vorlaufzeit ist kaum aussagekräftig: An den West-Abenden wehte es schon vor 16 Uhr, der Beginn ist der Fensteranfang
  und das Signal kommt beim ersten Prüfschritt um 14 Uhr. Das gilt für Baseline und Modell gleich [OFFEN].
- Das Nachspielen rechnet ohne Lieferverzug von SwissMetNet und ohne Sturmsperre vom See.
- Die Regel «höchstens +10 Punkte FPR» ist bei einer Baseline-FPR von 0.75 kaum zu verletzen.
- `core.js`: Datums-Formatierer werden einmal angelegt (gleiches Ergebnis, das Nachspielen braucht sonst mehrere GB Speicher).

## Ausblick: Wann reichen die Ereignistage?

Gefordert sind 10 Ereignistage je Station und Windsystem. Stand bei 12 kn: West 4, Bise 1, alle anderen 0 in 3.7 Wochen.

- West: bei gleicher Häufigkeit etwa 6 weitere Wochen, also gegen Ende Dezember 2026.
- Bise: bei einem Abend in 3.7 Wochen rund 33 Wochen, eher Sommer 2027.
- Joran: Regel E schlug 2026 an 27 Abenden an, davon 23 zwischen April und September. Zehn foilbare Joran-Abende sind
  frühestens im Juni oder Juli 2027 zu erwarten, in rund 30 bis 35 Wochen.
- Taubenlöchler, Süd, Südost, Nord: bisher kein Abend. Für diese Zellen ist die Regel vielleicht nie erfüllbar; sie braucht
  einen Entscheid, etwa nur West, Bise und Joran zu verlangen.
- Markierungen in `eval/truth.json` (vor allem `tl:` und `sys:`) beschleunigen die Zuordnung, ersetzen aber keine Abende.

## Lagebild nach Luftschichten (10.11.2026, Auswertung ohne Modelländerung)

Anstoss des Besitzers: Das Modell soll verstehen, wie sich der Wind in der Bieler Bucht je Lage verhält, und dafür Winde aus
verschiedenen Höhen nutzen. `node eval/schichten.cjs --T 12` wertet die Entwicklungstage aus (8–22 Uhr, 1614
Zehnminutenwerte): Wind auf Kammhöhe (Chasseral, 1594 m), am Jurasüdfuss (Cressier, 431 m) und die Temperaturabnahme
dazwischen als Mass, ob die Schichten gekoppelt sind (unter 4 K je km = stabil). Der Holdout bleibt unberührt.

| Lage auf dem Chasseral | Schichtung | Tage | Kamm | Cressier | Ipsach (Anteil ≥ 12 kn) | Vingelz (Anteil ≥ 12 kn) |
|---|---|---|---|---|---|---|
| West | gemischt | 5 | 20 kn | 11 kn SW | 18 kn (74 %) | 8 kn (15 %) |
| West | stabil | 2 | 14 kn | 0 kn | 2 kn (0 %) | 2 kn (0 %) |
| Südwest | gemischt | 5 | 20 kn | 11 kn SW | 18 kn (85 %) | 10 kn (44 %) |
| Südwest | stabil | 4 | 16 kn | 1 kn | 2 kn (0 %) | 2 kn (0 %) |
| Süd | gemischt | 4 | 33 kn | 9 kn SW | 16 kn (63 %) | 11 kn (38 %) |
| Ost (Bise) | gemischt | 9 | 22 kn | 9 kn NO | 8 kn (5 %) | 8 kn (11 %) |
| Nordost (Bise) | gemischt | 3 | 16 kn | 11 kn NO | 8 kn (6 %) | 9 kn (28 %) |
| Nord | gemischt | 3 | 25 kn | 5 kn | 8 kn (31 %) | 6 kn (0 %) |
| Nordwest | gemischt | 5 | 17 kn | 3 kn | 5 kn (27 %) | 5 kn (4 %) |
| Nordwest | stabil | 3 | 14 kn | 1 kn | 1 kn (0 %) | 1 kn (0 %) |

Was sich zeigt (wenige Tage je Zeile, die Zehnminutenwerte eines Tages hängen zusammen, also Hinweise und keine Belege):

- **Kopplung entscheidet.** Bei gleichem Höhenwind aus West oder Südwest misst Ipsach 18 kn, wenn die Luft durchmischt ist,
  und 2 kn bei stabiler Schichtung. Der Höhenwind allein sagt nichts, erst zusammen mit der Schichtung.
- **West:** Ipsach erreicht rund 0.9 des Kammwinds und das 1.7-Fache von Cressier. Vingelz liegt im Windschatten und
  bekommt nur 0.4 bis 0.6 von Ipsach.
- **Bise:** Der See misst etwa 0.8 des Winds am Jurasüdfuss und bleibt meist unter 12 kn. Vingelz ist hier gleich stark
  oder stärker als Ipsach.
- **Nordlage (17.10.):** 25 kn aus Nord auf dem Kamm, am Jurasüdfuss fast nichts, Ipsach 13 kn aus Nordost. Diese Lage sieht
  nur der Chasseral; keine Station der unteren Schicht kündigt sie an.
- **Chasseral-Signale:** Die drei Fehlalarme (16., 20., 27.10.) fielen auf 2.1, 3.7 und 1.1 K je km, die zwei Treffer
  (17., 25.10.) auf 6.1 und 7.7 K je km.

### H3: Kopplung der Luftschichten als Bedingung für Chasseral-Signale (Commits 5742fb9 und Folgecommit)

Ein Signal vom Chasseral zählt nur, wenn die Temperatur von Cressier (431 m) bis zum Chasseral (1594 m) um mindestens
4 K je km abnimmt. Fehlt eine Temperatur, zählt das Signal. Teil von Modell v2, also nicht aktiv. Kosten: keine neue
Datenquelle. Der Grenzwert ist fest und stammt aus dem Lagebild aller Entwicklungstage; er wird in der Kreuzvalidierung
nicht je Block neu bestimmt, der Gewinn bei der FPR ist deshalb nicht unabhängig gemessen.

| Messung | Schwelle | Recall See | FPR See | Vorlauf | Fälle EV/NEV |
|---|---|---|---|---|---|
| Kreuzvalidierung (`--T 12`) | 12 kn | 1.00 → 1.00 | 0.75 → 0.67 | 101 → 101 min | 4/12 |
| Kreuzvalidierung | 14 kn | 0.75 → 0.75 | 0.58 → 0.50 | 86 → 86 min | 4/12 |
| Anpassung (zu günstig) | 12 kn | 1.00 → 1.00 | 0.75 → 0.63 | 106 → 122 min | 5/16 |
| Anpassung | 14 kn | 0.75 → 1.00 | 0.53 → 0.53 | 86 → 119 min | 4/17 |
| Holdout, zweiter Lauf (vom Besitzer freigegeben, `eval/HOLDOUT.txt`) | 12 und 14 kn | – → – | 0.00 → 0.00 | – | 0/5 |

Die Sperre entfernt die Fehlalarme vom 16. und 27.10. Am 20.10. steigt der Wert nach zehn Minuten über 4 K je km, der
Fehlalarm kommt nur später (erwartet waren drei Fehlalarme weniger, gemessen sind zwei).

Reviewer (5742fb9): **ANNEHMEN, vorläufig.** Keine Regel verletzt, keine blockierenden Defekte, inaktiv 4410
`nowcast`-Schritte ohne Abweichung zur Baseline. Der Recall ist robust (Grenzwerte von 3 bis 6 K je km verpassen keinen
Abend), der Grenzwert selbst ist mit vier Chasseral-Tagen schwach belegt. Vor dem Aktivieren fehlen die riskanten Lagen:
Bise oder Nordlage unter einer Inversion (am 17.10. meldete nur der Chasseral), Joran im Sommer, Inversion mit Durchbruch
[OFFEN]. Als Test taugen erst Tage nach dem 10.11. Nach dem Entscheid kam nur eine Absicherung in `lapseRate` dazu
(fehlende Bezugsstation), danach der Holdout-Lauf.

Weitere Höhenquelle: Modellwind auf 850 und 700 hPa über Open-Meteo (frei, ohne Schlüssel). Nutzen: Höhenwind als Prognose
für den nächsten Tag statt nur als Messung. Kosten: ein zusätzlicher Abruf je Refresh. Am 10.11. nicht prüfbar, das
Tageskontingent war erschöpft [OFFEN].

## 11.11.2026: Höhenwind aus dem Modell und Prognose-Stufe (Auswertung, keine Modelländerung)

Open-Meteo antwortete wieder. Alles auf den Entwicklungstagen (16.10.–5.11., 21 Tage), der Holdout bleibt unberührt.

### Datenquellen: Kosten und Nutzen

| Quelle | Befund | Entscheid |
|---|---|---|
| Open-Meteo Previous Runs, 10 m, 24 h Vorlauf (vier Modelle der App) | verfügbar, in `eval/data/prognose_vortag.json` abgelegt | genutzt: Prognose-Stufe ist jetzt messbar |
| Wind auf 850/700 hPa von ICON-CH2 | im Archiv leer; Previous Runs kennt keine Druckflächen | nicht nutzbar |
| Wind auf 850/700 hPa von ICON-EU und ECMWF IFS (Historical Forecast) | verfügbar, in `eval/data/hoehenwind_*.json` | genutzt für die Auswertung. Es sind aneinandergereihte jüngste Läufe, also eher zu günstig gegenüber einer echten Vortagesprognose |
| In der App: ein Abruf mehr je Refresh (ICON-EU, Punkt Seemitte, 850 hPa und 2 m) | siehe H4 | noch nicht eingebaut |

### Prognose-Stufe der App nachgespielt (`node eval/prognose.cjs --T 12 --offline`)

| Schwelle | Recall | FPR |
|---|---|---|
| 10 kn | 1.00 (8/8) | 0.69 (9/13) |
| 12 kn | 1.00 (5/5) | 0.50 (8/16) |
| 14 kn | 1.00 (4/4) | 0.35 (6/17) |

Die Prognose am Vortag kündigte jeden foilbaren Abend an. Alle acht Fehlalarme bei 12 kn fielen auf Bise-Tage (19.10. und
29.10.–4.11.): Die Modelle sehen bei Bise mehr Wind auf dem See, als ankommt. Damit ist die Prognose-Stufe nicht mehr [OFFEN].

### Höhenwind plus Schichtung (`node eval/hoehenwind.cjs --T 12`)

Merkmal je Tag: Mittel 14–20 Uhr des Winds auf 850 hPa (rund 1500 m), gezählt nur bei durchmischter Luft
(Temperaturabnahme 2 m → 850 hPa mindestens 4 K je km). Verglichen mit dem Modellwind auf 10 m und auf 700 hPa.

| Merkmal (ICON-EU, 12 kn) | Grenze ohne verpassten Abend | FPR auf allen 21 Tagen | Zeitlich geprüft: Recall, FPR |
|---|---|---|---|
| Wind 10 m | 3.1 kn | 0.69 | 1.00, 0.83 |
| Wind 850 hPa | 13.8 kn | 0.50 | 1.00, 0.75 |
| Wind 700 hPa | 6.6 kn | 0.81 | 1.00, 0.92 |
| Wind 850 hPa, nur gekoppelt | 13.8 kn | 0.25 | 1.00 (4/4), 0.42 (5/12) |

Mit ECMWF IFS ergibt das gekoppelte Merkmal dieselben Werte (0.25 und 0.42). Bei 14 kn: FPR 0.12 auf allen Tagen.
«Zeitlich geprüft» heisst: Grenze aus früheren Tagen (Blöcke wie in `eval/measure.cjs`), 90 % davon, gemessen auf späteren.

- Der Wind auf 850 hPa trennt besser als der Modellwind auf 10 m, aber erst zusammen mit der Schichtung deutlich.
- 700 hPa hilft nicht; diese Schicht liegt zu hoch über dem Jura.
- Die verbleibenden Fehlalarme sind wieder Bise-Tage (30.10., 1. und 2.11. mit 24–34 kn auf 850 hPa, See 10–14 kn) und der
  22.10. Bei West kommt rund 0.8 des 850-hPa-Winds in Ipsach an, bei Bise rund 0.4.

### Kandidat H4 (noch nicht gebaut): Höhenwind und Schichtung in der Prognose-Stufe

Die Prognose zählt einen Abend nur, wenn zusätzlich der Wind auf 850 hPa bei durchmischter Luft über einer Grenze liegt, die
von der Windrichtung abhängt (West anders als Bise). Kosten: ein zusätzlicher Abruf je Refresh in App und Action (ICON-EU),
ein Merkmal mehr in `core.summarize`, Messung der Prognose-Stufe in `eval/measure.cjs`. Nutzen nach der Auswertung: FPR der
Prognose bei 12 kn von 0.50 auf rund 0.25, ohne verpassten Abend. Vorbehalt: 21 Tage, 5 Abende, kurze Vorlaufzeit der
Archivdaten, kein Joran. Der Einbau ändert `core.summarize`, `index.html` und `push/check.cjs` und braucht den
Build-Review-Loop; er steht noch aus.

### Geprüft und nicht weiterverfolgt: Korrekturfaktor für Bise in der Prognose

Die App kennt einen Korrekturfaktor je Windrichtung (`kDir`). `node eval/prognose.cjs --T 12 --bise 0.75 --offline`:
FPR 0.50 → 0.06, aber Recall 1.00 → 0.80. Der Abend vom 17.10. (Nordlage, Ipsach 15 kn) ginge verloren, schon bei
Faktor 0.85. Das widerspricht dem Vorrang verpasster Abende. Bei 10 und 14 kn bliebe der Recall bei 1.00.

### H4: Höhenwind und Schichtung in der Prognose-Stufe (11.11.2026, vorläufig, nicht aktiv)

Gebaut: `core.fetchHoehe` (ein Abruf ICON-EU, Punkt Seemitte), `core.hoeheDay` (Mittel von 2 h vor dem Zeitfenster bis
zu dessen Ende), `core.hoeheOk` (Wind auf 850 hPa bei durchmischter Luft mindestens 1.1 × T). Die App zeigt den Höhenwind
als Hinweis. Die Regel wirkt nur mit aktivem Modell; die Action ruft den Höhenwind nicht ab, der Push-Lauf wird nicht
langsamer. `eval/measure.cjs` misst neu auch die Prognose-Stufe (Zeile «Prognose am Vortag»).

Kosten: ein Abruf mehr je Refresh in der App. Nutzen: Lagebild für jede Windlage; in der Messung deutlich weniger
Fehlalarme der Prognose. Der Faktor 1.1 ist fest und stammt aus allen Entwicklungstagen, der Gewinn ist also nicht
unabhängig gemessen; die Höhendaten haben kurze Vorlaufzeit.

| Kreuzvalidierung, Prognose am Vortag | Recall Baseline → neu | FPR Baseline → neu | Fälle EV/NEV |
|---|---|---|---|
| 10 kn | 1.00 → 1.00 | 0.78 → 0.22 | 7/9 |
| 12 kn | 1.00 → 1.00 | 0.58 → 0.25 | 4/12 |
| 14 kn | 1.00 → 1.00 | 0.50 → 0.25 | 4/12 |

Dazu behoben: Die Richtungstreue der Seestationen wurde nie gespeichert, weil meteoBase das Prozentzeichen als `&#037;`
schreibt. Ab jetzt steht sie im Archiv; sie wird für die Auswertung der Joran-Drehung gebraucht.

Der Holdout wurde für H4 nicht gemessen: Für die Tage 6.–10.11. sind keine Höhendaten abgelegt, und es gab dort keinen
foilbaren Abend.

Reviewer (19539c4): **ANNEHMEN, H4 vorläufig.** Keine blockierenden Defekte; Push und Bewertung verhalten sich wie v16,
der Holdout blieb unberührt. Der Faktor 1.1 ist knapp: Die Grenze liegt bei 13.2 kn, der schwächste foilbare Abend
(17.10.) hatte 14 kn auf 850 hPa. Zeitlich geprüft liegt die FPR bei 0.42 statt 0.25. Vor dem Aktivieren je Block
bestimmen und mit echten Vortagesläufen messen. Übernommene Hinweise: `hoeheDay` verträgt fehlende Felder, der Höhenwind
wird im Browser zwischengespeichert, Texte zu «knapp», «sehr wahrscheinlich» und «Wann?» präzisiert.

## 11.11.2026, zweiter Teil: Messung näher an der Wirklichkeit, H3/H4 je Block (v18)

Auftrag des Besitzers: Entscheid zur 10-Tage-Regel eintragen, H3 und H4 je Block bestimmen, Lieferverzug und Sturmsperre ins
Nachspielen, Markierungen einlesbar machen, Texte im Dashboard. Das Modell bleibt inaktiv, Push und Bewertung der App
ändern sich nicht. Der Holdout wurde nicht angefasst.

### Entscheid: 10 Ereignistage je Windsystem einzeln

Der Besitzer hat den Entscheid delegiert. Die Regel gilt je Windsystem einzeln: Ein System mit 10 Abenden kann für sich zur
Aktivierung vorgeschlagen werden. Begründung: Süd, Südost und Taubenlöchler hatten in 3.7 Wochen keinen Abend und würden
West sonst auf unbestimmte Zeit blockieren. Die Messung zeigt den Stand je System in der letzten Zeile (heute: West 4,
Bise 1, bereit keines). Kosten: Eine Aktivierung je System braucht einen Schalter je System, der noch fehlt.

### Lieferverzug der Stationsdaten (`node eval/verzug.cjs`)

Die echten Zeiten der Nachricht «Wind kommt — Messung» stehen in der Git-Geschichte von `push/state.json` (18 Tage). Das
Nachspielen der Baseline trifft sie je nach angenommenem Verzug so:

| Verzug | Treffer auf 10 min genau | Median der Abweichung |
|---|---|---|
| 0 min | 6 von 18 | 10 min |
| 10 min | 11 von 18 | 0 min |
| 20 min | 6 von 18 | 10 min |
| 30 min | 5 von 18 | 20 min |
| 40 min | 8 von 18 | 10 min |

Die Action sieht also Werte, die rund 10 min alt sind. Seit dem 29.10. trifft das an allen sieben Tagen. Die Abweichungen
davor fallen in die Zeit älterer App-Versionen. Wirklich unterscheiden nur rund fünf Tage: Ein Push um 14:00 (erster
Prüfschritt) passt zu fast jedem Verzug. Standard im Messskript: `--verzug 10`.

### Sturmsperre vom See

Das Nachspielen prüft jetzt bei jedem Schritt die Seemessung gegen die eigenen Grenzen (`core.lakeStorm`), wie die Action.
Dafür nimmt `lakeStorm` neu einen Zeitpunkt entgegen. Nur das Messskript übergibt ihn; App und Action rufen die Funktion
wie bisher auf und rechnen unverändert. Auf den Entwicklungstagen griff
die Sperre an einem Tag: am 25.10. (Sturmlage) von 14:00 bis 14:20, der Push kam trotzdem rechtzeitig.

### H3 und H4 je Block bestimmt (`core.fitModel`)

- **H3, Kopplung:** höchste Grenze, mit der das erste rechtzeitige Chasseral-Signal an jedem foilbaren Abend bestehen
  bleibt, davon 90 %, höchstens 4 K je km. Die Daten dürfen die Grenze also nur lockern. Unter 2 solchen Abenden gibt es
  keine Grenze. Ohne die Obergrenze läge der Wert bei 5.4 K je km (aus den zwei Abenden 17. und 25.10.); die
  hinterlegten 4 sind vorsichtiger.
- **H4, Höhenwind:** kleinstes Verhältnis von Höhenwind zu Schwelle über alle foilbaren Abende bei 10, 12 und 14 kn, davon
  90 %. Unter 4 Abenden oder wenn ein foilbarer Abend bei stabiler Schichtung lag, gibt es keine Regel. 8 kn zählt hier
  nicht mit, weil sich die Schwelle erst ab 10 kn einstellen lässt: Bei 8 kn waren der 19. und der 29.10. foilbar und
  stabil geschichtet, H4 hätte beide gesperrt.
- Aus allen Entwicklungstagen ergibt `--fit` Kopplung 4 K je km (unverändert) und Höhenwind **1.0 × T** statt 1.1. Der
  alte Wert hatte keinen Sicherheitsabstand (Grenze 13.2 kn, schwächster Abend 13.8 kn). Hinterlegt ist neu 1.0.

Je Block: Block 1 (Training 16.–20.10., ein foilbarer Abend) bekommt weder Grenze noch Regel. Blöcke 2 und 3 bekommen
4 K je km und 1.0 × T.

| Kreuzvalidierung, neues Nachspielen | Schwelle | Recall B → neu | FPR B → neu | Vorlauf | Fälle EV/NEV |
|---|---|---|---|---|---|
| Live-Signal, See | 10 kn | 1.00 → 1.00 | 0.78 → 0.78 | 135 min | 7/9 |
| Live-Signal, See | 12 kn | 1.00 → 1.00 | 0.75 → 0.67 | 91 min | 4/12 |
| Live-Signal, See | 14 kn | 0.75 → 0.75 | 0.58 → 0.50 | 76 min | 4/12 |
| Prognose am Vortag | 10 kn | 1.00 → 1.00 | 0.78 → 0.22 | – | 7/9 |
| Prognose am Vortag | 12 kn | 1.00 → 1.00 | 0.58 → 0.33 | – | 4/12 |
| Prognose am Vortag | 14 kn | 1.00 → 1.00 | 0.50 → 0.25 | – | 4/12 |

Was sich gegenüber dem ersten Teil des Tages ändert:

- H3 hält: Der Gewinn beim Live-Signal bleibt (0.75 → 0.67), auch wenn die Grenze je Block bestimmt wird.
- H4 bei 12 kn: FPR 0.33 statt 0.25. Der tiefere Faktor lässt den 3.11. durch (12.9 kn auf 850 hPa, Bise).
- Vorlauf 91 statt 101 min bei 12 kn: je 10 min Lieferverzug, dazu am 25.10. die Sturmsperre. Recall und FPR ändern sich
  durch Verzug und Sperre nicht. Mit `--verzug 0 --ohne-sturm --fest` kommen beim Live-Signal die Zahlen vom Vormittag
  wieder heraus (0.75 → 0.67, 101 min). Die Prognose bleibt bei 0.33, weil der hinterlegte Faktor jetzt 1.0 ist.
- Die Kreuzvalidierung kann weiterhin nicht zeigen, ob H3 oder H4 einen Abend verpassen würden: Alle foilbaren Abende
  bei 12 kn liegen im ersten Testblock, und der hat keine Regel.

Kosten: keine neue Datenquelle, kein zusätzlicher Abruf. `core.js` wächst um rund 25 Zeilen, die nur das Messskript
braucht. Nutzen: Die Messung sagt jetzt ehrlich, was sich aus früheren Tagen ableiten lässt, und der hinterlegte Faktor
für H4 hat einen Sicherheitsabstand.

### Markierungen

`eval/measure.cjs` prüft `eval/truth.json` beim Einlesen (gültige Tage, `tl:`, `sys:`) und meldet, was es nicht verwendet.
Im Rückblick gibt es mit Token den Knopf «Fürs Modell speichern»: Er legt die Markierungen als `eval/truth.json` im Repo
ab und behält bereits abgelegte Tage. Markierungen liegen noch keine vor; sie stehen nur im Browser des Besitzers.

### Dashboard (v18)

Kürzere Texte bei Höhenwind, Legende und «Messung gegen Modell». Der Höhenwind nennt die Messung zwischen Cressier und
Chasseral nur noch, wenn sie dem Modell widerspricht. Gedankenstriche in den sichtbaren Texten sind ersetzt.

### Reviewer (4ede9d8): **ANNEHMEN, vorläufig.**

Keine blockierenden Defekte. Die Zahlen oben sind nachgemessen. Mit inaktivem Modell 1'443'635 Vergleiche gegen v17 über
22 Tage ohne Abweichung; Gegenrechnung der gefitteten Grenzen auf den Trainingstagen: kein Push verloren oder später, ab
10 kn keine Prognose gesperrt. `push/`, `users/`, `.github/` und `archive/` sind unberührt. West 4, Bise 1 Ereignistage,
also nicht aktivieren.

Übernommene Hinweise: `nowcast` ruft `lakeStorm` wieder ohne Zeitpunkt auf (sonst hielte die Sturmsperre in der Action
einige Sekunden länger als in v17); «Fürs Modell speichern» meldet einen fehlgeschlagenen Schreibversuch und überschreibt
keine unlesbare Datei; `eval/verzug.cjs` spielt nur Entwicklungstage nach; zwei Sätze in diesem Log berichtigt.

Offen bleibt: H4 hängt am Abend vom 17.10. (Verhältnis 1.15, der nächste liegt bei 1.53), H3 an zwei Abenden. Die feste
Grenze «durchmischt ab 4 K je km» in H4 ist die Schwachstelle für schwache Abende: Bei 8 kn hätte sie den 19. und den
29.10. gesperrt.

## 11.11.2026, dritter Teil: Aufbau in Silos (v19, keine Modelländerung)

Auftrag des Besitzers: Architektur prüfen und bei Bedarf anpassen, feste Silos, ohne Einbusse bei der Qualität. Aufbau,
Regeln und Begründung stehen in `ARCHITEKTUR.md`.

- `core.js` ist in neun Silos unter `core/` zerlegt, `core.js` bleibt als Fassade mit denselben 95 Namen. Die zwei
  Kreise in den Abhängigkeiten sind aufgelöst, die Parameter des Modells stehen allein in `core/modell.js`.
- `index.html` enthält nur noch das Gerüst. Darstellung und Programm liegen unter `app/`.
- Neu: `eval/aufbau.cjs` (prüft die Regeln) und `eval/gleich.cjs` (Gleichheitsprüfung gegen einen früheren Stand).
- `push/`, `users/`, `.github/` und `archive/` sind unberührt. `push/check.cjs` lädt weiterhin `../core.js`.

Nachweis, dass sich nichts ändert: Alle 95 öffentlichen Namen (72 Funktionen, 23 Konstanten) haben denselben Quelltext
oder Wert wie in v18. 389'392 Ergebnisse auf den Entwicklungstagen stimmen überein, auch mit zugeschaltetem Modell. Die Messung bei 12 kn gibt Zeile
für Zeile dieselbe Ausgabe. Die Seite zeigt in Chrome denselben Text wie v18 (Hauptansicht, alle aufklappbaren Teile,
Einstellungsblatt), ohne Skriptfehler.

Kosten: 19 Dateien beim ersten Laden statt 2; eine Version, die an allen Stellen gleich hochgezählt werden muss
(`aufbau.cjs` prüft das). Nutzen: Eine Änderung braucht nur noch die betroffene Datei von 19 bis 279 Zeilen, und die
Regeln des Aufbaus prüft ein Befehl.

### Reviewer (7efec0f): **ANNEHMEN mit Auflagen.**

Keine blockierenden Defekte in App, Push-Lauf oder Rechenkern. Unabhängig nachgewiesen: Alle 116 Deklarationen des alten
`core.js` stehen genau einmal und mit gleichem Quelltext in einem Silo, dazugekommen sind nur Rahmen, Importe und
`return`. Die Dateien unter `app/` ergeben verkettet Zeichen für Zeichen das alte Skript (57'737 Zeichen), `app.css` den
alten Stilblock. Im Browser ohne Netz: kein Skriptfehler, gleiche Seite in neun Zuständen. `push/`, `users/`, `.github/`,
`archive/` und `proxy/` sind unberührt.

Auflage erfüllt: `eval/measure.cjs` erkennt lokale Änderungen jetzt auch unter `core/` (Stempel «+lokal»).

Übernommene Hinweise: `eval/aufbau.cjs` prüft neu jeden geholten Namen gegen das `return` des Quell-Silos und verbietet
Wege am `dep` vorbei; die Fassade meldet einen Namen in zwei Silos; `eval/gleich.cjs` vergleicht `nowcast` auch mit
Seemessung und nennt seine Grenzen; Zahlen in der Doku berichtigt. Für den Übergang lädt die Fassade einmal neu, wenn
eine Seite aus dem Zwischenspeicher sie noch ohne Silos lädt.

Offen (in `ARCHITEKTUR.md` unter «Nächste Schritte»): sichtbare Meldung bei einem Skript, das nicht lädt; Parser an einen
Ort; `gleich.cjs` deckt Datenabruf, Parser und Joran-Zweige kaum ab.


## 13.11.2026: Regler aus Messung und Prognose, Südost, Joran-Lage (v26)

Auslöser: Der Besitzer will alle Windlagen erkennen, auch Front- und Abend-Joran, und kurzfristig der Messung mehr trauen als
der Prognose. Keine Änderung an Push, Bewertung oder Rechenkern (`eval/gleich.cjs`: 0 Abweichungen). Geändert hat die
Sektion «Windbild».

**Messung oder Prognose** (`node eval/lage-vorlauf.cjs`, Lage richtig, West und Süd zusammen, Entwicklungstage; «jetzt»
wie in der App: Mittel der letzten 30 min auf dem Chasseral, letzter Wert am See):

| Vorlauf | +1 h | +3 h | +6 h | +12 h | +18 h | +24 h |
|---|---|---|---|---|---|---|
| Messung fortgeschrieben | 88 % | 85 % | 75 % | 69 % | 62 % | 60 % |
| Prognose, Lauf des Tages (Kamm × 2) | 74 % | 76 % | 76 % | 73 % | 72 % | 77 % |
| Mischregel (Messung, ausser die Prognose sagt einen Wechsel) | 87 % | 88 % | 79 % | 76 % | 72 % | 77 % |
| Mischregel, Lauf vom Vortag | 86 % | 86 % | 79 % | 77 % | 73 % | 77 % |

Bis 12.11. (mit Holdout): Mischregel 90 / 90 / 83 / 80 / 77 / 81 %. Der Holdout ist fast nur West und prüft den Fall
«Prognose sagt Wechsel» kaum.

Lange Reihe Chasseral 2010–2026 (jetzt = Stunde bis jetzt), Lage nach 6 h gleich: Bise 75 %, West 68 %, Joran 65 %,
Nordlage 53 %, Süd 36 %, Südost 32 %.

Stärke am See: Mischung w = exp(−h/τ) mit τ = 2,5 h, nie unter dem Modell. Mittlerer Fehler +1 h 1,8 kn (Modell 2,0).
An Ipsach ab 12 kn erkannt / Fehlalarme: +1 h 0,85 / 0,04 (Modell 0,75 / 0,02), +3 h 0,81 / 0,03 (0,76 / 0,02),
+6 h 0,82 / 0,03 (0,80 / 0,03). Mehr erkannte Stunden kosten in den ersten Stunden etwas mehr Fehlalarme. Auf dem
Holdout gab es an Ipsach nur 2 Stunden ab 12 kn: für die Stärke kein Nachweis.

**Kammprognose × 2:** ICON-CH2 liefert auf dem Chasseral im Median 0,49 der Messung (Holdout 0,39). Der Faktor kommt
aus dem Median, nicht aus der Trefferquote. Mit Faktor 2 trifft die Prognose je Stunde Nordlage 80 statt 60 %, Joran
32 statt 11 %, Bise 96 statt 94 %, «West oder Süd» 80 statt 77 %. Angezeigt und richtig: Bise 80 statt 75 %, «West oder
Süd» 84 statt 90 %. Holdout 6.–12.11., alle Lagen: 79 statt 39 % (Reviewer: ×2,5 wäre dort 89 %).

**Südost** ist eine eigene Lage (Chasseral SO). Am See kommt er als schwacher Nordost an (Ipsach 6 kn, 3 Tage). Die
Prognose wählt ihn erst selten (17 %), meist zeigt sie Bise; die Mischregel hilft, sobald der Chasseral Südost misst.

**Regel E** (`node eval/regel-e.cjs`, 2020–2026, 14–21 Uhr): feuert an 249 Abenden, davon 80 % mit Nordwest auf dem
Chasseral, 12 % mit West (meist Front-Joran im Anzug), 3 % mit Nord. An 535 Abenden mit Nordwest auf dem Kamm feuert sie
an 39 %. Seit dem 16.10. zwei NW-Abende ohne Regel E: Ipsach 8 und 3 kn, also zu Recht still. `joranType` trennt kaum:
«stat» kommt nur aus dem Monat. **Folge:** Nordwest auf dem Kamm gilt im Windbild neu als Joran-Lage, auch ohne
Zeichen (Quelle «ohne Joran-Zeichen»). Regel E bleibt unverändert.

**Joran in der Prognose** (`node eval/joran-prognose.cjs`, 13.8.–12.11., 7 Abende mit Regel E): Bedingung der App
(Kamm-NW ab 12 kn und Druckzeichen) 3/7 erkannt, 9/85 Fehlalarme; Kamm-NW allein 5/7, 9/85. Gegen Nordwest auf dem
Chasseral: 11/24, 1 Fehlalarm. Front-Joran über Besançon − Neuchâtel: 16.9., 8.10., 25.10. Zu wenig Abende, um Schwellen
zu ändern. Das Skript hängt die Läufe an und baut so ein eigenes Archiv auf.

**Bekannte Grenze:** Open-Meteo liefert die Zeiten der Archivläufe mit festem Versatz +1 h (Reviewer, geprüft über den
25.10.). Vor dem 25.10. liegen die Prognosen in `windbild-stunde.cjs` und `lage-vorlauf.cjs` damit eine Stunde daneben.
Korrigiert ändert sich die Mischregel um höchstens 2 Punkte. Betrifft schon `main`, nicht behoben. → Behoben in v27, siehe unten.

**Review** (separater Reviewer, rechnet selbst nach): ANNEHMEN mit Auflagen, keine blockierenden Defekte. Auflagen
umgesetzt: Messung mit der Eingabe der App (Fehlalarme ehrlich, τ von 3,75 auf 2,5 h), Skript nutzt `mischLage` aus der
App, Fehlbeschriftung «Prognose sagt Wechsel» bei fehlender Prognose-Lage behoben, Zahlen in Kommentaren berichtigt.

## 13.11.2026: Zeitversatz der Open-Meteo-Reihen behoben (v27)

Auslöser: Befund des Reviewers zu v26. Open-Meteo schreibt mit `timezone=Europe/Zurich` die ganze Reihe mit dem Versatz
vom Zeitpunkt des Abrufs (`utc_offset_seconds`), nicht mit dem der jeweiligen Stunde. Geprüft: Abruf vom 13.11.,
624 Stunden ab 19.10., Versatz +1 h, keine doppelte Stunde am 25.10.; gegen denselben Abruf in UTC liegt «14:00» am
20.10. eine Stunde früh. Betroffen waren alle Abrufe, nicht nur die zwei Skripte: Rückblick der App (`fetchHistory`),
Prognose, Ensemble, Höhenwind und Joran-Zutaten über einen Wechsel der Sommerzeit, dazu alle Archive in `eval/data/`.

**Behebung:** `ortszeit(times, off)` in `core/daten.js` rechnet jede Beschriftung mit dem gelieferten Versatz auf UTC
zurück und schreibt sie in echter Ortszeit. Alle Open-Meteo-Abrufe im Rechenkern und in `eval/` laufen darüber.
`node eval/zeitversatz.cjs` hat die abgelegten Archive einmal umgerechnet (Versatz aus `utc_offset_seconds` oder aus
«geholt») und markiert sie mit `zeit: "ortszeit"`. Gegenprobe: 695 von 696 Stunden der Kammprognose stimmen mit einem
frischen Abruf in UTC überein; die eine Abweichung ist 02:00 am 25.10., die es zweimal gibt.
`eval/gleich.cjs --erlaubt ortszeit,fetchJura,fetchHoehe`: 0 Abweichungen. Push und Bewertung rechnen wie bisher.

**Zahlen vorher → nachher** (Entwicklungstage 16.10.–5.11.):

| Auswertung | vorher | nachher |
|---|---|---|
| `measure.cjs --T 12` und `--T 14` (Live-Signal, Prognose am Vortag, Höhenwind) | | unverändert |
| Mischregel, Lauf des Tages, +1 / +3 / +6 / +12 / +24 h | 87 / 88 / 79 / 76 / 77 % | 86 / 86 / 79 / 75 / 76 % |
| Mischregel, Lauf vom Vortag, +1 / +3 / +6 / +12 / +24 h | 86 / 86 / 79 / 77 / 77 % | 88 / 88 / 81 / 78 / 78 % |
| Prognose, Lauf des Tages (Quote im Regler), +1 / +12 / +24 h | 74 / 73 / 77 % | 74 / 74 / 76 % |
| Lage je Stunde, Lauf des Tages: West / Süd als «West oder Süd» / Nordlage / Joran | 71 / 80 / 80 / 32 % | 70 / 87 / 70 / 34 % |
| Joran in der Prognose, Lauf des Tages: App / Kamm-NW allein / gegen Chasseral NW | 3/7, 5/7, 11/24 | unverändert |
| Höhenwind ECMWF, 850 hPa gekoppelt, FPR | 0.42 | 0.50 |

Die Abweichungen liegen bei höchstens 2 Punkten je Vorlauf, wie vom Reviewer geschätzt; Nordlage stützt sich auf
10 Stunden. `data/windbild.json` neu gerechnet (`lage-vorlauf.cjs --schreiben`, `windbild.cjs`): nur die Quote der
Prognose im Regler ändert sich um höchstens 1 Punkt. Keine Regel und kein Parameter angepasst.


## v29 (14.11.2026): «Noch kein Wind»; Seemitte bleibt in der Stufe

Auslöser: Am 14.11. zeigte die App am Morgen «wahrscheinlich» (Bise, 9–11 Uhr). Gemessen: Vingelz 4–6 kn, Ipsach
4–6 kn, kein Upwind-Signal (Grenchen 5 kn, Wynau 2 kn; Chasseral 20 kn OSO). Die Modelle an Vingelz und Ipsach lagen
bei 6–9 kn, die zwei Treffer kamen nur aus Seemitte (AROME 12 kn, ICON-CH1 10–11 kn). Messung und Upwind konnten die
Stufe bisher nur heben, nie senken.

**Gebaut:** `nochKeinWind(nc, lake, St)` in `core/messung.js`. Startkarte und Blatt zeigen «Noch kein Wind», wenn heute
die Modelle Wind spätestens in der nächsten Stunde erwarten (Stufe ≥ Alarmgrenze), kein Sturm, kein Upwind-Signal und
keine Regel E vorliegt und alle frischen Seewerte unter der Schwelle liegen. Die Modellstufe steht darunter. Nur
Anzeige: Stufe, Push, Bewertung und Rückblick unverändert (`eval/gleich.cjs`: 0 Abweichungen).

**Verworfen: Seemitte nur als Hinweis** (Stufe nur aus Vingelz und Ipsach). Prognose am Vortag, alle Tage im Archiv:

| Fenster | Schwelle | Tage mit anderer Stufe | davon foilbar |
|---|---|---|---|
| Abend | 12 kn | 17.10., 19.10., 4.11. | 17.10. (Bise/Nord) |
| Tag | 12 kn | 17.10., 19.10. | 17.10. |
| Abend/Tag | 14 kn | 6–8 Tage, alle fallen von «möglich» oder höher auf «knapp» | |

Am 17.10. lagen die Modelle an Ipsach bei 11 kn, in Seemitte bei 13–14 kn, gemessen wurden an Ipsach 11–15 kn. Ohne
Seemitte wäre der Abend verpasst. Ein fester Abschlag auf Seemitte trennt den 14.11. (12 kn) nicht vom 17.10.
(13–14 kn).

**Nachgerechnet je Lage** (Stunden 9–21 Uhr mit Wind aus N bis O an Ipsach, Prognose vom Vortag, Mittel der 4 Modelle,
16.10.–10.11.; Lage nach der Kammprognose vom Vortag, 9–20 Uhr):

| Lage (Kammprognose) | Tage | gemessen Ipsach / Modell Ipsach | gemessen Ipsach / Modell Seemitte |
|---|---|---|---|
| Nordlage (Kamm 355°, 1°): 17.10., 28.10. | 2 | 1.25, 1.15 | 1.15, 0.94 |
| Bise (Kamm 63–114°): 18., 19., 29.10.–4.11. | 9 | 0.80–1.04 | 0.56–0.66 |

Bei Bise treffen die Modelle Ipsach gut, Seemitte liegt rund 40 % zu hoch. Unterschätzt wird nur die Nordlage, und
die Kammprognose vom Vortag erkennt sie. Mögliche Regel: Nordlage → Ipsach × rund 1.2, Bise → Seemitte × rund 0.6.
Nicht gebaut: Nordlage hat 2 Tage und 1 foilbaren Abend, der Faktor käme aus genau dem Abend, den er retten soll.

## v30 (14.11.2026): Lage-Faktor aus der Kammprognose, inaktiv

Auslöser: Seemitte liegt bei Bise rund 40 % über der Messung (v29), wird aber für den 17.10. (Nordlage) gebraucht.
Entscheid des Besitzers: Regel nach Lage inaktiv bauen, mit Reviewer.

**Gebaut:** `LAGE` in `core/modell.js` (`active:false`), `lageTag` in `core/prognose.js`. `summarize(modelSpots, day,
St, kamm, opt)` nimmt die Kammprognose (`fetchJura`) und multipliziert bei aktiver Regel den Modellwind je Spot.
Lage nach dem Vektormittel der Kammrichtung von 2 h vor dem Zeitfenster bis zu dessen Ende (Stunden ab 3 kn,
mindestens 3), Sektoren wie im Windbild: Nordlage N, Bise NO und O. Keine Lage bei streuender Richtung (Vektorlänge
unter 0.7) und innerhalb von 5° um eine Sektorgrenze (Auflage aus dem Review: Der 17.10. lag bei 352–10°, ein als
Bise eingestufter Nordlage-Tag wäre verpasst).
- Nordlage: Ipsach × 1.15, nur heben. Seemitte bleibt.
- Bise: Seemitte × 0.7, nur senken (0.5–1). Vingelz/Ipsach bleiben.
- Werte aus allen Entwicklungstagen (Nordlage Ipsach 1.17 aus 2 Tagen; Bise Seemitte 0.63 Abend, 0.69 Tag aus 9 Tagen).
- App übergibt `D.jura`. Push-Lauf, Rückblick und `calibrate` rufen `summarize` ohne Kammprognose auf.
- `gleich.cjs`: 0 Abweichungen im Verhalten, auch mit übergebener Kammprognose (Reviewer, 132 Vergleiche).

**Messung** (`node eval/lage-faktor.cjs`, Prognose am Vortag, Entwicklungstage, Faktoren nur aus früheren Tagen; in
Klammern die hinterlegten Werte mit `--fest`):

| Fenster | Schwelle | Recall B → neu | FPR B → neu | foilbar/ruhig |
|---|---|---|---|---|
| Abend 16–21 | 12 kn | 1.00 → 1.00 (1.00) | 0.50 → 0.50 (0.44) | 5/16 |
| Abend 16–21 | 14 kn | 1.00 → 1.00 (1.00) | 0.35 → 0.06 (0.00) | 4/17 |
| Tag 9–21 | 12 kn | 1.00 → 1.00 (1.00) | 0.42 → 0.42 (0.33) | 9/12 |
| Tag 9–21 | 14 kn | 1.00 → 1.00 (1.00) | 0.47 → 0.20 (0.13) | 6/15 |
| **Tag 9–21, Einstellung des Besitzers** | **13 kn** | **1.00 → 0.86 (0.86)** | 0.43 → 0.36 (0.36) | 7/14 |

**Besteht die Akzeptanz nicht.** Bei der Einstellung des Besitzers (`users/simon.json`: 13 kn, Tag) verpasst die Regel den
foilbaren Bise-Tag 2.11. (Stufe 4 → 1). Am Morgen kam die Bise an Vingelz mit 12–13 kn, die Modelle sagten dort
8.5–9.6 kn, nur Seemitte 14 kn; × 0.7 ergibt 9.8 kn. Im Fenster Tag gibt es drei foilbare Bise-Tage (31.10., 1.11.,
2.11.), im Abendfenster keinen. Gefunden hat das der Reviewer; die erste Fassung hatte nur 12 und 14 kn gemessen und
fälschlich «kein foilbarer Bise-Abend im Archiv» geschrieben.

Folgerung: Das Verhältnis über alle Stunden trifft die Spitzen nicht. Seemitte streut bei Bise je Tag zwischen 0.62
und 0.75; um den 2.11. zu halten, müsste der Faktor bei 0.93 liegen, dann bleibt kaum Nutzen. Ein Bise-Faktor auf
Seemitte ist mit diesen Daten keine Lösung gegen Fehlalarme. Der Nordlage-Faktor ändert an keinem Tag die Stufe.

Review (unabhängiger Subagent): ANNEHMEN mit Auflagen für den Merge im inaktiven Zustand. Umgesetzt: Beschreibung
korrigiert, Messung je Nutzer-Einstellung im Skript, Band um die Sektorgrenzen, Mindestwert für die Vektorlänge,
App-Notiz ohne «× 1». Offen als Hinweis: Vorwärts-Fit nutzt den ganzen Vortag (auch Messwerte nach der Ausgabe der
Vortagsprognose); die Lage hängt vom Zeitfenster ab (28.10. Abend Bise, Tag Nordlage).

## v31 (14.11.2026): Grenze fest ab «wahrscheinlich», Sturm fest 35/45, Stufenwörter

Auslöser: Der Besitzer hatte «lohnt sich ab wahrscheinlich» eingestellt. Am 14.11. mittags zeigte die App «Möglich», am See
wehten 5–6 kn: «Noch kein Wind» erschien nur ab der eigenen Grenze. Entscheide des Besitzers (Fragerunde 14.11.):

- Ein Tag zählt fest ab «wahrscheinlich» (`FEST.cut = 3`), für Anzeige, Push am Vortag und Rückblick. Die Einstellung
  entfällt; `merge()` und `sanitizeCfg()` überschreiben ältere Werte (`users/simon.json` hat noch `cut: 2`).
  `calibrate` sucht nur noch den Faktor.
- Sturmgrenze fest ab 35 kn Mittel oder 45 kn Böen (`FEST.maxMean`, `FEST.maxGust`), Vergleich neu mit ≥ («ab»).
  Im Jahr 2026 ändert das ≥ an Cressier und Neuchâtel 4 Zehnminutenwerte (Böen gerundet genau 45 kn), keinen an einem
  Entwicklungstag. Am See aber schon (Review): Am 25.10. (foilbar, Front-Joran) meldet Ipsach 4 Werte mit gerundet
  45 kn Böen (11:16–11:46, 15:36). Dort zeigt die App neu «Nicht rausfahren» statt «Jetzt foilbar», und im Fenster Tag
  käme der Push «Sturm — nicht rausfahren». Der Recall ändert sich nicht.
- Wörter: Prognose zeigt die Stufen (unwahrscheinlich … sehr wahrscheinlich), «lohnt sich» gibt es nicht mehr. Live in
  dieser Reihenfolge: Nicht rausfahren › Jetzt foilbar › Wind kommt (bei jedem geprüften Signal oder Regel E, auch bei
  tiefer Stufe) › Noch kein Wind (schon ab «möglich»). «Upwind-Signal» als Stufenwort entfällt.
- Neue Akzeptanz für die Grenze der Stufe: `eval/README.md`, Abschnitt «Grenze der Stufe und Push am Vortag».

**Messung Prognose am Vortag** (Entwicklungstage 16.10.–5.11., `core.summarize` mit Prognose vom Vortag,
`eval/data/prognose_vortag.json`), Alarm ab «möglich» → ab «wahrscheinlich»:

| Fenster | Schwelle | foilbar erkannt | Fehlalarme | verloren |
|---|---|---|---|---|
| Abend 16–21 | 12 kn | 5/5 → 4/5 | 8 → 8 von 16 | 17.10. (Stufe 2) |
| Abend 16–21 | 13 kn | 4/4 → 4/4 | 8 → 6 von 17 | – |
| Abend 16–21 | 14 kn | 4/4 → 4/4 | 6 → 4 von 17 | – |
| Tag 9–21 | 12 kn | 9/9 → 8/9 | 5 → 5 von 12 | 17.10. (Stufe 2) |
| **Tag 9–21, Einstellung des Besitzers** | **13 kn** | **7/7 → 7/7** | **6 → 5 von 14** | – |
| Tag 9–21 | 14 kn | 6/6 → 5/6 | 7 → 4 von 15 | 22.10. (Stufe 2) |

**Live-Push** (`node eval/measure.cjs`, Tag und Abend, 12 und 14 kn): unverändert gegenüber v30 (die Grenze wirkt nicht
auf den Live-Push). Die verlorenen Tage:

- **17.10. (Nordlage), 12 kn:** Signal vom Chasseral (Startwert, nicht angepasst) um 11:00 (Tag) bzw. 14:00 (Abend),
  Wind am See ab 15:46 bzw. 16:06. Erkannt, mehr als 30 min vorher. Der Tag liegt im ersten Block, die Zeiten stammen aus
  `--teil anpassung`.
- **22.10. (West), 14 kn, Tag:** Wind am See ab 09:06, also schon zu Beginn des Fensters. Live-Push in der
  Kreuzvalidierung um 11:40 (zu spät), mit `--teil anpassung` um 07:20. **Teil 2 der Akzeptanz ist damit nicht erfüllt.**
  Entscheid des Besitzers offen.

`users/*.json` speichert `cut`, `maxMean`, `maxGust` nicht mehr (`PUSH_FIELDS`). `eval/lage-faktor.cjs` misst neu mit
der festen Grenze; die v30-Tabelle (Alarm ab «möglich») ist damit nicht mehr direkt reproduzierbar.

Review (unabhängiger Subagent): ANNEHMEN mit Auflagen. Tabelle in allen sechs Zeilen nachgerechnet, Teil 1 bestätigt
(Live-Push in v30 und v31 gleich, 12/13/14 kn, Tag und Abend), 17.10. bestätigt. Blockierend: 22.10. (14 kn, Tag),
Wind 09:06, Live-Push 11:40 auch mit dem Kern, wie er live läuft. Auflage: Der Besitzer entscheidet ausdrücklich, Entscheid
steht vor dem Merge hier.

**Entscheid des Besitzers (14.11.):** Der 22.10. wird als Ausnahme hingenommen, «wenn das eine Ausnahme bleibt und es keine
bessere Alternative gibt». Begründung: Am 22.10. wehte es ab 9 Uhr bis 15 Uhr mit 15–19 kn. Der Push «Am See erreicht»
kommt kurz nach 9 Uhr, es bleiben rund 6 Stunden Wind. Verloren geht nur die Ankündigung am Vortag. Geprüfte
Alternativen: Grenze «möglich» behalten (14 kn, Tag: Fehlalarme 4 → 7 von 15) oder Push am Vortag ab «möglich» nur für
hohe Schwellen (eigene Regel, aus einem Tag abgeleitet). Beide sind nicht besser. Bei der Prüfung am 28.12. (Schritt 14)
neu ansehen; kommt ein zweiter solcher Tag dazu, geht der Entscheid an den Besitzer zurück.

Akzeptanz: Teil 1 erfüllt, Teil 2 an einem Tag (22.10., 14 kn, Tag) nicht erfüllt, Teil 3 erfüllt (6 → 5 von 14),
Teil 4: 7 foilbare Tage, vorläufig.

## v32 (14.11.2026): Windbild – Bise am See geht vor

Auslöser: 14.11., 12:03. Vingelz 6 kn O, Ipsach 5 kn O (Bise, Richtung stabil), Chasseral 16 kn SW. Das Windbild zeigte
«Jetzt: West/Südwest · live». Entscheide des Besitzers (Fragerunde 14.11.):

- Messen Vingelz und Ipsach beide frisch Bise (Sektor `bise` am Boden, 20–110°), je ab **4 kn** (`regeln.seeBiseMin`),
  gilt Bise, wenn der Chasseral (oder die Prognose) West, Süd oder Nordwest ergibt. Nordlage und Südost bleiben: Dort
  kommt der Wind am See ohnehin aus Nordost, das Muster passt.
- Regel E und ein Upwind-Signal mit anderer Lage gehen weiter vor (Vorschlag Claude, im PR gemeldet): Dann kommt Wind,
  der die Bise ablöst. Ein Signal für Bise oder Nordlage (Grenchen, Wynau) blockiert die Regel nicht (Review, Auflage A1).
- Die Regel greift auch gegen die Kammprognose und die Prognose am Boden, wenn der Chasseral unter 10 kn misst oder
  fehlt: Aus «Heute: West» wird dann «Jetzt: Bise am See». Im Archiv gibt es 134 Werte an 8 Tagen mit Bise am See ab
  4 kn und Chasseral unter 10 kn, wo das möglich ist (Review, H1). Fehlt der Chasseral, steht zusätzlich «Chasseral fehlt»:
  Hinter der Bise kann auch die Nordlage stecken.
- Text: «Jetzt: **Bise** am See · darüber Südwest (Chasseral 16 kn)». Im Blatt mit Quelle «Seemessung Vingelz und Ipsach».
- Regler: nur jetzt. Ab +1 h gilt wie bisher die Prognose; die Bise vom See wird nicht fortgeschrieben (`kamm = false`).
- Eine stabile Bise-Variante gibt es nicht. Gezeigt wird das Bise-Muster, ausgerichtet an den Messungen.

**Archiv 16.10.–14.11.** (2255 Zehnminutenwerte, 8–22 Uhr, einmalig gezählt, auch Holdout und 11.–14.11.): Vingelz und
Ipsach beide Bise, Chasseral ab 10 kn aus W, SW, S oder NW:

| Mindeststärke am See | Werte | Tage | davon 14.11. | höchster Wind am See |
|---|---|---|---|---|
| 3 kn | 17 (19 mit 30-min-Mittel des Chasseral wie in der App) | 5 | 10 | 8.5 kn |
| **4 kn (gewählt)** | **13** | **4** | **10** | 8.5 kn |
| 5 kn | 5 | 1 | 5 | 8.5 kn |

Zum Vergleich, wo der See beide Bise misst (ab 3 kn): Chasseral O 370, SO 130, NO 105, N 67, unter 10 kn 170 Werte.

Wirkung: Auf den Entwicklungstagen greift die Regel an 2 Werten (17.10. NW, 26.10. SW). Die Trefferquoten der Vorwahl
aus der Messung bleiben (West 96 %, Süd 90 %, Bise 96 %, Nordlage 87 %, Südost 90 %). Kein Fall war foilbar. Ob «Bise»
in diesen Fällen richtig ist, lässt sich nicht als Quote messen: Die Lage ist in den Daten über den Chasseral festgelegt.
Belegt ist nur, dass das West-Muster am See falsch liegt (West stabil typisch: Ipsach 198°, Vingelz 191°; gemessen O).
Rechenkern, Push und Stufe unverändert (`gleich.cjs`: 0 Abweichungen).

**Review** (separater Reviewer, eigene Nachrechnung): ANNEHMEN mit Auflagen. Zahlen bestätigt (13 / 4 Tage / 10 am
14.11. / 8.5 kn). Gegenüber `origin/main` ändert `vorwahl()` genau 13 Archivzeilen (10× West, 3× Süd, 1× Joran → Bise).
Keine dieser Lagen wurde später am Tag mit ab 12 kn aus West, Süd oder Joran foilbar; nach 1 h schläft der Wind meist
ein oder kommt aus SO, er dreht nicht auf West. Darum bleibt der Regler bei «nur jetzt». Auflage A1 (Bise-Signal
blockiert die Regel) umgesetzt, Browsertest J zeigt die Kopfzeile mit gemessenem Chasseral.


## v33 (14.11.2026): Restprognose für heute, «Noch kein Wind» endet mit dem Prognosefenster

Anlass (iPhone, 14.11., 13:11, Schwelle 10 kn, Fenster Tag): «Noch kein Wind», obwohl die Modelle Wind nur 9–11 Uhr
erwarteten und danach nichts mehr. Zwei Ursachen:

- `nochKein()` prüfte nur den Beginn des Prognosefensters (`hour < win.from-1`), nicht sein Ende.
- `summarize()` rechnete die Stufe für heute über das ganze Zeitfenster, mit den vergangenen Stunden. Kachel und Urteil
  blieben darum den ganzen Tag auf «wahrscheinlich».

Änderung (nur Anzeige):

| Teil | vorher | v33 |
|---|---|---|
| Stufe für heute ab Fensterbeginn | ganzes Zeitfenster | Stunden ab der vorigen, eine Stunde Spielraum (`summarize(…, {ab})`, `restAb` in `app/live.js`) |
| «Noch kein Wind» | ab 1 h vor dem Prognosefenster, ohne Ende | bis 1 h nach dem Ende des Prognosefensters |
| Prognosefenster vorbei, Reststufe tiefer | – | «Erwartet war 9–12 Uhr bis 12 kn, gemessen höchstens 7 kn.» (kn: stärkste Modellstunde im Prognosefenster) |
| Ensemble für heute | ganzes Zeitfenster | wie die Stufe |
| Vorwahl im Windbild (Prognose am Boden) | stärkste Stunde des ganzen Fensters | stärkste Stunde der Restprognose |
| `nochKeinWind`: Seewert gegen Schwelle | ungerundet | gerundet wie angezeigt (`over`) |
| `NKW_AB` | `app/live.js` | `core/konstanten.js` |

Push, Rückblick und Messung rechnen weiter das ganze Zeitfenster: Der Push für heute kommt nur vor Fensterbeginn, dann
ist die Restprognose gleich dem ganzen Fenster. `measure.cjs --T 12` gibt dieselbe Ausgabe wie `origin/main`,
`gleich.cjs --erlaubt evalDay,summarize,ensShare,nochKeinWind,NKW_AB`: 408'364 Vergleiche, 0 Abweichungen.
Browser (390×844, künstliche Daten, Uhr fest): 13:11 nach Treffern 9–11 Uhr zeigt «Unwahrscheinlich» mit «Erwartet war
9–12 Uhr …», 9:40 während des Fensters und 16:11 nach Treffern 14–15 Uhr (Spielraum) weiter «Noch kein Wind», 17:11 dann
«Erwartet war 14–16 Uhr …».

**Review** (separater Reviewer, eigene Nachrechnung): ANNEHMEN mit Auflagen. Kern ohne `ab` gleich, `ensShare`
zusätzlich 450 Vergleiche ohne Abweichung; kein Push- oder Eval-Pfad nutzt `ab`. Nachgespielt (Startseite v32 gegen v33,
10-min-Schritte, 27 Tage 15.10.–11.11., Prognose vom Vortag, 7 Einstellungen inkl. simon): an keinem Tag stand v33 tiefer
oder «Erwartet war …», und danach kam noch foilbarer Wind; das falsche «Noch kein Wind» fällt je nach Einstellung an 3–8
Tagen weg. Verspäteter Wind kommt in diesen Daten nicht vor, ist also nicht messbar (vorläufig).
Umgesetzt: A1 (kn-Zahl stammte aus der stärksten Stunde des ganzen Fensters, z. B. «bis 22 kn» von einem späteren
Einzelmodell), eine Stunde Spielraum gegen verspäteten Wind, Methodentext «Ist die erwartete Windzeit vorbei»,
Satzfolge bei «Noch kein Wind». Offen, klein: Nach 21 Uhr zeigt die Zeile «Heute» wieder die Stufe des ganzen Fensters
(die Startseite zeigt dann morgen).

Aufgeräumt: Zahlen in `ARCHITEKTUR.md` (Zeilen, 103 öffentliche Namen), doppelter Kommentar in `app/start.js`.

## v34 (14.11.2026): Spielraum nur für «Noch kein Wind», nicht für die Stufe

Fehler in v33 (iPhone, 13:52, Schwelle 12 kn): «Knapp», obwohl die Modelle ab jetzt nichts mehr zeigen. Die Restprognose
rechnete wegen der Stunde Spielraum ab der vorigen Stunde (12 Uhr, stärkstes Modell 9 kn = höchstens 3 kn unter der
Schwelle). Neu:

| Teil | v33 | v34 |
|---|---|---|
| Stufe für heute ab Fensterbeginn | Stunden ab der vorigen | Stunden ab der laufenden |
| Spielraum gegen verspäteten Wind | über die Stufe | nur in `nochKein()`: in der Stunde direkt nach dem Prognosefenster (Prognose fürs ganze Fenster ab «möglich») bleibt «Noch kein Wind», dazu «Erwartet war …» |

Browser (Uhr fest, künstliche Daten): 13:52 nach Treffern um 9 Uhr und 9 kn um 12 Uhr zeigt «Unwahrscheinlich»;
16:11 nach Treffern 14–15 Uhr weiter «Noch kein Wind» mit «Erwartet war 14–16 Uhr …», 17:11 «Unwahrscheinlich».
Rechenkern unverändert gegenüber v33.

## v35 (14.11.2026): Kette Messung → Regeln → Prognose, Seemessung vor der Prognose

Fehler (iPhone, 16:34): Windbild «Heute 19 Uhr: keine Lage erkennbar · Prognose». Der Chasseral mass 8 kn S (unter
`kammMin` 10 kn), Vingelz 5 kn ONO, Ipsach 3 kn O, die Modelle lagen unter 3 kn. Besitzer: Die Kette ist Messung, dann
Regeln, dann Prognose. Kurzfristig führt die Messung, danach die Kombination, ab 24 h die Synthese der Modelle. Ziel: die
Prognose kurzfristig schlagen.

### Runde 1 (abgelehnt)

Lage nur vom See 6 h fortgeschrieben, gemessen in einem neuen Abschnitt 2b von `eval/lage-vorlauf.cjs`. Unabhängiger
Reviewer: **ABLEHNEN**. B1: 2b mass Stunden, in denen die App wegen der Reihenfolge in `vorwahl()` (Fensterprognose vor
der Seemessung) gar keine Lage vom See wählte; im App-nahen Nachspielen 0 solche Stunden. Die Quote «~73 %» stammte aus
Stunden mit 5–13 kn Prognose und wurde bei < 3 kn gezeigt. B2: auf dem Holdout allein schlechter (+3 h 13 gegen 25 %),
8 Tage, ein Tag trug den Gewinn. Hinweise: Wegfall von `unsicher` ungemessen, falsches Etikett bei Upwind-Signal, fehlender
Gegentest zu «kaum Wind». Abschnitt 2b und `vorlauf.see` sind wieder entfernt.

### Runde 2

Neue Auswertung `eval/kette.cjs`: je Stunde t0 die Lage zur Zielstunde, wie die App sie zeigt (Fensterprognose wie
`heute()`), gegen die Prognose allein und gegen `origin/main`. Soll: Lage, die die App aus der Messung zur Zielstunde wählt
(Stundenmittel Chasseral, Vingelz, Ipsach), sonst «schwach». Gruppen nach der Messung zu t0.

| Teil | v34 | v35 |
|---|---|---|
| Lage von jetzt, Chasseral misst unter `kammMin` | Kamm- und Fensterprognose vor der Seemessung | Seemessung vor der Prognose (fehlt der Chasseral ganz: wie bisher) |
| Regler, Lage vom Chasseral oder Regel E | fortgeschrieben, ausser die Prognose sagt einen Wechsel | die ersten 2 h fest, danach wie bisher |
| Regler, Lage nur vom See oder Upwind-Signal | Prognose | Prognose (`FUEHRT.see` = 0) |
| Ohne Lage, angezeigte Stärke an den Spots unter 3 kn | «keine Lage erkennbar» | «kaum Wind» |

Lage richtig, +0/+1/+2/+3/+6 h, alle Tage 16.10.–13.11. (95-%-Intervall neu−Prognose über Tage, Bootstrap):

| Messung zu t0 | Methode | +0h | +1h | +2h | +3h | +6h | n(+1h) |
|---|---|---|---|---|---|---|---|
| alle (29 Tage) | Prognose | 72 | 72 | 72 | 72 | 72 | 406 |
| | main | 83 | 81 | 79 | 79 | 73 | |
| | neu | 86 | 82 | 79 | 79 | 73 | |
| | neu−Prognose | +5…+23 | +4…+16 | +1…+14 | +0…+13 | −6…+8 | |
| Chasseral | Prognose | 74 | 75 | 76 | 76 | 77 | 312 |
| | main | 94 | 87 | 84 | 85 | 78 | |
| | neu | 94 | 88 | 85 | 85 | 78 | |
| nur See (11 Tage) | Prognose | 52 | 55 | 58 | 57 | 59 | 53 |
| | main | 54 | 55 | 58 | 57 | 59 | |
| | neu | 76 | 55 | 58 | 57 | 59 | |
| | See 1 h / 3 h / 6 h fortgeschrieben | 76 | 62 | 53 | 48 | 54 | |

Getrennt (nur See, +0 h, neu gegen main): Entwicklung 83/60 (8 Tage), Holdout 56/44 (2 Tage), 11.–13.11. 60/20 (1 Tag).
Die Richtung stimmt in allen drei Zeiträumen. Fortgeschrieben ab +1 h: Entwicklung besser (72 gegen 56), Holdout gleich
(22/22), 11.–13.11. schlechter (60 gegen 100). Darum führt der See nur jetzt. Die 2 h für den Chasseral: Entwicklung +3,
Holdout 0, 11.–13.11. −3 Punkte bei +1 h, also neutral; sie machen die Regel einheitlich.

Feine Abstimmung je Vorlauf (1, 3, 6, 12 h) geprüft und verworfen: Bei 1, 3 und 6 h ist die Regel schon die beste der
drei Varianten (Messung, Prognose, Kombination); ein Gewinn wäre nur für Lagen vom See bei 9–12 h zu holen, auf 8 Tagen.
Kandidat für später: Führungszeit je Lage aus der langen Chasseral-Reihe (Bise hält 6 h zu 75 %, Südost zu 32 %).

Auffällig, nicht geändert: Ohne gemessene Lage zeigt die Karte bei «jetzt» die Lage fürs Zeitfenster («Heute: …»). Gegen
die Lage der laufenden Stunde trifft das 31 % (Prognose der Stunde 83 %). Die Kopfzeile sagt «Heute», die Aussage ist
also eine andere; ob die Karte bei «jetzt» die Stunde zeigen soll, ist ein eigener Entscheid.

Grenzen: ohne Upwind-Signal und Regel E im Nachspielen; Fenster fest Abend 16–21; die Prognose der Stunde ohne `kFor`
und ohne Joran-Prüfung (trifft alle Methoden gleich). Am 14.11. fehlt die Prognose noch im Archiv; der Fall ist im
Browser-Test K nachgestellt, die Reihenfolge in L, der Gegentest zu «kaum Wind» in M.

### Review Runde 2: ANNEHMEN

Neuer, unabhängiger Reviewer, ohne Kenntnis von Runde 1. Kein blockierender Defekt. Kernzahl unabhängig nachgerechnet (eigene
Zeitschleife, zwei Soll-Definitionen): nur See, +0 h, neu 76 / main 54 / Prognose 52 % (Mehrheit der 10-min-Lagen: 70/50/48);
ohne je einen Tag neu−main +9…+27 Punkte, hängt also nicht an einem Tag. Übernommen: Kopfkommentar von `vorwahl()` mit der
neuen Reihenfolge, Zeilenzahl in ARCHITEKTUR.md, Text #info (10 kn, 3 kn, Chasseral fehlt), drei Vorwahl-Tests (starke
Kammprognose bei schwachem Chasseral, Chasseral fehlt, Nordwest am See ohne Zeichen). Offen, nicht blockierend:

1. Der Gewinn bei +0 h ist Beständigkeit über 0–60 min, kein Vorhersagegewinn; der kurzfristige Vorsprung (+1…+3 h) kommt
   aus der Chasseral-Fortschreibung, die schon v34 hatte. Holdout und danach tragen bei «nur See» 14 Stunden an 3 Tagen.
2. Am Vormittag bei schwachem Chasseral zeigt die Kopfzeile neu «Jetzt: …» aus dem See, die Abendlage aus der Prognose
   steht nur noch im Regler. Vorschlag: bei einer Lage vom See zusätzlich «Abend: X (Prognose)», wenn sie abweicht.
3. «Süd» aus dem See ist unzuverlässig, die Lage vom See greift schon ab 3 kn.
4. `prog` im Nachspielen ist der Lauf des Tages für jeden Vorlauf (begünstigt Prognose und main, also konservativ).
5. «kaum Wind» gilt unter 3 kn, 2.5–2.99 kn erscheinen gerundet als «3 kn».

## v36 (14.11.2026): Abendlage neben der Lage vom See

Hinweis 2 aus Review v35, Runde 2: Seit v35 zeigt die Kopfzeile bei schwachem Chasseral «Jetzt: …» aus der Seemessung;
die Lage fürs Abendfenster aus der Prognose stand nur noch im Regler. Neu in `heute()`: Kommt die Lage von jetzt aus der
Seemessung, misst der Chasseral (unter `kammMin`) und weicht die Lage fürs Zeitfenster aus der Prognose ab (West und Süd
gleich), steht in der Kopfzeile zusätzlich «Abend: X (Prognose)» («Nachmittag», «Später» bei den anderen Fenstern). West
und Süd aus der Prognose heissen «West oder Süd». Nach dem Fenster nichts mehr. Nicht bei Bise am See unter starkem
Chasseral (dort steht schon «darüber …») und nicht ohne Chasseral (Lage unsicher). Nur Anzeige: Vorwahl, Regler und Kern
unverändert (`eval/gleich.cjs`: 0 Abweichungen; übrige Ausgabe von `eval/kette.cjs` gleich wie v35).

Gemessen vor dem Bau mit `eval/kette.cjs` (neuer letzter Abschnitt): Stunden 8–21 Uhr, in denen die App eine Lage vom See
zeigt; je Stunde die Fensterstunden 16–21 (ab jetzt), Soll: Lage aus der Messung der Fensterstunde. Lage richtig:

| Zeitraum | Teil | Paare | Std. | Tage | Lage vom See | Abendlage Prognose | Abend−See, 95 % über Tage |
|---|---|---|---|---|---|---|---|
| Entwicklung | abweichend | 81 | 14 | 3 | 21 % | 78 % | +40…+100 |
| Holdout | abweichend | 30 | 5 | 2 | 0 % | 40 % | +0…+50 |
| 11.–13.11. | abweichend | 29 | 5 | 1 | 14 % | 86 % | – |
| alle | abweichend | 140 | 24 | 6 | 15 % | 71 % | +40…+81 |
| alle | gleich (keine Anzeige) | 147 | 29 | 7 | 70 % | 70 % | – |
| alle | ohne Abendlage | 6 | 1 | 1 | 0 % | – | – |

Die Richtung stimmt in allen drei Zeiträumen; der Holdout hat nur 2 Tage. Die Messung bestätigt den Befund des Reviewers
v35 (14/16 gegen 0/16) auf allen Stunden statt nur auf den umgestellten.

Grenzen: wenige Tage (6 mit Abweichung); Fenster im Nachspielen fest Abend; die Abendlage im Nachspielen ohne Joran-Zeichen
(`jc`) und Schichtung (`mixP`), die App übergibt beides (betrifft nur Joran und die Variante). Browser-Test N prüft die
Anzeige bis 21 Uhr und den Gegentest (Prognose ohne Lage); der Zweig «nach dem Fenster» läuft nur, wenn der Test nach
21 Uhr startet.

### Review: ANNEHMEN

Unabhängiger Reviewer, ohne blockierende Defekte. Er hat `eval/kette.cjs` selbst laufen lassen (Zahlen wie oben; übrige
Kette identisch mit origin/main), dazu `aufbau`, `selftest`, `gleich` (0 Abweichungen), `windbild.cjs --pruefen`,
`windbild-stunde`, `lage-vorlauf` und den Browser-Test (0 Fehler). Übernommen: Hinweis 1, die Anzeige gilt erst ab 8 Uhr wie
im Nachspielen. Offen, nicht blockierend: Fenster «Nachmittag» und «Tag» ungemessen, Beschriftung «Später» unscharf;
Zweig «nach dem Fenster» im Browser nur nach 21 Uhr geprüft; «· live» bricht bei 390 px allein auf die zweite Zeile;
Paare je Stunde nicht unabhängig (begünstigt eher den See, also konservativ).

## v47 (29.11.2026): Weitere Seestationen von meteoBase

Der Besitzer hat Biel Hafen und Erlach gefunden; die Suche ergab dazu Twann und Mörigen Hafen (alle meteoBase, gleiches
Seitenformat wie Vingelz und Ipsach). La Neuveville liefert derzeit keine Werte, Faoug liegt am Murtensee.

Eingebaut, ohne eine geprüfte Regel zu ändern:

- `LAKE_X` in `core/konstanten.js`. Die Action holt alle sechs Seestationen (`updateLake`), `lake.json` und das Archiv
  führen sie. Wahrheit (`lakeDay`), «Am See erreicht» und die Sturmsperre bleiben bei Vingelz und Ipsach.
- Erlach (West, Joran) und Twann (Joran, West) als Upwind-Stationen mit `extra`: Sie geben ein ungeprüftes Signal und
  lösen keinen Push aus, bis die Messung sie als verlässlich ausweist. `nowcast` liest sie aus der Seemessreihe,
  `eval/measure.cjs` aus dem Archiv. Startschwelle 0.9 × Seeschwelle, geschätzt.
- App: Zeile «Weitere Seestationen» unter den Seekacheln; im Windbild ersetzt die Messung den geschätzten Stützpunkt
  (Biel Hafen → Nidau, Mörigen, Twann, Erlach) und die Stationen stehen mit Zahl auf der Karte.

Prüfungen: `aufbau` in Ordnung; `selftest` alle bestanden (6 neue Fälle); `gleich` gegen origin/main 408'364 Vergleiche,
0 Abweichungen (mit Absicht geändert: `UPWIND`, `mergeLake`, `nowcast`, `updateLake`, `fetchStations`; neu `LAKE_X`,
`LAKE_ALL`, `lakeXNow`, `seeStation`); `measure.cjs --T 12 --basis git:origin/main`: alle Kennzahlen gleich (Recall
Vingelz 0.86, Ipsach 0.67, FPR 1.00, Vorlauf 84 min). Im Archiv stehen noch keine Werte der neuen Stationen, darum
«neu» ohne Zahlen. Abruf und Parser mit den echten Seiten geprüft (alle sechs gelesen). `windbild-test.py` hat auf
origin/main und auf v47 dieselben 5 Fehler und bricht an derselben Stelle ab (Test seit v37 nicht nachgeführt);
die neuen Teile hat ein eigener Browsertest geprüft (hell und dunkel, 22 Prüfungen).

## v48 (29.11.2026): Nidau Strandbad, Wingreis und La Neuveville

Der Besitzer hat drei weitere meteoBase-Seiten genannt. Stand 29.11.2026 liefert keine davon Wind: Nidau Strandbad zeigt
Temperatur, Druck und Wasser, aber «wind data currently missing since at least 24h»; Wingreis und La Neuveville sind leer.
Sie stehen trotzdem in `LAKE_X`: Die Action versucht sie bei jedem Lauf (Fehler «kein Windwert» bzw. «kein Zeitstempel»
je Station, die übrigen laufen weiter), und sobald Werte kommen, landen sie im Archiv und in der App. Die Zeile «Weitere
Seestationen» zeigt nur Stationen mit Werten. Wingreis und La Neuveville sind zugleich Spots der Karte: Misst die Station,
zeigt die Karte die Messung statt der Schätzung (Wingreis) bzw. des Modellmittels (La Neuveville); im Regler und auf der
Musterkarte bleibt es bei Modell und Schätzung. Stützpunkte im Windbild neu: Nidau Strandbad → Nidau, Biel Hafen → Bucht
Nord (vorher Nidau), Wingreis → Tüscherz, La Neuveville → La Neuveville.

Prüfungen: `aufbau` in Ordnung, `selftest` bestanden (neuer Fall: Seite ohne Wind oder leer gibt einen Fehler statt eines
Werts), `gleich` gegen origin/main 0 Abweichungen, eigener Browsertest hell und dunkel bestanden (mit gemessenen Werten in
Wingreis und La Neuveville, Nidau Strandbad ohne Wind ausgeblendet).

### Review PR #44, Runde 1: ANNEHMEN

Unabhängiger Reviewer ohne Kenntnis des Build-Verlaufs, keine blockierenden Defekte. Er hat `aufbau`, `selftest`, `gleich`
(0 Abweichungen), `measure` bei 12 und 14 kn (alle Kennzahlen gleich wie origin/main) und den echten Abruf selbst laufen
lassen. Zusätzlich hat er die Lücke von `gleich` geschlossen: Mit künstlichen Reihen von Erlach, Twann, Biel Hafen und
Mörigen sind 20'328 Push-Entscheide alt gegen neu identisch (`trusted`, `eOk`, `front`, `upSys`, `lakeNow`, `lakeStorm`,
`lakeDay`). Übernommen (seine drei Vorschläge für denselben PR):

- `.lakex[hidden]{display:none}`: Ohne Werte der weiteren Stationen blieb eine leere Karte von 14 px stehen.
- Erlach und Twann mit `extraSys:["joran"]`: Ein ungeprüftes West-Signal von Erlach löste zusammen mit Ipsach ≥ 4 kn über
  Vingelz den Hinweis «Joran-Lage» aus (App und Pushtext, nicht der Push selbst). Neuer Fall in `selftest`, ohne die
  Änderung rot.
- Veraltete Werte in der Zeile «Weitere Seestationen» zeigen ihr Alter («vor 2 h») statt der Richtung.

Offen, nicht blockierend: `lageHint` prüft die eingetragenen Systeme statt der gemessenen (schon vorher bei Cressier,
Chaumont, La Chaux-de-Fonds, Bullet, La Brévine; eigener PR mit `gleich --erlaubt lageHint`); `gleich.cjs` spielt keine
Werte der weiteren Seestationen ein; in `measure.cjs` gilt der Lieferverzug von 10 min auch für Erlach und Twann, deren
Werte aus demselben Lauf der Action stammen; `upwindNow` prüft den Abstand der letzten 3 Werte nicht (bei der
Seemessreihe je nach Zeitgeber 10 bis 30 min und mehr), vor einer Aktivierung 3 Werte innerhalb von 25 min verlangen;
Messbericht zeigt Stationen ohne Daten als «neu» statt «keine Daten»; Kopfzeile «18/21 Stationen live», solange drei
Stationen keinen Wind liefern; Diagnose-Chips nennen «nicht abrufbar» statt des Fehlers.

### Review PR #44, Runde 2: ANNEHMEN

Zweiter unabhängiger Reviewer, keine blockierenden Defekte. `gleich` auch mit `--voll` 0 Abweichungen (1'088'964
Vergleiche); mit künstlichen Reihen für Erlach und Twann (25'296 Schritte) ist der Push-Teil von `nowcast`, `lakeNow`,
`lakeStorm` und `lageHint` gegen origin/main gleich, `extraSys` wirkt nur auf `lageHint` (231 Fehlhinweise «Joran-Lage»
weniger). Übernommen:

- Stationsliste: «(erst nach Prüfung)» nur bei Stationen, die nicht ohnehin `extra` sind. Runde 1 hatte es bei Erlach
  und Twann neu angezeigt, als zähle West schon. Neuchâtel behält den Zusatz.
- `#lakeX` steht in `index.html` von Anfang an auf `hidden` (keine leere Karte vor dem ersten Zeichnen oder bei einem
  Skriptausfall).
- Toter Zweig in `renderLakeX` entfernt, Kommentar in `core/daten.js` und Zeilenzahlen in `ARCHITEKTUR.md` korrigiert.

Offen, nicht blockierend: Ein ungeprüftes Signal von Erlach oder Twann blendet «Noch kein Wind» aus (wie bei den
übrigen `extra`-Stationen, nur Anzeige; im Nachspielen 2 Fälle); `eval/windbild-test.py` ist auf origin/main rot und
braucht eine Nachführung.


## v49 (9.12.2026): Aufräumen, nur was die App braucht

Auftrag des Besitzers: Alles aus der App entfernen, was sie nicht braucht; Prinzip Einfachheit und Effizienz; die
Prognosequalität bleibt mindestens gleich. In zwei Fragerunden geklärt.

Aus der App entfernt:
- Musterkarte mit Lagen-Filter, Varianten, Tabelle und Hypothesen (`data/hypothesen.json`, `fetchHypothesen`). Die
  Hypothesen prüft `eval/bucht.cjs`, ihr Stand steht in `eval/IDEEN.md`. Die Karte auf der Startseite bleibt: Feld, Regler
  24 h, geschätzte Spots, Zoom, Region/See/Bucht.
- Rückblick mit Kalibrierung und Modellfaktor (`app/rueckblick.js`, `contingency`, `calibrate`). Die App rechnet wie der
  Push mit Faktor 1, ohne Richtungsfaktoren und mit den Startwerten der Stationen (`loadS` setzt `k:1, kDir:{}, st:{}`).
  Werte, die eine ältere Version gespeichert hat, wirken nicht mehr.
- Ensemble (`fetchEnsemble`, `ensShare`, `ENS_IDS`): ein Abruf weniger bei jedem Laden.
- Einstellungen: Nur noch Schwelle und Zeitfenster sind einstellbar. «Windrichtungen, die zählen», «Spots» und
  «Mindestdauer» sind weg; die App hält alle Richtungen, alle drei Spots und 1 Stunde fest (`loadS`), wie der Push des Besitzers
  in `users/simon.json`. Der Kern rechnet weiter mit `dirs`, `spots` und `minH`.
- Push für andere: Anmeldung per Issue, Verwaltung, `push/users.cjs`, `joran-users.yml`, Issue-Vorlage. Push gibt es
  nur für den Besitzer (`users/simon.json`). `push/check.cjs` rechnet unverändert, es übergibt `fetchAll` nur kein `ens:false` mehr.
- Altlasten: Reload-Hack aus v18 in `core.js`; Startarchiv `archive/` im Repo samt Code in `push/archive.cjs` und
  `eval/measure.cjs` (die zwei Tage liegen im Branch `live`); `eval/REVIEW.md` und `eval/UEBERGABE-v35.md`.

Bleibt bis zur Überprüfung am 28.12.2026: das inaktive Modell v2 (`MODEL`, H3, H4), `LAGE`, `CAL` mit `fitModel` und
`calibrateStation` (nur noch für eval). Was danach weg kann, steht in `NAECHSTE-SCHRITTE.md` unter «Aufräumen nach der
Überprüfung».

Texte:
- «Joran-Zutaten» heisst «Anzeichen für Joran (noch nicht geprüft)». Jede Zeile sagt, was sie misst und ab wann sie zählt.
- «Messung gegen Modell» heisst «Stimmen die Modelle gerade?». Der Text sagt, dass bei zwei Spots der Mittelwert zählt
  und woher die Zahlen kommen.
- Höhenwind: Höhe, Zeitfenster und Modell genannt; klarer, wann der Wind bis auf den See kommt; als Hinweis gekennzeichnet.
- «Kein Modell zeigt Wind aus deinen Richtungen» heisst «Kein Modell zeigt Wind im Zeitfenster». Die Methode nennt die
  drei Spots und dass ein Modell trifft, wenn es mindestens 1 Stunde am Stück die Schwelle erreicht.
- Methode ohne das Entfernte.

Nachweis, alles gegen origin/main 88d4180:
- `measure` bei 12 und 14 kn, auf den Entwicklungstagen (21) und auf allen 56 Tagen im Archiv (54 auswertbar, über
  `--neu`): alle Kennzahlen gleich, nur die Kopfzeile anders. Die JSON-Ausgabe bei 12 kn ist byte-gleich.
- `prognose.cjs` und `windbild.cjs --pruefen`: gleiche Ausgabe. Der Abschnitt «Lage von heute» in `app/windbild.js`, den
  `kette`, `lage-vorlauf`, `windbild-stunde` und `windbild` herausschneiden, ist unverändert.
- `gleich --erlaubt fetchAll`: 408 364 Vergleiche, mit `--voll` 1 088 964, je 0 Abweichungen. «NICHT GLEICH» kommt nur
  von den fünf absichtlich entfernten Namen `ensShare`, `contingency`, `calibrate`, `fetchEnsemble`, `fetchHypothesen`.
- `selftest` bestanden, `aufbau` in Ordnung (103 öffentliche Namen).
- `eval/windbild-test.py` auf die Startseite ohne Musterkarte umgestellt: 0 Fehler. Zwei Erwartungen waren seit v48
  veraltet (Wingreis und St-Blaise als Spots in See und Region; der Test war deshalb auf origin/main rot) und sind nachgeführt.
- Ganze App im Browser, hell und dunkel, mit Einstellungen, Push und Erklärungen: keine Konsolenfehler.

Umfang: 36 Dateien, 333 Zeilen neu, 1114 Zeilen weg (`app/windbild.js` 927 → 783 Zeilen).


## v50 (11.12.2026): Teilung des Joran nicht mehr als Tatsache

Anlass (Besitzer, 11.12.2026, 16:15): Die App zeigte «Wind kommt» und den Hinweis «Die Fallböen teilen sich oft zwischen
Vingelz und Alfermée». Die Teilung ist die Hypothese des Besitzers H-B1 und sollte nicht ungeprüft ausgegeben werden.

Prüfung (`node eval/bucht.cjs --bis 2026-12-11`, ganzes Seearchiv 15.10.–11.12., 58 Tage, beschreibend, kein Modell):
eine einzige Joran-Episode nach Regel E (25.10., Front-Joran). Sie zeigt einen Ast Richtung Ipsach (15 kn W, Vingelz
7 kn SW), keine Teilung. Ergebnis: H-B1 nicht belegt.

Geändert, nur Text:
- `lageHint` (App und Push): nennt nur noch die gemessene Differenz, und nur ab 4 kn («Ipsach misst jetzt N kn mehr als
  Vingelz …»). Vorher stand der Teilungssatz bei jeder Joran-Lage, auch wenn nur der Chasseral Nordwest meldete.
- Methode (`index.html`, `eval/METHODE.md`), Kommentar zu `lakeNow`, Text der Variante Abend-Joran im Windbild
  (`eval/windbild.vorlage.json`, neu gerechnet mit `node eval/windbild.cjs`: nur Text und Stand geändert): als Annahme
  gekennzeichnet.
- Die Regel in `lakeNow` (bei Joran-Lage zählt am See jede Richtung) bleibt. Mit allen Richtungen aktiv, wie beim Besitzer,
  wirkt sie nicht.

Nachweis gegen origin/main: `aufbau` in Ordnung, `selftest` bestanden, `gleich --erlaubt lageHint`: 0 Abweichungen
ausser `lageHint` (1249 von 9486 Schritten, Text).

«Wind kommt» am 11.12. (16 Uhr): kam allein vom Chasseral (33–36 kn aus 300–325°, Signal seit 1 Uhr, Stationsschwelle
14 kn bei 12 kn). Cressier 5–9 kn W bis SW (Regel E nicht erfüllt), Vingelz und Ipsach 2–5 kn NO, Modelle 0/4. Der Tag
war aber ab 9:46 foilbar (Ipsach 12–17 kn SW bis 11:50), und das Chasseral-Signal um 7:00 war das einzige rechtzeitige.
Am Nachmittag stand es nach dem Wind weiter. Die Kopplung H3 hätte nichts geändert (Cressier–Chasseral rund 8 K je km).

### Geprüft und verworfen: Chasseral-Signal für Joran nur mit Bestätigung aus Cressier (11.12.2026)

Idee (Besitzer und Claude, nach dem 11.12.): Ein Chasseral-Signal im System Joran zählt nur, wenn Cressier es bestätigt.
Varianten vor der Messung festgelegt: **e** = nur mit Regel E; **nahe** = Regel E oder Cressier die letzten 30 min im
Sektor von Regel E und im Mittel ≥ 8 kn. Nordlage (Chasseral System n) unverändert. Messbefehl `node eval/cha-joran.cjs
--T 12` (App wie ausgeliefert, MODEL inaktiv; Varianten legen sich über `nowcast`, kein Eingriff in den Kern). Fenster
Tag (users/simon.json), Holdout nicht gelesen. «danach» = 11.11.–10.12., für den Chasseral noch nie ausgewertet.

| Zeitraum | Schwelle | foilbar/ruhig | Recall See | Recall Ipsach | FPR See | Vorlauf See |
|---|---|---|---|---|---|---|
| Entwicklung 16.10.–5.11. | 12 kn | 9/12 | 0.78 → 0.67 | 0.71 → 0.57 | 0.75 → 0.42 | 106 → 21 min |
| danach 11.11.–10.12. | 12 kn | 12/18 | 0.83 → 0.67 | 0.82 → 0.64 | 0.39 → 0.33 | 126 → 32 min |
| Entwicklung | 14 kn | 6/15 | 0.67 → 0.50 | 0.60 → 0.40 | 0.67 → 0.47 | 75 → 20 min |
| danach | 14 kn | 9/21 | 0.67 → 0.56 | 0.67 → 0.56 | 0.24 → 0.14 | 44 → 11 min |

Beide Varianten rechnen gleich: Cressier war nie «nahe», ohne dass Regel E kam. Ohne das Chasseral-Signal kommt das erste
Signal zu spät an 21.10. (W, See ab 9:06, Signal 7:30 → 15:50), 9.12. (W, See ab 11:47, 7:00 → 20:20), 10.12. (W, See ab
9:58, 8:10 → 12:10) und 11.12. (W, See ab 9:46, 7:00 → 12:50). Die Nordlage 17.10. bleibt knapp rechtzeitig (11:00 →
15:30, See ab 15:46). Weg wären die Fehlalarme vom 16., 20., 27., 28.10. und 29.11.

**Entscheid: verworfen.** Der Recall sinkt bei 12 und 14 kn, der Vorlauf fällt unter 30 min (Akzeptanzregeln
eval/README.md). Kein Reviewer, weil nichts in den Code geht.

**Was die Messung zeigt:** Nordwest auf dem Kamm kündigt am See meist **Westwind** an, nicht Joran. Alle vier
verlorenen Tage waren West (Ipsach SW bis W). Der Fehler liegt im Namen («Joran/NW») und darin, dass das Signal nach dem
Wind stehen bleibt, nicht im Signal selbst. Foilbare Joran-Tage (Regel E um den Beginn) gibt es im Archiv weiterhin keine.

**Kandidaten für später** (je eigene Messung):
1. Name: Chasseral-Nordwest ohne Regel E als «Nordwest auf dem Kamm» statt «Joran/NW», auch im Windbild («Jetzt: Joran»).
   Achtung: `upSys` «joran» steuert `lakeNow` und `lageHint`; eine neue System-ID ändert Verhalten.
2. Anzeige nach dem Wind: War der See heute schon foilbar und ist wieder ruhig, nicht mehr «Wind kommt» allein wegen eines
   Signals, das seit vor dem Wind steht. Vorher messen, wie oft am selben Tag eine zweite Phase kommt. Der Push ist nicht
   betroffen (ein Live-Push pro Tag).

## v51 (11.12.2026): Nach dem Wind nicht mehr «Wind kommt», Name «Nordwest auf dem Kamm»

Besitzer, 11.12.: «Es war heute Vormittag ca. von 09–11 knapp foilbar. 12 kn Schwelle war erreicht. Seither aber nicht mehr.
Signal von vorher sollte nicht mehr ‹Wind kommt› heissen.» Dazu sein OK zum Namen (Kandidaten 1 und 2 aus v50).
Beides ändert nur die Anzeige. Push, Nachspielen in `eval/measure.cjs` und alle bestehenden öffentlichen Namen rechnen
wie vorher (`node eval/gleich.cjs --erlaubt lageHint`: 408'364 Vergleiche, nur `lageHint` aus v50 weicht ab, 4 neue Namen).

**Regel.** `windHeute` (Silo `see`) sucht den letzten foilbaren Zeitraum von heute an Vingelz und Ipsach (aktive Spots,
Werte ≥ Schwelle, Lücken bis 20 min, mindestens die Mindestdauer, Abdeckung wie in `lakeDay`). `nachWind` (Silo `messung`)
lässt danach nur Signale zählen, die nach dem Ende dieses Zeitraums eingesetzt haben (`since` später als das Ende). Die ersten
`NACH_WIND_MIN` = 30 min nach dem Ende zählen noch alle Signale: Eine kurze Flaute ist oft kein Ende. 30 min wie die
Upwind-Regel (Mittel über 30 min), nicht unabhängig gemessen. Verbrauchte Signale nennt die App: «Chasseral seit 01:00:
hat den Wind bis 11:47 angekündigt, zählt nicht mehr». `nochKeinWind` ändert nicht.

**Nachspielen** `node eval/nach-wind.cjs` (16.10.–11.12., 57 Tage, Tag 9–21 Uhr, Mindestdauer 1 h, Schritte 10 min,
Verzug 10 min, Stationen wie die App mit den letzten 91 Werten). Keine Akzeptanzmessung im Sinn von `eval/README.md`:
Die Wahrheit «zweite Phase am selben Tag» hat zu wenige Fälle.

| Schwelle | Wartezeit | Tage mit weniger «Wind kommt» | Minuten weg | weg, obwohl am selben Tag wieder foilbar |
|---|---|---|---|---|
| 12 kn | 0 min | 14 | 840 | 7 Schritte an 4 Tagen; 5 zweite Phasen verlieren die Ankündigung |
| 12 kn | 30 min | 10 | 690 | 21.10. 12:30 (+206 min), 19.11. 11:40 (+7), 19.11. 11:50 (+147) |
| 12 kn | 60 min | 9 | 520 | 19.11. 11:50 (+147) |
| 13 kn | 30 min | 6 | 530 | 19.11. 11:50 (+17), 12:00 (+7) |
| 14 kn | 30 min | 6 | 360 | 19.11. 11:50 (+17), 12:00 (+7), 20.11. 16:30 (+17), 16:40 (+7) |

Am 11.12. bei 12 kn: «Wind kommt» fällt von 12:30 bis 16:40 weg (160 min). Der Preis: An einem Tag (19.11., 12 kn) kam
eine zweite foilbare Phase, die nur ein altes Signal angekündigt hatte; diese Ankündigung fehlt jetzt. Bei 14 kn keiner.
60 min wäre an diesen Tagen etwas vorsichtiger, 30 min ist vorab begründet und nicht auf diese 57 Tage angepasst.

**Name.** `sysName`: Chasseral mit Richtung Joran/NW heisst ohne Regel E «Nordwest auf dem Kamm» (Signalzeile, Urteil,
Push-Text, Stationsliste: «Nordwest auf dem Kamm (Joran nur mit Regel E)»). Die System-ID bleibt «joran», weil `upSys`
`lakeNow` und `lageHint` steuert. Im Windbild heisst die Lage «Nordwest auf dem Kamm», wenn `vorwahl` sie «ohne
Joran-Zeichen» gewählt hat. Lage, Karte und Spots bleiben die der Joran-Lage.

**Offen.**
- Live (nur Regel E) und Windbild (Regel E oder Joran-Zeichen der Modelle) nennen den Joran nach verschiedenen Regeln.
  Zeigen die Modelle Joran-Zeichen ohne Regel E, steht in der Signalzeile «Nordwest auf dem Kamm», im Windbild «Joran».
- Nach dem Wind zählt das Windbild das alte Signal weiter für die Lage. Das betrifft nur die Lage, nicht «Wind kommt».
- Die Karte zeichnet bei «Nordwest auf dem Kamm» das Joran-Feld. Ob am See dann meist West kommt (v50: NW auf dem Kamm
  ging meist West am See voraus), ist eine eigene Messung.

Prüfungen: `node eval/aufbau.cjs` in Ordnung, `node eval/selftest.cjs` bestanden (14 neue Fälle zu `windHeute`,
`nachWind`, `sysName`), `node eval/gleich.cjs --erlaubt lageHint` wie oben, `node eval/windbild.cjs --pruefen`.

## v52 (11.12.2026): Kein «Wind kommt» mehr aus Upwind-Signalen

Besitzer, 11.12.: «Das Wording muss logisch sein! ‹Wind kommt› sollte bedeuten: Wind kommt in den nächsten ~30 bis 90 Minuten.»

**Messung** `node eval/wind-kommt.cjs` (16.10.–11.12., 57 Tage, Fenster des Besitzers Tag 9–21, Mindestdauer 1 h, Schritte 10 min,
Verzug 10 min, 91 Werte je Station wie die App). Gemessen ist die Regel bis v50: «Wind kommt», sobald Regel E oder ein
Push-fähiges Upwind-Signal steht und der See noch nicht foilbar ist. Wahrheit: Beginn eines foilbaren Zeitraums an Vingelz
oder Ipsach. Beschreibend, keine Anpassung; der Holdout ist mitgelesen.

| | 12 kn | 14 kn |
|---|---|---|
| Ankündigungen (zusammenhängende Strecken mit «Wind kommt») | 161 an 32 Tagen | 131 an 26 Tagen |
| foilbarer Wind innert 30 min / 30–90 min | 9 / 10 | 11 / 4 |
| nach 90–180 min / später | 11 / 13 | 6 / 9 |
| kein foilbarer Wind am selben Tag | 118 (73 %) | 101 (77 %) |
| Schritte mit «Wind kommt», Wind innert 90 min | 14 % (467) | 8 % (377) |
| davon Signal höchstens 60 min alt | 20 % (128) | 12 % (99) |

Je Station bei 12 kn (Ankündigungen, Wind innert 90 min, kein Wind am Tag): Chasseral 67, 6, 48; Grenchen 57, 3, 50;
Wynau 25, 2, 18; Payerne 6, 5, 0; Neuchâtel 3, 2, 1; Cressier 3, 1, 1.

**Folgerung.** Nach der Definition des Besitzers stimmte «Wind kommt» fast nie. Das Alter des Signals trennt nicht: Eine Altersgrenze
von 90 min lässt 19 % richtige Schritte übrig (ohne Grenze 14 %) und streicht dabei 31 richtige. Die Aussage «Messstationen
in Anströmrichtung zeigen den Wind oft 30 bis 90 Minuten früher» in der Methode war nicht belegt; sie ist ersetzt.

**Entscheid des Besitzers (11.12.):** Variante «Modellwort und Signalzeile». Verworfen: eigenes Wort «Upwind-Signal» als Urteil;
«Wind kommt» vorläufig nur für West-Stationen (zu wenige Tage, Regel: 10 Ereignistage).

**Geändert, nur Anzeige und Text:**
- Startseite und Urteil: Ein Upwind-Signal bestimmt das Wort nicht mehr. Das Wort kommt aus Sturm, Seemessung («Jetzt
  foilbar», «Noch kein Wind») und Modellen. Das Signal steht als eigene Zeile «Upwind-Signal: Chasseral 35 kn Nordwest auf
  dem Kamm seit 01:00», im Urteil mit «Ein Hinweis, keine Ankündigung».
- `nochKeinWind`: Ein Signal hält «Noch kein Wind» nicht mehr auf (vorher: jedes Signal, auch ungeprüft). Sturm geht vor.
- Push: Titel «Upwind-Signal — Messung» statt «Wind kommt — Messung». Bedingung, Zeitpunkt und Priorität unverändert;
  `eval/measure.cjs` misst den Push wie bisher.
- Methode (`index.html`): Abschnitt «Upwind-Signal» mit den Zahlen oben statt «oft 30 bis 90 Minuten früher».
- v51 «nach dem Wind» zurückgenommen (`windHeute`, `nachWind`, `NACH_WIND_MIN`, `eval/nach-wind.cjs`; in Commit b2bf679
  erhalten): Ohne Versprechen gibt es nichts, das nach dem Wind veralten könnte. Der Text «hat den Wind bis 11:47
  angekündigt» war zudem selbst unlogisch (Signal seit 01:00, Wind ab 09:46). `sysName` aus v51 bleibt.
- Neu `eval/IDEEN.md`: H-W1, West-Stationen als Kandidaten für ein echtes «Wind kommt».

**Offen.** Push-Priorität 4 (hoch) für einen Hinweis; der Push des Besitzers ist aus. Die Farbe des Urteils kommt jetzt immer aus den
Modellen, auch wenn ein Signal steht.

## v53 (11.12.2026): Nordwest heisst «Nordwest», Joran nur mit Regel E

Besitzer, 11.12.: «Joran/NW am See auch umbenennen.» Bisher hiess der Sektor 280–340° überall «Joran/NW»: am See (Vingelz
3 kn NW → «Joran/NW»), in der Prognose («9 kn Joran/NW in Vingelz»), im Push-Text der Prognose und an den Upwind-Stationen.
Belegt ist Joran aber nur mit Regel E (v50: auf Nordwest am Chasseral folgte am See meist West oder kein Wind).

**Geändert, nur Text:**
- `DIRS`: Name «Nordwest» statt «Joran/NW». Kennung bleibt «joran», Sektor 280–340° bleibt.
- `sysName`: Nordwest heisst mit Regel E «Joran», ohne Regel E auf dem Chasseral «Nordwest auf dem Kamm», sonst «Nordwest».
- «Jetzt foilbar» mit einer am See nicht gewählten Richtung (`viaUp`): statt «Joran (am See umgelenkt, SW)» die gemessene
  Richtung mit «Richtung nicht gewählt, zählt, weil Regel E Joran meldet» bzw. «… weil eine Upwind-Station Nordwest meldet».
  Die Regel in `lakeNow` selbst (Annahme H-B1) ist nicht geändert; mit allen Richtungen aktiv (Einstellung des Besitzers) greift sie nicht.
- Methode (`index.html`): ein Satz dazu.

**Nachweis:** `node eval/gleich.cjs --erlaubt lageHint,nochKeinWind` zeigt Abweichungen in `upwindNow`, `nowcast` und
`describe`, weil der Name in deren Ergebnis steht. Derselbe Lauf mit dem alten Namen in `DIRS` (`--erlaubt …,DIRS`) zeigt
nur `lageHint` aus v50: Es ändert sich nur der Name. `selftest` bestanden (sysName mit und ohne Regel E),
`windbild.cjs --pruefen` stimmt, `windbild-test.py` 131 ok, Seite mit echten Messdaten: Vingelz «NW Nordwest».

**Offen.** Die Lagen im Windbild heissen weiter «Joran», «Front-Joran», «Abend-Joran»; ohne Joran-Zeichen steht seit v51
«Nordwest auf dem Kamm». Ob Joran-Zeichen der Modelle allein den Namen «Joran» rechtfertigen, ist nicht gemessen.

## v54 (11.12.2026): Lage im Windbild heisst «Joran» nur mit Regel E

Nachzug zu v53. Die Lage `joran` im Windbild hiess «Joran», sobald die Modelle Joran-Zeichen zeigten; ohne Zeichen stand seit
v51 «Nordwest auf dem Kamm». Joran-Zeichen der Modelle sind als Beleg für Joran am See nicht gemessen, Regel E schon (v50).

**Geändert, nur Text (`app/windbild.js`, `joranName`):**
- Kopf «Jetzt:», Zeitfenster, Name des Bilds live und je Modellstunde: «Joran» nur mit Regel E (`nc.eOk`), sonst nach der
  Quelle «Nordwest auf dem Kamm» (Chasseral, Messung oder Prognose) bzw. «Nordwest». Modellstunden ohne Messung heissen «Nordwest».
- Beschriftung der Karte (aria-label): ohne «Front-Joran»/«Abend-Joran», solange die Lage nicht «Joran» heisst.
- Methode (`index.html`): «… und im Windbild heisst Nordwest «Nordwest»».

**Nicht geändert:** Wahl der Lage (`vorwahl`, `stunde`, `mischLage`), Karte, Feld, Varianten, `data/windbild.json`.

**Nachweis:** `aufbau` in Ordnung, `selftest` bestanden, `gleich` wie v53 (nur Namen in `upwindNow`, `nowcast`, `describe`
und `lageHint` aus v50; `core` in v54 unverändert), `windbild.cjs --pruefen` stimmt, `windbild-test.py` 131 ok, 0 Fehler.
Seite mit echten Messdaten 11.12. abends: Windbild «Jetzt: Nordwest auf dem Kamm · Messung Chasseral, ohne Joran-Zeichen»,
keine Konsolenfehler.

**Offen.** Die Varianten «Front-Joran» und «Abend-Joran» (Vorlage, Variantenwahl) und das Feld der Lage `joran` sind nicht
gegen Messungen am See geprüft. Sie bleiben, bis eine Messung zeigt, ob ihr Bild am See stimmt.

## v55 (11.12.2026): Windbild ohne Regel E nur Messwerte; Signal-Push leise

Besitzer, 11.12., drei offene Punkte aus v54. Entscheide: Windbild «Nur Messwerte», Signal-Push «Leise, als Hinweis»,
«Wind kommt» vormerken. Ein erster Anlauf, den Signal-Push ganz zu streichen, ist auf Wunsch des Besitzers gestoppt und
nicht committet.

**1. Name und Bild im Windbild (`app/windbild.js`, `ohneBild`).** Seit v54 heisst die Lage `joran` ohne Regel E
«Nordwest» bzw. «Nordwest auf dem Kamm», gezeichnet wurde aber weiter das Joran-Feld (Abend-Joran: 0 Messtage, Front-Joran:
1). Neu: Heisst die Lage nicht «Joran», zeichnet die Karte kein Feld. Sie zeigt nur die Messwerte (im Regler die
Modellwerte an den Spots), Wingreis und St-Blaise stehen ohne Wert, die Ecke zeigt «nur Messwerte», die Kopfzeile
«kein geprüftes Bild». Die Wahl der Lage (`vorwahl`, `stunde`, `mischLage`), Regler, Quote und `data/windbild.json` sind
unverändert. Mit Regel E bleibt das Joran-Bild.

**2. Signal-Push (`push/check.cjs`).** Titel «Hinweis: Upwind-Signal» statt «Upwind-Signal — Messung», Priorität 2 (ntfy:
ohne Ton und Vibration) statt 4. Bedingung, Text und Sturmwarnung unverändert.

**3. «Wind kommt».** Nicht lösbar mit den heutigen Daten (West-Stationen: 12 Ankündigungen bei 12 kn). Vorgemerkt in
`eval/IDEEN.md` mit dem Joran-Bild und den Joran-Zeichen der Modelle.

Methode (`index.html`): Abschnitte «Windbild» und «Push».

**Nachweis:**

| Prüfung | Ergebnis |
|---|---|
| `aufbau` | in Ordnung |
| `selftest` | bestanden |
| `gleich` (gegen origin/main, v54) | 408 364 Vergleiche, 0 Abweichungen (`core` unverändert) |
| `windbild.cjs --pruefen` | stimmt |
| `windbild-test.py` | 140 ok, 0 Fehler; neu O (Nordwest ohne Regel E: kein Feld, Spots ohne Wert, Regler ohne Bild) und P (mit Regel E: Joran-Bild) |
| Push-Lauf mit Attrappe | Signal: «Hinweis: Upwind-Signal» mit Priorität 2; Sturm und «Am See erreicht» wie bisher |
| Seite mit echten Messdaten, 11.12. abends | Windbild «Jetzt: Nordwest auf dem Kamm · live, kein geprüftes Bild», keine Konsolenfehler |

### Regel E retrospektiv (11.12.2026)

Besitzer: «Prüfe Regel E retrospektiv und entscheide selbst, wie du sie gewichtest. Für mich ist es eines der möglichen
Signale.» Frage: Verdient der Push aus Regel E wieder Priorität 4, während die übrigen Signale leise (2) kommen?

**Entscheidungsregel, vor der Messung festgelegt:** Priorität 4 für Regel E nur, wenn bei 12 kn mindestens
5 Ankündigungen vorliegen und nach mindestens zwei Dritteln davon am selben Tag foilbarer Wind an den See kam. Sonst
bleibt Priorität 2, vorläufig, und die Prüfung wird wiederholt, sobald die Fallzahl reicht.

**Herkunft der Angabe «an 1030 Abenden geprüft, 69 % Treffer, 78 % Erfassung»:** erster Upload vom 5.9.2026
(`index.html`, Commit 7c9fe65), ohne Methode, ohne Daten, ohne Definition von «Treffer» und «Erfassung». Eine Seemessung
gab es damals nicht (Archiv ab 15.10.2026). Nicht nachprüfbar; in `core/messung.js` und `eval/METHODE.md` so vermerkt.

**Messung:**

| Was | Befehl | Ergebnis |
|---|---|---|
| Wie oft feuert Regel E (14–21 Uhr)? | `node eval/regel-e.cjs` | 2020–11.12.2026: 250 Abende, rund 36 je Jahr; 80 % mit Nordwest auf dem Chasseral; je Monat über alle Jahre: Jan 10, Feb 17, Mär 16, Apr 24, Mai 23, Jun 31, Jul 53, Aug 39, Sep 17, Okt 8, Nov 5, Dez 7 |
| Regel E gegen den See (ab 16.10.) | `node eval/regel-e.cjs`, Abschnitt «Seit dem 16.10.» | ein Abend: 25.10. ab 16:40, Ipsach max. 22 kn, Vingelz 12 kn |
| Regel E als Ankündigung vor dem Wind (Fenster Tag, Lieferverzug 10 min) | `node eval/wind-kommt.cjs --T 12`, Zeilen «E» | 0 Ankündigungen. Am 25.10. war der See seit vor 13 Uhr foilbar (Ipsach 28–31 kn SW); Regel E kam mit dem Frontdurchgang um 16:40, als Cressier auf 284° drehte |
| Chasseral Nordwest ohne Regel E (zum Vergleich) | `node eval/regel-e.cjs` | 7 Abende, Ipsach max. 8, 3, 3, 7, 3, 19, 6 kn: einer foilbar |

**Entscheid (Claude): Priorität 2 bleibt, vorläufig.** 0 von mindestens 5 nötigen Ankündigungen; die Regel ist mit
den Daten von heute nicht erfüllbar, aber auch nicht verletzt. Regel E bleibt sonst, wie sie ist: einzige Bedingung für
den Namen «Joran» und das Joran-Bild im Windbild, Signal in der Signalzeile, Ausnahme für die Richtung am See.

**Was die Messung nicht zeigen kann:** Regel E feuert vor allem April bis September; das Archiv deckt nur Herbst und
Winter ab. Bei rund 36 Abenden je Jahr liegen im Sommer 2027 genug Fälle vor. Wiederholen mit `node eval/regel-e.cjs` und
`node eval/wind-kommt.cjs --T 12` sowie `--T 14` (vorgemerkt in `eval/IDEEN.md`).

## Signalsuche (11.12.2026): neuer Messbefehl, erster Lauf

Besitzer, 11.12.: «Für mich ist es [Regel E] eines der möglichen Signale. Es gibt bestimmt noch weitere, und diese will ich
im Verlauf der nächsten Monate herausfinden und die Prognose kontinuierlich verbessern.»

**Neu:** `eval/signalsuche.cjs`. Kandidat = Station × Sektor × Schwelle, Signal in der Form der App, Ankündigung gegen die
foilbaren Zeiträume am See. Aufteilung und Regeln vor dem ersten Lauf festgelegt (Kopf des Skripts): Suchteil
16.10.–30.11. ohne Holdout aus `eval/split.json`, Prüfteil ab 1.12.; Kandidat mit mindestens 5 Ankündigungen an
3 Tagen, mindestens 50 % Treffer (Wind innert 90 min), höchstens 25 % ohne Wind am Tag, Vorlauf der Treffer mindestens
30 min. Die Funktion für die foilbaren Zeiträume liegt jetzt in `eval/measure.cjs` (`phasen`) und wird von
`eval/wind-kommt.cjs` mitbenutzt; dessen Ausgabe ist vor und nach dem Umzug identisch (`--T 12 --bis 2026-12-10`).

**Erster Lauf** (Fenster Tag, Einstellungen des Besitzers, Stand Archiv 10.12.):

| | 12 kn | 14 kn |
|---|---|---|
| Suchteil | 41 Tage, 21 foilbar | 41 Tage, 14 foilbar |
| Prüfteil (1.–10.12.) | 10 Tage, 2 foilbar | 10 Tage, 2 foilbar |
| Zufall (Wind innert 90 min nach einem beliebigen Schritt) | 6 % | 4 % |
| Kandidaten, die im Suchteil bestehen | 1 von 768: Grenchen O ≥ 12 kn (6 Ank./4 Tage, 67 %, Vorlauf 39 min) | 2 von 768: Bullet SW ≥ 10 kn (6/5, 83 %), Payerne SW ≥ 10 kn (5/4, 80 %) |
| im Prüfteil bestätigt | 0 (zu wenige Ankündigungen) | 0 (zu wenige Ankündigungen) |
| Regel E | keine Ankündigung | keine Ankündigung |

**Befund:** Kein Signal dieser Form kündigt die Mehrheit der foilbaren Tage an: Höchstens 4 von 21 ersten foilbaren
Zeiträumen hatten 30–90 min vorher ein Signal. Viele Kandidaten treffen (SW-Stationen, 50–60 %), aber meist unter
30 min vor dem Wind: Sie zeigen, dass der Wind da ist, kündigen ihn aber nicht an. Chasseral SW und W treffen 7–25 %
bei 40–80 % ohne Wind am Tag; das bestätigt v52.

**Entscheid:** Nichts an der App geändert. Kandidaten in `eval/IDEEN.md`; Lauf monatlich wiederholen.

## Kurzfristprognose 1–6 h (11.12.2026): Modellläufe gesichert, Messbefehl, K1 eingefroren

Besitzer, 11.12.: «Claude soll mit wachsendem Datensatz selbständig dazulernen und die Prognosequalität immer mehr
verbessern. Langfristig will ich so früh wie möglich und mit absoluter Wahrscheinlichkeit wissen, wann es sich lohnt.
Die Prognose soll die Modelle lokal übertreffen, kurzfristig bis zu 6 Std.»

**Daten:** Open-Meteo archiviert seit 2.4.2026 die einzelnen Modellläufe (Single Runs API, höchstens ein Lauf je Modell
und 3 h). Damit lässt sich nachspielen, was ICON-CH1, ICON-CH2, ICON-D2 und AROME zu jeder Stunde wirklich vorhergesagt
hatten. Neu: `push/laeufe.cjs` sichert jeden Lauf an den drei Spots (0–24 h ab Start) als `laeufe/JJJJ-MM-TT.json` im
Branch `live`, Schritt «Modellläufe sichern» der Action, höchstens 30 Läufe je Aktionslauf (Tageslimit Open-Meteo); die
Zeit ab 15.10. füllt sich nach und nach. Verzug bis ein Lauf abrufbar ist (Open-Meteo, 11.12.): CH1 2 h, CH2 3.2 h,
D2 1.3 h, AROME 4.3 h; das Nachspielen nimmt 2, 3.25, 1.5 und 4.5 h.

**Messbefehl:** `eval/kurzfrist.cjs --T 12` (Kontrolle `--T 14`). Wahrheit je Stunde, Prognosen, K1, Mass und Regeln
R1–R5 stehen im Kopf des Skripts und wurden vor der ersten Messung festgelegt. Kurz: Zielstunde foilbar, wenn an
Vingelz oder Ipsach mindestens 40 min ≥ T; Vergleich «Modelle» (Anteil der vier Modelle ≥ T), jedes Modell roh,
Persistenz; K1 = logistische Regression (Ridge λ 1, neun feste Merkmale aus Modellwerten, Seewind der letzten Stunde
und Vorlauf), lernt je Testwoche nur aus früheren Wochen. Brier-Score, Intervall 90 % über ganze Tage. Seewerte vor t0 mit 10 min Lieferverzug wie
`eval/measure.cjs` (nach dem ersten Lauf ergänzt, damit die Persistenz nicht in die Zukunft sieht; die Zahlen unten
sind mit Verzug).

**Erste Messung** (Läufe für 1372 von 1609 Modellstarts geholt, Rest am Tageslimit gescheitert; Fälle ohne den Lauf, den
ein Modell zu t0 gehabt hätte, zählen nicht. Bis 10.12., Holdout 6.–10.11. tabu):

Rückblick über alle Fälle, 12 kn (2191 Fälle an 39 Tagen, 547 foilbare Zielstunden an 16 Tagen), Brier-Score:

| Vorlauf | Modelle (Anteil) | Persistenz | ICON-CH1 | ICON-CH2 | ICON-D2 | AROME |
|---|---|---|---|---|---|---|
| 0–1 h | 0.066 | 0.050 | 0.075 | 0.135 | 0.120 | 0.053 |
| 2–3 h | 0.070 | 0.088 | 0.098 | 0.126 | 0.128 | 0.055 |
| 5–6 h | 0.076 | 0.117 | 0.090 | 0.140 | 0.143 | 0.077 |

Als Ja/Nein (Modell ≥ T): AROME erfasst 82 % der foilbaren Stunden, ICON-CH1 74 %, ICON-CH2 57 %, ICON-D2 51 %; alle mit
1–4 % Fehlalarmen. Die Mehrheit von drei Modellen erfasst 59 %. Die Modelle verpassen also eher, als dass sie falsch
alarmieren, und der Anteil der vier Modelle ist schlechter als AROME allein.

K1 auf den Testwochen ab 16.11. (12 kn: 1554 Fälle, 478 foilbare Zielstunden an 9 Tagen; 14 kn ab 23.11.: 1122 Fälle,
140 foilbare an 3 Tagen):

| | 12 kn, 1–3 h | 12 kn, 4–6 h | 14 kn, 1–3 h | 14 kn, 4–6 h |
|---|---|---|---|---|
| Brier K1 | 0.037 | 0.049 | 0.044 | 0.047 |
| Brier Modelle (Anteil) | 0.066 | 0.074 | 0.093 | 0.082 |
| Brier bestes Einzelmodell (AROME) | 0.041 | 0.056 | 0.079 | 0.070 |
| ΔBrier K1 − Modelle [90 %] | −0.029 [−0.058, −0.007] | −0.025 [−0.050, −0.006] | −0.049 [−0.102, −0.012] | −0.035 [−0.075, −0.005] |
| ΔBrier K1 − AROME [90 %] | −0.004 [−0.016, 0.006] | −0.007 [−0.026, 0.008] | −0.035 [−0.071, −0.008] | −0.023 [−0.051, −0.003] |
| Tage mit foilbaren Stunden | 9 | 9 | 3 | 3 |
| R1 Fallzahl / R2 besser / R3 verlässlich / R4 verpasst nicht mehr | nein / nein / nein / ja | nein / nein / nein / ja | nein / ja / ja / ja | nein / ja / ja / ja |

**Befund:** K1 schlägt den Anteil der vier Modelle klar, bei 12 kn aber AROME allein nicht sicher (Intervall schliesst
0 ein). Bei 12 kn ist K1 zu vorsichtig: In den Klassen 0.1–0.7 kam der Wind in 89–100 % der Fälle (R3 verfehlt).
Persistenz (der Wind der letzten Stunde bleibt) ist nur in der ersten Stunde besser als die Modelle. Bei
14 kn besteht K1 R2–R4, aber auf nur 3 Tagen. Alle foilbaren Tage dieser Zeit waren Westlagen im Spätherbst; über
Bise, Joran und thermischen Wind sagt die Messung nichts.

**Entscheid:** Nichts an der App geändert. K1 bleibt unverändert eingefroren und wird monatlich nachgemessen (geplante
Aufgabe «Joran Signalsuche monatlich»). Eine Variante (zum Beispiel weniger Schrumpfung gegen die Vorsicht oder mehr
Gewicht für AROME) wäre K2 und zählt erst auf den Wochen nach ihrem Einfrierdatum. Nebenbefund für die App: Die Stufe
der App zählt alle vier Modelle gleich; ICON-CH2 und ICON-D2 verpassen hier fast die Hälfte der foilbaren Stunden.
Kein eigener Entscheid, weil die Messung nur Spätherbst-Westlagen enthält; vorgemerkt in `eval/IDEEN.md`.

## v56 (11.12.2026): Lernende Kurzfristprognose lernt monatlich und schaltet sich nach Regeln selbst ein

Besitzer, 11.12.: «KI soll die App kontinuierlich verbessern, und das möglichst selbständig. Die Meteo-Modelle sollen lokal
deutlich übertroffen werden. Das ist das primäre Ziel. Sie soll kontinuierlich (monatlich) lernen, wenn neue Daten
verfügbar sind.» Entscheide des Besitzers am selben Tag: einschalten **automatisch nach Regeln** (Push bei jedem Wechsel);
«deutlich» heisst **mindestens 20 % besser** als das beste Einzelmodell, je Vorlaufgruppe und gesichert; PRs für diese
Arbeit darf Claude anlegen und mergen, wenn Aufbau, Selbsttest und Gleichheit grün sind.

**Regel R2 verschärft** (`eval/kurzfrist.cjs`): zusätzlich 1 − B_Variante / B_bestes ≥ 0.20. Festgelegt nach der ersten
Messung, aber nur strenger; nichts gelockert. Mit dem Stand 10.12. erfüllt K1 bei 12 kn 11 % (1–3 h) und 12 % (4–6 h),
bei 14 kn 44 % und 33 % (dort fehlt R1: 3 Tage mit Wind).

**Zweite Variante K1b**, eingefroren 11.12., zählt ab der Woche vom 14.12.: dieselbe Regression, aber jedes Modell mit
eigenem Gewicht statt Mittel, Maximum und Anteil. Gewählt nach einer Probe auf den Testwochen 16.11.–10.12. (zählt nicht,
darum erst ab 14.12.). Brier gegen AROME bei 12 kn, 1–3 h / 4–6 h:

| Probe | 1–3 h | 4–6 h |
|---|---|---|
| K1 | 11 % besser | 12 % besser |
| λ 0.1 statt 1 | praktisch gleich wie K1 (0.035 statt 0.034 bei 0–1 h) | gleich |
| K1 + Persistenz (Stunde vor t0 foilbar), auch × Vorlauf | 9–11 % | 11–13 % |
| jedes Modell einzeln (K1b) | 10 % | 20 % |
| jedes Modell einzeln × Vorlauf | 13 % | 17 % |

Alles liegt im Rauschen von 9 Tagen mit Wind. Die Vorsicht von K1 in den mittleren Klassen bleibt bei jeder Probe; sie
kommt eher aus den wenigen Windtagen als aus der Strafe. K1b ist gewählt, weil es eine eigene Hypothese ist (Modelle
unterschiedlich gewichten, `eval/IDEEN.md`), nicht weil es sicher besser ist. Die ursprünglich geplante Variante mit
λ 0.1 ist verworfen.

**Neu:**
- Silo `kurzfrist` (`core/kurzfrist.js`): Seestunde, Modellwert, Merkmale je Satz, Fit, Wahrscheinlichkeit, Schalter
  (`kfAktiv`) und die Prognose der nächsten 6 Stunden für die App (`kfJetzt`). Messung, Lernlauf und App rechnen damit
  gleich. `eval/kurzfrist.cjs` ist jetzt ein Modul; K1 rechnet nach dem Umzug Zahl für Zahl wie vorher (Brier, ΔBrier mit
  Intervall, Klassen, Alarm, Regeln bei 12 und 14 kn, Stand 10.12.).
- `eval/lernlauf.cjs` und GitHub Action `joran-lernen.yml` (am 1. jedes Monats, 03:41 UTC): misst bei 12 und 14 kn,
  schaltet die Variante mit dem grössten kleinsten Vorsprung ein, wenn sie bei 12 kn R1–R4 und bei 14 kn R5 erfüllt,
  sonst keine. Gewichte jeder Variante auf allen Fällen je Schwelle 12 und 14 kn. Ergebnis im Branch `live`,
  `lernen/kurzfrist.json`; Push bei jedem Wechsel. Die Push-Action übernimmt `lernen/` unverändert (vorher hätte sie den
  Ordner alle 10 Minuten entfernt); beide Veröffentlichungen lokal nachgespielt.
- App: Startseite «Lernende Prognose: 13 Uhr 39 % · …» nur, wenn eingeschaltet und die Schwelle gemessen ist (12 oder
  14 kn); im Blatt «Erklärungen» der Stand (aktiv, in Messung, noch kein Lernstand) mit dem Grund.
- Lauf mit dem Stand 10.12.: aktiv keine. K1 fehlt bei 12 kn R1 (9 von 10 Tagen mit Wind), R2 (11/12 %, nicht gesichert)
  und R3; K1b hat noch keine zählende Woche.

**Nebenbei korrigiert:** Im Blatt «Erklärungen» stand bei den Upwind-Stationen noch «zeigen den Wind oft 30 bis 90
Minuten, bevor er am See ankommt». v52 hat das widerlegt; jetzt: «Ein Signal ist ein Hinweis, keine Ankündigung».

**Gelöscht:** die geplante Aufgabe «Modellprüfung Ende Dezember» (28.12.). Ereignistage bei 12 kn am 11.12.: West 5,
Bise 4, sonst 0 (nötig 10 je System, seit 11.11. ein West-Tag dazu); eine Aktivierung von Modell v2 war bis 28.12.
ausgeschlossen. Seit v52 bestimmt ein Upwind-Signal das Wort nicht mehr, und die Suche nach Stationsschwellen macht
`eval/signalsuche.cjs` monatlich. Ein neuer Holdout über die jüngsten Tage hätte der Kurzfristprognose ihre Testwochen
genommen.

**Prüfungen:** Aufbau in Ordnung; Selbsttest alle bestanden (8 neue Tests zu Kern und Schalter); Gleichheit 408'364
Vergleiche, 0 Abweichungen (neu nur die 9 Namen des Silos und `fetchLernen`); Anzeige im Browser mit gestellter Uhr und
Test-Lernstand geprüft.

**Grenzen:** 16 Tage mit Wind, alle Westlagen im Spätherbst. Ob die Gewichte im Sommer (Thermik, Joran) tragen, ist
offen; der Lernlauf misst über alle Wochen, ein Verfall zeigt sich darum spät (`eval/IDEEN.md`, Punkt 5). Zwei Varianten
erhöhen die Chance, dass eine zufällig besteht, leicht.

## v57 (11.12.2026): Unabhängiger Reviewer zu v56, Regeln R2 und R3 strenger

**Reviewer** (Subagent ohne Kenntnis des Bauwegs, Diff von PR #50 und #51, Holdout tabu): **vorläufig annehmen, keine
blockierenden Defekte.** Selbst gemessen: Aufbau, Selbsttest und Gleichheit grün; kein Datenleck (Merkmale nur aus
Läufen, die zum Zeitpunkt t0 vorlagen, Gewichte nur aus früheren Wochen); `kfJetzt` der App rechnet über 2191 Fälle wie die
Messung (0 Abweichungen); beide Veröffentlichungen im Branch `live` sicher. Seine Hinweise und was daraus wurde:

| Hinweis | Entscheid |
|---|---|
| 20 % nur als Punktwert geprüft; «gesichert» galt nur für «besser als 0» | Besitzer: **20 % müssen gesichert sein** (neu in R2) |
| R3 bleibt mit wenigen Fällen leer; bei 14 kn sagt K1 in der Klasse 0.1–0.3 im Mittel 20 %, beobachtet 77 % | Besitzer: **Mitte 0.1–0.9 zusammen prüfen** (neu in R3) |
| Kein Push, wenn nur die Schwellen wechseln (gleiche Variante, 14 kn ein oder aus) | behoben |
| Anzeige: aktiv, aber Seemessung oder Modelle fehlen → Startseite schweigt; Lernstand mit alter Version; «K1: –» ohne Testwoche bei 14 kn | behoben (Hinweis «gerade nicht berechenbar», «Lernstand veraltet», «14 kn: noch keine Testwoche, R5 nicht prüfbar») |
| Erster Lauf der Action mit unvollständigen Läufen im Branch `live` | Lauf wird am 12.12. wiederholt, wenn die Läufe zurück bis 15.10. vorliegen |
| Zwei Varianten erhöhen die Chance auf ein zufälliges Bestehen (etwa × 1.14) | tragbar, bleibt so |
| Betrieb: Verzug der Läufe aus einer Ablesung; Push geht verloren, wenn ntfy ausfällt; Besitzer misst mit 13 kn | vermerkt, keine Änderung |

**R2 neu:** zusätzlich obere Grenze des 90-%-Intervalls von B_Variante − 0.8 · B_bestes < 0 (Bootstrap über Tage, eigene
Ziehungen, damit die übrigen Intervalle gleich bleiben). **R3 neu:** zusätzlich alle Prognosen mit 0.1 ≤ P < 0.9 zusammen,
ab 20, höchstens 0.15 Abweichung. Beides nur strenger, nichts gelockert. K1 rechnet in allen bisherigen Zahlen gleich
(ΔBrier, Intervalle, Klassen bei 12 und 14 kn, Stand 10.12.).

| Stand 10.12., K1 | 12 kn 1–3 h | 12 kn 4–6 h | 14 kn 1–3 h | 14 kn 4–6 h |
|---|---|---|---|---|
| besser als AROME | 11 % | 12 % | 44 % | 33 % |
| K1 − 0.8 · AROME, 90 % | 0.004 [−0.005, 0.013] | 0.004 [−0.010, 0.019] | −0.019 [−0.040, −0.003] | −0.009 [−0.021, −0.001] |
| Mitte: Prognose / beobachtet (n) | 0.69 / 0.94 (120) | 0.62 / 0.97 (88) | 0.54 / 0.94 (53) | 0.55 / 0.95 (42) |
| Tage mit Wind | 9 | 9 | 3 | 3 |

Lesart: Bei 14 kn wären die 20 % sogar gesichert, aber auf 3 Windtagen; R1 fehlt. Bei 12 kn fehlen R1, R2 und neu klar
R3: Sagt K1 50 bis 90 %, kam der Wind fast immer. K1 ist zu vorsichtig, nicht zu kühn. Das kostet keine Fehlalarme,
aber Vertrauen in die Zahl; Gegenmittel ist K2 (`eval/IDEEN.md`), erst nach den Regeln dort.

**Prüfungen:** Aufbau in Ordnung; Selbsttest alle bestanden (ein neuer Test zu den Gründen, Tests zu Push und App
ergänzt); Gleichheit gegen main 408'364 Vergleiche, 0 Abweichungen. Der Zähler «8 neue Tests» bei v56 stimmt (der Reviewer zählte 9).


## v58 (11.12.2026): Karte aufgeräumt

Besitzer (Screenshot Ausschnitt See, 21:47): «Die Karte ist noch zu unübersichtlich. Räum auf.» Nur Anzeige, keine Regel
geändert: Vorwahl, Regler, Feld und Quoten sind zeichengleich mit v57 (`vorwahl` bis `stunde` in `app/windbild.js`).

| Befund im Screenshot | Ursache | Jetzt |
|---|---|---|
| Punkt von Biel Hafen unter dem Schild von Vingelz, Wingreis halb unter Ipsach | zwei Systeme: grosse Schilder neben dem Messpunkt, kleine Punkte mit eigener Platzierung; die Punkte wichen den Schildern nicht aus | ein System: jeder Punkt an seinem Ort, Beschriftung daneben und nie über einem Punkt; Vingelz und Ipsach zuerst und grösser |
| «Wingreis –», «Mathod –», graue Punkte in der Region | Punkte ohne Wert wurden gezeichnet | kein Wert, kein Punkt; nur Vingelz und Ipsach zeigen «–» |
| «14», «12», «15» ohne Namen in der Region | Ausweg, wenn der Name keinen Platz hatte | nur der Punkt; Tippen zeigt den Wert |
| «La Neuveville ~5 Modell» neben «nur Messwerte» | Modellwert auch ohne geprüftes Bild | ohne geprüftes Bild jetzt kein Modell; sonst «La Neuveville ~5», blass, «~ nicht gemessen» unten erklärt |
| oranges «nur Messwerte» oben rechts | gleiche Farbe wie ein Signal | Zeile unten links, neutral: «Stand 21:47 · nur Messwerte»; Orange heisst nur noch Signal |
| zweimal «gemessen 21:46/21:47» in den Schildern | Uhrzeit je Spot | einmal «Stand …» unten links |
| «Schematisch · Tippen zeigt den Wert · Zoom mit zwei Fingern» | Dauertext über der Karte | in den Erklärungen |
| «Hagneck», graue Schlieren über dem Jura | Dörfer und Reliefschatten auch im Ausschnitt See | Dörfer ohne Station erst in der Bucht, Ortsname fällt weg, wenn eine Station ihn trägt; Reliefschatten nur in der Region, die Kammlinie bleibt |
| Region: Erlach, Twann, Biel Hafen, Mörigen, Wingreis, La Neuveville und St-Blaise aufeinander am See | alle Seestationen und Spots auch im grössten Ausschnitt | Seestationen und Spots am Bielersee nur in See und Bucht, Erlach und Twann in der Region nur mit Signal; eine Schätzung auf einem gemessenen Punkt fällt weg (St-Blaise neben Neuchâtel) |
| Chasseral in der Ecke der Bucht auch als «Chasseral –» | Ecke ohne Messung | Ecke nur mit Messung |

**Prüfungen:** Aufbau in Ordnung; Selbsttest alle bestanden; `eval/windbild-test.py` alle bestanden ausser Szenario P,
das nach 21 Uhr schon vor v58 fehlschlug (Regel E nur im Zeitfenster); P mit gestellter Uhr (17 Uhr) bestanden. Neu im
Browsertest: Ordnung der Messpunkte in allen Ausschnitten (kein Punkt unter einer Beschriftung, keine Zahl ohne Namen,
kein Strich ausser Vingelz und Ipsach, keine Überlappung, alles im Bild).

**Offen für den Besitzer:** La Neuveville trägt nicht mehr das Wort «Modell», sondern «~» wie die geschätzten Spots (Erklärung
unten auf der Karte und im Blatt «Erklärungen»). Wer den Unterschied Modell und Schätzung sehen will, tippt auf den Punkt.

### Nachtrag v58 (11.12.2026): Browsertest P unabhängig von der Uhrzeit

Szenario P (Regel E in Cressier → «Joran» mit Bild) schlug ausserhalb von 14:00–21:59 fehl: Die App rechnet das
Upwind-Signal nur ab 2 h vor bis zum Ende des Zeitfensters (Abend 16–21). P prüft als einziges Szenario die Joran-Lage mit
Bild im Browser; ein Test, der zwei Drittel des Tages rot ist, verdeckt einen echten Fehler genau dort.

**Umbau** (nur `eval/windbild-test.py`, App unverändert, darum keine neue Version): `stelle_uhr` stellt die Uhr des
Browsers (Playwright `clock.install`) und die Zeit der künstlichen Daten (`now_utc`) gemeinsam. P läuft fest um 17 Uhr und
prüft das selbst («P Uhr des Browsers und der Daten 17 Uhr»). Mit `UHR=HH:MM` laufen alle anderen Szenarien zu dieser Uhrzeit.

**Durchläufe mit `UHR`** (07:30, 12:00, 15:30, 18:00, 23:30): Nur Szenario N hing noch von der Uhrzeit ab (07:30
rot): Die Abendlage neben der Lage vom See zeigt die App erst ab 8 Uhr. Behoben in v59.

## v59 (11.12.2026): Hinweis, wenn die weiteren Seestationen ruhen; Browsertest ohne Tageszeit

Besitzer (Screenshot 22:30, Ausschnitt See): «Warum wird der Wind nicht mehr in der Karte angezeigt?» Ursache: Biel Hafen,
Mörigen, Twann und Erlach werden nur tagsüber abgerufen: Worker `*/10 4-20 * * *` UTC (`proxy/wrangler.toml`), Ersatz
Action `7,37 4-19 * * *`; letzter Abruf etwa 21:50 Uhr, im Sommer 22:50 Uhr. Die Karte zeigt nur Werte bis
35 Minuten alt; danach fallen die Punkte weg, ohne dass die Karte sagt, warum. Besitzer: «Das ist hilfreich fürs Verständnis.»

| Was | Jetzt |
|---|---|
| Punkte der Seestationen fehlen nach etwa 21:50 ohne Erklärung | Zeile unten: «Stand 22:32 · nur Messwerte · weitere Seestationen bis 21:47» (letzte Messung; stammt sie von gestern, steht «gestern» davor) |
| Hinweis bei einer einzelnen ausgefallenen Station | kein Hinweis: Er erscheint nur, wenn keine der weiteren Seestationen frisch ist und mindestens eine Daten hat |
| Hinweis in der Region und auf dem Regler (Prognose) | kein Hinweis: Die Region zeigt die Seestationen ohnehin nicht, der Regler zeigt eine andere Stunde |
| zweizeiliger Hinweis neben «Ganze Karte» | Zeile umbricht vor dem Knopf; Beschriftungen halten unten mehr Abstand, solange der Hinweis steht |
| Szenario N (Abendlage) nur 8:00–21:59 grün | N läuft fest um 17 Uhr; ein zweiter Lauf um 22:30 prüft, dass nach dem Fenster keine Abendlage erscheint |

Nur Anzeige, keine Regel geändert: `vorwahl` bis `stunde` in `app/windbild.js` zeichengleich mit v58. Neue Funktion
`seeAlt()`, aufgerufen von `stand()` und `platziere()`. Erklärung im Blatt «Erklärungen» ergänzt.

**Neu im Browsertest:** Q (Biel Hafen, Twann und Erlach 50 Minuten alt: Hinweis in der Bucht mit der Uhrzeit aus den
Daten; im Ausschnitt See keine alten Punkte und keine Überlappung; kein Hinweis in Region und Regler), Q2 (Biel Hafen frisch,
Twann alt: Biel Hafen 12 sichtbar, kein Hinweis), A (ohne Daten der weiteren Seestationen kein Hinweis).

**Prüfungen:** Aufbau in Ordnung; Selbsttest alle bestanden; `eval/windbild-test.py` 157 bestanden, 0 Fehler zur echten
Zeit (22:3x) und mit `UHR=07:30`.

## v60 (11.12.2026): Regler zeigt, was häufiger stimmt; ein Wechsel, kein Zurück; ehrliche Quote

Besitzer (Screenshots 22:33, Regler auf morgen 5, 7, 8, 14 und 15 Uhr): Die Anzeige wechselt je Stunde zwischen «Messung
fortgeschrieben» (~62, 55, 44 %, ohne Feld) und «Prognose sagt Wechsel» (~75, 72 %, mit Feld). «Idealerweise ist die
fortgeschriebene Messung besser als das Modell. Dann diese anzeigen. Wenn nicht, das Modell nehmen.»

**Befund.** Die Quote war nicht die Quote dessen, was die Karte zeigt: bei «Messung» die lange Reihe des Chasseral je Lage
(alle Fälle, auch die, in denen die Prognose einen Wechsel sieht), bei «Prognose» die Gesamtquote des Modells. Darum
sprang sie. Die Regel «höhere angezeigte Zahl gewinnt» wäre schlechter gewesen (Entwicklung +3–4 h 77 statt 85 %): Für
West und Bise ist die lange Reihe zu tief (angezeigt ~70 %, im Zweig «Messung» 86–94 %). Im Fall des Besitzers stimmte er: Nordwest
auf dem Kamm fortgeschrieben ab +5 h nur 46–64 % (+19–24 h 18 %), die Prognose in diesen Stunden 77–80 %.

**Messung** (Skript im Arbeitsbereich, Logik wie `eval/lage-vorlauf.cjs` 2b: Startstunden mit Lage auf dem Chasseral, Ziel 8–22
Uhr, Soll Lage auf dem Chasseral, unter kammMin «schwach»; Lauf, den die App um t0 hat). Stunden, in denen Prognose und
Messung verschieden sind (Entwicklung): Nennt die Prognose eine andere Lage, hat sie bei West und Bise fast immer recht, bei
Joran und Südost ab +5 h (Joran +5–6 h 70 gegen 15 %); nennt sie keine Lage, hat bei West die Messung recht (59–96 %).

| Lage richtig in % | +1–2 h | +3–4 h | +5–6 h | +7–9 h | +10–12 h | +13–18 h | +19–24 h | mehr als 1 Wechsel |
|---|---|---|---|---|---|---|---|---|
| Entwicklung 16.10.–5.11. (21 Tage, 425 Startstunden): heute | 83 | 77 | 71 | 67 | 66 | 63 | 66 | 30 % |
| v60 | 83 | 79 | 78 | 74 | 70 | 68 | 68 | 0 % |
| nur Prognose | 73 | 73 | 74 | 72 | 69 | 65 | 65 | – |
| 6.–13.11. (8 Tage, 148 Startstunden): heute | 95 | 94 | 90 | 83 | 76 | 74 | 74 | 14 % |
| v60 | 95 | 99 | 99 | 98 | 92 | 87 | 79 | 0 % |
| nur Prognose | 85 | 85 | 86 | 86 | 88 | 89 | 87 | – |

95 % über Tage, v60 − heute, Entwicklung: +3–4 h −3…+9, +5–6 h +3…+15, +7–9 h 0…+15, +13–18 h +1…+10. Messbefehl
`eval/kette.cjs` (Soll mit Seemessung und «schwach»), Gruppe kamm, `neu` gegen `mainH` (Regel von main mit Vorlauf):
Entwicklung +3/+4/+6/+9/+12 h 81/77/74/71/68 → 80/80/79/75/76 % (95 %: −7…+3, −2…+8, +2…+10, −1…+10, +3…+14; korrigiert
nach Review v61, zuerst standen hier die Intervalle der Gruppe alle), Holdout
(5 Tage, 45 Std.) 91/89/85/76/73 → 96/96/96/94/90 %.

**Regel v60** (`mischLage`, `nimmtUeber`, `uebernommen`): Die Messung vom Chasseral führt 2 h wie bisher. Danach gehen Joran,
Nord und Südost an die Prognose (`KURZLAGE`); West, Süd und Bise gelten weiter, bis die Prognose eine andere Lage nennt, ab
dieser Stunde bleibt der Regler bei der Prognose. Lagen nur vom See unverändert. **Quote**: Trefferquote je Zweig aus
`eval/lage-vorlauf.cjs` 2b (Entwicklung), in `data/windbild.json` als `vorlauf.regler`: Messung 76–89 %, Prognose nach der
Übernahme 50–71 %. ~~Die Zahl fällt beim Wechsel einmal und sinkt dann gleichmässig.~~ Falsch (Review v61): Die Rohwerte
sprangen (m 81 → 89, p 51 → 71), siehe v61.

**Grenzen.** Joran, Nord und Südost sind nach Sicht auf die Entwicklungstage gewählt (8, 4 und 6 Tage), gestützt von der
langen Reihe (fortgeschrieben +12 h: 50, 36, 19 %). Die Tage 6.–13.11. habe ich dreimal gelesen (Lage-Soll ohne
«schwach», dann mit, dann für die Kombination); sie gelten nicht mehr als unberührter Holdout. Auf ihnen ist die Prognose
allein ab +13 h am besten (89 gegen 87 %, +19–24 h 87 gegen 79 %; zuerst stand hier «ab +7 h», korrigiert nach Review v61;
beständige Tage, an denen der Wind einschläft); das bleibt offen. Prognosearchiv nur bis 13.11.:
Neuere Läufe liegen auf previous-runs-api.open-meteo.com, das diese Umgebung nicht erreicht.

**Geprüft und verworfen:** höhere angezeigte Zahl gewinnt (Quoten der langen Reihe; −8 Punkte bei +3–4 h); Regel je Stunde ohne
«kein Zurück» (gleiche Treffer, 36 % der Regler mit mehr als einem Wechsel); Messung ab einer festen Stunde ganz an die
Prognose (+6/+9/+12 h; schlechter als die heutige Regel).

**Prüfungen:** Aufbau in Ordnung; Selbsttest alle bestanden; `eval/windbild-test.py` 174 bestanden, 0 Fehler (neu: R, ein
Wechsel und kein Zurück im Browser; O ab +3 h Prognose mit Quote; Einheitstests der Regel und der Quote).

## v61 (12.12.2026): Karte zeichnet den Wind immer; jetzt aus den Messstationen

**Auftrag (Besitzer, 12.12.):** «Die Karte soll den Wind immer anzeigen / visualisieren. Für "jetzt" sind die live Daten der
Wind-Messstationen die Grundlage.»

**Befund:** Seit v55 zeichnete die Karte kein Feld, wenn die Lage joran nicht «Joran» heisst (`ohneBild`, Regel E greift
nicht), und ebenso ohne erkannte Lage. Dann standen nur die Messpunkte auf blauem Grund («nur Messwerte»). Das Muster von
Joran bleibt ohne Regel E weiterhin weg: Es ist am See nicht geprüft (v55), und auf Nordwest am Chasseral kam am See meist
West oder kein Wind (v50).

**Änderung:** Ohne geprüftes Muster (`nurMessfeld`: keine Lage oder `ohneBild`) tragen die Werte allein das Feld
(`messAnker`, gleiche Interpolation `fieldAt`):
- jetzt (live): Vingelz, Ipsach, die weiteren Seestationen und alle frisch messenden Stationen der Region, in jedem
  Ausschnitt;
- im Regler: Vingelz und Ipsach (Messung und Modell gemischt) und das Modellmittel vor La Neuveville.

Die Stationen auf dem Jura (`JURA_ST`: Chasseral, Chaumont, La Chaux-de-Fonds, Bullet, La Brévine, Courtelary) gehen nicht
ins Feld, ihre Punkte bleiben. Grund, im Bild geprüft (Szenario O: Chasseral 30 kn NW, Vingelz 4 kn, Ipsach 5 kn): Mit dem
Chasseral im Feld stand vor La Neuveville und Erlach rund 20 kn, also der Kammwind genau in der Lage, in der er den See
nicht erreicht. Ohne ihn steht dort 4–5 kn.

Spots ohne Messung bekommen aus diesem Feld keinen Wert (`spotsGeschaetzt`), La Neuveville bei «Nordwest» weiterhin kein
Modell. Texte: unten «Feld aus Messungen» (Regler: «Prognose · Feld aus Modellwerten», ohne Werte «keine Messung»), oben
«kein geprüftes Muster» statt «kein geprüftes Bild», Tipp auf die Karte «zwischen den Werten geschätzt»; Beschriftung der
Karte (aria-label) und Info-Text angepasst.

**Grenzen:** Das Feld ist schematisch. Messen nur Vingelz und Ipsach (andere Stationen ohne frischen Wert), zeigt es in
jedem Ausschnitt den Wind der Bucht, auch weit weg davon; nachts fallen nur die weiteren Seestationen weg, die
SwissMetNet-Stationen im Mittelland (Cressier, Neuchâtel, Grenchen, Payerne, Mühleberg, Wynau) messen weiter. Mathod geht
in See und Bucht erst ins Feld, wenn der Ausschnitt Region seine Werte geladen hat (Gewicht klein, Review N9, offen). Die Liste der Jura-Stationen beruht auf ihrer
Lage (Kamm, Hochtäler ab etwa 700 m), Höhen nicht aus der Datei der Stationen geprüft (dort stehen nur Cressier,
Chasseral, Erlach, Twann). Mit Muster (Lage erkannt, «Joran» mit Regel E) ändert sich nichts.

**Prüfungen:** Aufbau in Ordnung; Selbsttest alle bestanden; `node --check` auf allen JS-Dateien; `eval/windbild-test.py`
178 bestanden, 0 Fehler, ebenso mit `UHR=07:30` (neu: O jetzt Feld aus Vingelz und Ipsach ohne Chasseral, vor La
Neuveville unter 6 kn; O See Feld gezeichnet; O Regler Feld aus Modellwerten; M ohne Lage Feld aus Modellwerten). Neuer
Testzugang `WB.feld()` (Zahl der Stützpunkte) und `WB.feldKn(ll)` (Wind des Felds an einem Ort).

**Review (unabhängiger Reviewer, v60 und v61 zusammen): REQUEST CHANGES**, ein must-fix. Seine Läufe: Browsertest 178/0
(echte Zeit und 07:30), kette.cjs und lage-vorlauf.cjs wie oben, Bilder O und O2 (mit Chaumont 25 kn: weder Chasseral noch
Chaumont im Feld, vor La Neuveville 6,9 kn). Befunde und was ich daraus gemacht habe:
- **M1, must-fix: Die Quote sank und stieg weiterhin**, genau die Beschwerde des Besitzers. Im Fall O: +2 h 81 %, +3 h 51 %, +6 h 71 %,
  +12 h 58 %, +24 h 56 %. Über alle Startstunden stieg sie in 96 % der Läufe um 5 Punkte oder mehr (main 37 %). Ursache:
  kleine Fallzahlen je Vorlauf (p: n = 38–95) und ein Auswahleffekt (ab +3 h fehlen in m die Fälle, die an die Prognose
  gehen). **Behoben:**
  1. `eval/lage-vorlauf.cjs --schreiben` glättet `regler.m`, `regler.p` und `prog` monoton fallend (pool adjacent violators,
     gewichtet mit n; Rohwerte bleiben als `roh` bzw. `prog_roh` in `eval/data/vorlauf.json`). p zählt nur noch Stunden, in
     denen die Prognose eine Lage nennt (N5; ohne Lage zeigt der Regler keine Quote). Neu: m 85/85/85/85/80/79/79/79/79,
     p –/–/60/60/60/60/60/60/60 (roh 47/52/76/62/57/59/65), prog 75…74.
  2. `quote(v, aus, lage, h, start)`: nie höher als die lange Reihe der gemessenen Startlage nach h, höchstens 2 h (S3). In
     den ersten 2 h zeigt der Regler jede Lage vom Chasseral, die lange Reihe passt dort genau; Südost zeigte +1 h 85 %
     (gemeinsame Quote), traf auf den Entwicklungstagen 51 % (n = 39), lange Reihe 71 %. Danach kann die Zahl nicht steigen.
     Angezeigt jetzt (Startlage, +1 … +24 h, Übernahme bei Joran/Nord/Südost ab +3 h, bei West/Bise beispielhaft ab +7 h):
     West 82 78 78 … 60, Joran 82 78 60 …, Bise 85 84 84 83 80 … 60, Nord 74 68 60 …, Südost 71 60 60 …, Süd 60 52 52 ….
  - Preis: West nach +2 h zeigt 78 % statt der 85–89 %, die der Zweig m auf den Entwicklungstagen traf (nach Sicht der
    Prognose gefiltert); Süd nach der Übernahme 52 statt 60 %. Lieber zu tief als steigend; die Zahl ist ohnehin eine
    Grössenordnung (Entwicklungstage, 21 Tage). Die Prognose nach der Übernahme ist flach 60 %: Mehr geben die Daten nicht
    her (roh 47–76 % ohne Trend).
  - Test: Quote mit den echten Zahlen für jede Startlage und jede Stunde der Übernahme nie steigend (mit den v60-Zahlen
    stiegen 128 von 138 Pfaden, jetzt 0); im Browser über 1–24 h in R und O.
- S1: Info «Regler» sagte noch «zeigt die Karte nur die Pfeile an den Spots» → «zeichnet das Feld aus den Werten an den
  Spots». S2: «Feld aus Modellwerten» stimmte nur teilweise (im Regler mischt `mischKn` Messung und Modell) → «Feld aus den
  Werten an den Spots». S4: Tests ergänzt (S: jetzt ohne Lage mit Messungen, Feld aus 3 Stationen ohne Chasseral; M: ganz
  ohne Messung kein Feld, «keine Messung»).
- N4: aria-label sagte «Feld aus den Messungen» auch ohne Feld (`head()` läuft vor `setAnchors()`) → prüft `messAnker()`.
  N6: `stunde()` rechnet `prognoseLage(0)` nicht mehr. N8: La Neuveville im Regler ohne Muster zeichnet neu, sobald der
  Modellwert ankommt. Vorbestehend: Schlüssel fürs Neuzeichnen ohne `BILD.name`; kippt Regel E, zeichnete die Karte nicht
  neu → `BILD.name` im Schlüssel. N2, N3: Texte in v60 und oben korrigiert.
- Offen gelassen, mit Grund: **N1** Bei +3 h ist v60 leicht unter main (kette alle 76 → 74, kamm 81 → 80, n. s.), weil
  Joran, Nord und Südost sofort nach 2 h an die Prognose gehen; im Zweig p ist bei Joran +3–4 h die Messung knapp besser
  (52 gegen 48 %, n = 65). Die Übernahme erst ab +5 h zu legen, wäre eine weitere Abstimmung auf schon gelesenen Tagen;
  nicht gemacht. **N7** Ein gemessener «Joran» (Regel E) heisst ab +3 h «Nordwest, kein geprüftes Muster», auch wenn die
  Prognose Joran sagt: Die Prognose kennt Regel E nicht (v55). Ein Wechsel, vertretbar. **N9** Mathod, siehe Grenzen.

**Prüfungen nach dem Review:** `node --check` alle JS-Dateien; Aufbau in Ordnung; Selbsttest alle bestanden;
`eval/windbild-test.py` 188 bestanden, 0 Fehler, ebenso mit `UHR=07:30`.

## Druck und Temperatur als Joran-Zeichen (12.12.2026): Messung 2020–2026, Archiv der Modellzeichen wöchentlich

**Auftrag (Besitzer, 12.12.):** «Luftdruck und Temperatur sind Parameter, die es sich lohnt zu beobachten, insbesondere für die
Joran-Prognose.» Umgesetzt wie vorgeschlagen: (1) Archiv der Joran-Zeichen der Modelle sichern, (2) die These mit den
Jahresdaten prüfen, Abend- und Front-Joran getrennt, gegen Nordwest auf dem Kamm allein, Holdout 2026, unabhängiger
Reviewer. Keine Änderung an der App.

### Archiv der Joran-Zeichen

`.github/workflows/joran-archiv.yml` holt jeden Montag (02:17 UTC; zuerst monatlich gebaut, mit K3 auf wöchentlich
gestellt) mit `node eval/joran-prognose.cjs --nur-holen` die Läufe von ICON-CH2 und hängt sie an `eval/data/joran_prognose.json` auf main an. Grund: Die Previous Runs API hält nur
92 Tage, und die Cloud-Umgebung von Claude erreicht sie nicht (403); bei GitHub ist sie erreichbar. Die Datei liegt auf
main, weil `joran-push.yml` den Branch `live` alle 10 min aus einer festen Liste neu baut. Getestet mit nachgebildeter
Antwort auf einer Kopie. Das Review fand zwei Fehler im Zusammenführen: Die doppelte Stunde der Sommerzeit-Rückstellung
(25.10. 02:00) fiel zusammen (eine Stunde weniger), und ein leerer neuer Wert hätte einen alten gelöscht. Behoben (je Feld
zusammenführen, Schlüssel mit Vorkommen): Test mit 92 Tagen neuer Antwort 2232 → 2928 Stunden, keine alte Stunde verloren,
nichts gelöscht, die Doppelstunde bleibt; Test des Reviewers (eine Stunde mit leerem Vortageslauf) 2232 → 2232, nichts
gelöscht.

### Messung (`node eval/joran-druck.cjs`)

**Wahrheit:** Joran in Cressier nach Regel E (wie die App), Beginn 12:00–21:50 Ortszeit. Typ aus der Messung: Front, wenn
Neuchâtel 6 bis 1 h vorher mindestens 3 Werte aus 215–280° ab 8 kn misst (wie «sw» in `core.joranType`), sonst Abend ab
15:00. Tage ohne Regel E von 06:00 bis 23:50 sind die Gegenprobe; Tage mit weniger als 90 % Werten in Cressier fallen
weg (5 Tage 2020–2026).

| | Front | Abend | übrig | ohne Joran |
|---|---|---|---|---|
| Entwicklung 2020–2025 | 76 | 119 | 21 | 1929 |
| Holdout 2026 (bis 11.12.) | 5 | 21 | 5 | 306 |

Abend-Joran liegt zu 72 % in Mai bis August, Front-Joran über das ganze Jahr. Zusammen 247 Joran-Tage 2020–2026, passt zu
den 249 Abenden aus `eval/regel-e.cjs`.

**Nachspielen:** Prüfung alle 10 min von 09:00 bis 21:50, Lieferverzug 10 min. Treffer: Signal 30–180 min vor dem Beginn.
Fehlalarm: Signal an einem Tag ohne Joran. Mass PSS (Recall − FPR). Schwellen in Kreuzvalidierung über die Jahre gewählt
(fünf Jahre wählen, das sechste zählt), ΔPSS gegen K0 mit 90-%-Intervall (Bootstrap über Tage, gepaart).

**Ergebnis Entwicklung (Kreuzvalidierung):**

| Kandidat | Front: Recall / FPR / PSS | ΔPSS [90 %] | Abend: Recall / FPR / PSS | ΔPSS [90 %] |
|---|---|---|---|---|
| K0 Nordwest auf dem Kamm (Baseline) | 63 / 29 / +0.34 | – | 79 / 36 / +0.42 | – |
| D1 Druckanstieg Neuchâtel | 7 / 9 / −0.02 | −0.36 | 1 / 9 / −0.08 | −0.50 |
| D2 Druck Jura gegen See | 21 / 16 / +0.05 | −0.29 | 19 / 15 / +0.04 | −0.38 |
| T1 Temperatursturz Cressier | 14 / 30 / −0.16 | −0.50 | 77 / 90 / −0.13 | −0.55 |
| T2 Schichtung (Jura kälter als See) | 63 / 40 / +0.23 | −0.11 | 91 / 55 / +0.36 | −0.07 |
| K0 ∧ D2 | 51 / 19 / +0.33 | −0.02 [−0.08, +0.04] | 76 / 31 / +0.46 | +0.03 [+0.00, +0.05] |
| K0 ∨ D2 | 63 / 29 / +0.34 | −0.01 | 87 / 38 / +0.49 | **+0.06 [+0.03, +0.11]** |
| K0 ∧ T1 | 42 / 19 / +0.23 | −0.11 | 51 / 24 / +0.28 | −0.15 |
| **K0 ∧ T2** | 67 / 24 / +0.43 | **+0.09 [+0.06, +0.13]** | 79 / 22 / +0.57 | **+0.14 [+0.13, +0.16]** |

Schwellen auf allen Entwicklungsjahren: K0 15 kn (Front) bzw. 12 kn (Abend); K0 ∧ T2: La Chaux-de-Fonds mindestens 4 K
(Front) bzw. 5 K (Abend) kälter als Neuchâtel; K0 ∨ D2: Gefälle QNH La Chaux-de-Fonds − Neuchâtel steigt in 3 h um
1.5 hPa. Median-Vorlauf aller Kandidaten über 45 min (R4).

**Gegenprobe (nachträglich, nach der ersten Messung; nicht Teil der Regeln):** Ist K0 ∧ T2 nur «Nachmittag» oder
«Sommer»? `--gegenprobe` vergleicht mit K0 ∧ Uhr (Prüfung erst ab einer Uhrzeit), K0 ∧ April–September und mit der
Kopplung H3 (Temperaturabnahme Cressier → Chasseral).
- Abend: K0 ∧ T2 schlägt K0 ∧ Uhr um +0.11 [+0.09, +0.13] und K0 ∧ Uhr ∧ Sommer um +0.07 [+0.02, +0.12]; innerhalb von
  Uhr und Sommer bringt T2 +0.05 [+0.04, +0.06]. Nur Mai–August (86 Joran-Tage, 595 ohne): FPR 45 → 34 % bei gleichem
  Recall 76 %. **T2 trägt mehr als Tages- und Jahreszeit, aber nur etwa die Hälfte der +0.14 ist Schichtung.**
- Front: Der Gewinn ist grösstenteils Tageszeit (K0 ∧ T2 gegen K0 ∧ Uhr nur +0.04 [+0.03, +0.05]).
- H3 (Kopplung) leistet beim Abend-Joran dasselbe wie T2 (Differenz +0.00 [−0.01, +0.02]), aber erst ab 8 K je km
  (Rand des Rasters; die inaktive Regel H3 steht auf 4 K je km und bringt dort nur +0.04 statt +0.14, angepasst gemessen).
  Front: K0 ∧ H3 +0.05 [−0.01, +0.10], nicht gesichert.

**Deutung:** Druck allein kündigt den Joran in Cressier nicht an, weder über Neuchâtel noch über das Gefälle Jura–See; als
Ergänzung zu Nordwest auf dem Kamm (K0 ∨ D2) hilft er beim Abend-Joran knapp.
Temperatursturz kommt zu spät oder zu oft. Was trägt, ist die Schichtung: Nordwest auf dem Kamm kommt nur dann in Cressier
an, wenn die Luft bis über den Kamm durchmischt ist (Jura deutlich kälter als der See). Das passt zum Lagebild vom 10.11.
(«Kopplung entscheidet», H3; dort West am See), hier für Joran in Cressier über sechs Jahre und 119 Abend-Joran-Tage. Der Gewinn kommt aus weniger
Fehlalarmen, nicht aus mehr Vorlauf.

**Grenzen:** Wahrheit ist Joran in Cressier, nicht foilbarer Wind am See. Modellprognosen lassen sich über diese Jahre nicht
vergleichen (kein Archiv); ob die App hier die Modelle schlägt, ist nicht gemessen. Front im Holdout nur 5 Tage. Je Typ
werden verschiedene Schwellen gewählt, den Typ kennt man vorher aber nicht (eine einzige Regel K0 12 ∧ T2 5 über alle 216
Joran-Tage, angepasst: Recall 76 → 74 %, FPR 37 → 22 %, Reviewer). Schwellen am Rand des Rasters: T2 4 K beim
Front-Joran ist ein echtes Optimum (T2 2/3/4/5: PSS 0.39/0.40/0.43/0.41, Reviewer), H3 8 K je km liegt auf einem Plateau
mit 9 K je km (0.56/0.57, bei 10 nur 0.35). 24 Prüfungen (12 Kandidaten × 2 Typen): Ein knapper Kandidat wie K0 ∨ D2
kann Zufall sein.

**Holdout 2026** (`node eval/joran-druck.cjs --holdout`, einmal gelesen nach dem Review, Schwellen aus 2020–2025,
Protokoll `eval/HOLDOUT.txt`):

| Kandidat | Front (5 Tage): Recall / FPR / PSS | ΔPSS | Abend (21 Tage): Recall / FPR / PSS | ΔPSS |
|---|---|---|---|---|
| K0 (Baseline) | 100 / 33 / +0.67 | – | 90 / 41 / +0.50 | – |
| **K0 ∧ T2** | 100 / 27 / +0.73 | **+0.07** | 90 / 26 / +0.64 | **+0.14** |
| K0 ∨ D2 | 100 / 36 / +0.64 | −0.03 | 100 / 42 / +0.58 | +0.08 |
| K0 ∧ D2 (R2 in der Entwicklung verfehlt) | 80 / 23 / +0.57 | −0.10 | 90 / 33 / +0.57 | +0.08 |
| D1, D2, T1, T2 allein | PSS −0.07 bis +0.14 | −0.53 bis −0.73 | PSS −0.13 bis +0.18 | −0.32 bis −0.63 |

**Ergebnis nach den Regeln:**
- Abend-Joran: **K0 ∧ T2 besteht R1–R5**, im Holdout gleich viel Gewinn wie in der Entwicklung (Fehlalarme 41 → 26 % bei
  gleichem Recall). K0 ∨ D2 besteht R1–R5 ebenfalls, der Gewinn hängt im Holdout an 2 Tagen (Recall 90 → 100 %).
- Front-Joran: K0 ∧ T2 besteht R1–R5 formal (R1 mit genau 5 Tagen, Gewinn nur aus Fehlalarmen 33 → 27 %). Nach der
  Gegenprobe ist das vor allem Tageszeit, kein Temperaturzeichen.
- Verworfen: Druck allein (D1, D2), Temperatursturz (T1, auch mit K0), T2 allein, K0 ∨ T2, K0 mit D1, K0 ∧ D2 (R2 in der
  Entwicklung verfehlt).

**Entscheid:** Keine Änderung an der App, nichts aktiv. Die Schichtung geht als Merkmal in K3 der lernenden Prognose
(v62, unten) und wird dort am See gemessen. Für das Joran-Zeichen der App (`joranCheck`, «reiner Hinweis») und für H3
gilt: erst nach der Seemessung im Sommer 2027 (`eval/IDEEN.md`, Kurzfristprognose Punkt 7). Dabei H3 nicht mit 4 K je km
übernehmen: Für den Joran trägt erst die Grenze um 8 K je km.

**Review (unabhängiger Reviewer, Commit 7c403f1): ANNEHMEN**, keine blockierenden Defekte. Er hat Wahrheit, Signale und
Kreuzvalidierung selbst nachgebaut und kommt auf dieselben Zahlen (Regel E an 2192 von 2192 Tagen wie `eval/regel-e.cjs`,
kein Leck, Bootstrap auch über Blöcke Jahr–Monat gleich). Hinweise und was daraus wurde:
- Archiv verliert die Doppelstunde der Sommerzeit-Rückstellung, leere neue Werte löschen alte: behoben (oben).
- Lückenregel zählte Zeilen statt Werte (die CSV haben alle Zeilen): behoben, 4 Entwicklungstage und 1 Holdout-Tag sind
  jetzt Lücke; Ergebnis praktisch gleich (K0 Abend FPR 37 → 36 %).
- Sektor 280° geschlossen statt halb offen wie `core.joranType`: angeglichen, kein Typ ändert sich.
- Front-Gewinn ist Tageszeit, Abend-Gewinn etwa zur Hälfte Schichtung, T2 und H3 messen dasselbe; «Kaltluft auf dem
  Jura» heisst jetzt «Schichtung»; «Druck trägt nicht» in `eval/IDEEN.md` zu stark: präzisiert (allein nicht, als
  Ergänzung knapp).
- R4 (Vorlauf) greift kaum, weil der Vorlauf ab dem ersten Schritt im Fenster zählt; der Bootstrap lässt die Unsicherheit
  der Schwellenwahl aus. Zur Kenntnis genommen, Regeln nicht nachträglich geändert.

## v62 (12.12.2026): K3 mit Schichtung für die lernende Prognose eingefroren

**Auftrag (Besitzer, 12.12.):** «Merke dir die Punkte 3 und 4 vor für die lernende Prognose» (Punkt 3: Druck und Temperatur als
neue lernende Variante, erst nach der Messung; Punkt 4: Prüfung im Sommer 2027 am See), dann: «du entscheidest k3».

**Entscheid (Claude):** K3 jetzt einfrieren. Unabhängig gemessen wird erst ab dem Startmontag; jeder Monat Warten fehlt im
Sommer 2027. Die Kopplung wirkte im Lagebild vom 10.11. auch bei West, K3 kann also schon im Winter etwas zeigen. Risiko
klein: K3 rechnet in der App erst, wenn der Lernlauf es nach R1–R5 einschaltet (20 % besser als das beste Einzelmodell,
gesichert). Druck kommt nicht hinein: Allein trägt er in `eval/joran-druck.cjs` nicht, als Ergänzung (K0 ∨ D2) nur beim
Abend-Joran knapp; die Schichtung trägt deutlich mehr.

**Gebaut (Satz `k3` in `core/kurzfrist.js`, Variante K3 in `eval/kurzfrist.cjs`, eingefroren 12.12.2026, zählt ab der Woche
vom 14.12.2026, ohne Probe auf den Testwochen):** die neun Merkmale von K1 und
- Temperaturabnahme Cressier (431 m) → Chasseral (1594 m) in K je km / 10, wie H3 (`core.lapseRate`);
- Kammwind Chasseral / T, aus jeder Richtung. Vorgemerkt war «aus 270–350°»; vor dem Einfrieren geändert, weil die
  Kopplung im Lagebild vom 10.11. auch bei West wirkte (Ipsach 18 kn durchmischt, 2 kn stabil) und die lernende Prognose
  alle Windsysteme vorhersagt, nicht nur Joran;
- das Produkt beider (Kopplung: viel Wind oben und durchmischt).
Werte bei t0 mit Lieferverzug 10 min, höchstens 60 min alt (`kfSchicht`); fehlt einer, gilt in der Messung 6.5 K je km
bzw. 0 kn (bisher in keinem Fall nötig). In der App übergibt `kfLine` die Stationen (`D.stations`); fehlt dort ein frischer
Wert, zeigt sie keine Zahl, sondern «gerade nicht berechenbar (Cressier oder Chasseral ohne frischen Wert)».

**Daten:** `eval/stationen.cjs` sichert die Zehnminutenwerte von Cressier und Chasseral ab Oktober 2026 in
`eval/data/stationen/` (eine Datei je Monat, rund 210 KB). Grund: SwissMetNet «recent» reicht nur bis Neujahr zurück, der
Lernlauf im Februar fände den Herbst sonst nicht. `joran-archiv.yml` läuft dafür wöchentlich (montags) und sichert auch die
Läufe, dazu am 31.12. um 22:17 UTC («now» enthält nur den laufenden UTC-Tag, «recent» springt an Neujahr ins neue Jahr);
`joran-lernen.yml` ergänzt die Stationen vor dem Messen lokal. Scheitert ein Abruf, warnt der Lauf; scheitern alle, wird
er rot, das Archiv bleibt. Nach dem Merge schreibt nur noch der Bot in `eval/data/stationen/` (einzeilige JSON, Konflikte
mit Branches). Heute: 10'422 Werte je Station, 100 % vollständig.

**Prüfungen:** K1 und K1b rechnen mit K3 im Skript genau wie auf main (`--T 12` und `--T 14`, bis 11.12.: Fälle, Testfälle,
alle Kennzahlen und Intervalle gleich). Schichtung bei 2672 von 2672 Fällen gemessen. Selbsttest neu: Lieferverzug,
Höchstalter, Ersatzwert, K3 in der App mit Stationen (P wie erwartet) und ohne frische Stationen (keine Zahl). `node --check`, Aufbau, Selbsttest, `eval/windbild-test.py`
0 Fehler, `node eval/windbild.cjs --pruefen` unverändert.

**Rückblick (zählt nicht, Testwochen 9.11.–11.12., 13 Tage mit Wind, 12 kn):** K3 liegt gleichauf oder knapp hinter K1
(Brier je Vorlauf 0.049–0.066 gegen 0.047–0.064). Im Spätherbst kam kaum Joran; ob die Schichtung am See trägt, zeigen
erst die Wochen ab 14.12. und der Sommer.

**Review (derselbe unabhängige Reviewer, zweite Runde, 7c403f1..365ad80): ANNEHMEN**, keine blockierenden Defekte. Seine
Nachmessungen: K1/K1b bei 12 und 14 kn identisch mit main (eigene Auspackung beider Stände); `kfSchicht` auf dem ganzen
Archiv gegen das bei t0 − 10 min abgeschnittene Archiv: 0 von 1368 Stunden verschieden (kein Leck); App-Form gegen
Messung: nur Stunden mit t0 = 00:00 UTC verschieden (App hat dann noch keine Zeilen), ausserhalb des Zeitfensters;
Stationsarchiv gegen `crm_t_recent.csv`: 0 fehlen, 0 verschieden; Lernlauf in einer Kopie fehlerfrei, Gewichte von K3 mit
13 Werten, `kfAktiv` nimmt sie an; eine App vor v62 kennt k3 nicht und zeigt nichts (sicherer Ausfall); Browsertest 0
Fehler. Hinweise und was daraus wurde:
- App rechnete ohne Stationen still mit dem Ersatzwert: jetzt «Stationen» statt einer Zahl (Selbsttest).
- Jahreswechsel: Nach dem Lauf vom 28.12. fehlten die Werte bis 31.12. dauerhaft: zusätzlicher Lauf am 31.12. 22:17 UTC.
- Gescheiterter Abruf blieb stumm: `::warning::`, Exit 1, wenn alle scheitern (geprüft mit gesperrtem Abruf: Archiv
  unverändert). «Läufe holen» läuft auch, wenn die Stationen scheitern (`if: !cancelled()`).
- Abweichung vom vorgemerkten Kammwind-Sektor war nicht begründet: oben ergänzt. «Eingefroren ohne Probe» lässt sich nicht
  beweisen; gezählt wird aber nur ab 14.12., und K3 lag auf den früheren Wochen knapp hinter K1 (keine Feinabstimmung).
- Veraltete Texte («monatlich», Fehlermeldung nur mit 92 Tagen): angepasst.
- Jede weitere Variante erhöht die Chance, dass eine zufällig besteht; R2 (20 % gesichert) ist streng. Zur Kenntnis.

**Dritte Prüfung (365ad80..7b6b553): ANNEHMEN**, keine blockierenden Defekte. Geprüft: «Stationen» statt einer Zahl
nur bei Satz k3 (K1/K1b unberührt), Warnung und Exit 1 bei gesperrtem Abruf (Archiv unverändert), beide Zeitpläne und
`!cancelled()` im Workflow, Holdout-Zahlen im Log Wert für Wert gegen `eval/HOLDOUT.txt` (ein einziger Lauf, nach den
Korrekturen). Danach nur drei Textkorrekturen in diesem Eintrag (ein Intervall um eine Stelle, «passt zu» statt
«bestätigt», ein nicht gemessener Satz gestrichen). Offen und vertretbar: Die Messung rechnet bei fehlender Schichtung mit
dem Ersatzwert, die App zeigt dann keine Zahl; heute ist die Schichtung in allen 2672 Fällen gemessen.

## Lernlauf 12.12.2026 mit allen Läufen: Befund «K1 zu vorsichtig» (v57) korrigiert

Die Push-Action hat die Modellläufe bis 15.10. nachgeholt (59 Tage; je Modell rund 460 Läufe, ICON-CH2 230). Lernlauf
von Hand gestartet (Action «Joran Lernlauf», 12.12. 15:10 UTC, alle Schritte grün), Daten bis 11.12.: **aktiv keine.**
Lokal mit demselben Stand nachgerechnet, gleiche Zahlen. Erste Testwoche jetzt 26.10. statt 16.11.

| K1, 12 kn | 1–3 h | 4–6 h |
|---|---|---|
| Testfälle (foilbar, Tage mit Wind) | 1413 (310, 16) | 1174 (257, 16) |
| besser als AROME | 11 % | 19 % |
| K1 − 0.8 · AROME, 90 % | 0.005 [−0.001, 0.014] | 0.001 [−0.004, 0.006] |
| Klasse 0.1–0.3: P / beobachtet (n) | 0.18 / 0.38 (66) | 0.19 / 0.41 (54) |
| Klasse 0.7–0.9: P / beobachtet (n) | 0.83 / 0.60 (55) | 0.81 / 0.69 (54) |
| Mitte 0.1–0.9: P / beobachtet (n) | 0.48 / 0.50 (169) | 0.50 / 0.55 (159) |
| Regeln | R1 ja, R2 nein, R3 nein, R4 ja | R1 ja, R2 nein, R3 nein, R4 ja |

Bei 14 kn: 41 % und 32 % besser als AROME, aber nicht mehr gesichert (obere Grenzen 0.003 und 0.010; 11 Tage mit Wind).
Am 10.12. war es mit 3 Tagen noch gesichert.

**Korrektur:** Der Befund aus v57 («K1 ist zu vorsichtig, nicht zu kühn», Mitte 0.69 / 0.94) beruhte auf den Testwochen ab
16.11. mit 9 Windtagen, fast alle Westlagen. Mit 16 Windtagen stimmt die Mitte; K1 ist an den Rändern zu scharf. Beides
zeigt dasselbe: Mit so wenigen Tagen kippen die Klassen. Die Regeln haben in beiden Fällen richtig «nein» gesagt.

## v63 (12.12.2026): Biel als Prognosepunkt verworfen, Erklärtext präzisiert

**Auftrag (Besitzer, 12.12.):** Die Stufe soll je Stunde den stärksten Wert von Vingelz, Ipsach und Biel nehmen statt
Seemitte, «Seemitte ist nicht gemessen». Nach dem Hinweis auf v29: «du entscheidest, ob es sich lohnt, Biel Hafen
aufzunehmen und einen PR zu öffnen».

**Entscheid (Claude): Biel Hafen kommt nicht in die Stufe, Seemitte bleibt.**
- In der Stufe zählen Modellpunkte, keine Messstationen. Die Wahrheit kommt weiter nur aus Vingelz und Ipsach.
- Seemitte hält foilbare Tage, kostet aber Fehlalarme. Nachgerechnet mit der heutigen Grenze (`FEST.cut = 3`, seit v31),
  Prognose am Vortag, Entwicklungstage 16.10.–5.11., Stufe ohne Seemitte über `spots.mit = 0`:

| Fenster | Schwelle | Recall mit → ohne Seemitte | Fehlalarme mit → ohne | verlorene foilbare Tage |
|---|---|---|---|---|
| Abend | 12 kn | 4/5 → 4/5 | 8/16 → 1/16 | – |
| Abend | 13 kn | 4/4 → 3/4 | 6/17 → 0/17 | 21.10. |
| Abend | 14 kn | 4/4 → 3/4 | 4/17 → 0/17 | 21.10. |
| Tag | 12 kn | 8/9 → 5/9 | 5/12 → 0/12 | 22.10., 31.10., 2.11. |
| **Tag (Besitzer)** | **13 kn** | **7/7 → 4/7** | **5/14 → 0/14** | **21.10., 22.10., 2.11.** |
| Tag | 14 kn | 5/6 → 4/6 | 4/15 → 0/15 | 21.10. |

  Ein verpasster Tag wiegt schwerer als ein Fehlalarm (`eval/README.md`), also bleibt Seemitte. Ein Ersatz müsste die
  verlorenen Tage halten.
- Korrektur zu v29: Dort ging ohne Seemitte der 17.10. verloren, gerechnet mit der damaligen Grenze «möglich». Seit v31
  gilt «wahrscheinlich», und der 17.10. ist auch mit Seemitte nur «möglich». Als Beleg taugt er nicht mehr (Review v63).
- Biel Hafen liegt am Ufer der Bucht und kann den offenen See kaum vertreten [Einschätzung]. An der Bucht haben die Modelle nur wenige
  Wasserzellen (`cell_selection=sea`, Zellen aus `eval/data/prognose_vortag.json`, Abruf 11.11.2026):

| Modell | Vingelz | Ipsach | Seemitte |
|---|---|---|---|
| ICON-CH1 | 47.116, 7.222 | 47.116, 7.222 | 47.085, 7.180 |
| ICON-CH2 | 47.105, 7.179 | 47.127, 7.236 | 47.085, 7.180 |
| ICON-D2 | 47.126, 7.219 | 47.126, 7.219 | 47.095, 7.171 |
| AROME | 47.13, 7.22 | 47.12, 7.22 | 47.09, 7.18 |

  In ICON-CH2 ist die Zelle von Ipsach auch die nächste zu Biel Hafen (0,7 km). In ICON-CH1, ICON-D2 und AROME ist offen,
  ob Biel Hafen eine eigene Zelle bekommt [nicht abgefragt: am 12.12. Tageskontingent von Open-Meteo erschöpft, Previous
  Runs API in der Cloud-Umgebung gesperrt].
- Biel als vierter Punkt zusätzlich zu Seemitte: nicht gebaut. Mit Seemitte liegt der Recall bei der Einstellung des Besitzers schon
  bei 7/7; dort kann ein weiterer Punkt nur Fehlalarme dazubringen. Bei 12 kn und 14 kn (Tag) liegt der Recall unter 1,
  ob Biel dort einen Tag gewänne, ist nicht gemessen.
- Wieder aufnehmen nur, wenn eine Abfrage zeigt, dass Biel Hafen in mindestens zwei Modellen eine eigene Wasserzelle hat.
  Dann messen wie oben: Der Recall darf in keiner Zeile und bei keiner Nutzer-Einstellung sinken. Prüffälle 21.10., 22.10.,
  31.10. und 2.11.

**Gebaut:** nur Text. Erklärung «Prognose» in `index.html`: «der stärkste von drei Modellpunkten … In Seemitte misst
niemand … Ohne ihn hätte die Prognose im Archiv je nach Einstellung bis zu drei foilbare Tage verpasst. Dafür kommen fast
alle Fehlalarme von ihm, vor allem bei Bise: Dann rechnet er meist mehr Wind, als an Vingelz und Ipsach gemessen wird.»
Beleg Bise: An allen 9 Bise-Tagen aus v29 mass der stärkere Seespot je Tag nur 0.53–0.75 des Modellwerts in Seemitte
(Fenster Abend und Tag, Methode wie `eval/lage-faktor.cjs`). Grund: «Spot» liess sich als Messstation lesen. Stufe,
Push und Rückblick unverändert. Im Diagramm und in der Diagnose heisst es weiter «Spot» (`app/live.js`).

**Nebenbefund:** ICON-CH2 rechnet «Vingelz» 3,8 km SW am Nordufer bei Wingreis (0,4 km NO der Station Wingreis). Ein
Vergleich von Modell und Messung an Vingelz betrifft in ICON-CH2 nicht denselben Ort. Zur Kenntnis, Eintrag in
`eval/NAECHSTE-SCHRITTE.md` (Technische Restpunkte).

**Review (unabhängiger Subagent): ANNEHMEN MIT AUFLAGEN.** Blockierend: Der Beleg «17.10.» galt nur mit der Grenze vor v31.
Umgesetzt: Tabelle oben mit der heutigen Grenze, Prüffälle 21.10., 22.10., 31.10. und 2.11., App-Satz «bis zu drei foilbare Tage».
Ebenfalls umgesetzt: Fehlalarme als Gegenrechnung, Bise-Beleg je Tag (0.53–0.75 statt 0.62–0.75), Folgerung zu den Zellen
nur noch für ICON-CH2, «am Nordufer bei Wingreis» statt «auf dem offenen See», App-Satz «mehr Wind, als an Vingelz und
Ipsach gemessen wird». Code unverändert (`gleich.cjs`: 0 Abweichungen), Merge mit main (PR #59) ohne Verlust.

## Archiv Wetterlage (13.12.2026): Modellläufe an Kamm, Cressier, Druckpunkten und See bis Tag 4

**Auftrag (Besitzer, 13.12.):** «baue die Erweiterung, sofern ein Reviewer sie freigibt. Das Kriterium ist: die Lage
verständlich erklären wie eine Meteorologin. Alle relevanten Infos sind in der Erklärung enthalten.» Ergänzt: an den
Prognosetagen die Grosswetterlage, heute mehr Details bis zum Abend; der Besitzer will mit der Erklärseite die lokalen
Zusammenhänge selbst lernen. Grundlage: Spec Wetterlage in `eval/IDEEN.md`. Keine Änderung an App, Urteil oder Push.

**Was gebaut ist:** `push/laeufe.cjs` sichert neben den Spots zwei weitere Sätze in derselben Tagesdatei
(`laeufe/JJJJ-MM-TT.json`, Schlüssel `lage` und `see`). Kein eigener Ordner im Branch `live`, weil die Push-Action `live`
aus einer festen Liste baut und einen weiteren Ordner verlöre. `eval/kurzfrist.cjs` und `eval/lernlauf.cjs` lesen nur
`runs` und bleiben unberührt.

| Punkt | Grössen | wofür in der Erklärung |
|---|---|---|
| Jurakamm (Koordinaten `CREST` wie in der App) | Wind, Böen, 2 m Temperatur | Zeile «Jurakamm»; oberer Wert der Schichtung |
| Cressier (Station SwissMetNet) | Wind, Böen, 2 m Temperatur, Druck, tiefe Wolken, Sonne, Niederschlag, CAPE | unterer Wert der Schichtung wie in der Messung; Hochnebel; Sonne für Thermik und Abend-Joran; Front (Druck, Niederschlag); Gewitterneigung |
| Genf, Kloten | Wind, Druck | Druckgefälle über das Mittelland (Bise oder Südwest); Bise im Genferseebecken |
| Besançon, Neuchâtel, Jurahochfläche, Seemitte (Koordinaten `BES`, `NEUP`, `JURA`, `SPOTS` der App) | Druck | Joran-Zeichen der App je Modell (Besançon − Neuchâtel, Jura − See); Druckdreieck mit Genf und Kloten |
| Lugano (Station SwissMetNet) | Druck | Gefälle über die Alpen (Föhn, Nordstau) |
| Vingelz, Ipsach, Seemitte (Satz `see`, ab Stunde 25) | Wind, Böen | Urteil der App an den Prognosetagen beruht darauf; Spots enden nach 24 h |

- Je Modell, so weit es rechnet: ICON-CH1 bis 33 h, ICON-D2 bis 48 h, AROME bis 42 h, ICON-CH2 bis 98 h (Abend von Tag 4).
  Satz `lage` ohne Höhenkorrektur (`elevation=nan`), mit der Höhe der Modellzelle `z`: Schichtung = Temperaturdifferenz
  durch Höhendifferenz. Gleiche Koordinaten wie die App heisst nicht gleiche Zelle: Die App fragt mit Höhenanpassung ab
  (siehe Spec «Kammzelle»). Satz `see` mit derselben Abfrage wie die Spots (Zelle über Wasser).
- Vor dem Bau geprüft (Single Runs API, über Firecrawl, weil das Tageskontingent von Open-Meteo in dieser Umgebung
  erschöpft war; Läufe 15.10. und 19.11.): Alle vier Modelle liefern die Grössen auch für alte Läufe; AROME ohne Druck und
  ohne Sonne. Zellen am Kamm: ICON-CH1 1476 m, ICON-D2 1439 m, AROME 1490 m, ICON-CH2 1237 m (Chasseral 1594 m). Cressier:
  427 bis 496 m (Station 431 m). CAPE bei AROME und bei den ICON-CH-Modellen ungeprüft: Fehlt eine Grösse, fällt nur
  ihre Reihe weg.
- Bei AROME fragt der Satz die fünf reinen Druckpunkte nicht ab (kein Druck), Genf und Kloten haben dort nur Wind.
- Ein gesicherter Lauf wird nie neu geholt. Ein Punkt, der später dazukommt, fehlt deshalb in allen älteren Läufen: neue
  Punkte als eigenen Satz anlegen, solange Open-Meteo die alten Läufe noch liefert (wie lange, ist nicht bekannt).
- Bewusst nicht gesichert: Höhenwind 850 und 500 hPa (ICON-CH1 und ICON-CH2 liefern im Archiv keine Druckflächen; ICON-D2
  ungeprüft; ICON-EU wäre die Quelle für eine spätere Stufe «Hoch und Tief»; kommt es dazu, gleich als eigenen Satz
  sichern).
- Last: Open-Meteo zählt jeden Punkt als Aufruf. Wetterlage 9 Aufrufe je Lauf (AROME 4), See 3. Je Action-Lauf höchstens
  6 Läufe je Satz (`LAGE_MAX`, `SEE_MAX`), nach den Spots und in deren Zeitbudget; das Tageslimit stoppt alle Sätze.
  Nachholen ab 15.10.: je Satz rund 1660 Läufe, bei 102 Action-Läufen am Tag knapp 3 Tage mit rund 6500 Aufrufen am Tag
  (dazu rund 1200 der Push-Prüfung, zusammen unter 10'000). Danach rund 300 Aufrufe am Tag.
- Grösse (Attrappe mit echter Stellenzahl; die Spots stimmen mit dem echten Archiv überein, 29 KB je Tag): rund 210 KB je
  Tagesdatei (Spots 29, Wetterlage 152, See 29), im Jahr rund 77 MB im Branch `live`. Jeder Action-Lauf liest alle
  Dateien. Für ein bis zwei Jahre tragbar; danach Unterordner in `laeufe/` (die Action übernimmt fremde Einträge
  unverändert).

**Review (unabhängiger Agent, 13.12.):** abgelehnt mit zwei blockierenden Defekten.
- B1: Druck nur in Genf, Cressier und Kloten (fast auf einer Linie, Höhe des Dreiecks 29 km); Joran-Zeichen der App je
  Modell, Föhn und Gewitterneigung (CAPE) fehlen. → Besançon, Jurahochfläche und Lugano mit Druck, CAPE in Cressier, Wind in
  Genf und Kloten behalten.
- B2: Modellwind am See nur bis 24 h, das Urteil der App an den Prognosetagen beruht aber darauf. → Satz `see` ab Stunde 25.
- Hinweise umgesetzt: ein unerwarteter Fehler in einem neuen Satz kostet nur diesen Satz (H2); Tests für die vier nicht
  erkannten Mutationen (H5); Doku (H7); Grösse neu geschätzt (H4); `LAGE_MAX` auf 6 statt 15.
- Nicht umgesetzt: H3 (lange Läufe gegen eine erwartete Länge prüfen). Die Länge hängt je Modell von der Startstunde ab
  und ist ohne echte Abfrage nicht zuverlässig bekannt; eine falsche Vorgabe würde gute Läufe dauernd abweisen. Ein
  Lauf wird frühestens 8 h nach dem Start geholt. Die Längen prüft der Test nach dem Merge.
- In die Spec übernommen: H1 (die App fragt den Kamm mit Höhenanpassung ab und erhält bei ICON-CH2 und ICON-D2 vermutlich
  eine andere Zelle als das Archiv), H8 (erzeugte Erklärung täglich mitschreiben), H9 (ICON-EU für die Höhenströmung).

**Review, zweite Runde (13.12.):** angenommen, keine blockierenden Defekte. Hinweise umgesetzt: Neuchâtel und Seemitte
als reine Druckpunkte, damit die Joran-Zeichen je Modell mit den Koordinaten der App gesichert sind (statt Cressier als
Näherung, rund 8 bis 30 % Abweichung im Zeichen); «wie in der App» auf die Koordinaten eingeschränkt; Warnung in der
Action, wenn ein neuer Satz scheitert; zwei Tests (Tageslimit in der Wetterlage stoppt den See; Fehler im Spot-Satz wird
nicht verschluckt). Offen für die ersten Tage nach dem Merge: Längen je Modell und Startstunde auszählen (H3), Kammzelle
(Spec v3).

**Review, dritte Runde (13.12.):** Code angenommen; Spec v3 abgelehnt mit zwei Defekten, beide nachgerechnet und
bestätigt.
- B1: «Westwind nur in der Höhe» widersprach bei durchmischter Luft der Zeile «Luftschichten» und der Messung (ohne
  Gefälle trotzdem 33 % Wind in Cressier). → Die Wetterlage nennt oben den Kamm und unten das Gefälle als Antrieb, nie
  ob der Wind herunterkommt: «{Kamm} über dem Jura, im Mittelland kaum Druckgefälle.»
- B2: «69 % der Tage mit Nordwest am Kamm: unten Bise-Gefälle» war die geostrophische Richtung des Druckdreiecks, nicht
  das Gefälle Kloten − Genf. Mit diesem ist es meist flach (73 %), Südwest 22 %, Bise 6 %, und es ändert den Wind am See
  kaum (32 bis 46 %). → Bei Nordwest nennt die Zeile nur den Kamm.
- Hinweise umgesetzt: Südost mit Gefälle (Bise-Gefälle 38 % gegen 4 % flach); Richtungswort immer das des Kamms; Gefälle
  als Antrieb formuliert, nicht als Wind; Beispiel Prognosetag und Wortgrenze (zwei Sätze, bis 16 Wörter); Front und
  Gewitter heute in «Bis zum Abend» mit eigenen Sätzen; Stärke am Kamm aus demselben Wert wie das Windbild (ICON-CH2 mit
  `kammFaktor`); Ketten der Tage 2 bis 4 mitschreiben; Veraltetes gestrichen; Thermik im Sommer prüfen; Messtabelle für
  alle Kammlagen; 9.11. «stark» statt «stürmisch» (27 kn); Test für die Warnzeile in GitHub Actions.

**Review, vierte Runde (13.12.):** Code und Spec v3 angenommen, keine blockierenden Defekte; B1 und B2 behoben, alle
Zahlen der Messtabelle nachgerechnet. Hinweise: Ausnahme der Kammstärke (ICON-CH2) in Konsistenzregel 3 genannt;
Nordwest mit Bise-Gefälle und schwaches Bise-Gefälle unter Inversion als Prüfpunkte bei «Vor dem Bau prüfen»; der Test
der Warnzeile setzt die Umgebungsvariable für den ganzen Prozess (heute harmlos). Danach gemergt nach `main`.

**Tests:** `eval/selftest.cjs` 69 → 90 bestanden, `eval/aufbau.cjs` in Ordnung. Mutationsprüfung: 17 absichtliche
Fehler (Reifezeit, Pflichtgrössen, Koordinaten, Fehlerliste, Startstunde See, Fehlerfang, AROME-Punkte, CAPE, Wind in
Genf, Ausgabe, Reihenfolge, Tageslimit, Fehler im Spot-Satz, fehlender Druckpunkt, Warnzeile), alle erkannt. Action-Lauf an einer
Kopie von `origin/live` mit Attrappe: 60 Tagesdateien bleiben 60, Spots in allen Dateien unverändert, je 6 Läufe
Wetterlage und See dazu (67 Aufrufe).
Nicht geprüft vor dem Merge: eine echte Abfrage aus der Action.

**Test nach dem Merge (13.12., 21:22 UTC):** Action von Hand ausgelöst wie durch den Worker (test=false; Push-Prüfung
in der Ruhezeit, keine Nachricht). Alle Schritte erfolgreich, keine Warnung. Log: Spots 3 von 3, Wetterlage 6 von 6
(1664 offen), See 6 von 6 (1664 offen).
- `live`: 60 Tagesdateien bleiben 60, nur 2026-12-13 geändert (62,6 KB), Spot-Läufe 1652 → 1655.
- Wetterlage: alle vier Modelle; ICON 9 Punkte, AROME 4 ohne Druck und Strahlung; CAPE in allen. Kammzelle wie erwartet
  (ICON-CH1 1476 m, ICON-CH2 1237, ICON-D2 1439, AROME 1490). Länge je Lauf 34 / 99 / 49 / 43 Stunden, See ab Stunde 25
  entsprechend 9 / 74 / 24 / 18.
- Seemitte (alle ICON) und Lugano (ICON-CH2) melden Zellhöhe 0 (Seezelle); der Druck dort liegt innerhalb 0,5 hPa von
  Cressier und Neuchâtel, `pressure_msl` ist also brauchbar.
- Gegen die Messung (SwissMetNet, 12–21 UTC): Gefälle Kloten − Genf gemessen −2,2 bis −3,9 hPa, Modelle −1,1 bis
  −3,5 (am Abend schwächer; ICON-CH2 um 20 UTC knapp «flach» statt «Südwest»). Kamm gemessen 23–36 kn aus West bis
  Westnordwest, Modelle 8–21 kn mit derselben Drehung um 16–17 UTC; AROME am schwächsten. Das bestätigt den Prüfpunkt
  «eigener Faktor je Modell» der Spec v3.
- Offen: Längen je Startstunde nach dem Nachholen auszählen (H3), Warnungen der ersten Tage ansehen.

## v64 (17.12.2026): Push meldet 404 als Fehler, Windbild übersteht einen Fehler beim Auffrischen

**Auftrag (Besitzer, 17.12.):** Nr. 1 und 2 aus `CODE-REVIEW.md` umsetzen.

- **Push (`app/push.js`):** `gh()` gab bei HTTP 404 immer `null` zurück. GitHub antwortet mit 404 auch bei falschem
  Besitzer oder Repo und bei fehlenden Token-Rechten. Speichern und Testlauf meldeten dann «Gespeichert» bzw.
  «Testlauf gestartet», obwohl nichts passiert war. Neu gilt 404 nur beim Lesen der eigenen Datei und beim Holen des sha
  vor dem Speichern als «fehlt noch» (`missingOk`), sonst wirft `gh()` mit «Besitzer, Repository und Token-Rechte
  prüfen».
- **Windbild (`app/windbild.js`):** Ein Fehler beim Auffrischen ersetzte den ganzen Inhalt von `#wb`. Weil `DATA`
  gesetzt blieb, lief `build()` nie wieder, die Karte war bis zum Neuladen tot. Neu (`wbFehler`): Ist die Karte gebaut,
  steht die Meldung nur in der Kopfzeile, das nächste Auffrischen läuft normal. Scheitert `build()` beim ersten Laden,
  wird `DATA` zurückgesetzt, ein neuer Versuch nach 60 s baut die Karte.

**Geprüft (alt v63 gegen neu v64):**
- Push mit gefälschtem `fetch`: Bei 404 meldete v63 «Gespeichert» und «Testlauf gestartet», v64 den Fehler. Erstes
  Speichern bei fehlender Datei, Lesen ohne Datei und die Normalfälle verhalten sich gleich.
- Windbild im Browser (Chromium, 390×844): Ein einmaliger Fehler in `update()` liess in v63 die Karte verschwinden, auch
  beim nächsten Auffrischen. In v64 bleibt sie stehen, die Meldung erscheint in der Kopfzeile und ist beim nächsten
  Auffrischen weg. Ein einmaliger Fehler in `build()` beim ersten Laden: v63 baut die Karte nie wieder, v64 beim nächsten
  Versuch.
- `node eval/aufbau.cjs`: in Ordnung. Rechenkern, Stufe und Push-Lauf (`push/check.cjs`) unverändert.

## Kamm je Modell (17.12.2026): Faktor für den Wind und Trefferquote der Richtung auf dem Chasseral

**Zweck:** Spec v3, «Vor dem Bau prüfen»: Die Stärke am Kamm darf an den Prognosetagen erst aus einem Modell kommen,
wenn dessen Faktor gemessen ist; dazu die Frage, wie oft die Modelle die Richtung am Kamm treffen (Befund 17.12.: nur
60–69 % gleicher Sektor).

**Methode:** `node eval/kamm-modelle.cjs [--teil holdout]`. Prognose aus dem Archiv der Modellläufe (Satz «lage»,
Punkt «cha»), Wahrheit SwissMetNet Chasseral (Stundenmittel). Zielstunden 9–18 UTC, Vorlauf «heute» (Lauf 03 UTC,
ICON-CH2 00 UTC) und «morgen» (Lauf Vortag 12 UTC). Hauptmass: gleiche Lage wie in `data/windbild.json` (Sektor ab
10 kn, sonst schwach). Ein Faktor je Modell, auf den Entwicklungstagen aus beiden Vorläufen bestimmt (Raster 1,0–3,0).
Aufteilung in `eval/split.json` (kammModelle), festgelegt vor der Messung: Entwicklung 15.10.–30.11. (46–47 Tage),
Holdout 1.–16.12. (16 Tage). Baseline: Tag `baseline-kamm-2026-12-17` = Commit dd6d493 (App mit kammFaktor 2 für ICON-CH2). Vorher
gesehen: das Medianverhältnis über alle Tage (17.12., Bericht Nachholen); den Faktor nach dem ersten Entwicklungslauf
von «je Vorlauf» auf «einer je Modell» umgestellt, vor dem Lesen des Holdouts.

**Ergebnis Holdout (je 160 Stunden an 16 Tagen; Lage / Stärke gleich, heute | morgen):**

| Modell | F | ohne Faktor | mit F | Akzeptanz |
|---|---|---|---|---|
| ICON-CH1 | 2,1 | 75/52 \| 74/53 % | 84/68 \| 86/70 % | angenommen |
| ICON-CH2 | 2,9 | 66/46 \| 64/47 % | 79/63 \| 79/64 % | 2 bleibt: mit 2 (App) 78/74 \| 78/69 %, Vorsprung der Lage unter 3 Punkten |
| ICON-D2 | 2,8 | 67/46 \| 62/48 % | 76/57 \| 76/55 % | angenommen |
| AROME | 2,4 | 63/46 \| 62/46 % | 84/70 \| 79/72 % | angenommen |

- Entwicklung (rund 460 Stunden je Modell und Vorlauf): Lage ohne Faktor 40–63 %, mit F 71–77 %.

**Review (unabhängiger Agent, 17.12.): vorläufig.** Code korrekt, Entwicklungszahlen mit eigenem Skript exakt
nachgerechnet. Blockierend:
- B1: Die Akzeptanzregel liess sich nicht verfehlen. ICON-CH1, ICON-D2 und AROME mussten nur F = 1 schlagen, obwohl die
  Unterschätzung um die Hälfte bekannt war; ICON-CH2 musste dagegen 2 schlagen.
- B2: «Vor allem West gegen Südwest» stimmt nicht. Nachbarfehler sind ebenso Ost→Nordost, Süd→Südwest, Südost→Ost und
  Nordwest→West; die letzten drei wechseln die Lage.
- B3: «Lage und Stärke brauchen eigene Faktoren» ist nicht belegt. Die Lage verläuft über F flach (innerhalb 1 bis
  1,5 Punkten über breite Bereiche), das Optimum war Rauschen; ein tieferer Faktor kostet kaum Lage und gewinnt Stärke.
  Die Faktoren reagieren auch auf eine Verschiebung der Zeitachse um 1 h.
- Hinweise: Zeitstempel geklärt (Stundenwert zur Zeit T = Mittel über T−1 h bis T); die Faktoren gelten nur für die
  Kammzelle des Archivs, der Wert 2 von ICON-CH2 stammt aus der höhenangepassten Abfrage der App; Fallzahlen
  Entwicklung: West 162 Stunden (23 Tage), schwach 116 (20), Bise 73 (12), Nordwest 33 (10), Südost 33 (10), Süd 29 (9),
  Nord 14 (5).

**Nacharbeit (17.12.):** Der erste Holdout ist gelesen und deshalb nicht mehr unabhängig; die Faktoren oben sind
verworfen. Neu in `eval/kamm-modelle.cjs`:
- F wird nach dem Mittel aus Lage und Stärke bestimmt (ein Faktor für beides, wie die Spec ihn braucht).
- Akzeptanz für alle Modelle gleich gegen den Bezugswert 2: F ersetzt 2 nur, wenn das Mittel in beiden Vorlaufzeiten um
  mindestens 2 Punkte besser ist und weder Lage noch Stärke mehr als 2 Punkte verliert.
- Trefferquote je gemessener Lage; Median bei gerader Zahl richtig; keine Division durch 0.
- Aufteilung neu (`eval/split.json`): Entwicklung 15.10.–16.12. (mit dem alten Holdout), Holdout 17.12.2026–31.1.2027,
  festgelegt vor allen Daten dieser Tage.

Entwicklung nach der Nacharbeit (62–63 Tage, Mittel aus Lage und Stärke; heute | morgen):

| Modell | F (Entwicklung) | mit 2 | mit F |
|---|---|---|---|
| ICON-CH1 | 1,6 | 70 \| 65 % | 72 \| 70 % |
| ICON-CH2 | 2,4 | 65 \| 63 % | 66 \| 64 % |
| ICON-D2 | 2,0 | 65 \| 63 % | gleich |
| AROME | 2,3 | 68 \| 66 % | 70 \| 69 % |

- **Richtung je Lage (mit F, beide Vorläufe):** Süd 0–7 von 29 Stunden, Südost 1–8 von 36, Nordwest 18–36 von 51–54,
  Nord 8–12 von 16; West 163–183 von 202–212, Bise 55–79 von 93, schwach 144–182 von 180–190. Süd und Südost erkennen die
  Modelle am Kamm fast nie: Sie zeigen dort meist Südwest oder Ost. Das ist die grösste Schwäche für die Kette.
- «Richtungswort aus der Lage» behebt nur die Fehler innerhalb einer Lage (Südwest/West, Ost/Nordost). Süd erschiene
  weiter als «Westwind», Südost als «Bise». Für die Spec: an den Prognosetagen Süd und Südost am Kamm nicht nennen,
  solange das gilt.

Ungerundet erfüllte auf der Entwicklung nur AROME die Regel (+2,7 und +3,0 Punkte); ICON-CH1 verfehlt sie heute knapp
(+1,8), ICON-CH2 mit +1,2 und +1,1. Bei ICON-CH2 und ICON-D2 ist das Mittel über F flach, dort sind die Kandidaten
ohnehin nur Zufall.

**Review, zweite Runde (17.12.):** angenommen für diesen Stand. Defekt für die Schlussmessung behoben: SwissMetNet führt
«h_recent» nur ab 1.1. des laufenden Jahres, «historical» erst im Februar nach; im Februar 2027 hätte die Wahrheit für den
Dezember gefehlt. Jetzt sammelt `eval/data/cha_stunden.json` jede geladene Stunde ab 1.10.2026 (im Repo, wird nie
gekürzt); das Skript lädt beide Dateien, ergänzt nur und bricht unter 90 % Abdeckung je Teil ab. Ergebnis unverändert.
Offen für die Schlussmessung: Ein Vorsprung von 2 Punkten ist bei rund 46 Holdout-Tagen mit stark abhängigen Stunden
schwach belegt; zusätzlich ein Bootstrap über Tage rechnen. Der Holdout liegt im Winter (mehr Bise und Inversion), die
Entwicklung im Herbst: Das prüft auch die Übertragung.

**Entscheid:** Kein Faktor angenommen. Bis zum Holdout gilt für alle vier Modelle 2 (Archivzelle). Die Entwicklungswerte
sind Kandidaten, nicht belegt. Schlussmessung auf dem neuen Holdout frühestens im Februar 2027, danach wieder Reviewer.
Die App ändert sich nicht.

**Grenzen:** Spätherbst und Frühwinter. Stunden mit Kammwind in der Entwicklung bis 16.12.: West 202–212, schwach
180–190, Bise 93, Nordwest 51–54, Südost 36, Süd 29 (im Dezember keine dazu), Nord 16; Stunden eines Tages stark abhängig.
Die Gesamtquote bestimmen West und schwach (rund 60 % der Stunden).

## v65 (24.12.2026): Ausfall von Open-Meteo, alter Stand bleibt mit seiner Uhrzeit

**Anlass (Besitzer, 24.12.):** Gegen 13 Uhr antwortete Open-Meteo kurz nicht. Die Seite zeigte «Keine Daten» und trotzdem
«Modelle 13:01». Weil die Uhrzeit als frisch galt, fragte auch «Aktualisieren» die Modelle 20 Minuten lang nicht mehr ab.
War der alte Stand über 3 h alt, ging er dabei verloren.

- **Alter Stand (`app/start.js`):** Kommt kein einziges Modell, bleiben Modelle und Uhrzeit stehen, das nächste
  Aktualisieren fragt gleich wieder. Fehlt nur ein Teil, gilt die Regel wie bisher (ersetzen, wenn nicht schlechter oder
  der alte Stand über 3 h alt). Ohne Modelle steht «Modelle –», ein Stand von gestern trägt das Datum.
- **Wartezeit (`core/daten.js`, `getOM`):** zweimal höchstens 8 s statt einmal 20 s. Kein zweiter Versuch nach HTTP 4xx.
  Gilt auch für den Push-Lauf, er nutzt denselben Abruf. Preis: Eine einzelne Antwort, die länger als 8 s braucht, zählt
  nicht mehr.
- **Grund (`app/live.js`, `ausfall`):** «Keine Prognose» mit «Open-Meteo antwortet nicht», «lehnt ab: Abruflimit erreicht»,
  «meldet einen Fehler (HTTP …)» oder «Keine Internetverbindung». Mit altem Stand steht der Grund samt Uhrzeit unter dem
  Urteil, auf der Startseite und im Blatt «Erklärungen». Die lernende Prognose rechnet nicht mit Modellen, die über 3 h alt sind.

**Geprüft:** `aufbau` und `selftest` (drei neue Prüfungen zum Abruf). Im Browser (Chromium, 390×844) mit künstlichen
Antworten: Erststart ohne Antwort, Klick gleich danach, Stand 5 h und 26 h alt, neu laden im Ausfall, 429, 502, nur ein
Modell, leerer Speicher aus v64. Stufen, Schwellen und Push-Regeln unverändert, darum keine Messung.

**Review (code-improver):** 0 hoch, 2 mittel, 1 niedrig. Umgesetzt: Hinweis auf den alten Stand auch im Blatt; die
lernende Prognose schweigt ausserhalb des Fensters. Offen gelassen: keine Obergrenze für das Alter (Uhrzeit und Hinweis
stehen da), Tagesliste ohne eigenen Hinweis (er steht direkt darüber), 8 s bei dauerhaft langsamer Verbindung.

## v66 (1.1.2027): Worker sichert den monatlichen Lernlauf ab

**Anlass (Besitzer, 1.1.):** GitHubs Zeitplan für «Joran Lernlauf» (03:41 UTC) hat am 1.1.2027 keinen Lauf ausgelöst,
ohne Fehlermeldung. Die anderen Zeitpläne liefen in derselben Nacht. Der Besitzer startete den Lauf von Hand um 08:09 UTC.

- **Worker (`proxy/worker.js`, `wrangler.toml`):** zweiter Zeitplan am 1. jedes Monats um 04:15 UTC. Der Worker fragt
  GitHub, ob der Lernlauf an diesem Tag (UTC) schon erfolgreich war oder noch läuft, und startet ihn sonst, auch nach einem
  gescheiterten Lauf. Scheitert die Abfrage (Status, Netz, Antwort), startet er trotzdem: Ein zweiter Lauf am selben Tag
  rechnet mit denselben Daten, und einen Push gibt es nur bei einem Wechsel. Logs mit `[observability]` gespeichert.
- Gleiches Token, keine neue Berechtigung. Der Push-Takt alle 10 Minuten bleibt unverändert.
- Ein geplanter Auftrag von Claude prüft am 1. um 06:22 Ortszeit zusätzlich (im Sommer wie im Winter nach dem Worker und
  vor dem Messlauf) und meldet nur, wenn er eingreifen muss.

**Geprüft:** `aufbau` und `selftest`. Worker in Node mit einer Attrappe für GitHub: Push-Takt unverändert, Lernlauf fehlt
(startet), erfolgreich (startet nicht), läuft noch (startet nicht), gescheitert (startet), Abfrage mit HTTP 500, Netzfehler
oder kaputter Antwort (startet), ohne Token (kein Aufruf). Der Datumsfilter der
GitHub-Abfrage gegen die echte Schnittstelle: 1 Lauf ab 1.1.2027, 0 ab 2.1.2027. Stufen, Schwellen und Regeln unverändert.

**Review (code-improver):** 0 hoch, 1 mittel, 3 niedrig, alle umgesetzt: Netzfehler und kaputte Antwort starten ebenfalls;
ein gescheiterter Lauf zählt nicht als gelaufen; Claudes Prüfung von 06:10 auf 06:22 Ortszeit (lag im Sommer vor dem
Worker); `[observability]` in `wrangler.toml`, Kontrolle in der README zusätzlich über GitHub Actions.
