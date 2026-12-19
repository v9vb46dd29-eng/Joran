# Ideen für künftige Auswertungen

## Wie dreht der Wind bei Joran in der Bieler Bucht? (Besitzer, 10.11.2026)

**Ziel:** Das Modell soll verstehen, wie der Wind an Joran-Abenden in der Bucht dreht, und Vingelz und Ipsach dabei getrennt
betrachten. Daraus soll später eine Aussage je Spot werden («Joran kommt, Ipsach fahrbar, Vingelz im Windschatten»).

**Stand:** zu wenig Daten. Zwischen dem 16.10. und dem 5.11.2026 gab es in Cressier eine einzige Joran-Episode
(25.10., 16:20–17:20 Uhr, mitten in einer stürmischen Westlage, also eher ein Front-Joran). `node eval/joran.cjs` zeigt sie.

**Was diese eine Episode andeutet (kein Muster, nur eine Spur):**

- Schon als der Wind auf dem Chasseral von West auf Nordwest drehte (15:40–16:00), fiel Vingelz von 20 auf rund 10 kn.
  Ipsach blieb bei 22–29 kn.
- Während Cressier Joran mass (WNW, 18–21 kn), drehte Ipsach von Südwest auf West bis Westnordwest und ging auf 13–18 kn zurück.
- Vingelz brach auf 4–8 kn ein und drehte von Südwest über Nord auf Ostsüdost. Das passt zu einem Lee-Wirbel hinter dem
  Hang; Ipsach lag 6–10 kn über Vingelz.
- Als Cressier wieder auf West drehte, kamen beide Stationen auf Südwest zurück.

**Fragen für die Auswertung, sobald genug Abende vorliegen (Richtwert: 10 Joran-Episoden, erwartet im Sommer 2027):**

1. Dreht Ipsach bei Joran regelmässig von Südwest auf West bis Nordwest, und um wie viele Minuten nach Cressier?
2. Bricht Vingelz ein oder dreht es zurück (Nord bis Ost)? Wie gross ist der Unterschied Ipsach minus Vingelz?
3. Unterscheiden sich Front-Joran (dynamique) und Abend-Joran (statique) in Drehung und Stärke?
4. Kündigt die Drehung auf dem Chasseral (West → Nordwest) den Einbruch in Vingelz an, und mit wie viel Vorlauf?
5. Hilft die Richtungstreue der Seestationen (Feld `steady` im Archiv, bisher leer) als Zeichen für Wirbel?

**Vorgehen:** `node eval/joran.cjs --bis JJJJ-MM-TT` laufen lassen (nur Tage, die nicht zum Holdout gehören), Episoden nach
Typ trennen (`core.joranType`), je Typ den mittleren Verlauf von Richtung und Stärke für Vingelz und Ipsach bilden. Erst
danach eine Hypothese für das Modell formulieren und durch den Build-Review-Loop schicken. Markierungen in `eval/truth.json`
(`sys:Tag` = `joran`, `jt:Tag`) helfen bei der Zuordnung.

## Bieler Bucht: Joran-Äste, Taubenloch und Seewind (Besitzer, 12.11.2026)

**Hypothesen des Besitzers**

- **H-B1 Abend-Joran (statique):** Die Böen nehmen gegen das Südufer zu und gabeln sich zwischen Vingelz und Alfermée:
  Ast a) Richtung Ipsach, Ast b) Richtung Nidau. Vingelz liegt im Windschatten.
- **H-B2 Front-Joran (dynamique, Westlage):** Meist zieht nur ein Ast über den See, dafür stärker. Vingelz ist weniger
  abgedeckt. Die Gabelung kommt also nicht immer vor.
- **H-B3 Taubenloch-Ast:** Wind aus N bis ONO in Vingelz kommt aus der Taubenlochschlucht, nicht immer.
- **H-B4 Nordlage:** Einen Taubenlöchler ohne Joran hat der Besitzer nie beobachtet. Was er als Taubenloch-Wind kennt, ist eher
  eine Nordlage.
- **H-B5 (folgt aus H-B4):** Die Taubenlöchler-Regel (Courtelary talabwärts aus WSW) misst eher den Westwind über dem
  Jura als einen eigenen Taubenlöchler.
- **H-B6 Seewind:** An heissen Sommertagen strömt Luft vom See gegen die Stadt. Das reicht allein nicht zum Foilen,
  kann aber eine Westlage verstärken und eine Bise abschwächen.
- **H-B7 Landwind am Abend:** Umgekehrt ist an Sommerabenden ein Landwind auf den See möglich (Ostlage). Er könnte den
  Taubenlöchler verstärken und erklären, warum der Wind im Bieler Becken so stark dreht.
- **H-B8 Stärker als 1980–82:** Der thermische Taubenlochwind hat sich seit der Studie von Rickli und Wanner (1988)
  verstärkt (Besitzer, 12.11.2026).

**Stand der Daten** (`node eval/bucht.cjs`, Entwicklungstage bis 5.11.; ein Blick bis 12.11. ändert das Bild nicht)

| | Befund | Urteil |
|---|---|---|
| H-B1 | Kein Abend-Joran im Archiv. Nachgeprüft am 11.12.2026 mit `--bis 2026-12-11` (58 Tage, 15.10.–11.12.): weiterhin nur die eine Joran-Episode nach Regel E (25.10., siehe H-B2), also keine Teilung gemessen. Biel Hafen liefert erst seit 30.11., seither kein Joran. Seit v50 nennt die App die Teilung nicht mehr, nur die gemessene Differenz Ipsach − Vingelz. | offen, nicht belegt |
| H-B2 | Eine Episode (25.10., Typ dyn, Sturm-Westlage): Ipsach 13–18 kn W–WNW, Vingelz meist SW 7–12 kn, Ipsach im Mittel 6 kn über Vingelz. Ein Ast, Vingelz nicht abgedeckt. | passt, 1 Episode |
| H-B3 | Vingelz aus N bis ONO ohne Bise: an den Nordlagen (17. und 28.10.), kurz beim Joran (25.10., 18:30, NO 5 kn), an zwei Morgen in Sturm-Südwestlage (23.10., Courtelary 7–15 kn talabwärts, Vingelz 3–4 kn NNO–ONO, Ipsach still) und in ruhigen Nächten mit 3–5 kn. Die Richtungen passen zur Lage des Schluchtausgangs (von Vingelz aus rund 50°). Ein Wirbel im Lee des Hangs ist nicht ausgeschlossen. | passt teilweise |
| H-B4 | 17.10., 16–18 Uhr: Chasseral 23–28 kn N, Grenchen 2–6 kn, Cressier 1–3 kn, Ipsach 11–15 kn NNO (Böen bis 24 kn), Vingelz 4–7 kn NO/ONO. Am 28.10. dasselbe Bild schwächer. Courtelary dabei O bis OSO, also talaufwärts. | passt, 2 Tage |
| H-B5 | Die Regel schlug an 7 von 21 Entwicklungstagen an (81 Zehnminutenwerte). 79 davon fielen auf Wind aus S bis NNW auf dem Chasseral, keiner auf den Nordlage-Abend vom 17.10. | passt |
| H-B6 | Keine Seemessung im Sommer (Archiv ab 15.10.). Landstationen an 31 ruhigen, heissen Sommertagen 2026: Neuchâtel tagsüber SO bis SSO vom See her, nachts N; Cressier und Grenchen tagsüber O bis OSO, im Mittel 4–5 kn. 2026 fiel kein Bise-Tag auf einen heissen Sommertag. | plausibel, offen |
| H-B8 | Keine Messung am Schluchtausgang seit 1982. Courtelary (`node eval/courtelary.cjs`, Stundenwerte erst ab März 2015 in den OGD-Daten): An 352 ruhigen, heissen Sommertagen 2015–2026 weht tagsüber bis 20 Uhr Talwind aus NNO bis ONO (5–6 kn), ab 21–22 Uhr der Talabwind aus SW (Mittel 2 kn, talabwärts 1.3 kn). Trend 22–04 Uhr: +0.13 kn je 10 Jahre bei einem Standardfehler von 0.17, also keine erkennbare Verstärkung seit 2015. Zum Zeitraum vor 2015 sagt Courtelary nichts. Vorsicht beim Vergleich mit 1988: 3 m Höhe, mechanische Windschreiber, Winter stärker gewichtet. | seit 2015 keine Verstärkung, zu 1988 offen |
| H-B7 | Dieselben 31 Sommertage, 19–21 Uhr: Neuchâtel, Cressier und Grenchen drehen auf N bis NNO, im Mittel 4–5 kn. Am See nur zwei ruhige Abende (18.10., 5.11.; 19–23 Uhr, Chasseral unter 10 kn): Vingelz und Ipsach 3–4 kn, 87 % bzw. 79 % der Werte ab 2 kn aus N bis O. | passt in der Richtung, schwach |

