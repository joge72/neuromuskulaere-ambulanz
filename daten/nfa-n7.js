/* NFA N.VII (periphere Fazialisparese): eigene Briefform nach Vorlage des Nutzers
 * (Überschriften ohne Doppelpunkt, ausgeschriebene Abschnitte, Status in Prosa mit VII-Block).
 * Texte wörtlich vom Nutzer (Tippfehler geglättet). Von Claude entworfen (vom Nutzer zu prüfen):
 * Knopfnamen, Knöpfe „keine“, VII-Knöpfe „plegisch“, „ausgespart“, „Lagophthalmus“, „spontan herabhängend“,
 * „bei Kontraktion zurückbleibend“ (vom Nutzer bestätigt), Platzhalter [Datum], ja/nein-Brieftext „… angegeben.“ */
(function (root) {
  "use strict";
  const NMA = root.NMA;
  NMA.data = NMA.data || {};
  const g = (s, k) => (s.f[k] || "").trim();

  /* ---------- Anamnese: Ankunft und Vitalparameter wie auf allen NFA-Seiten, Symptome per ja/nein ---------- */
  const SYMPT = { id: "sym", type: "yn", l: "Symptome (alle abfragen)", silent: true, groups: [
    { items: [["sm", "Sensomotorische Defizite", "Weitere subjektive sensomotorische Defizite"], ["ks", "Kopfschmerzen"], ["schw", "Schwindel"], ["cerv", "Cervikalgie"], ["db", "Doppelbilder"]] },
    { items: [["zecke", "Zeckenbisse"], ["ery", "Erytheme"]] },
    { items: [["tin", "Tinnitus"], ["hoer", "Hörminderung"], ["ot", "Otalgie"]] }] };
  const anamnese = { type: "form", id: "anamnese", title: "Anamnese", short: "Anamnese", colon: false,
    fields: NMA.nfa.ankunft().map(f => f.id === "vit" ? { ...f, inline: false } : f).concat([
      { id: "ea", type: "area", l: "Eigenanamnese", rows: 3, teil: "anamnese.a",
        text: s => [(s.f.ea || "").trim(), NMA.form.ynText(SYMPT, s)].filter(Boolean).join("\n") },
      SYMPT]) };

  const vorgeschichte = { type: "form", id: "vg", title: "Frühere Erkrankungen, Medikation, Allergien, Metalle", short: "Vorgeschichte", kind: "Anamnese", colon: false, restDef: "Übrige keine",
    fields: [
      { id: "fk", type: "area", l: "Frühere Erkrankungen", rows: 1, offen: true, def: "keine", defLabel: "keine" },
      { id: "med", type: "area", l: "Dauermedikation", rows: 1, offen: true, def: "keine", defLabel: "keine" },
      { id: "all", type: "area", l: "Allergien", rows: 1, def: "keine", defLabel: "keine" },
      { id: "met", type: "area", l: "Metalle", rows: 1, def: "keine", defLabel: "keine" }
    ] };

  /* ---------- Neurologischer Status: Zeilen mit Normaltext; VII-Block aus Knöpfen ---------- */
  const H = "Neurologischer Status";
  const zeile = (id, l, def, x = {}) => ({ id, type: "area", l, rows: 2, head: H, inline: true, def, ...x });
  const vii = s => {
    const z = [["stirn", "Stirnast"], ["lid", "Lidschluss"], ["nlf", "Nasolabialfalte"], ["mw", "Mundwinkel"], ["hb", "House Brackmann"]]
      .filter(([k]) => g(s, k)).map(([k, l]) => `- ${l}: ${g(s, k)}`);
    const seite = g(s, "seite");
    if (!seite && !z.length) return "";
    const betroffen = `${seite || "[Seite]"}:` + (z.length ? "\n" + z.join("\n") : "");
    const zeilen = seite === "rechts" ? [betroffen, "links: unauffällig"] : seite === "links" ? ["rechts: unauffällig", betroffen] : [betroffen];
    return "VII:\n" + zeilen.join("\n");
  };
  const status = { type: "form", id: "status", title: H, short: "Status", kind: "Befund", colon: false, allDef: "Alles unauffällig", sperren: get => NMA.nfa.regeln().status.n7(get),
    fields: [
      zeile("bew", "Bewusstsein", "Pat. wach, kooperativ, bei klarem Bewusstsein, allseits gut orientiert", { nolabel: true, rows: 1 }),
      zeile("caput", "Caput", "HWS frei beweglich, kein Meningismus. Keine Schwellung an den Wangen (grobklinisch keine Hinweise auf Parotisschwellung). Keine Bläschen retroaurikulär oder an der Ohrmuschel"),
      zeile("hn", "Hirnnerven", "Gesichtsfelder fingerperimetrisch unauffällig. Pupillen rund, mittelweit, isokor, reagieren prompt direkt und indirekt auf Licht und bei Konvergenz. Lidspalten gleich weit. Augenmotilität frei, kein pathologischer Nystagmus. V seitengleich innerviert."),
      { id: "seite", type: "choice", l: "VII betroffen", o: ["rechts", "links"], head: H, nolabel: true, inline: true, text: vii },
      { id: "stirn", type: "area", l: "Stirnast", rows: 1, inline: true, silent: true, chips: ["paretisch", "plegisch", "ausgespart"] },
      { id: "lid", type: "area", l: "Lidschluss", rows: 1, inline: true, silent: true, chips: ["signe de cils", "Bell Phänomen", "Lagophthalmus"] },
      { id: "nlf", type: "area", l: "Nasolabialfalte", rows: 1, inline: true, silent: true, chips: ["verstrichen"] },
      { id: "mw", type: "area", l: "Mundwinkel", rows: 1, inline: true, silent: true, chips: ["spontan nicht herabhängend", "spontan herabhängend", "bei Kontraktion zurückbleibend"] },
      { id: "hb", type: "choice", l: "House Brackmann", o: ["I", "II", "III", "IV", "V", "VI"], inline: true, silent: true },
      zeile("n8", "VIII–XII", "VIII: Weber mittig, Rinne bds. positiv, IX, X: Gaumensegel symmetrisch, Phonation und Schluckakt unauffällig. XI: Sternocleidomastoideus und Trapezius stgl. KG 5. XII: Zunge normal beweglich, keine Atrophien, kein Fibrillieren.", { nolabel: true }),
      zeile("oe", "Obere Extremitäten", "Trophik, Tonus, Kraft, Motilität und Feinmotilität unauffällig. VA: Keine Pronation, kein Absinken. Eudiadochokinese. FNV zielsicher. SR seitengleich mittellebhaft auslösbar."),
      zeile("ue", "Untere Extremitäten", "Trophik, Tonus, Kraft, Motilität unauffällig. PV: Kein Absinken, SR seitengleich mittellebhaft auslösbar. Keine Pyramidenbahnzeichen."),
      zeile("gang", "Bewegungsfähigkeit", "Gangbild unauffällig, Romberg Stehversuch unauffällig"),
      zeile("sens", "Sensibilität", "allseits unauffällig für Berührung", { rows: 1, chipLines: true, chipPrefix: "", chips: [
        ["hemifazial rechts", "Hemifazial rechts: [XY], ansonsten allseits unauffällig für Berührung"],
        ["hemifazial links", "Hemifazial links: [XY], ansonsten allseits unauffällig für Berührung"]] }),
      zeile("sprache", "Sprache", "Keine Aphasie, keine Dysarthrie", { rows: 1 })
    ] };

  /* ---------- Zusammenfassung (Seite und House-Brackmann aus dem Status) ---------- */
  const zus = { type: "form", id: "zus", title: "Zusammenfassung", short: "Zusfg", kind: "Beurteilung", colon: false, deps: true,
    fields: [{ id: "zus", type: "area", l: "Zusammenfassung", rows: 3, nolabelUi: true, chipLines: true, chipPrefix: "",
      chips: st => { const s = st("status") || { f: {} };
        return [["Periphere Facialisparese", `Periphere Facialisparese ${g(s, "seite") || "[rechts/links]"} (House-Brackmann ${g(s, "hb") || "[ ]"})`]]; } }] };

  /* ---------- Prozedere, Empfehlungen, Aufklärungen ---------- */
  const liste = (id, l, chips) => ({ id, type: "area", l, rows: 3, chipLines: true, chips });
  /* Verlauf wie auf allen NFA-Seiten („Prozedere jetzt“ der Vorlage), Hinweise am Knopf */
  const verlauf = NMA.nfa.verlauf({ hinweis: { augen: "Uhrglasverband? Augentropfen?", hno: "Hinweise auf Zoster oticus?" } });

  const proc = { type: "form", id: "proc", title: "Empfehlungen und Aufklärung", short: "Prozedere", kind: "Beurteilung", colon: false,
    fields: [
      liste("weiter", "Weitere empfohlene Maßnahmen", [
        ["Prednisolon", "Prednisolon p.o. 25mg 2-0-0-0 für 10 Tage"],
        ["Pantoloc", "Pantoloc 40mg 1-0-0-0 für 10 Tage"],
        ["Facialisblut", "Facialisblute am [Datum] an der Ambulanz der Neurologie, Leitstelle 6A (Zuweisung ausgehändigt)"],
        ["Facialis-NLG", "Facialis-Nervenleitgeschwindigkeitsmessung zur Prognoseabschätzung sowie klinische Kontrolle und Befundbesprechung am [Datum] an der Ambulanz der Neurologie, Leitstelle 6A (Zuweisung ausgehändigt)"],
        ["Gesichtsübungen", "Übungen der Gesichtsmuskeln durchführen"]]),
      liste("aufkl", "Erfolgte Aufklärungen", [
        ["Prognose", "über Prognose aufgeklärt: beginnende Remission in 4-6 Wochen (85%), Rezidive selten"],
        ["Lumbalpunktion", "mit der Pat. wird die Möglichkeit einer Lumbalpunktion und die Indikation besprochen (sicherer Ausschluss einer infektiösen Genese), dies ist zum jetzigen Zeitpunkt nicht gewünscht"],
        ["Cortison", "wurde aufgeklärt, dass es unter Cortison im Falle einer infektiösen Genese zur Verschlechterung kommen könnte – in diesem Fall (insbesondere wenn die andere Gesichtshälfte oder die Extremitäten involviert sind) jederzeit niederschwellig wiederkommen."],
        ["Schlaganfall", "Es wurde ebenso besprochen, dass ein Schlaganfall nicht sicher ausgeschlossen werden kann ohne Bildgebung, angesichts der langsam progredienten Genese aber unwahrscheinlich. Sollten jedoch andere Beschwerden auftreten (Visusverlust, Extremitätenlähmung, Sprachstörung etc.): sofort ein Krankenhaus aufsuchen."]])
    ] };

  NMA.data.nfaN7 = NMA.nfa.fertig({ id: "nfa-n7", title: "N.VII", area: NMA.nfa.area, visits: false,
    modules: [anamnese, vorgeschichte, status, verlauf, zus, proc] });
})(typeof window !== "undefined" ? window : globalThis);
