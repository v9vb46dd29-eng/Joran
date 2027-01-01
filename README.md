# Joran

Wingfoil-Prognose für den Bielersee (Vingelz, Ipsach, Seemitte): Live-Messung am See, Modellprognosen, Upwind-Messungen und Push-Benachrichtigung.

Die Seemessung (Vingelz und Ipsach, dazu weitere Stationen rund um den See; meteoBase.ch) holt die GitHub Action «Joran Push» bei jedem Lauf und legt sie im Branch `live` ab (`lake.json`, ein einzelner, jeweils ersetzter Commit).

**App:** https://v9vb46dd29-eng.github.io/Joran/

## Push

Push gibt es nur für den Besitzer. Die GitHub Action liest `users/simon.json` und schickt die Nachricht an das ntfy-Thema aus
dem Secret `NTFY_TOPICS`. Speichern und Testlauf gehen in der App unter «Push-Benachrichtigung» mit einem GitHub-Token.

## Code

Rechenkern in Silos unter `core/` (Fassade `core.js`), Oberfläche unter `app/`, Push-Lauf unter `push/`, Messung des
Prognosemodells unter `eval/`. Aufbau, Regeln und Prüfungen: [ARCHITEKTUR.md](ARCHITEKTUR.md).

Wetterdaten: Open-Meteo.com (CC BY 4.0), MeteoSchweiz (OGD), meteoBase.ch (Seestationen).