Zu H-B3 und H-B5: Weht es in Courtelary kräftig talabwärts, bekommt Vingelz manchmal schwachen Wind aus NO, Ipsach
nicht. Die Regel misst also den Ausfluss aus dem Tal; bis Vingelz kommt er bei Westlage nur selten und schwach.

Zu H-B7: Die Stadt bleibt nachts als Wärmeinsel länger warm. Treiber ist darum eher die kühle Luft von den Jurahängen
und aus dem Taubenloch als die Stadt selbst. Beides weht in der Bucht aus N bis O, in dieselbe Richtung wie der
Taubenlöchler. Tagsüber Seewind aus SW, abends Landwind aus N bis O: Das ist eine Drehung um rund 180° im Tageslauf.

**Literatur:** Rickli, R. und Wanner, H. (1988): Projekt «Klima und Lufthygiene der Region Biel», ausbreitungs-
klimatologische Grundlagen. Geographica Helvetica 43(2), 92–98. Messnetz der Uni Bern 1980–82 mit fünf Windstationen in
3 m Höhe (Vogelsang, Taubenloch, Strandbad, Bözingenmoos, Dietschimatt). Der thermische Taubenlochwind setzt meist
zwischen 17 und 18 Uhr ein, weht am Schluchtausgang aus NW bis NNW mit 0.8–1.5 m/s und wird im Bözingenmoos gestaut
oder nach Süden umgelenkt; ein Vordringen bis zum See beschreiben die Autoren nicht. Am Strandbad herrscht tagsüber
Südwestwind vor, der über den offenen See auf die Stadt trifft; nachts ist es dort oft windstill. Die Hangabwinde sind
zwischen 18 und 20 Uhr am stärksten. Der thermische Taubenlöchler allein ist also zu schwach
zum Foilen (passt zu H-B4); der Südwest am Strandbad stützt H-B6, trennt aber Seewind und grossräumigen Wind nicht.

**Messstationen am Ostende der Bucht (Suche 12.11.2026):** In Nidau, Port, Biel und Brügg gibt es keine öffentliche
Station mit Wind. Nächste SwissMetNet-Station ist Courtelary (12.6 km). Windfinder führte 2012–2014 eine Station «Biel»,
heute ausser Betrieb; live misst nur «La Neuveville/Bielersee» am Westende. Von meteoBase sind nur Vingelz und Ipsach
bekannt. Für Ast b) (Richtung Nidau) bräuchte es eine eigene Station am Ostende, etwa beim Strandbad Biel oder in Nidau.
Das kostet Geld und braucht den Entscheid des Besitzers.

**Nachtrag 29.11.2026:** meteoBase misst auch in Biel Hafen (Ostende der Bucht), Mörigen Hafen, Twann und Erlach
(alle 10 min, Wind und Richtung, teils Wasser- und Lufttemperatur). Biel Hafen ist die gesuchte Station für Ast b
Richtung Nidau. Seit v47 holt die Action alle vier und legt sie im Archiv ab. Seit v48 auch Nidau Strandbad (direkt am
Ostende, Wind fehlt seit über 24 h), Wingreis und La Neuveville (Seiten leer); sie kommen von selbst dazu, sobald sie messen. La Neuveville (laneuveville.meteobase.ch)
liefert derzeit keine Werte; Faoug am Murtensee (faoug.meteobase.ch) wäre eine Westwind-Station weiter südwestlich.

**Prüffragen, sobald mehr Daten vorliegen**

1. H-B1/H-B2 (ab rund 10 Episoden je Typ, Sommer 2027): Je Typ Ipsach minus Vingelz, Richtung in Ipsach (NW beim
   Abend-Joran?), Anteil der Zeit mit Vingelz unter 6 kn, während Ipsach die Schwelle erreicht.
2. H-B3: Taubenloch oder Lee-Wirbel? Wind aus dem Taubenloch sollte auch in Ipsach aus NNO bis NO ankommen und mit
   Courtelary oder dem Chasseral zusammenhängen. Ein Wirbel zeigt sich nur in Vingelz und nur bei W bis NW am See.
3. H-B4/H-B5: Nordlage-Abende sammeln. Bestätigt sich das Bild, den Taubenlöchler als eigenes Windsystem streichen und
   in «Nord» aufgehen lassen; die Courtelary-Regel überdenken. Das ist eine Modelländerung: Build-Review-Loop mit Reviewer.
4. H-B6/H-B7 (ab Juni 2027): Tagesgang am See an ruhigen, heissen Tagen, mit dem Zeitpunkt der Drehung am Abend. Bei West: Verhältnis Ipsach zu Cressier an
   Sommernachmittagen gegenüber Herbst (heute 1.7). Bei Bise: Seewind am Nachmittag gegenüber dem Morgen, Sommer gegen
   Winter. Am Abend: Drehen Vingelz und Ipsach auf N bis O, wie stark, und kommt das mit dem Taubenloch-Ast zusammen?

5. H-B8: `node eval/courtelary.cjs` jedes Jahr nach dem Sommer laufen lassen (Trend des Talabwinds seit 2015).
   Courtelary liegt oberhalb von Sonceboz; am Schluchtausgang kann es anders aussehen. Am See: ruhige Sommerabende ab
   2027 in Vingelz und Ipsach (N bis O) mit den Werten von 1980–82 am Taubenloch vergleichen, nur in der Richtung,
   nicht im Betrag (andere Orte, andere Geräte). Längere Reihen in der Region mit Stundenwind: Chasseral ab 1980,
   Grenchen und Cressier ab 1990; sie zeigen aber nicht den Talwind.
6. Biel Hafen und Nidau Strandbad (Archiv ab dem Merge von v47/v48, Besitzer 29.11.2026: «dürften sehr interessant sein für
   die Joran-Hypothesen und die drehenden Winde in der Bucht»). `node eval/bucht.cjs` führt beide als Spalten und hat
   den Abschnitt «Drehung in der Bucht» (mindestens drei von vier Buchtstationen ab 3 kn, Richtungen 90° und mehr
   auseinander):
   - H-B1/H-B2: Kommt beim Joran Ast b in Nidau an (NW bis W), während Vingelz im Lee liegt? Ist Biel Hafen dabei
     still wie Vingelz oder stark wie Nidau? Das trennt «Gabelung» von «ein Ast».
   - H-B3: Wind aus dem Taubenloch müsste Biel Hafen zuerst und aus N bis NO erreichen, vor Vingelz. Weht es in Vingelz
     aus NO, in Biel aber nicht, spricht das für einen Lee-Wirbel am Hang.
   - H-B7: Dreht der Wind am Abend zuerst am Ostende (Biel, Nidau) auf N bis O, und wann folgen Vingelz und Ipsach?
     Die Uhrzeit der Drehung je Station zeigt, ob der Landwind von der Stadt und dem Taubenloch her einsetzt.
   - Drehende Winde: Zu welchen Lagen und Tageszeiten gehören die Phasen mit stark verschiedenen Richtungen? Sind sie
     kurz (Übergang zwischen zwei Lagen) oder halten sie Stunden (eigenes Muster der Bucht)?

Die Hypothesen stehen nur hier und werden mit `node eval/bucht.cjs` geprüft. Von v41 bis v48 zeigte die App sie auf einer
Musterkarte; seit v49 nicht mehr (Einfachheit).

Visualisiert in der Karte «Wind in der Bieler Bucht» (Artefakt in Claude), Joran mit Varianten Abend- und Front-Joran,
Nordlage mit Weg durchs Taubenloch, Thermik mit Seewind am Tag und Landwind am Abend (geschätzt).

