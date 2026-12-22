# Übergabe-Notiz für Claude

Diese Datei fasst zusammen, was in früheren Chats vereinbart wurde. Bitte zu Beginn lesen und
bei neuen Vereinbarungen aktualisieren.

## Projekt

- **neurojg**: Arbeitshilfen für Befund und Dokumentation in der Neurologie (Universitätsklinik,
  neuromuskuläre Ambulanz). Startseite `index.html` mit drei Bereichen:
  - **END** – Befundgenerator Elektrodiagnostik, eigenes Repository `joge72/befundgebertator`
    (https://joge72.github.io/befundgebertator/)
  - **NMA** – Neuromuskuläre Ambulanz, `nma.html`: Kacheln ALS, DM1, DM2, NDM sowie die alten
    Werkzeuge ALS-Symptomcheck und DM/NDM-Register (nur Namen, keine Beschreibungen).
  - **NFA** – Notfallambulanz, `nfa.html`: Kacheln
    Allgemein, Epi, N.VII, Koma, Kopfschmerz, Lumbago, Schwindel, Stroke, Befundbesprechung, MS-Schub, TLOC
    (Reihenfolge des Nutzers; MS-Schub und TLOC später als eigene Tabs gewünscht, ans Ende gestellt). Noch ohne Inhalt: gestrichelte Kachel „in Vorbereitung“; sobald eine
    Seite existiert, wird daraus ein Link. Fertig: **Allgemein** (`nfa-allgemein.html`, `daten/nfa.js`),
    **Epi** (`nfa-epi.html`, `daten/nfa-epi.js`), **N.VII** (`nfa-n7.html`, `daten/nfa-n7.js`, eigene Briefform),
    **Koma** (`nfa-koma.html`, `daten/nfa-koma.js`), **Kopfschmerz** (`nfa-ks.html`, `daten/nfa-ks.js`, eigene Briefform),
    **Lumbago** (`nfa-lumbago.html`, `daten/nfa-lumbago.js`), **MS-Schub** (`nfa-ms.html`, `daten/nfa-ms.js`),
    **Schwindel** (`nfa-schwindel.html`, `daten/nfa-schwindel.js`), **Stroke** (`nfa-stroke.html`, `daten/nfa-stroke.js`),
    **TLOC** (`nfa-tloc.html`, `daten/nfa-tloc.js`), **Befundbesprechung** (`nfa-bb.html`, `daten/nfa-bb.js`) – alle NFA-Seiten fertig,
    gleiches Gerüst wie NMA (`def.area` setzt den Brotkrumen auf „Notfallambulanz“).
    **Allgemein ist die gemeinsame Basis** (vom Nutzer so gewünscht): jede weitere NFA-Seite entsteht mit
    `NMA.nfa.seite({ … })` aus denselben Abschnitten plus eigenen Teilen (eigene Datei `daten/nfa-….js`).
- Live über GitHub Pages aus `main`: https://joge72.github.io/neuromuskulaere-ambulanz/
- Reine HTML/JS-Seiten, kein Build, kein Server. Es wird nichts gespeichert (Datenschutz);
  vor dem Verlassen einer Seite mit Eingaben fragt der Browser nach.
- Nutzer: Neurologe, schreibt Deutsch (Österreich: Leitstellen, Pflegestufe, FSW).

## Arbeitsweise (wichtig)

1. Änderungen zuerst auf dem Zweig `claude/skalen-checklisten`, Tests (`node tests/run.js`)
   und Browserprüfung (Playwright), dann dem Nutzer zeigen. **Nach jeder Änderung an `assets/` oder `daten/`
   `node tests/version.js` ausführen** (setzt `?v=Prüfsumme` in allen HTML-Seiten, damit Browser nach einem Update
   nie alte und neue Dateien mischen; der Test meldet, wenn es fehlt).
2. **Erst nach ausdrücklichem Okay** („in main übernehmen“) per Fast-Forward nach `main` pushen.
3. Medizinische Inhalte, die ich selbst entwerfe, kennzeichnen und vom Nutzer prüfen lassen.
4. Texte des Nutzers wörtlich übernehmen; nur Tippfehler/Grammatik glätten und die Änderungen
   im Chat auflisten.

## Regeln für Inhalte und Brieftext

- Brieftexte **unpersönlich** (kein „wir“), Sätze mit Punkt, Platzhalter in eckigen Klammern `[XY]`.
- Im Arztbrief steht **jede Überschrift in einer eigenen Zeile**, der Text darunter
  („Anamnese:“ ↵ Text). Ausnahmen: Statuszeilen („HN: …“, „OE: …“) und Score-Zeilen.
- **Beschreibungen nur, wenn nicht selbsterklärend.**
- Neurostatus im Briefstil nach Vorlage des Nutzers (Allgemein, HN, Sprache, Nacken, OE, UE,
  Koordination, Gang, Atmung, Affekt, Kognition/Verhalten); Kraft als „rechts KG5, links KG5“;
  Kompaktansicht ist Standard.
- Scores im Brief unter „Scores:“: „MRC-Sum am TT.MM.JJJJ: n/60.“, „ALSFRSR vom TT.MM.JJJJ: n Punkte
  (Einzelwerte).“, alle früheren Werte untereinander (ältester zuerst), dann MiToS, King's.
- Procedere-Knöpfe: kurzer Knopfname, voller Satz im Brief (Zeile „- …“). Varianten **„ng“**
  (niedergelassen) und **„h.o.“** (an der Universitätsklinik). Kontrolle: ALS drei Monate,
  DM/NDM zwölf Monate. Leitstellen: Pulmologie 6L, Kardiologie 6L, Augenheilkunde 8I,
  Physikalische Medizin 5L. Telefon Ambulanz: 01 40400 31240.

## Aufbau (siehe README)

- `assets/nma.js` Gerüst (Module: scale, exam, form, checklist, links, custom; Vorbrief-Leser;
  Reiter Arztbrief/Registerliste), `assets/nma.css`
- `daten/neurostatus.js` gemeinsame Bausteine (Muskeln, Statuszeilen, Anamnese, MRC-Sum,
  Zusammenfassung, Procedere-Knöpfe `PROC_SHARED`)
- `daten/als.js`, `daten/dm.js`, `daten/ndm.js`, `daten/register.js` (Registeraufnahme DM/NDM:
  Felder und Reihenfolge wie die alte `dm-ndm-register.html`, Übernahme aus anderen Abschnitten)
- `daten/nfa.js` NFA: gemeinsame Basis `NMA.nfa.seite(o)` und Allgemein. Stellschrauben: o.extra (eigene
  Abschnitte), o.felder (eigene Felder, verkettet), o.ohne (Felder weglassen, „unt:ekg“ = Verlauf-Punkt),
  o.aendern (z. B. Beschriftung), o.verlauf, o.zus, o.proc (weitere Knöpfe), o.wvAus (WV-Zeile startet aus).
  Gerüst dazu: `head` (Zeilen unter einer Überschrift, z. B. „A:“), `tight` (direkt unter ein anderes Feld),
  Feldtyp `sum` (Punktwert aus Teilen, z. B. GCS mit Knopf für den Höchstwert).
  Brief im Format der Nutzervorlage: „Pat. kommt …“, „A:“ ↵ Text,
  Einzeiler „FK: …“ (Formularfeld `inline`, Modul `tight`), „NST: …“ in derselben Zeile (`titleInline`),
  Statuszeilen mit Komma (`join: ", "`, `br` = neuer Satz), Auswahlknöpfe (`type: "choice"`),
  feste letzte Prozedere-Zeile (`lastChip`). Reihenfolge: Pat. kommt/Ankunft/In Begleitung, Vitalparameter,
  Leitsymptom + Onset (eine Zeile: „Leitsymptom: Schwindel, Onset vor drei Tagen“, `joinPrev`), A, Bisherige Befunde, FK–SA, NST, Verlauf (vBGA, Labor, EKG, CCT, CCT + CTA, cMRT, Liquor, EEG,
  HNO-, Augen-, Innere-, Neurochirurgie-Vorstellung, Therapie, Re-Evaluation), Zusfg, Prozedere.
  **Ankunft und Vitalparameter auf allen NFA-Seiten gleich** (`NMA.nfa.ankunft()`, Wunsch des Nutzers): Pat. kommt
  gehend/sitzend/liegend, Ankunft mit Rettung/selbstständig/alleine von zuhause, In Begleitung; Vitalparameter
  Knopf „bland“ („bland, siehe Triageblatt, insbesondere kein Fieber“) oder „stabil“, dazu optional Zahlenfelder RR, HF, SpO2, BZ, Temp
  (Feld `vals`), im Brief „Vitalparameter: bland, … (RR 160/90 mmHg, HF 88 bpm)“.
  **Verlauf** (`NMA.nfa.verlauf(o)`, auf allen Seiten gleich): im Brief „Verlauf:“ ↵ „> vBGA: unauffällig“ (Feld `line`),
  je Untersuchung Normaltext-Knöpfe (drittes Element in `o`), Hinweis am Knopf als viertes Element (`o.hinweis`);
  CCT „keine Akutpathologie“, cMRT „unauffällig“, Labor „keine Auffälligkeiten“ vom Nutzer.
- **NFA unter Zeitdruck** (neun Verbesserungen, vom Nutzer am 22.12.2026 mit „Alle neun umsetzen“ beauftragt; nur NFA,
  `def.nfa` über `NMA.nfa.fertig(page)`; NMA-Seiten blieben zeichengleich):
  1. **Sammelknöpfe** („Nicht erhobene Punkte unauffällig“, „Alles unauffällig“, „Übrige 0/nein/keine“) setzen nichts,
     was anderen Angaben widerspricht. **Harte Regel, durch Zufallstests gesichert: Kein Sammelknopf erzeugt je einen
     Widerspruch.** `m.sperren(get)`/`f.sperren(get)` → `{ grund, hart, setze }`: hart = bleibt offen, weich = erst nach
     „Geprüft, auch diese unauffällig“, setze = eindeutiger Befund wird übernommen (z. B. Dysarthrie aus dem NIHSS).
     Der Grund steht danach auf der Seite. Gruppen mit `einzeln: true` (HINTS, Lagerungsproben) füllt nur ihr eigener
     Knopf „Geprüft, unauffällig“. ABCD2 hat keinen Sammelknopf (`ohneSammel`). „Status leeren“ ist zurücknehmbar.
  2. **„Bitte prüfen“**: Widersprüche nur auf der Seite, nie im Brief; Klick springt zum Abschnitt; beim Tippen verzögert.
  3. **Platzhalter** ([Datum], [rechts/links] …) stehen im selben Kasten und in der Meldung nach dem Kopieren.
  4. **„Übrige n nein“** (zurücknehmbar) und **„Übrige keine“** (`restDef`). Ersetzt die frühere Vorgabe, alles einzeln
     anzuklicken; offen Gebliebenes wird weiter angezeigt. `f.einzeln` (Alter > 50, Papillenödem, Laktat/CK) muss man
     selbst beantworten; `f.teile` gliedert (KI Lyse: Vorgeschichte / Messwerte und Labor).
  5. **Stroke, Akutes zuerst** (`def.schirm`): Onset mit Uhrzeit, Datum und laufender Zeit, NIHSS, KI Lyse. Der Brief
     behält die Reihenfolge der Vorlage (`nurBrief`: Zeile im Brief, Eingabe anderswo; `ohneBrief`: Abschnitt ohne Text).
  6. **Krankheitsbild wechseln** im Kopf jeder Seite, ohne Neuladen und nur im Arbeitsspeicher (`NMA.wechsel.uebernehmen`):
     gleicher Abschnitt + Feld + Typ geht mit (`teil`: gemeinsamer Name, `eigen`: bleibt, `gibt`: Text für andere Seiten,
     `wname`: Name im Hinweis). Zusfg und Prozedere bleiben je Seite; NST geht nicht mit zwischen Punkteliste und
     Textzeilen (N.VII, Kopfschmerz, Lumbago). Jede `nfa-….html` lädt alle Datendateien (Test prüft das);
     Reihenfolge in `SEITEN` (daten/nfa.js) = Übersicht `nfa.html`.
  7. **Leiste unten** unter 980 px Breite (Hinweise, Brief ansehen, Kopieren). Nach dem Kopieren keine Rückfrage beim
     Verlassen oder Leeren, bis wieder etwas geändert wird.
  8. **Kürzere Seiten**: Textfeld neben Knöpfen erst nach Klick auf ✎ (`offen: true` = immer da: FK, Med, Onset …),
     ja/nein zweispaltig, `reihe` = Felder nebeneinander; größere Knöpfe bei Touch. Zweiter Klick eines Doppelklicks zählt nicht.
  9. **Schrift lokal** (`assets/schrift.css`, SIL OFL), kein Zugriff auf Google, auf allen Seiten.
  Bewusst nicht gebaut: ein Knopf für ganze Standardfälle (würde nicht erhobene Befunde dokumentieren).
- `daten/nfa-regeln.js` alle Regeln und Grenzwerte dazu, ohne Oberfläche (reine Funktionen: `nst`, `nihss`, `status`,
  `vorgeschichte`, `verneinen`, `pruefen`, `platzhalter`). Neue Regel = hier eintragen und in tests/run.js prüfen.
- `daten/nfa-epi.js` Epi nach Vorlage des Nutzers: Bewusstsein (wach … komatös) und GCS unter den
  Vitalparametern; unter „A:“ Onset, Dauer, Reorientierung, Bekannte Epilepsie, Auslöser, Symptomatischer
  Anfall, Motorische Entäußerungen, Sezessus, Zungenbiss lateral; EKG vor FK; Med mit Hinweis
  „regelmäßige Einnahme?“; Zusfg „Habitualzustand“; Prozedere-Knöpfe des Nutzers, ohne WV-Zeile;
  Abschnitt „Aufklärung“ (Fahrtauglichkeit, Verhaltensmaßnahmen, Empfehlungen bei erneutem Anfall),
  standardmäßig im Brief.
- `daten/nfa-koma.js` Koma nach Vorlage des Nutzers auf der Basis: Bewusstsein und GCS (gemeinsam mit Epi,
  `NMA.nfa.bewusstsein()`) gleich unter der Ankunft, dann Vitalparameter; „A:“ mit Onset und Begleitsymptome
  (Kopfschmerz, Fieber, Krampfanfälle, Trauma); Abschnitt **Komastatus** nach FK–SA (Zeilen ohne Überschrift:
  Meningismus, Augenstellung, Pupillen, Kornealreflex, Spontane Blickwendung, Vestibulo-okulärer Reflex,
  Reaktion auf Schmerzreize, Beuge-/Strecksynergismen, Babinski-Zeichen, Okulomotorik „unbedingt, DD Locked-in“,
  Weitere Auffälligkeiten); NST wie Basis; Prozedere ohne WV-Zeile. **Das Prozedere der Vorlage steht laut Nutzer
  im Verlauf**, die Angaben nur als Hinweis am Knopf: CT + CTA + CTP (neu, „Basilaristhrombose, Percheron“),
  cMRT („Enzephalitis“), Labor („Labor 330 inkl. BZ, Ammoniak“), Triageharn (neu, ohne Hinweis). Hinweise = Fragestellung.
  Allgemeine Regel: Untersuchungen der Nutzervorlagen gehören in den Verlauf, Indikationen und Details sind Hinweise.
- `daten/nfa-lumbago.js` Lumbago nach Vorlage auf der Basis: „A:“ mit kein akuter Onset, Seit, Auslöser, Schmerzen,
  Schwäche, Sensibilitätsstörung und Red Flags per ja/nein (Blasen-/Mastdarm, Reithose, Fieber/Infekt/Trauma; alle „nein“
  = Sätze der Vorlage, Gruppenfeld `nein`); FK–SS ohne RF/SA; **eigener NST** mit den Normaltexten der Vorlage
  („Alles unauffällig“); Verlauf mit Restharnmessung (neu) und Therapie-Knopf „Infusion“ (`o.normal`);
  Zusfg „Dzt. kein sensomotorisches Defizit.“; Prozedere-Knöpfe der Vorlage, Rezepte je Zeile („Rp/ …“),
  eigene WV-Zeile statt der allgemeinen. Vom Nutzer: „Reithose frei.“ (statt Wiederholung), Knopf „Vorstellung
  Neurochirurgie“, Befundbesprechung „beim niedergelassenen Orthopäden“.
- `daten/nfa-ms.js` MS-Schub nach Vorlage auf der Basis: „A:“ mit Kein akuter Beginn, Onset und Pseudoschub-Abfrage
  per ja/nein (Uhthoff-Phänomen, Fieber/Temperaturanstieg); Verlauf: Labor mit Hinweis „Labor 330, Hstix
  (Infektausschluss), C/P“, Harnstix neu; Prozedere: HDMP-Schema als mehrzeiliger Knopf (Kontraindikationen als
  Hinweis), „MRT ng“ = „cMRT + HWS + KM im ng Bereich, Zuweisung ausgehändigt“, Kontrolle MS-Ambulanz „nach vorheriger
  telefonischer Terminvereinbarung unter 01 40400 31240“ (Wortlaut Nutzer); **Fortführung HDMP**: Schalter, dann Datum,
  Ort (Akutambulanz für Neurologie, Leitstelle 6A / Erstversorgungsambulanz des AKH) und „Zuweisung ausgehändigt“ →
  eine Prozedere-Zeile; ohne WV-Zeile. Gerüst: mehrzeilige Knöpfe (Text mit „\n“), Feld `when` (nur unter Bedingung
  sichtbar), Schalter ohne Textfeld (`noArea`).
- `daten/nfa-schwindel.js` Schwindel nach Vorlage auf der Basis, **mit vereinbarten Verbesserungen**: „A:“ mit Zeitverlauf
  nach TiTrATE (Auswahl mit Hinweis je Typ, Feld `hinw`; AVS: „unauffälliger KIT = zentrales Zeichen“), Dauer, Auslöser,
  Qualität, Auftreten erstmalig/vorbekannt, Vegetativ; Begleitsymptome per ja/nein in fünf Gruppen (neurologisches Defizit,
  Hörminderung/Tinnitus/Ohrdruck, Kopf-/Nackenschmerz/Trauma, Fieber/Infekt, internistische Zeichen; alle „nein“ = kurze
  Sätze ohne Aufzählung); FK-Knöpfe PNP, Hypothyreose, Phobischer Schwankschwindel, HWS-Problematik; NST wie Basis plus
  Zeilen „Vestibulär (HINTS)“ und „Lagerungsproben“ nach den Hirnnerven (Normaltexte des Nutzers); Verlauf: cMRT inkl.
  MRA/TOF und CT + CTA ab Aortenbogen (statt cMRT/CCT + CTA, Indikationen als Hinweis), Labor- und Interne-Hinweis,
  Befreiungsmanöver (Epley/Semont/Barbecue); Zusfg-Knöpfe: Sätze der Vorlage, BPLS, Neuritis vestibularis, V.a. zentral;
  Prozedere: ambulante internistische Abklärung (zwei Zeilen der Vorlage zusammengelegt), cMRT im Intervall,
  eigener WV-Satz (`o.wv`) vom Nutzer: „WV empfohlen bei Beschwerdepersistenz/Zunahme der Beschwerden oder Auftreten
  neuer neurologischer Symptome.“ Entworfene Inhalte (TiTrATE-Hinweise, Knöpfe, Sätze) vom Nutzer bestätigt.
- `daten/nfa-stroke.js` Stroke nach Vorlage auf der Basis: zuoberst **Onset und Zeitfenster** (Abschnitt `akut`: Feldtyp
  `zeitpunkt` mit `uhr`; reine Zeitrechnung mit den Fenstern der Vorlage, danach „überschritten, DWI-FLAIR-Mismatch?/Penumbra?“;
  Wake-up/unklar → „zuletzt gesund gesehen“), dann NIHSS und KI Lyse; Bewusstsein/GCS unter der Ankunft, „A:“ mit Onset,
  Dauer, Verlauf; EKG nach den Befunden; Abschnitt **Kontraindikationen Lyse** per ja/nein (Liste der Vorlage,
  Gruppensätze `nein`/`ja`); Abschnitte **NIHSS** und **ABCD2** (Feldtyp `sum` mit `kurz`: nur vollständig im Brief, Summe plus
  auffällige Teile; `best: "min"` = Knopf „Übrige 0“) → Werte stehen in der **Zusfg** vor dem Freitext, Vorschau mit
  DAPT-Hinweis bei NIHSS ≤ 3 bzw. ABCD2 ≥ 4; Verlauf: CCT + CTA, cMRT, CT + CTA + CTP, cMRT-Kurzprotokoll + Perfusion,
  Gefäßdarstellung, Labor mit Hinweisen (Zeitfenster/Wake-up), Therapie-Knopf „Loading“; Prozedere: Aufnahme kardiovaskulär,
  DAPT ab morgen (Hinweis Minor Stroke/TIA), cMRT, Vaskuläre Durchuntersuchung; WV-Satz der Vorlage („Wenn negativ“).
- `daten/nfa-tloc.js` TLOC (Transient loss of consciousness) nach Vorlage auf der Basis: Bewusstsein/GCS nach den
  Vitalparametern; „A:“ mit Zeilen „- Frage: Antwort“ (Onset, Dauer, Reorientierung, Erstmalig/vorbekannt, Auslöser,
  Position/Aktivität, Trigger, Prodromi, Enuresis/Enkopresis, Systemanamnese, FA; Knöpfe aus den Klammern der Vorlage);
  Abschnitt „Hinweise auf die Ursache“: neurologisch und internistisch per ja/nein (alle „nein“ = „Keine Hinweise für
  neurologische Ursache.“/„Kein Hinweis auf internistische Ursache.“), Freitext „V.a. epileptisches Geschehen“;
  Verlauf-Hinweise Labor (Synkope/Epi), CCT, Interne; Zusfg-Knöpfe (Reflexsynkope mit Green-flags-Hinweis, orthostatisch,
  kardial, epileptisch, unklar); Prozedere: KFZ-Verbot (Text der Vorlage), Synkopenabklärung ng, EEG; ohne WV-Zeile.
- `daten/nfa-bb.js` Befundbesprechung nach Vorgabe: Satz „Pat. kommt zur Befundbesprechung, siehe eJournal NE von [ ] vom [ ].“
  (zwei Felder), Befunde per Anklicken (Liste mit Normaltexten, im Brief „Befunde:“ ↵ „> EEG: unauffällig“), Zusfg und
  Prozedere wie auf den anderen Seiten (ohne Ankunft/Vitalparameter, weil nicht vorgegeben); im Brief laut Nutzer
  „Zsfg:“ und „Proc:“ (nur auf dieser Seite).
- `daten/nfa-ks.js` Kopfschmerz, Vorlage des Nutzers **vereinfacht nach Absprache** (jede Frage nur an einer Stelle),
  Briefform wie N.VII; Ankunft/Vitalparameter („überall gleich“), Verlauf und Prozedere gemeinsam (`NMA.nfa.prozedere()`).
  Eigenanamnese: Freitext plus Zeilen „- Frage: Antwort“ mit Knöpfen, nur ausgefüllte im Brief; „Beginn“ + „Art des
  Beginns“ und „Unruhe, Rückzug“ + „Was macht Pat. während KS?“ zusammengelegt; neu „Schmerzmitteltage pro Monat“.
  **Red Flags** eigener Abschnitt, ja/nein, alle abfragen; vom Nutzer ergänzt: Trauma („unbedingt fragen“),
  Antikoagulation, Augenschmerzen, Schwangerschaft/Puerperium. Gestrichen, weil schon anderswo: Kranioautonome Zeichen,
  Meningismus, Vigilanz, Augenrötung, Onkologische Vorgeschichte, fokales Defizit – werden für die Zusammenfassung
  übernommen (Quelle enthält Normaltext = negativ, leer = offen, geändert = prüfen).
  **Zusammenfassung automatisch, laut Nutzer ohne Aufzählung**: „Red Flags alle negativ.“ (erst wenn nichts offen ist)
  bzw. „Red Flags positiv: Fieber.“ (+ „Übrige Red Flags negativ.“, wenn nichts offen). **Offenes und zu Prüfendes nur als
  Hinweis auf der Seite, nie im Brief** (gilt auch für die ja/nein-Abfrage bei N.VII). Vorschau im Abschnitt
  (Feld `vorschau`), Brieftext über `text(s, get)` (Zugriff auf andere Abschnitte).
  Status: Normaltexte des Nutzers, „Alles unauffällig“.
- `daten/nfa-n7.js` N.VII nach Vorlage des Nutzers, **eigene Briefform** (nicht `NMA.nfa.seite`):
  Überschriften ohne Doppelpunkt (Modul `colon: false`), ausgeschriebene Abschnitte (Eigenanamnese, Frühere
  Erkrankungen, Dauermedikation, Allergien, Metalle), Status in Prosa mit Knopf „Alles unauffällig“ (Modul `allDef`),
  Eigenanamnese: Symptome einzeln per ja/nein (Feldtyp `yn`, alle müssen abgefragt werden: Offenes steht als
  Warnung unter den Knöpfen, nicht im Brief); alle „nein“ ergibt die drei Sätze des Nutzers,
  „ja“ ergibt „Kopfschmerzen angegeben.“ (von Claude). „Prozedere jetzt“ der Vorlage = gemeinsamer Verlauf
  (vor der Zusammenfassung; Augen „Uhrglasverband? Augentropfen?“, HNO „Hinweise auf Zoster oticus?“ als Hinweis).
  VII-Block aus Knöpfen (Seite, Stirnast, Lidschluss, Nasolabialfalte, Mundwinkel, House-Brackmann; Felder `silent`,
  Brieftext über `text(s)`), Zusammenfassung übernimmt Seite und House-Brackmann (Knöpfe als Funktion, `deps`),
  Weitere empfohlene Maßnahmen / Erfolgte Aufklärungen. Entschieden: kein „ohne Red Flags“, „mit der Pat.“,
  kein Fallbezug „Augenast …“, „Facialisblute“ so übernehmen, „bei Kontraktion zurückbleibend“ behalten.
- `tests/run.js` – Rechen- und Textregeln; Brieftext der Formulare über `NMA.form.text` (reine Funktion),
  NFA-Briefformat und gemeinsame Basis sind abgedeckt.

## Fachliche Entscheidungen

- Kein Unterschied mehr zwischen Erstvorstellung und Verlaufskontrolle: ein Werkzeug je
  Krankheitsbild, Abschnitte nach Bedarf aufklappen.
- ALSFRS-R im Wortlaut der deutschen Selbstbewertungsskala; Frage 4 (Stufe 1), 10 und 12 wie im
  englischen Original; Schnelleingabe der 12 Werte.
- King's-Stadium **klinisch** (Regionen aus Neurostatus/ALSFRS-R vorgeschlagen, 4A/4B nach
  Indikation); Schätzung nach Balendra nur zum Vergleich. MiToS nach Chiò 2015 aus der ALSFRS-R.
