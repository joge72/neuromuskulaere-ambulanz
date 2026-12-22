# neurojg

Arbeitshilfen für Befund und Dokumentation in der Neurologie: Elektroneurodiagnostik (END, eigenes Repository `befundgebertator`) und Neuromuskuläre Ambulanz (NMA) und Notfallambulanz (NFA), beide in diesem Repository.

## Neuromuskuläre Ambulanz

Arbeitshilfen für die neuromuskuläre Sprechstunde. Reine HTML-Seiten ohne Build-Schritt und ohne Server.

| Seite | Inhalt |
|---|---|
| `index.html` | Erste Seite: Auswahl END (Befundgenerator Elektrodiagnostik, eigenes Repository `befundgebertator`), NMA oder NFA |
| `nfa.html` | Übersicht der Notfallambulanz: Allgemein, Epi, N.VII, Koma, Kopfschmerz, Lumbago, Schwindel, Stroke, Befundbesprechung, MS-Schub, TLOC (je eine Seite `nfa-….html`) |
| `nfa-epi.html` | NFA Epi (auf Basis von Allgemein): Bewusstsein und GCS, Anfallsanamnese unter „A:“, EKG, Prozedere-Knöpfe, Aufklärung (Fahrtauglichkeit, Verhaltensmaßnahmen, Empfehlungen bei erneutem Anfall) |
| `nfa-allgemein.html` | NFA Allgemein (Basis aller NFA-Seiten): Ankunft (auch „in Begleitung …“), Vitalparameter mit RR, HF, SpO2, BZ, Temp., Leitsymptom und Onset, A (Knöpfe Sprachbarriere), Befunde; FK–SA je eine Zeile mit Schnellknöpfen; NST nach Vorlage (ein Klick für den Normalbefund); Verlauf (Untersuchungen anklicken, je ein Textfeld mit Normaltext-Knopf; Therapie, Re-Evaluation); Zusfg; Prozedere mit fester letzter Zeile „Jederzeit WV bei Bedarf …“ |
| `nma.html` | Übersicht der Neuromuskulären Ambulanz |
| `als-symptomcheck.html` | UMN-/LMN-Zeichen nach Region (bulbär, zervikal, thorakal, lumbosakral), Gold-Coast-Kriterien, Verhaltensänderungen, Arztbrief-Text |
| `dm-ndm-register.html` | Registeraufnahme DM/NDM mit MRC-Kraftgraden, Procedere, Arztbrief-Text und Registerliste |
| `als.html` | ALS: ein Werkzeug für jede Konsultation, Abschnitte nach Bedarf; Neurostatus; ALSFRS-R mit ΔFS, Verlauf, King's- und MiToS-Stadium; Gewicht und Atemfunktion; Checklisten; Textbausteine |
| `dm1.html` | DM1: ein Werkzeug für jede Konsultation, Checklisten nach Bedarf; Neurostatus; MIRS, Epworth, EKG/FVC mit Hinweisen; Checklisten nach Konsensus-Empfehlungen; Textbausteine |
| `dm2.html` | DM2: ein Werkzeug für jede Konsultation, Checklisten nach Bedarf; Neurostatus; Epworth, Schmerz, EKG/FVC mit Hinweisen; Checklisten nach Konsensus-Empfehlungen; Textbausteine |
| `ndm.html` | Nicht-dystrophe Myotonien und periodische Paralysen: ein Werkzeug, Diagnose per Auswahl; Neurostatus, Messwerte (EKG, CK, Kalium), Procedere |

## Aufbau

Die Krankheitsseiten (`als.html`, `dm1.html`, `dm2.html`) bestehen nur aus wenigen Zeilen. Inhalt und Technik sind getrennt:

