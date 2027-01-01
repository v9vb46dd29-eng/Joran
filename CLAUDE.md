# Joran

Windwarnung für den Bielersee als statische Seite (GitHub Pages) mit Push über GitHub Actions. Einstieg: `ARCHITEKTUR.md` (Silos, Regeln, Prüfungen), `PRODUCT.md` (Ziel, Grenzen), `eval/README.md` (Messung).

- Öffentliches Repo: keine neuen persönlichen Angaben (Namen, Wohnorte von Personen, ntfy-Themen, E-Mail, Artifact-Links). Vor jedem Push prüfen. ntfy-Themen stehen nur im Secret `NTFY_TOPICS`.
- Deutsch, Schweizer Rechtschreibung (kein ß), kurz.
- Kein Build, keine Abhängigkeiten. Jede Datei unter `core/` läuft unverändert in Node und im Browser.
- Aufbau nach `ARCHITEKTUR.md`: Silos nur nach oben abhängig, Action, Auswertung und Oberfläche nur über die Fassade `core.js`.
- Jede Codeänderung erhöht die Version in allen Dateien und in der Kopfzeile (`?v=NN`, «vNN»).
- Vor einem PR immer `node eval/aufbau.cjs` und `node eval/selftest.cjs`. Bei Umbauten ohne Verhaltensänderung zusätzlich `node eval/gleich.cjs`. Bei Modell- oder Regeländerungen die weiteren Prüfungen aus `ARCHITEKTUR.md` und `node eval/measure.cjs --T 12`.
- Regeln und Schwellen nur mit Messung, eingefrorener Baseline, Holdout (`--teil holdout` nur einmal am Schluss) und unabhängigem Reviewer ändern (Skill modell-messen). Entscheide in `eval/ITERATIONEN.md`.
- `MODEL.active` und `LAGE.active` bleiben `false`, bis der Besitzer eine Aktivierung selbst merged.
- Push-Einstellungen je Nutzer in `users/<name>.json`. Die Action läuft tagsüber alle 10 Minuten live (angestossen vom Worker in `proxy/`): Dateinamen und Felder nicht umbenennen, ohne Action und `push/` mitzuziehen.
- Code-Review am Schluss mit dem Subagenten `code-improver`; seinen Memory-Block in `.claude/agent-memory/code-improver/` speichern und committen.