- Register: nur einmalige Aufnahme (keine Verlaufsdaten); Registerliste in alter Reihenfolge.
- **NFA:** Zeitdruck ist der Maßstab: wenige Klicks, aber kein Knopf darf etwas dokumentieren, was niemand erhoben hat.
  Hinweise stehen auf der Seite, nie im Brief.
- „Vorbrief einfügen“ liest frühere Scores, Medikamente, frühere Erkrankungen, Familien- und
  Sozialanamnese aus dem letzten Brief; nichts wird überschrieben. **Für die NFA nicht gewünscht.**
- Das KIS hat **nur ein Feld** für den Brief: kein „Kopieren pro Abschnitt“.

## Offene Punkte (Erinnerungsliste)

0. **NFA N.VII prüfen lassen** (von Claude): Knöpfe „plegisch“, „ausgespart“, „Lagophthalmus“,
   „spontan herabhängend“, „keine“ bei FK/Med; Brieftext „… angegeben.“ bei bejahten Symptomen;
   Verlauf mit „> “ (Nutzer schrieb „> > “, vermutlich Zitatzeichen).

0b. **NFA Koma prüfen lassen** (von Claude): alle Befundknöpfe im Komastatus; Verlauf-Normaltexte
   „keine Akutpathologie“ (CT + CTA + CTP) und „negativ“ (Triageharn).