## «Wind kommt» wieder verdienen: Welches Upwind-Signal kündigt Wind in 30–90 min an? (Besitzer, 11.12.2026)

**Ziel (Besitzer):** «Wind kommt» soll heissen: Wind am See in den nächsten rund 30 bis 90 Minuten. Seit v52 steht das Wort
nicht mehr, weil kein Signal das bisher leistet (`node eval/wind-kommt.cjs`, 16.10.–11.12.2026, 12 kn: 161 Ankündigungen,
19 mit foilbarem Wind innert 90 min, 118 ohne Wind am selben Tag).

**H-W1 (offen, zu wenig Daten):** Die West-Stationen nahe am See (Payerne, Neuchâtel, Cressier mit Regel E) kündigen
Wind am See in 30–90 min an. Bisher 12 Ankündigungen bei 12 kn, 8 davon mit Wind innert 90 min, 2 ohne Wind am selben Tag.
Chasseral, Grenchen und Wynau (149 Ankündigungen) taugen dafür nicht: 11 mit Wind innert 90 min, 116 ohne Wind am selben Tag.

**Prüfen, sobald 10 Ereignistage je Station vorliegen:** `node eval/wind-kommt.cjs --T 12` und `--T 14`, je Station
Ankündigungen mit Wind innert 30–90 min und ohne Wind am selben Tag. Erst wenn eine Station die Aussage in der grossen
Mehrheit erfüllt, für sie wieder «Wind kommt» anzeigen; mit Holdout und Reviewer (Skill modell-messen). Daneben prüfen,
ob «Wind heute noch möglich» (Vorlauf Stunden) für Chasseral und Grenchen besser stimmt als die Modelle.

## Vorgemerkt für Frühling und Sommer 2027 (Besitzer, 11.12.2026)

Drei Prüfungen, für die im Archiv vom Herbst 2026 die Daten fehlen. Nicht vorher anfangen: Mit den heutigen Fallzahlen
gibt jede davon nur Rauschen.

1. **H-W1, ein echtes «Wind kommt» (ab März 2027).** Abschnitt oben. Prüfen, sobald je West-Station (Payerne,
   Neuchâtel, Cressier mit Regel E) 10 Ereignistage vorliegen: `node eval/wind-kommt.cjs --T 12` und `--T 14`. Erst wenn
   eine Station Wind innert 30–90 min in der grossen Mehrheit ankündigt, für sie wieder «Wind kommt» anzeigen und den
   Push dafür wieder hörbar machen (seit v55 kommt der Push aus Upwind-Signalen leise, Priorität 2).
2. **Joran-Bild im Windbild gegen die Seemessung (sobald 10 Episoden mit Regel E vorliegen).** Seit v55 zeichnet die
   Karte das Feld der Lage `joran` nur mit Regel E. Feld und Varianten («Front-Joran», «Abend-Joran» in
   `eval/windbild.vorlage.json`) sind trotzdem geschätzt: Bis 11.12.2026 gibt es eine einzige Episode mit Regel E (25.10.,
   Front-Joran). Prüfen: Stimmt das Bild an Vingelz, Ipsach und Biel Hafen (seit 30.11.)? Den Abend-Joran (Joran
   statique) gibt es erst Mai–August.
3. **Joran-Zeichen der Modelle (mit Punkt 2).** Rechtfertigen sie allein, dass das Windbild die Lage `joran` wählt?
   Ohne Regel E heisst die Lage seit v54 «Nordwest» bzw. «Nordwest auf dem Kamm» und zeigt seit v55 kein Bild; gewählt
   wird sie weiter nach den Zeichen.
4. **Regel E gegen den See (Sommer 2027).** Regel E feuert rund 36 Abende je Jahr, vor allem April bis September; bis
   11.12.2026 gibt es einen einzigen Abend mit Seemessung und keine Ankündigung vor dem Wind (`eval/ITERATIONEN.md`, v55).
   Entscheidungsregel steht fest: Priorität 4 für den Push aus Regel E, wenn bei 12 kn mindestens 5 Ankündigungen vorliegen
   und nach mindestens zwei Dritteln am selben Tag foilbarer Wind an den See kam. Befehle: `node eval/regel-e.cjs`,
   `node eval/wind-kommt.cjs --T 12` und `--T 14`.

## Signalsuche: neue Signale finden (Besitzer, 11.12.2026)

**Ziel (Besitzer):** Regel E ist eines von mehreren möglichen Signalen. Weitere finden und die Prognose über die nächsten
Monate laufend verbessern.

**Messbefehl:** `node eval/signalsuche.cjs --T 12` (Kontrolle `--T 14`). Jede SwissMetNet-Station aus dem Cache × 8
Sektoren × 8 Schwellen (768 Kandidaten), Signal wie in der App (30 min im Sektor, im Mittel ab der Schwelle, nicht
abnehmend), Lieferverzug 10 min, gezählt nur, solange am See noch kein foilbarer Wind weht. Suchteil 16.10.–30.11.2026
ohne Holdout, Prüfteil ab 1.12.2026. Die Regeln stehen im Kopf des Skripts und sind vor der ersten Messung festgelegt.

**Vorgehen:** monatlich laufen lassen (vorher `node eval/measure.cjs --T 12` für den Stationscache und `git fetch origin
live`). Ein Kandidat kommt erst in die App, wenn er im Prüfteil hält; dann mit Holdout und unabhängigem Reviewer
(Skill modell-messen) und zuerst inaktiv.

**Kandidaten, Stand 11.12.2026 (Prüfteil noch zu klein, 2 foilbare Tage):**
- 12 kn: Grenchen Ost ab 12 kn (Bise): 6 Ankündigungen an 4 Tagen, 67 % mit Wind innert 90 min, 17 % ohne Wind am Tag,
  Vorlauf der Treffer 39 min.
- 14 kn: Bullet/La Frétaz SW ab 10 kn (6 an 5 Tagen, 83 %) und Payerne SW ab 10 kn (5 an 4 Tagen, 80 %, Vorlauf 40 min).
  Beide passen zu H-W1 (West-Stationen).

**Grenzen:** Kein Kandidat stand vor mehr als 4 von 21 ersten foilbaren Zeiträumen 30–90 min vorher. Bei rund 800
Kandidaten kann ein Treffer im Suchteil Zufall sein; nur der Prüfteil zählt. Das Archiv hat nur Herbst und Winter:
Abend-Joran und Thermik lassen sich erst ab Mai suchen. Gesucht wird nur mit der Form der App-Signale; andere Formen
(Druckdifferenz, Böen, Temperaturgradient, Modelltrend) sind eigene Hypothesen.

## Kurzfristprognose: Varianten nach K1 (Claude, 11.12.2026)

Grundlage: `eval/kurzfrist.cjs`, erste Messung in `eval/ITERATIONEN.md`. Jede Variante wird vor ihrer ersten Messung
eingefroren (Datum im Skript) und zählt nur auf den Wochen danach. Erst bauen, wenn K1 mindestens einen Sommer gemessen ist
oder K1 an R3 (Wahrscheinlichkeiten nicht verlässlich) hängen bleibt, während R1 und R2 erfüllt sind.

1. **K2 Kalibrierung:** nachgeschaltete Kalibrierung (isotonisch) gegen die Vorsicht in den mittleren Klassen. Kleineres λ
   ist geprüft und verworfen (11.12.2026: λ 0.1 rechnet fast gleich wie K1), ebenso Merkmale zur Persistenz (bringen
   nichts). Die Vorsicht kommt wohl aus wenigen Windtagen, nicht aus der Strafe. Seit v57 prüft R3 auch die Mitte
   zusammen. Mit allen Läufen ab 15.10. (12.12.2026) stimmt die Mitte (1–3 h: Prognose 48 %, beobachtet 50 %), aber K1 ist
   an den Rändern zu scharf: 0.1–0.3 sagt 18 %, beobachtet 38 %; 0.7–0.9 sagt 83 %, beobachtet 60 %. Die Vorsicht vom 10.12.
   war ein Effekt der wenigen Testwochen. Eine Kalibrierung hilft in beide Richtungen; bleibt R3 verfehlt, während R1 und
   R2 erfüllt sind, ist K2 der nächste Durchgang.