```
assets/nma.css      gemeinsames Design
assets/nma.js       gemeinsamer Programmteil: Skalen, Checklisten, Textbausteine, Brieftext
daten/neurostatus.js Bausteine für den Neurostatus (MRC-Muskelgruppen, Reflexe, Gang …)
daten/als.js        Inhalte ALS (Neurostatus, Skalen, Rechenregeln, Checklisten, Textbausteine)
daten/dm.js         Inhalte DM1 und DM2
daten/ndm.js        Inhalte NDM
daten/register.js   Registeraufnahme DM/NDM (Felder, Übernahme, Registerliste)
daten/nfa.js        Inhalte NFA: gemeinsame Basis (NMA.nfa.seite) und Allgemein
daten/nfa-….js      Inhalte der einzelnen NFA-Seiten (jede NFA-Seite lädt alle, damit man wechseln kann)
daten/nfa-regeln.js Regeln der NFA: was Sammelknöpfe nicht setzen dürfen, Prüfhinweise, Grenzwerte
assets/schrift.css  Schriften, lokal ausgeliefert (Lizenz: SIL OFL, siehe assets/schrift/)
tests/run.js        Prüfung der Rechen- und Textregeln: node tests/run.js
tests/version.js    Versionskennung der Dateiverweise, nach jeder Änderung an assets/ oder daten/: node tests/version.js
```

Jede Krankheitsseite ist ein einziges Werkzeug für alle Konsultationen. Abschnitte, die nicht immer gebraucht werden, öffnet man per Klick (Module mit `optional: true`, Anamnese-Felder mit `collapsible: true`). Das Gerüst kann weiterhin nach Konsultationsart trennen (`visit: "erst"`/`"verlauf"`), genutzt wird das derzeit nicht.

Neue Skalen, Checklistenpunkte oder Textbausteine werden in der passenden Datei unter `daten/` ergänzt. Eine neue Krankheitsseite braucht eine Datei unter `daten/` und eine kurze HTML-Datei wie `als.html`.

## Website

Die Seite läuft über GitHub Pages (Settings → Pages → Branch `main`, Ordner `/`).

## Bedienung

- **Vorbrief einfügen** (oben auf den Krankheitsseiten): Den letzten Arztbrief einfügen; übernommen werden alle früheren ALSFRS-R- und MRC-Sum-Werte mit Datum, Medikamente, frühere Erkrankungen, Familien- und Sozialanamnese. Ausgefüllte Felder werden nicht überschrieben. Im neuen Brief stehen alle Werte untereinander, so wächst der Verlauf von Brief zu Brief mit.
- **Neurostatus**: Kompaktansicht ist Standard; Ergänzungen per ✎.
- **ALSFRS-R-Schnelleingabe**: die 12 Werte vom Bogen in ein Feld tippen (z. B. `443344444444`); beantwortete Fragen werden einzeilig angezeigt und lassen sich per Klick ändern.
- **Registeraufnahme** (DM1, DM2, NDM): einmalig aufklappen; registerspezifische Felder ergänzen, alles andere wird aus Anamnese, Neurostatus, Messwerten, Zusammenfassung und Procedere übernommen. Rechts erscheint dann der Reiter „Registerliste“ (Format wie die bisherige DM/NDM-Registeraufnahme).
- Der Brieftext ist schreibgeschützt; nachbearbeitet wird im Arztbrief.
- Vor dem Schließen oder Neuladen mit Eingaben fragt die Seite nach (NFA: nicht mehr, sobald der Brief kopiert ist).

### Notfallambulanz

- **Wechseln** (Zeile im Kopf): Krankheitsbild ändern, ohne Eingaben zu verlieren. Ankunft, Vitalparameter, Vorgeschichte, NST und Verlauf gehen mit; Zusfg und Prozedere bleiben auf der jeweiligen Seite. Strg + Klick öffnet einen leeren Tab für den nächsten Pat.
- **Sammelknöpfe** („Nicht erhobene Punkte unauffällig“, „Übrige 19 nein“, „Übrige keine“) lassen offen, was anderen Angaben widerspräche, und nennen den Grund. HINTS und Lagerungsproben haben einen eigenen Knopf.
- **Bitte prüfen**: Widersprüche und offene Platzhalter stehen beim Brieftext, nie im Brief. Ein Klick springt zur Stelle.
- **✎** öffnet das Textfeld neben den Knöpfen.
- **Stroke**: Uhrzeit des Onsets eintragen, die Zeit läuft mit. Das Datum füllt sich selbst.

## Datenschutz

Eingaben werden weder gespeichert noch an einen Server geschickt. Alle Seiten starten bei jedem Aufruf leer, auch beim Zurückspringen im Browser. Beim Wechsel des Krankheitsbilds in der NFA bleiben die Eingaben nur im Arbeitsspeicher der offenen Seite. Es werden keine fremden Server angesprochen (auch keine Google-Schriften).

## Hinweis

Lern- und Dokumentationshilfe, kein Medizinprodukt und kein Diagnoseinstrument.
