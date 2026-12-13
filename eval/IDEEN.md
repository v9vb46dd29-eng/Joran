# Ideen für künftige Auswertungen

## Wie dreht der Wind bei Joran in der Bieler Bucht? (Simon, 10.11.2026)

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

## Bieler Bucht: Joran-Äste, Taubenloch und Seewind (Simon, 12.11.2026)

**Hypothesen von Simon**

- **H-B1 Abend-Joran (statique):** Die Böen nehmen gegen das Südufer zu und gabeln sich zwischen Vingelz und Alfermée:
  Ast a) Richtung Ipsach, Ast b) Richtung Nidau. Vingelz liegt im Windschatten.
- **H-B2 Front-Joran (dynamique, Westlage):** Meist zieht nur ein Ast über den See, dafür stärker. Vingelz ist weniger
  abgedeckt. Die Gabelung kommt also nicht immer vor.
- **H-B3 Taubenloch-Ast:** Wind aus N bis ONO in Vingelz kommt aus der Taubenlochschlucht, nicht immer.
- **H-B4 Nordlage:** Einen Taubenlöchler ohne Joran hat Simon nie beobachtet. Was er als Taubenloch-Wind kennt, ist eher
  eine Nordlage.
- **H-B5 (folgt aus H-B4):** Die Taubenlöchler-Regel (Courtelary talabwärts aus WSW) misst eher den Westwind über dem
  Jura als einen eigenen Taubenlöchler.
- **H-B6 Seewind:** An heissen Sommertagen strömt Luft vom See gegen die Stadt. Das reicht allein nicht zum Foilen,
  kann aber eine Westlage verstärken und eine Bise abschwächen.
- **H-B7 Landwind am Abend:** Umgekehrt ist an Sommerabenden ein Landwind auf den See möglich (Ostlage). Er könnte den
  Taubenlöchler verstärken und erklären, warum der Wind im Bieler Becken so stark dreht.