0c. **NFA Kopfschmerz prüfen lassen** (von Claude): Anamnese-Knöpfe (außer Kranioautonomes Syndrom, Lage/Ruhe),
   Red-Flag-Wortlaut im Brief, wo die Zusfg-Vorlage keinen hat, Satz „Red Flags positiv: …“, Schmerzmitteltage-Stufen.

0d. **NFA Lumbago prüfen lassen** (von Claude): Knöpfe bei Auslöser, Schmerzen, Schwäche, Sensibilitätsstörung;
   Restharn-Normaltext; Infusion und Restharn im Verlauf statt Prozedere; Reihenfolge FK–SS (Vorlage: Med, All, Met, FK, SS);
   Lasègue in der UE-Zeile auf Wunsch des Nutzers ergänzt.

0e. **NFA MS-Schub prüfen lassen** (von Claude): Satz „Kein Uhthoff-Phänomen, kein Fieber/Temperaturanstieg.“,
   Harnstix als eigener Verlauf-Punkt („unauffällig“), Kachel ans Ende gestellt; Vitalparameter wie überall vor „A:“.

0g. **NFA Stroke prüfen lassen** (von Claude): deutsche Kurzbeschreibungen der NIHSS-/ABCD2-Stufen, Knöpfe bei Onset,
   Dauer, Verlauf, EKG, Satz „Keine Kontraindikation für eine Lyse.“, Verlauf-Normaltexte, DAPT-Hinweis. KI-Liste vom Nutzer um
   Thrombozyten < 100.000 und BZ < 50 mg/dl ergänzt (DOAK nicht gewünscht).