2. **Gewicht je Modell:** als K1b eingefroren (11.12.2026, Satz «einzeln», zählt ab 14.12.). AROME und ICON-CH1 erfassen
   82 % und 74 % der foilbaren Stunden, ICON-CH2 und ICON-D2 57 % und 51 % (Spätherbst, Westlagen). Ob das über Bise,
   Joran und thermischen Wind hält, zeigt K1b im Lernlauf.
5. **Verfall erkennen:** Der Lernlauf misst über alle Wochen seit Oktober. Wird eine Variante im Sommer schlechter, sieht man
   das im Gesamtwert spät. Zusätzlich die letzten drei Monate allein ausweisen, sobald ein Jahr Daten vorliegt.
3. **Stationen als Merkmal:** Kandidaten aus `eval/signalsuche.cjs`, sobald einer im Prüfteil bestätigt ist.
4. **Längerer Vorlauf:** Die gesicherten Läufe reichen bis 24 h. Dieselbe Messung für 6–12 h und für den Vortag («so früh
   wie möglich»), sobald 1–6 h trägt.
6. **K3 Schichtung als Merkmal (Besitzer, 12.12.2026: vorgemerkt; am selben Tag eingefroren, Entscheid an Claude delegiert,
   zählt ab 14.12.2026; Umsetzung in `eval/ITERATIONEN.md`, v62).** Der Text unten ist der Stand vor dem Bau: Gebaut ist
   die Temperaturabnahme Cressier → Chasseral, Kammwind aus jeder Richtung. Grundlage: `eval/joran-druck.cjs` (Eintrag
   «Druck und Temperatur als Joran-Zeichen» in `eval/ITERATIONEN.md`). Druck allein trägt nicht, weder in Neuchâtel noch
   als Gefälle Jura–See (als Ergänzung zu Nordwest auf dem Kamm beim Abend-Joran knapp, K0 ∨ D2); die Schichtung deutlich: Nordwest auf dem Kamm kommt nur an, wenn die Luft bis über den Kamm durchmischt
   ist. Merkmale für K3, gemessen bei t0 mit 10 min Lieferverzug: Temperatur Neuchâtel − La Chaux-de-Fonds (K) oder
   Temperaturabnahme Cressier → Chasseral (K je km, wie H3), Kammwind Chasseral aus 270–350° / T und das Produkt der
   beiden (Kopplung). Keine Druckmerkmale (der knappe Beitrag von D2 erst nach dem Holdout). Wie K1b vor der ersten Messung einfrieren (Satz in `core/kurzfrist.js`, Zeile in
   `VARIANTEN`); zählt erst ab dem Startmontag danach. Die Kopplung wirkte im Lagebild vom 10.11. auch bei West (Ipsach
   18 kn durchmischt gegen 2 kn stabil); K3 könnte also schon im Winter etwas zeigen. Je früher eingefroren, desto früher
   zählen unabhängige Wochen. Braucht die Temperaturen von Neuchâtel, La Chaux-de-Fonds bzw. Cressier und Chasseral für
   die Lernfälle (SwissMetNet, Zehnminutenwerte).
7. **Sommer 2027 am See (Besitzer, 12.12.2026: vorgemerkt).** Hält «Nordwest auf dem Kamm und durchmischte Luft» auch für
   foilbaren Wind an Vingelz, Ipsach und Biel Hafen, Abend- und Front-Joran getrennt? Wahrheit dort statt Regel E in
   Cressier. Dazu die Joran-Zeichen der Modelle (Archiv `eval/data/joran_prognose.json`, wöchentlich gesichert) gegen
   dieselben Abende: Erst dann ist messbar, ob die App beim Joran die Modelle schlägt. Befehle: `node eval/joran-druck.cjs`
   (Wahrheit Cressier), `node eval/joran-prognose.cjs`, `node eval/kurzfrist.cjs --T 12` (K3 gegen K1 und die Modelle).
   Vorher nicht prüfen: bis 11.12.2026 gibt es eine einzige Joran-Episode mit Seemessung. Kandidaten aus
   `eval/joran-druck.cjs` (bestanden in Cressier, Holdout 2026, inaktiv): Abend-Joran «Nordwest am Chasseral ab 12 kn und
   La Chaux-de-Fonds mindestens 5 K kälter als Neuchâtel» bzw. gleichwertig «Cressier → Chasseral mindestens 8 K je km»
   (H3 steht auf 4 K je km, für den Joran zu locker); knapp: «Nordwest ab 12 kn oder Druckgefälle Jura–See +1.5 hPa in 3 h».
   Front-Joran: der Gewinn ist dort vor allem Tageszeit.

## Wetterlage aus Sicht der Meteorologin (Besitzer, 13.12.2026)

**Idee:** Unter «Details» erklärt Joran in wenigen Sätzen, was gerade grossräumig passiert und warum es am See so weht
oder nicht weht, so wie es eine Meteorologin erklären würde. Vorbild: die Detailansicht der App Shorro. Ziel ist, die
Zusammenhänge zu verstehen, nicht noch mehr Zahlen zu sehen.

**Grenze (Besitzer):** Die App soll nicht überladen werden.

**Vorgehen beim Umbau:** Nicht direkt bauen. Zuerst mit dem Skill «fragerunde» mit dem Besitzer klären, was sich sinnvoll
integrieren lässt: welche Fragen der Text beantworten soll (z. B. Lage, Druckverteilung, Schichtung, warum der Wind kommt
oder ausbleibt), wo er steht, wie lang er ist, ob er nur bei Wind erscheint, und welche Daten Joran schon hat (Lage aus
Messung und Prognose im Windbild, Kammwind Chasseral, Druckgefälle Jura, Schichtung Cressier–Chasseral, Höhenwind 850 hPa).
Erst danach eine Spec und einen kleinen Entwurf.

**Referenz (Besitzer, 13.12.2026):** die Erklärungen von MeteoSchweiz (Wetterbericht, Lagebeschreibung, Blog), als Vorbild
für Ton und Tiefe: Fachbegriffe wie Bise, Föhn, Kaltfront oder Inversion kurz erklärt, Ursache vor Wirkung. Nur als
Vorbild für die Sprache; ihre Texte nicht übernehmen.

### Entscheide aus der Fragerunde (Besitzer, 13.12.2026)

| Punkt | Entscheid |
|---|---|
| Frage | Warum weht es am See, oder warum nicht? Kette Wetterlage → Jurakamm → Luftschichten → Am See. Die Wetterlage ist die Strömung über dem Mittelland aus Druckgefälle und Kamm, aus derselben Quelle wie die übrigen Zeilen; Hoch und Tief erst in einer späteren Stufe (Besitzer, 13.12., Spec v3) |
| Form | Kette, heute höchstens fünf Zeilen, an den Prognosetagen höchstens drei; je ein Satz mit höchstens 10 Wörtern (Wetterlage an den Prognosetagen zwei Sätze, zusammen bis 16). Kein Fliesstext. Eine Zeile steht nur, wenn sie das Ergebnis mitentscheidet |
| Leitlinie | Verständlich erklären und einordnen, aber auf das Wesentliche reduziert (Besitzer). Gelöst mit Regeln für Kürze und Konsistenz (Spec v2, v3) |
| Konsistenz | Die Erklärung passt zu den Daten, die die App zeigt (Besitzer). An den Prognosetagen dieselben Modelle wie das Urteil |
| Modelle | Schweizer, deutsches und französisches Modell berücksichtigen, soweit möglich und nützlich (Besitzer). Namen nur, wenn eines abweicht. Ab Tag 3 am Abend rechnet nur ICON-CH2 |
| Lernen | Die Texte zeigen, was Joran gelernt hat, und der Besitzer will damit die lokalen Zusammenhänge selbst lernen (13.12.). «Bisher» mit den Abenden derselben Lage, monatlich neu; «Rückblick» nach dem Zeitfenster; im Klappteil Langzeitwert Cressier, Belegstand, welches Modell traf, Gestern. Keine eigene Liste (Claude, auf Wunsch vom Besitzer) |
| Ort | Blatt «Erklärungen», «Tag im Detail», direkt unter dem Urteil. Startseite unverändert |
| Gegen Überladung | Ersetzt die Hinweise «Höhenwind» und «Anzeichen für Joran». Deren Werte stehen im Klappteil «Worauf das beruht» |
| Wann | Immer, auch bei Flaute. Alle 4 Tage: heute mit Messung, sonst «nach Modell» |
| Tiefe | Mit dem Vorlauf gröber (Besitzer, 13.12.): an den Prognosetagen Wetterlage, Am See, Bisher; heute die Wetterlage in einem Satz, dann die gemessenen Details und «Bis zum Abend» (Spec v3) |
| Heute | Lage von jetzt (gemessen) und, falls die Prognose etwas anderes sagt, der Wechsel bis zum Zeitfenster |
| Machart | Textbausteine aus Regeln, keine KI. Jeder Satz hängt an einem Datenpunkt |
| Belege | Die Zeile «Bisher» zeigt, wie viele Abende hinter einer Aussage stehen. Annahmen bleiben mit «vermutlich» markiert. Belegstufen im Klappteil |
| Grenzen | Urteil, Regeln und Push ändern sich nicht. Der Text ändert keine Bewertung |
| Erfolg | Vor dem Einbau Nachspielen an Archivtagen (siehe unten) |