- **H-B8 Stärker als 1980–82:** Der thermische Taubenlochwind hat sich seit der Studie von Rickli und Wanner (1988)
  verstärkt (Simon, 12.11.2026).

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
Das kostet Geld und braucht Simons Entscheid.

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
6. Biel Hafen und Nidau Strandbad (Archiv ab dem Merge von v47/v48, Simon 29.11.2026: «dürften sehr interessant sein für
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

## «Wind kommt» wieder verdienen: Welches Upwind-Signal kündigt Wind in 30–90 min an? (Simon, 11.12.2026)

**Ziel (Simon):** «Wind kommt» soll heissen: Wind am See in den nächsten rund 30 bis 90 Minuten. Seit v52 steht das Wort
nicht mehr, weil kein Signal das bisher leistet (`node eval/wind-kommt.cjs`, 16.10.–11.12.2026, 12 kn: 161 Ankündigungen,
19 mit foilbarem Wind innert 90 min, 118 ohne Wind am selben Tag).

**H-W1 (offen, zu wenig Daten):** Die West-Stationen nahe am See (Payerne, Neuchâtel, Cressier mit Regel E) kündigen
Wind am See in 30–90 min an. Bisher 12 Ankündigungen bei 12 kn, 8 davon mit Wind innert 90 min, 2 ohne Wind am selben Tag.
Chasseral, Grenchen und Wynau (149 Ankündigungen) taugen dafür nicht: 11 mit Wind innert 90 min, 116 ohne Wind am selben Tag.

**Prüfen, sobald 10 Ereignistage je Station vorliegen:** `node eval/wind-kommt.cjs --T 12` und `--T 14`, je Station
Ankündigungen mit Wind innert 30–90 min und ohne Wind am selben Tag. Erst wenn eine Station die Aussage in der grossen
Mehrheit erfüllt, für sie wieder «Wind kommt» anzeigen; mit Holdout und Reviewer (Skill modell-messen). Daneben prüfen,
ob «Wind heute noch möglich» (Vorlauf Stunden) für Chasseral und Grenchen besser stimmt als die Modelle.

## Vorgemerkt für Frühling und Sommer 2027 (Simon, 11.12.2026)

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

## Signalsuche: neue Signale finden (Simon, 11.12.2026)

**Ziel (Simon):** Regel E ist eines von mehreren möglichen Signalen. Weitere finden und die Prognose über die nächsten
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
6. **K3 Schichtung als Merkmal (Simon, 12.12.2026: vorgemerkt; am selben Tag eingefroren, Entscheid an Claude delegiert,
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
7. **Sommer 2027 am See (Simon, 12.12.2026: vorgemerkt).** Hält «Nordwest auf dem Kamm und durchmischte Luft» auch für
   foilbaren Wind an Vingelz, Ipsach und Biel Hafen, Abend- und Front-Joran getrennt? Wahrheit dort statt Regel E in
   Cressier. Dazu die Joran-Zeichen der Modelle (Archiv `eval/data/joran_prognose.json`, wöchentlich gesichert) gegen
   dieselben Abende: Erst dann ist messbar, ob die App beim Joran die Modelle schlägt. Befehle: `node eval/joran-druck.cjs`
   (Wahrheit Cressier), `node eval/joran-prognose.cjs`, `node eval/kurzfrist.cjs --T 12` (K3 gegen K1 und die Modelle).
   Vorher nicht prüfen: bis 11.12.2026 gibt es eine einzige Joran-Episode mit Seemessung. Kandidaten aus
   `eval/joran-druck.cjs` (bestanden in Cressier, Holdout 2026, inaktiv): Abend-Joran «Nordwest am Chasseral ab 12 kn und
   La Chaux-de-Fonds mindestens 5 K kälter als Neuchâtel» bzw. gleichwertig «Cressier → Chasseral mindestens 8 K je km»
   (H3 steht auf 4 K je km, für den Joran zu locker); knapp: «Nordwest ab 12 kn oder Druckgefälle Jura–See +1.5 hPa in 3 h».
   Front-Joran: der Gewinn ist dort vor allem Tageszeit.

## Wetterlage aus Sicht der Meteorologin (Simon, 13.12.2026)

**Idee:** Unter «Details» erklärt Joran in wenigen Sätzen, was gerade grossräumig passiert und warum es am See so weht
oder nicht weht, so wie es eine Meteorologin erklären würde. Vorbild: die Detailansicht der App Shorro. Ziel ist, die
Zusammenhänge zu verstehen, nicht noch mehr Zahlen zu sehen.

**Grenze (Simon):** Die App soll nicht überladen werden.

**Vorgehen beim Umbau:** Nicht direkt bauen. Zuerst mit dem Skill «fragerunde» mit Simon klären, was sich sinnvoll
integrieren lässt: welche Fragen der Text beantworten soll (z. B. Lage, Druckverteilung, Schichtung, warum der Wind kommt
oder ausbleibt), wo er steht, wie lang er ist, ob er nur bei Wind erscheint, und welche Daten Joran schon hat (Lage aus
Messung und Prognose im Windbild, Kammwind Chasseral, Druckgefälle Jura, Schichtung Cressier–Chasseral, Höhenwind 850 hPa).
Erst danach eine Spec und einen kleinen Entwurf.

**Referenz (Simon, 13.12.2026):** die Erklärungen von MeteoSchweiz (Wetterbericht, Lagebeschreibung, Blog), als Vorbild
für Ton und Tiefe: Fachbegriffe wie Bise, Föhn, Kaltfront oder Inversion kurz erklärt, Ursache vor Wirkung. Nur als
Vorbild für die Sprache; ihre Texte nicht übernehmen.

### Entscheide aus der Fragerunde (Simon, 13.12.2026)

| Punkt | Entscheid |
|---|---|
| Frage | Warum weht es am See, oder warum nicht? Kette Jura → Luftschichten → See. Keine grossräumige Lage (dafür fehlen Daten) |
| Form | Kette mit bis zu vier kurzen Zeilen, kein Fliesstext. Eine Zeile steht nur, wenn sie etwas sagt (Claude, nach Prüfung an Archivtagen) |
| Ort | Blatt «Erklärungen», «Tag im Detail», direkt unter dem Urteil. Startseite unverändert |
| Gegen Überladung | Ersetzt die Hinweise «Höhenwind» und «Anzeichen für Joran». Deren Werte stehen im Klappteil «Worauf das beruht» |
| Wann | Immer, auch bei Flaute. Alle 4 Tage: heute mit Messung, sonst «nach Modell» |
| Tiefe | Heute mehr als an den Prognosetagen (Simon; Tiefe von Claude festgelegt, siehe «Tiefe» unten) |
| Heute | Lage von jetzt (gemessen) und, falls die Prognose etwas anderes sagt, der Wechsel bis zum Zeitfenster |
| Machart | Textbausteine aus Regeln, keine KI. Jeder Satz hängt an einem Datenpunkt |
| Belege | Belegtes bestimmt, Unbelegtes markiert («Bisher an wenigen Tagen gemessen», «Vermutlich») |
| Grenzen | Urteil, Regeln und Push ändern sich nicht. Der Text ändert keine Bewertung |
| Erfolg | Vor dem Einbau Nachspielen an Archivtagen (siehe unten) |

### Spec v1 (Entwurf, nicht gebaut)

**Tiefe: heute gegen Prognosetage**

Heute erklärt Joran, was gerade passiert, und gleicht es mit dem See ab. An den Prognosetagen sagt es nur, was die Lage
typischerweise bewirkt. Mehr gibt das Modell nicht her.

| Zeile | Heute (live), bis 4 Zeilen | Morgen bis Tag 4 («nach Modell»), bis 3 Zeilen |
|---|---|---|
| **Jura** | Lage und Stärke, gemessen auf dem Chasseral, dazu der Trend («zunehmend», «abnehmend»: ab 4 kn in 2 h) | Lage und Stärke im Zeitfenster aus der Kammprognose ICON-CH2 (× `kammFaktor`), mit «erwartet» |
| **Dazwischen** | Schichtung gemessen, Cressier → Chasseral | Schichtung im Zeitfenster aus ICON-EU (2 m gegen 850 hPa, wie `hoeheDay`) |
| **See** | Mustersatz je Lage und Abgleich mit der Messung (siehe unten) | «Typisch:» und der Mustersatz je Lage. Bei Nordwest: «Joran nur, wenn er auch in Cressier ankommt. Das zeigt erst die Messung am Tag selbst.» |
| **Bis zum Abend** | Wechsel laut Prognose, sonst ob die Lage hält (siehe unten). Nur solange das Zeitfenster noch kommt | entfällt |

Die Zeile «Dazwischen» steht nur bei Wind oben aus West, Süd oder Nordwest, bei Südost nur bei Inversion und bei Bise am
See unter anderem Kammwind. Bei Bise oben und bei Flaute entfällt sie.

Der Klappteil «Worauf das beruht» folgt derselben Tiefe. Heute zeigt er die Messwerte: Chasseral, Cressier → Chasseral,
Vingelz und Ipsach, Regel E, Druck La Chaux-de-Fonds gegen Neuchâtel. An allen Tagen kommen die Modellwerte dazu:
Höhenwind und Joran-Zeichen aus ICON-CH2.

Bewusst nicht in der Kette, auch heute nicht: Upwind-Signale. Sie kündigen am See keinen Wind an (`eval/wind-kommt.cjs`).
Als Zeile «Unterwegs» kämen sie als «Wind kommt» durch die Hintertür zurück. Sie bleiben im Klappteil «Upwind-Stationen».

**Schwellen**

- Stärke auf dem Kamm: unter 10 kn «kaum Wind», 10–16 «mässig», 17–27 «stark», ab 28 «stürmisch».
- Durchmischt bei West und Süd ab 4 K je km (`regeln.lapseMin`). Bei Nordwest gilt 8 K je km: Erst ab dort trennt die
  Schichtung beim Abend-Joran in Cressier (`eval/joran-druck.cjs`, H3; beim Front-Joran nicht gesichert). Zwischen 4 und 8
  heisst es «nur schwach durchmischt».

**Abgleich mit der Messung (nur heute)**

Zeile «See»:
- Muster sagt Wind (West oder Süd, durchmischt), am See weniger als 8 kn und weniger als die Hälfte vom Kamm:
  «Davon kommt bisher wenig an. Ob er noch durchkommt, ist offen.»
- Muster sagt ruhig (Inversion), am See ab 10 kn: «Es weht trotzdem. Die Schichtung erklärt das heute nicht.»
- West oder Süd mit Wind am See (ab 8 kn): Vingelz höchstens 0.7 × Ipsach: Mustersatz und «So misst es der See auch
  jetzt.» Vingelz mindestens 1.2 × Ipsach: «Heute anders als typisch: Vingelz hat mehr als Ipsach.» Dazwischen: «Heute
  bekommen Ipsach und Vingelz ähnlich viel ab.»
- Bei Bise und Südost fällt «Zum Foilen reicht es selten» weg, wenn am See schon 12 kn oder mehr gemessen sind.

Zeile «Bis zum Abend»:
- Die Prognose nennt eine andere Lage: «Laut Prognose dreht der Wind auf …». Der Kammwind fällt unter 10 kn: «Laut
  Prognose lässt der Wind auf dem Jura nach.»
- Die Prognose nennt dieselbe Lage: «Laut Prognose bleibt die Lage.» Dazu, aus der Chasseral-Reihe 2010–2026
  (`vorlauf.fort` in `data/windbild.json`, Anteil nach 6 h): ab 60 % «… halten meist mehrere Stunden» (West, Bise,
  Joran), unter 50 % «… halten selten lange» (Süd, Südost); dazwischen (Nord) kein Zusatz.

**Ton**

- Ursache vor Wirkung. Fachbegriff im selben Satz erklärt («Am Boden liegt kalte Luft (Inversion).»).
- Namen wie im Windbild: Nordwest ohne Regel E heisst nicht «Joran».
- Keine Zahlen in der Kette. Die Werte (Kamm, Schichtung, Höhenwind, Druckzeichen) stehen im Klappteil «Worauf das beruht».

**Beispiele (aus dem Archiv, 14 Uhr; die Beispiele für heute und für einen Prognosetag stehen unten bei der Prüfung)**

*19.11.2026, West, durchmischt* (Abend: Ipsach bis 25 kn, Vingelz bis 16 kn)
- **Jura:** Starker Westwind.
- **Dazwischen:** Die Luft ist durchmischt. Der Wind kann bis auf den See hinunterkommen.
- **See:** Der Wind folgt dem See nach Nordosten. Ipsach bekommt ihn voll, Vingelz liegt im Windschatten des Jurahangs.

*9.11.2026, West, Inversion* (Abend: höchstens 3 kn)
- **Jura:** Stürmischer Westwind.
- **Dazwischen:** Am Boden liegt kalte Luft (Inversion). Der Wind oben gleitet darüber hinweg.
- **See:** Es kommt kaum etwas an.

*11.12.2026, Nordwest ohne Regel E* (Abend: höchstens 6 kn)
- **Jura:** Stürmischer Nordwestwind.
- **Dazwischen:** Die Luft ist nur schwach durchmischt. Für den Joran reicht das meist nicht.
- **See:** Noch kein Joran: In Cressier kommt er nicht an. Bisher kam am See danach meist West oder kein Wind.

*2.12.2026, Flaute*
- **Jura:** Kaum Wind.
- **See:** Ruhig.

**Umbau (beim Bau)**

- Die Lage muss aus derselben Logik kommen wie das Windbild (heute `vorwahl` in `app/windbild.js`), keine zweite
  Lagelogik. Die Auswahl der Bausteine gehört in den Rechenkern, damit `eval/selftest.cjs` sie prüfen kann.
- Methodentext: ein kurzer Absatz «Wetterlage» statt der Absätze zu Höhenwind und Joran-Zeichen im Einzelfall.
- Version an allen Dateien hochzählen (`node eval/aufbau.cjs`).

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
- **Beispiel 19.11.2026, heute (live):**
  - **Jura:** Starker Westwind.
  - **Dazwischen:** Die Luft ist durchmischt. Der Wind kann bis auf den See hinunterkommen.
  - **See:** Der Wind folgt dem See nach Nordosten. Ipsach bekommt ihn voll, Vingelz liegt im Windschatten des
    Jurahangs. So misst es der See auch jetzt.
  - **Bis zum Abend:** Laut Prognose bleibt die Lage. Westlagen halten meist mehrere Stunden.
- **Beispiel 24.10.2026 als Prognosetag** (Kammprognose 22 kn Südwest, ICON-EU 7.6 K je km):
  - **Jura:** Starker Westwind erwartet.
  - **Dazwischen:** Die Luft wird durchmischt. Der Wind kann bis auf den See hinunterkommen.
  - **See:** Typisch: Der Wind folgt dem See nach Nordosten. Ipsach bekommt ihn voll, Vingelz liegt im Windschatten des
    Jurahangs.
- **Nicht geprüft:** Joran mit Regel E (kein Fall um 14 Uhr), Abend-Joran und Thermik (Archiv erst ab Oktober). Die
  Prognosetage nur an einzelnen Tagen und mit jüngsten Läufen statt echter Vortagesläufe (ICON-EU-Archiv nur
  16.10.–5.11.2026). Der Trend auf dem Kamm ist gemessen und braucht keinen Beleg; seine Schwelle (4 kn in 2 h) ist gesetzt.

**Offen**

- [OFFEN] Nord auf dem Kamm, Nordost am See: Satz der Nordlage («vermutlich durchs Taubenloch») statt der Bise? Am 17.10.
  kamen so 14 kn an Ipsach. Erst mit mehr Nordlagen entscheiden.
- [OFFEN] Erfolgskriterium vor dem Einbau: Nachspielen mit der echten Lage-Logik an mindestens 8 Tagen (West durchmischt,
  West bei Inversion, Bise, Südost, Nordwest ohne Regel E, Nord, Flaute, ein Tag nach Modell). Bestanden, wenn kein Satz
  der Seemessung widerspricht und Simon zu jedem Tag in einem Satz sagen kann, warum es so war. Das Blatt hat danach
  nicht mehr Blöcke als vorher.
- [OFFEN] Sommer 2027: Texte für Joran mit Regel E, Abend-Joran und Thermik am See nachprüfen (bis dahin «vermutlich»).
- Später, nicht in v1: Bewölkung und Sonne (Thermik, Abend-Joran), Druckgefälle Genf–Kloten (Bise), damit der Text auch
  die grossräumige Lage nennen kann.