0h. **NFA TLOC prüfen lassen** (von Claude): Knöpfe bei Dauer, Reorientierung, Position/Aktivität, „keiner/keine/
   unauffällig“, Sätze bei „nein“/„ja“, Zusfg-Knöpfe, Green flags als Hinweis am Knopf „V.a. Reflexsynkope“.

0i. **NFA Befundbesprechung prüfen lassen** (von Claude): Liste der Befunde (EEG, cMRT, MRT WS, CCT, CTA, Labor, Liquor,
   NLG/EMG, EP, US-HG, TTE, 24h-EKG, 24h-RR, HNO, Augen, Sonstiges) und Normaltexte, Zusfg-Knopf „Befunde unauffällig“.

0j. **NFA-Regeln prüfen lassen** (`daten/nfa-regeln.js`, alles von Claude): Grenzwerte für „bland“ (RR ab 180/110 oder unter 90,
   HF ab 120 oder unter 50, SpO2 unter 92, BZ unter 70 oder über 250, Temp ab 38,0); Zuordnung NIHSS → NST (1–2 Arm/Bein = Absinken,
   4 = KG 0, Blick 1/2 = Blickparese/Déviation conjuguée, Gesichtsfeld 2 = homonyme Hemianopsie); bei Sopor/Koma oder GCS Motor
   unter 6 bleibt alles offen, was Mitarbeit braucht; AVS-Hinweise; Leitsymptom und bejahte Schwindel-Begleitsymptome nur nach
   Bestätigung; Namen der Antikoagulantien; NST-Vigilanz neu „benommen“; Wortlaut „zuletzt gesund gesehen“.

