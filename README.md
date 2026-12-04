# Neuromuskuläre Ambulanz

Arbeitshilfen für die neuromuskuläre Sprechstunde. Reine HTML-Seiten ohne Build-Schritt und ohne Server.

| Seite | Inhalt |
|---|---|
| `index.html` | Startseite mit Übersicht |
| `als-symptomcheck.html` | UMN-/LMN-Zeichen nach Region (bulbär, zervikal, thorakal, lumbosakral), Gold-Coast-Kriterien, Verhaltensänderungen, Arztbrief-Text |
| `dm-ndm-register.html` | Registeraufnahme DM/NDM mit MRC-Kraftgraden, Procedere, Arztbrief-Text und Registerliste |
| `als.html` | ALS-Verlaufskontrolle: ALSFRS-R mit ΔFS, Verlauf, King's- und MiToS-Stadium; Gewicht und Atemfunktion; Checkliste; Textbausteine |
| `dm1.html` | DM1-Jahreskontrolle: MIRS, Epworth, EKG/FVC mit Hinweisen; Checkliste nach Konsensus-Empfehlungen; Textbausteine |
| `dm2.html` | DM2-Jahreskontrolle: Epworth, Schmerz, EKG/FVC mit Hinweisen; Checkliste nach Konsensus-Empfehlungen; Textbausteine |

## Aufbau

Die Krankheitsseiten (`als.html`, `dm1.html`, `dm2.html`) bestehen nur aus wenigen Zeilen. Inhalt und Technik sind getrennt:

```
assets/nma.css      gemeinsames Design
assets/nma.js       gemeinsamer Programmteil: Skalen, Checklisten, Textbausteine, Brieftext
daten/als.js        Inhalte ALS (Skalen, Rechenregeln, Checkliste, Textbausteine)
daten/dm.js         Inhalte DM1 und DM2
tests/run.js        Prüfung der Rechenregeln: node tests/run.js
```

Neue Skalen, Checklistenpunkte oder Textbausteine werden in der passenden Datei unter `daten/` ergänzt. Eine neue Krankheitsseite braucht eine Datei unter `daten/` und eine kurze HTML-Datei wie `als.html`.

## Website

Die Seite läuft über GitHub Pages (Settings → Pages → Branch `main`, Ordner `/`).

## Datenschutz

Eingaben werden weder gespeichert noch an einen Server geschickt. Beide Tools starten bei jedem Aufruf leer, auch beim Zurückspringen im Browser.

## Hinweis

Lern- und Dokumentationshilfe, kein Medizinprodukt und kein Diagnoseinstrument.