### Spec v3 (Entwurf, nicht gebaut; ersetzt v2)

**Leitlinie (Besitzer, 13.12.2026):** Die Daten verständlich erklären und einordnen, aber auf das Wesentliche reduziert.
Wie eine Meteorologin: zuerst die Wetterlage, dann was sie am Jura und am See bewirkt; je weiter voraus, desto gröber.
Die Erklärung passt zu den Daten, die die App zeigt, und hilft dem Besitzer, die lokalen Zusammenhänge über die Zeit selbst zu
lernen.

**Was v3 gegenüber v2 ändert**

- Neue erste Zeile «Wetterlage»: oben der Wind am Kamm, unten das Druckgefälle Kloten − Genf im Mittelland, getrennt
  genannt. Grund: Das Gefälle entscheidet mit (Messung unten, bis 51 Prozentpunkte: Bise am Kamm 74 gegen 23 %).
- Prognosetage gröber: Wetterlage, Am See, Bisher. Die Luftschichten je Modell sind keine eigene Zeile mehr; Inversion,
  Front oder Gewitter stehen als Zusatz in der Wetterlage, wenn sie entscheiden.
- Heute bis fünf Zeilen: Wetterlage, Jurakamm, Luftschichten, Am See, dann «Bis zum Abend», nach dem Zeitfenster
  «Rückblick», sonst «Bisher».
- Lernen: «Rückblick» nach dem Zeitfenster; im Klappteil der Langzeitwert Cressier je Lage und «Gestern».

**Regeln für die Kürze**

1. Eine Frage: Warum weht es am See, oder warum nicht? Was dazu nichts beiträgt, steht im Klappteil «Worauf das beruht».
2. Heute höchstens 5 Zeilen, an den Prognosetagen höchstens 3. Je ein Satz mit höchstens 10 Wörtern; die Zeile
   «Wetterlage» an den Prognosetagen zwei Sätze (Lage mit Stärke, höchstens ein Zusatz), zusammen bis 16 Wörter. Zahlen
   nur in «Bisher» und «Rückblick».
3. Eine Zeile oder ein Zusatz steht nur, wenn er das Ergebnis mitentscheidet. Bewölkung, Niederschlag, Front und
   Gewitter erscheinen nur als Grund in «Wetterlage», «Luftschichten» oder heute in «Bis zum Abend», nie als eigene
   Zeile. «Luftschichten» heute nur bei Wind oben aus West, Süd oder Nordwest, bei Südost nur bei Inversion, bei Bise am See unter anderem Kammwind.
   «Jurakamm» entfällt, wenn die Wetterlage schon sagt, dass oben kaum Wind weht. «Bis zum Abend» nur bei einem Wechsel.
   Modellnamen nur, wenn ein Modell abweicht.
4. Nichts doppelt: keine Werte, die Urteil oder Diagramm schon zeigen. Der Satz «Am See» ist die Kurzform des
   Windbild-Textes derselben Lage (gleiche Quelle `data/windbild.json`). Bestätigt die Messung das Muster, kommt kein
   Zusatz.
5. Die Ausnahme markieren, nicht die Regel: Uneinigkeit, Widerspruch und Annahme («vermutlich») nur, wenn sie vorliegen.

**Regeln für die Konsistenz**

1. Jede Aussage beruht auf Werten, die die App zeigt oder die im Klappteil mit Quelle und Stunde stehen. Das gilt auch
   für den Druck in Genf und Kloten.
2. Heute zählt die Messung: Druck Genf und Kloten (SwissMetNet), Chasseral, Cressier → Chasseral, Vingelz, Ipsach. Die
   Prognose nur für «Bis zum Abend».
3. An den Prognosetagen kommt jede Zeile aus denselben Modellen wie das Urteil (ICON-CH1, ICON-CH2, ICON-D2, AROME,
   soweit sie reichen). AROME liefert keinen Druck: Das Gefälle kommt dann aus den ICON-Modellen, ohne Vermerk in der
   Kette. Ausnahme: Die Stärke am Kamm kommt aus ICON-CH2, bis die Faktoren der anderen Modelle gemessen sind. Kein
   ICON-EU und keine DWD-Wetterlage in der Kette.
4. Oben und unten getrennt: Der Kamm zeigt die Strömung oben, das Druckgefälle Kloten − Genf die im Mittelland. Unten
   folgt die Luft zwischen Jura und Alpen dem Gefälle (kanalisiert, wie bei der Bise), nicht der geostrophischen
   Richtung. Die Zeile nennt das Gefälle als Antrieb, nicht als Wind: Ob er am See ankommt, sagen «Luftschichten» und
   «Am See». Ausnahme Nordwest: Dort entscheidet das Gefälle nicht (Messung unten), die Zeile nennt nur den Kamm. Mit
   Nordwest am Kamm ist das Gefälle meist flach (73 %), Südwest 22 %, Bise 6 %.
5. Sind sich die Modelle einig, stehen keine Namen. Weicht eines ab: «…, ICON-D2: kaum Wind.» Zwei gegen zwei: «Die
   Modelle sind uneinig.»
6. Passen Ursache und Modellwerte am See nicht zusammen, sagt es «Am See»: «Die Modelle zeigen am See trotzdem wenig.»
   oder «Die Modelle zeigen am See trotzdem Wind.»
7. Reicht nur ICON-CH2 so weit (ab Tag 3 am Abend), steht das einmal im Kopf des Blocks: «nach ICON-CH2».
8. Ist die lernende Prognose für die Schwelle eingeschaltet, nimmt «Am See» heute ihren Wert.

**Wetterlage: Typen und Sätze**

Gefälle = Druck Kloten − Genf, Mittel über die Stunden (heute: die letzten drei Stunden; Prognosetage: das Zeitfenster).
Schwelle ±1,5 hPa (gesetzt, nicht optimiert). Kamm: Lage ab 10 kn, Sektoren wie im Windbild. {Kamm} ist das Wort des
Sektors am Kamm wie im Windbild (Westwind, Südwestwind, Südwind, Nordwind, Nordostwind, Ostwind, Südostwind), nie ein
anderes.

Ein Satz, zwei Hälften: oben, dann unten.

| Kamm (oben) | Gefälle (unten) | Satz |
|---|---|---|
| ab 10 kn, nicht Nordwest | Südwest (≤ −1,5) | «{Kamm} über dem Jura, im Mittelland Druckgefälle für Südwestwind.» |
| ab 10 kn, nicht Nordwest | flach | «{Kamm} über dem Jura, im Mittelland kaum Druckgefälle.» |
| ab 10 kn, nicht Nordwest | Bise (≥ +1,5) | «{Kamm} über dem Jura, im Mittelland Druckgefälle für Bise.» |
| Nordwest | beliebig | «Nordwestwind über dem Jura.» |
| unter 10 kn | Südwest | «Über dem Jura kaum Wind, im Mittelland Druckgefälle für Südwestwind.» |
| unter 10 kn | flach | «Über dem Jura kaum Wind, im Mittelland kaum Druckgefälle.» |
| unter 10 kn | Bise | «Über dem Jura kaum Wind, im Mittelland Druckgefälle für Bise.» |