1. **NDM-Texte prüfen lassen**: Procedere „Narkosehinweis“ und „Trigger Lähmungsattacken“ (von
   Claude entworfen).
2. Alte **DM/NDM-Registeraufnahme** (`dm-ndm-register.html`) entfernen, sobald der Nutzer zustimmt.
3. **Paket B**: Medikamenten-Schnellwahl mit Standardsignatur; Kurzstatus-Profile
   („vollständig“/„Verlauf kurz“); Tablet-Leiste unten (für die NFA fertig, für die NMA offen), größere Kraftgrad-Knöpfe.
4. **Paket C**: Zusammenfassung aus den Daten vorschlagen; Gold-Coast-Kriterien automatisch aus
   dem Neurostatus; offline nutzbar/Home-Bildschirm (noch nicht entschieden).
5. **ALS-Checkliste und Werkzeuge** überarbeiten (Checkliste zugeklappt; enthält u. a.
   „Palliativteam eingebunden“).
6. **DM-Messwerte** wie bei ALS: zeilenweise mit Klick-Knöpfen (Epworth, EKG, FVC, CK, DM2 Schmerz).
7. **NFA**: Prozedere Allgemein vom Nutzer: „Neuro ng“, „cMRT ng“. Zusfg-Knopf „Nichts“ vom Nutzer.
   Bei Allgemein prüfen lassen
   (von Claude entworfen): Knöpfe für auffällige NST-Befunde, RF-Knöpfe (aHT, DM, HLP, Nikotin, VHF,
   Adipositas), Leitsymptom-Knöpfe (Schwindel, Kopfschmerz, Rückenschmerz, Krampfanfall, Schwäche,
   Sensibilitätsstörung, Sprachstörung, Sehstörung, Bewusstseinsstörung), SA-Knöpfe (selbstständig, lebt allein, lebt mit Angehörigen, Pflegeheim), Schnellknöpfe
   „keine“/„nein“, Prozedere-Knöpfe Entlassung/Stationäre Aufnahme/HA-Kontrolle, Verlauf-Normaltexte
   („unauffällig“ bei vBGA, Labor, EKG, Liquor, EEG, HNO, Augen, Innere; CCT + CTA
   „keine Akutpathologie“, Neurochirurgie „kein neurochirurgischer Handlungsbedarf“), Re-Evaluation
   „Beschwerden gebessert/sistiert/unverändert“. Verlauf-Punkte EKG, Liquor, EEG, Neurochirurgie,
   Therapie und Re-Evaluation nach „ja“ des Nutzers ergänzt (bei Bedarf wieder entfernen).
   Kürzel laut Nutzer: Met = Metalle, SS = Schwangerschaft, SA = Sozialanamnese.
8. **NFA Epi**: Empfehlungen bei erneutem Anfall, 4. Punkt vom Nutzer ergänzt („Sollte der Pat. das
   Bewusstsein nicht wiedererlangen …“). Entschieden: CCT, MRT, Levetiracetam sind **nur Hinweise am Knopf** (Knopf-Format
   [Name, Text im Brief, Hinweis]; Hinweis sichtbar unter den Knöpfen, nicht im Brief); Brief „- CCT“, „- MRT“,
   „- Levetiracetam [Dosis]“ (letzteres von Claude). Von Claude entworfen: GCS-Beschreibungen,
   Knöpfe „ja“/„nein“, EKG „unauffällig“.