Der Satz sagt nicht, ob Wind kommt; das sagen die nächsten Zeilen. So bleibt er auch bei Thermik richtig.

An den Prognosetagen trägt die Zeile die Stärke am Kamm (Worte wie bei «Jurakamm»: mässig, stark, stürmisch), z. B.
«Starker Westwind über dem Jura, im Mittelland Druckgefälle für Südwestwind.». Der Kamm kommt dort aus demselben Wert,
mit dem das Windbild die Lage wählt (heute ICON-CH2 mit `kammFaktor`); die anderen Modelle erst, wenn ihre Kammzelle
geprüft und ihr Faktor gemessen ist (siehe «Vor dem Bau prüfen»). Dazu höchstens ein Zusatz als zweiter Satz, in dieser
Reihenfolge (Schwellen vor dem Bau messen):

- Front im Zeitfenster (Druckanstieg, Temperatursturz, Winddrehung, wie die Front-Joran-Erkennung der App): «Kaltfront am
  Abend, danach Nordwest.»
- Gewitterneigung (CAPE): «Gewitter möglich, mit kräftigen Böen.»
- Inversion (Schichtung je Modell: 2 m Cressier gegen den Kammpunkt des Modells): «Unten liegt kalte Luft.», mit Grund,
  wenn alle Modelle tiefe Wolken zeigen: «Unten liegt kalte Luft unter Hochnebel.»

Heute bleibt die Wetterlage ohne Zusatz: Inversion und Hochnebel stehen in «Luftschichten», Front und Gewitter in «Bis
zum Abend».

**Messung dazu (Claude, 13.12.2026).** SwissMetNet 2010–2026, 6005 Tage, Mittel 11–13 UTC. Wind am See = Cressier 16–20
Uhr mindestens 10 kn (nicht Ipsach oder Vingelz).

| Kamm am Mittag | Südwest-Gefälle | flach | Bise-Gefälle |
|---|---|---|---|
| West, Südwest, durchmischt | 73 % (549 Tage) | 33 % (544) | 20 % (15) |
| Süd, durchmischt | 73 % (64) | 29 % (324) | 17 % (6) |
| Nordwest, durchmischt | 32 % (153) | 37 % (493) | 46 % (41) |
| Nord, durchmischt | 50 % (4) | 17 % (115) | 38 % (101) |
| Nordost, Ost, durchmischt | (1 Tag) | 23 % (122) | 74 % (284) |
| Südost, durchmischt | (1 Tag) | 4 % (83) | 38 % (34) |
| unter 10 kn, durchmischt | 27 % (64) | 11 % (1666) | 22 % (258) |
| West, Südwest, Inversion | 29 % (58) | 5 % (222) | 0 % (10) |

- Felder unter 20 Tagen sind nur Hinweise. Bei Nordwest ändert das Gefälle wenig (32 bis 46 %): darum dort nur der Kamm.
- Gefälle allein: flach 17 % (4183), Südwest 58 % (917), Bise 41 % (905).
- Druckdreieck mit Basel (geostrophische Richtung, nur Tage ab 1 hPa je 100 km): Kamm West oder Südwest → West oder
  Südwest 69 %, Kamm Nordost oder Ost → Nordost oder Ost 81 %. Es zeigt die grossräumige Richtung, nicht die kanalisierte
  Strömung im Mittelland, und bringt für die Kette nichts dazu.
- Föhn (Lugano − Kloten ab 4 hPa): 28 % gegen 23 % ohne; Nordstau (ab −4 hPa) 35 %. Entscheidet am See kaum: nur Klappteil.
- Zum Vergleich die DWD-Wetterlage: 0 bis 10 Punkte (siehe «Offen»).

**Zeilen**

| Zeile | Heute | Prognosetage |
|---|---|---|
| **Wetterlage** | gemessen: Druck Genf und Kloten, Chasseral | aus den Modellen, mit Stärke und höchstens einem Zusatz |
| **Jurakamm** | Stärke und Lage gemessen, Trend ab 4 kn in 2 h | steckt in der Wetterlage |
| **Luftschichten** | gemessen, Cressier → Chasseral | als Zusatz «Inversion» in der Wetterlage |
| **Am See** | an die Messung gebunden (Sätze unten) | Kurzform des Windbilds oder Widerspruch zu den Modellwerten |
| **Letzte Zeile** | «Bis zum Abend» bei einem Wechsel; nach dem Zeitfenster «Rückblick»; sonst «Bisher» | «Bisher» |

**Sätze**

- Jurakamm: «Kaum Wind.» unter 10 kn; sonst Stärke (10–16 «mässig», 17–27 «stark», ab 28 «stürmisch») und Lage, heute mit
  «zunehmend» oder «abnehmend», sonst mit «erwartet».
- Luftschichten (durchmischt bei West und Süd ab 4 K je km, bei Nordwest ab 8):
  - «Durchmischt, der Wind kann bis zum See hinunter.»
  - «Kalte Luft am Boden (Inversion), der Wind bleibt oben.»
  - Nordwest: «Durchmischt bis über den Jura, Joran kann fallen.» / «Nur schwach durchmischt, für Joran reicht das meist
    nicht.» / «Kalte Luft am Boden (Inversion), Joran fällt kaum.»
  - «Darunter weht Bise.» / «Darunter kalte Luft mit Bise (Inversion).»
- Am See, Kurzform des Windbilds: West «Ipsach bekommt mehr, Vingelz liegt im Windschatten.» Süd «Dreht auf Südwest, Ipsach
  vorne.» Südost «Kommt als schwacher Nordost an.» Bise «Zieht dem Jurasüdfuss entlang auf den See.» Nord «In der Bucht
  Nordost, vermutlich durchs Taubenloch.» Joran mit Regel E «Zieht über den See, Vingelz weniger abgedeckt.» Flaute
  «Ruhig.»
- Am See, heute an die Messung gebunden:
  - Wind oben durchmischt, am See unter 8 kn und unter der Hälfte vom Kamm: «Davon kommt bisher wenig an.»
  - Inversion, am See ab 10 kn: «Weht trotzdem, die Luftschichten erklären das nicht.»
  - Inversion sonst: «Es kommt kaum etwas an.»
  - Nordwest ohne Regel E: «Noch kein Joran: In Cressier kommt er nicht an.»
  - West oder Süd mit Wind am See (ab 8 kn): Vingelz ab 1.2 × Ipsach «Heute hat Vingelz mehr als Ipsach.», über
    0.7 × Ipsach «Ipsach und Vingelz bekommen ähnlich viel.», sonst die Kurzform.
- Am See an den Prognosetagen: mit dem Zusatz Inversion und wenig Modellwind am See «Es kommt kaum etwas an.»; sonst die
  Kurzform des Windbilds; passen Ursache und Modellwerte nicht zusammen, Konsistenzregel 6.
- Bis zum Abend: «Laut Prognose dreht er auf …», «Laut Prognose lässt der Wind oben nach.», «Laut Prognose kommt oben …
  auf.», «Laut Prognose kommt am Abend eine Kaltfront.», «Laut Prognose sind Gewitter mit Böen möglich.» Hält die Lage,
  steht keine Zeile.
- «Druckgefälle für Bise» (Wetterlage) und «Darunter weht Bise.» (Luftschichten) sind nicht doppelt: das eine ist der
  Antrieb, das andere der gemessene Wind. Beide stehen.
- Rückblick (heute nach dem Zeitfenster; erwartet = Urteil und Kette um 14 Uhr, mitgeschrieben):
  - «Wie erwartet: Ipsach bis 19 kn.» oder «Wie erwartet: ruhig.»
  - «Anders als erwartet: kaum Wind.» mit dem Glied der Kette, das nicht hielt, als zweitem Satz: «Die Inversion hielt.»,
    «Der Kammwind liess nach.», «Das Gefälle drehte auf Bise.», sonst «Warum, ist unklar.»
  - «Anders als erwartet: Ipsach bis 15 kn.» mit Grund wie oben, sonst «Warum, ist unklar.»
  - Am nächsten Tag steht der Rückblick im Klappteil unter «Gestern».

**Zeile «Bisher»: zeigt, was Joran gelernt hat**

- Zählt im Archiv die Abende mit derselben Lage um 14 Uhr (Lage des Windbilds, Gefälle Südwest, flach oder Bise ausser
  bei Nordwest, durchmischt oder stabil) und wie oft danach im Zeitfenster Vingelz oder Ipsach die Schwelle erreichte.
  Der Tag selbst zählt nicht mit.
- Worte: ab 70 % «Meist», 40–69 % «Oft», 10–39 % «Selten», darunter «Fast nie», bei 0 «Nie», jeweils «Wind am
  Abend (k von n)». Unter 8 Abenden: «Erst n Abende mit dieser Lage.» Ohne Abend: «Noch kein Abend mit dieser Lage.»
- Der monatliche Lernlauf rechnet die Zahlen neu. Mit jedem Monat wird der Satz genauer.
- An den Prognosetagen gilt die Zahl für den Fall, dass die Lage so eintrifft. Das steht im Klappteil.

**Klappteil «Worauf das beruht»**

Die Messwerte und die Werte je Modell (Kamm, Luftschichten, Druck Genf und Kloten, Gefälle), Joran-Zeichen, Höhenwind
ICON-EU, Gefälle Lugano − Kloten; die Belegstufe je Zeile (offen unter 8 Tagen, erste Hinweise 8–19, belegt ab 20); der
Langzeitwert Cressier für dieselbe Lage (SwissMetNet 2010–2026, Anteil Abende mit Wind in Cressier), solange die
Seestationen wenige Abende haben; sobald gemessen, welches Modell Kamm, Luftschichten und Gefälle bei dieser Lage bisher
am besten traf; «Gestern» mit dem Rückblick.

**Lernen: was die Seite dem Besitzer zeigt**

- «Bisher»: wie oft diese Lage am See Wind brachte; wird mit jedem Monat genauer.
- «Rückblick»: ob es heute so kam, und wenn nicht, welches Glied der Kette nicht hielt.
- Klappteil: Langzeitwert Cressier, Belegstand, welches Modell traf, Gestern.
- Keine eigene Liste «Gelernt»: Was gelernt ist, steht bei der Lage, in der es gilt (Entscheid Claude, auf Wunsch des
  Besitzers, ohne die App zu überladen).

**Beispiele (Archiv, Zustand heute um 14 Uhr, nachgespielt; Druck SwissMetNet; «Bisher» mit der v2-Lage gezählt, beim
Bau mit der v3-Lage neu zählen)**

*21.10.2026, West, durchmischt, Gefälle −1,47 hPa* (Abend: Ipsach bis 19 kn)
- **Wetterlage:** Westwind über dem Jura, im Mittelland kaum Druckgefälle.
- **Jurakamm:** Starker Westwind.
- **Luftschichten:** Durchmischt, der Wind kann bis zum See hinunter.
- **Am See:** Davon kommt bisher wenig an.
- **Bisher:** Oft Wind am Abend (10 von 16).
- Kein Widerspruch: Ohne Gefälle kommt Westwind seltener an (33 gegen 73 %), aber durchmischt holt die Luft ihn herunter.

*9.11.2026, West am Kamm, Bise-Gefälle (+1,7 hPa), Inversion* (Abend: höchstens 3 kn)
- **Wetterlage:** Westwind über dem Jura, im Mittelland Druckgefälle für Bise.
- **Jurakamm:** Starker Westwind.
- **Luftschichten:** Kalte Luft am Boden (Inversion), der Wind bleibt oben.
- **Am See:** Es kommt kaum etwas an.
- **Bisher:** Erst 6 Abende mit dieser Lage.

*11.12.2026, Nordwest ohne Regel E, Gefälle −2,5 hPa* (Abend: höchstens 6 kn)
- **Wetterlage:** Nordwestwind über dem Jura.
- **Jurakamm:** Stürmischer Nordwestwind, zunehmend.
- **Luftschichten:** Nur schwach durchmischt, für Joran reicht das meist nicht.
- **Am See:** Noch kein Joran: In Cressier kommt er nicht an.
- **Bisher:** Erst 1 Abend mit dieser Lage.

*2.12.2026, Flaute, Gefälle −0,8 hPa*
- **Wetterlage:** Über dem Jura kaum Wind, im Mittelland kaum Druckgefälle.
- **Am See:** Ruhig.
- **Bisher:** Nie Wind am Abend (0 von 10).

*Prognosetag, Form (keine Archivwerte)*
- **Wetterlage:** Starker Westwind über dem Jura, im Mittelland Druckgefälle für Südwestwind. Unten liegt kalte Luft.
- **Am See:** Es kommt kaum etwas an.
- **Bisher:** Selten Wind am Abend (2 von 9).

**Spätere Stufe: Hoch und Tief (Besitzer, «perspektivisch»; nicht gebaut)**

- Druckgebilde und Isobaren über Europa. Die vier Regionalmodelle reichen dafür vermutlich nicht weit genug (Gebiet nicht
  geprüft). Quelle wäre ICON-EU (Europa; die App zeigt es schon als Höhenwind), dazu die Höhenströmung 500 hPa (Review
  H9). Für die Statistik eine Reanalyse (ERA5), die rückwirkend vorliegt; deshalb jetzt kein Archiv dafür.
- Zuerst prüfen, ob die Strömung aus dem Europafeld zum Kamm passt. Erst dann eine halbe Zeile in «Wetterlage» («Tief
  über der Nordsee») oder nur im Klappteil.

**Umbau (beim Bau)**

- Archiv der Modellläufe (`push/laeufe.cjs`): gebaut am 13.12.2026 (`eval/ITERATIONEN.md`, «Archiv Wetterlage»).
- Die App holt den Druck in Genf und Kloten: heute gemessen (SwissMetNet), an den Prognosetagen aus ICON-CH1, ICON-CH2
  und ICON-D2.
- Die App holt Kamm und 2 m Temperatur für alle vier Modelle (heute nur ICON-CH2 am Kamm).
- Die Lage kommt aus derselben Logik wie das Windbild (heute `vorwahl` in `app/windbild.js`), keine zweite Lagelogik. Die
  Auswahl der Bausteine gehört in den Rechenkern, damit `eval/selftest.cjs` sie prüfen kann.
- Mitschreiben (Review H8): Die Push-Action rechnet die Kette um 14 Uhr mit demselben Rechenkern und legt sie ab (Lage,
  Bausteine, Quelle, Vorlauf), in einer bestehenden Tagesdatei, kein neuer Ordner in `live`. Auch die Ketten der Tage 2
  bis 4 (wenige Bytes), damit der Lernlauf prüft, ob die Erklärung der Prognosetage stimmte. Grundlage für «Rückblick»
  und spätere Auswertung.
- Langzeitwert Cressier je Lage: einmal aus SwissMetNet gerechnet, im Lernlauf jährlich nachgeführt.
- Methodentext: ein kurzer Absatz «Wetterlage» statt der Absätze zu Höhenwind und Joran-Zeichen.
- Version an allen Dateien hochzählen (`node eval/aufbau.cjs`).

**Vor dem Bau prüfen**

- Je Modell Kammlage, Luftschichten und Gefälle gegen die Messung, je Vorlauf, sobald das Archiv nachgeholt ist.
  Erklärt eine uneinige Schichtung die uneinigen Werte am See? Nur wenn ja, nennt die Kette Modellnamen.
- Kammzelle (Review H1): Die App fragt den Kamm mit Höhenanpassung ab (beste Höhe unter 3 × 3 Zellen), das Archiv ohne
  (nächste Zelle). Je Modell lat/lon beider Abfragen vergleichen und festlegen, welche Zelle die Kette nutzt. Wechselt
  die App, ist der `kammFaktor` neu zu messen (Holdout, Reviewer). Für ICON-CH1, ICON-D2 und AROME je einen eigenen
  Faktor messen, bevor ihr Kamm die Stärke in «Wetterlage» mitbestimmt.
  Stand 17.12.2026 (`eval/kamm-modelle.cjs`, ITERATIONEN «Kamm je Modell»): kein Faktor belegt, bis zum Holdout
  (17.12.2026–31.1.2027) gilt 2 für alle Modelle in der Archivzelle. Süd und Südost am Kamm treffen die Modelle fast nie
  (Süd 0–7 von 29, Südost 1–8 von 36 Stunden); an den Prognosetagen Süd und Südost deshalb nicht nennen, solange das gilt.
- Schwelle des Gefälles (±1,5 hPa) an Ipsach und Vingelz nachmessen, sobald genug Abende vorliegen. Bevor das Gefälle in
  eine Prognose einfliesst: Holdout und Reviewer. Dabei prüfen: ob «nur der Kamm» bei Nordwest bleibt (Bise-Gefälle 46 %
  gegen 37 % flach, 41 Tage); ob ein schwaches Bise-Gefälle unter Inversion (9.11., +1,7 hPa, keine Bise am See) eine
  Abstufung der Stärke braucht.
- Blinder Fleck (Claude, 14.12.2026): Die Abende an den Seestationen sind knapper als die Modellläufe. Ipsach und Vingelz
  messen erst seit Mitte Oktober 2026, fast nur bei Westlagen. Die Schwelle des Gefälles lässt sich für Bise, Nordwest,
  Nord und Südost an den Seestationen vermutlich erst nach Wochen oder Monaten belegen; vollständige Läufe heissen noch
  nicht genug Abende je Lage. Bis dahin gilt für diese Lagen der Langzeitwert Cressier (SwissMetNet 2010–2026), und
  «Bisher» zeigt «Erst n Abende». Vor dem Bau je Lage die Zahl der Abende ausweisen und nur Lagen mit genug Abenden
  (Holdout eingeschlossen) an den Seestationen kalibrieren.
- Front: Erkennung je Modell gegen die Messung (Druckanstieg, Temperatursturz, Winddrehung).
- Gewitter: CAPE-Schwelle gegen Gewitterabende (Sommer 2027).
- Hochnebel: welche Messung heute den Grund belegt (Sonnenscheindauer Cressier?), sonst kein Grund.

**Erfolg**

Nachspielen mit der echten Lage-Logik an mindestens 8 Tagen heute (West durchmischt, West bei Inversion, West mit
Bise-Gefälle, Bise, Südost, Nordwest ohne Regel E, Nord, Flaute) und an 5 Prognosetagen aus dem Archiv (Westlage, Bise,
Nordwest, flach, ein Tag mit Front). Bestanden, wenn kein Satz der Seemessung oder der Anzeige widerspricht und der Besitzer zu
jedem Tag in einem Satz sagen kann, warum es so war. Das Blatt hat danach nicht mehr Blöcke als vorher.

### Prüfung an Archivtagen (Claude, 13.12.2026)

Entwurf der Bausteine als Wegwerfskript (nicht im Repo), 57 Tage vom 16.10. bis 12.12.2026, Zustand um 14 Uhr, Abgleich mit
dem Abend 16–21 Uhr. Lage nur nachgebildet (Chasseral ab 10 kn, Bise am See ab 4 kn, Regel E vereinfacht), nicht die
Logik der App.

- **Die Kette trägt.** 24 Tage zwei Zeilen (Flaute, Bise, Südost), 18 Tage drei, 15 Tage mit der Zeile «Bis zum Abend».
- **Ohne Bindung an die Messung geht es nicht.** Bei West mit durchmischter Luft kam um 14 Uhr an 5 von 17 Tagen am See
  kaum Wind an; bei Inversion wehte es an 1 von 9 Tagen trotzdem (9.12.: Ipsach 15 kn). Der reine Mustersatz hätte dort der
  Messung widersprochen.
- **Mit Bindung:** um 14 Uhr kein Widerspruch (zum Teil durch die Bindung selbst). Abend: 53 von 57 Tagen ohne Befund.
  Befunde: 21.10. und 15.11. «bisher wenig», abends kamen 19 bzw. 12 kn; 17.10. und 12.11. «dreht auf Nord», am See kam
  Nordost, das die Lage-Regel «Bise» nennt.
- **Tiefe (zweiter Durchgang):** Hält die Lage, wenn die Prognose keinen Wechsel nennt? Kamm um 14 und 18 Uhr: West 13
  von 16 Tagen, Bise 7 von 9. Das passt zu «meist». Abgleich Vingelz/Ipsach bei West oder Süd um 14 Uhr (25 Tage):
  bestätigt 7, ähnlich 6, noch nicht angekommen 5, trotzdem Wind 1, ohne Wind 6. Das Muster «Vingelz im Windschatten»
  stimmt um 14 Uhr also nur an der Hälfte der Tage mit Wind. Darum steht es an den Prognosetagen als «Typisch:» und
  heute nur mit Abgleich.
- **Kurzfassung (dritter Durchgang, Spec v2):** dieselben 57 Tage, nur der Zustand heute (live). Wörter je Tag im
  Median 23 statt 34, in 90 % der Tage höchstens 30 statt 54, längste Zeile 9 statt 29 Wörter, höchstens 4 Zeilen. Grundlage
  der Zeile «Bisher» (Abende mit 12 kn): West durchmischt 11 von 17, West bei Inversion 1 von 7, Flaute mit Inversion 0 von
  11; alle anderen Lagen haben noch unter 8 Abende.
- **Nicht geprüft:** Joran mit Regel E (kein Fall um 14 Uhr), Abend-Joran und Thermik (Archiv erst ab Oktober). Die
  Prognosetage nicht: Das Archiv der Modellläufe hat weder Kamm noch Temperatur (siehe «Umbau»). Der Trend auf dem Kamm
  ist gemessen und braucht keinen Beleg; seine Schwelle (4 kn in 2 h) ist gesetzt.

**Offen**

- [OFFEN] Nord auf dem Kamm, Nordost am See: Satz der Nordlage («vermutlich durchs Taubenloch») statt der Bise? Am 17.10.
  kamen so 14 kn an Ipsach. Erst mit mehr Nordlagen entscheiden.
- [OFFEN] Erfolgskriterium vor dem Einbau: siehe «Erfolg» in Spec v3.
- [OFFEN] Sommer 2027: Texte für Joran mit Regel E, Abend-Joran und Thermik am See nachprüfen (bis dahin «vermutlich»).
  Dabei prüfen, ob die Wetterlage bei Thermik einen Zusatz braucht (Sonne, Bewölkung).
- [OFFEN] Vor dem Bau: je Modell Kamm und Luftschichten gegen die Messung prüfen (siehe «Vor dem Bau prüfen»), sobald das
  Archiv nachgeholt ist. Das Archiv selbst ist gebaut (13.12.2026).
- Grossräumige Lage, geprüft und geparkt (Claude, 13.12.2026; Spec v3 nimmt stattdessen das Druckgefälle Kloten − Genf):
  - MeteoSchweiz «Allgemeine Lage»: nur auf der Webseite, nicht in den offenen Daten; ihre Texte nicht übernehmen.
  - DWD «Objektive Wetterlagenklassifikation» (täglich seit 1979, maschinell lesbar) gegen Chasseral und Cressier
    2010–2026 (6024 Tage): Die Anströmung passt schlecht zum Kamm (Südwest → West nur 36 %). Hoch oder Tief in der Höhe
    trennt den Abendwind in Cressier (18–23 % gegen 36–38 % mit 10 kn), bei gleichem Kammwind und durchmischter Luft
    bleiben aber nur 0 bis 10 Prozentpunkte. Das meiste weiss Joran schon aus Kamm und Schichtung.
  - Eigenes Druckfeld aus Open-Meteo: Lage nur an 21 von 40 Tagen getroffen.
  - Die DWD-Wetterlage zeigt die App nirgends, sie verstiesse gegen die Konsistenz. Höchstens später im Klappteil.
- Später, nicht in v1: Bewölkung und Sonne (Thermik, Abend-Joran), Druckgefälle Genf–Kloten (Bise). In Spec v3
  aufgenommen: das Gefälle als Zeile «Wetterlage», Wolken, Front und Gewitter als Zusatz; Hoch und Tief als spätere Stufe.
