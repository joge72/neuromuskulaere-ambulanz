/* NFA Kopfschmerz: Vorlage des Nutzers, vereinfacht nach Absprache.
 * Eigene Briefform wie N.VII (Überschriften ohne Doppelpunkt); Ankunft, Vitalparameter, Verlauf und Prozedere
 * wie auf allen NFA-Seiten. Jede Frage steht nur an einer Stelle:
 *  - Red Flags per ja/nein (alle abfragen), Zusammenfassung daraus automatisch;
 *  - Red Flags, die schon anderswo stehen, werden von dort übernommen (Tumor aus FK, Meningismus,
 *    Vigilanz, Augenrötung und fokales Defizit aus dem Status, kranioautonome Zeichen aus der Anamnese).
 * Texte wörtlich vom Nutzer (Tippfehler geglättet). Vom Nutzer ergänzt: Trauma, Antikoagulation,
 * Schmerzmitteltage pro Monat, Schwangerschaft/Puerperium, Augenschmerzen.
 * Von Claude entworfen (vom Nutzer zu prüfen): alle Anamnese-Knöpfe außer Kranioautonomes Syndrom und
 * „Lage“/„Ruhe“, Wortlaut der Red Flags im Brief, wo die Vorlage keinen hat, Satz „Red Flags positiv: …“. */
(function (root) {
  "use strict";
  const NMA = root.NMA;
  NMA.data = NMA.data || {};
  const g = (s, k) => ((s && s.f[k]) || "").trim();

  /* ---------- Eigenanamnese: Zeilen „- Frage: Antwort“, nur ausgefüllte kommen in den Brief ---------- */
  const EA = "Eigenanamnese";
  const frage = (id, l, chips, x = {}) => ({ id, type: "area", l, rows: 1, inline: true, head: EA, chips, ...x, tl: "- " + (x.tl || l) });
  const eigen = [
    { id: "ea", type: "area", l: "Eigenanamnese (Freitext)", rows: 3, teil: "anamnese.a", head: EA, nolabel: true },
    frage("typen", "Wie viele KS-Typen", ["1", "2", "mehr als 2"]),
    frage("beginn", "Beginn (wann, wie schnell)", ["schlagartig", "rasch (Minuten)", "langsam (Stunden bis Tage)"], { tl: "Beginn", offen: true }),
    frage("oft", "Wie oft", ["erstmalig", "täglich", "mehrmals pro Woche", "mehrmals pro Monat", "seltener"]),
    frage("dauer", "Wie lange anhaltend", ["Minuten", "Stunden", "Tage", "durchgehend"]),
    frage("wo", "Wo", ["holozephal", "frontal", "temporal", "okzipital", "retroorbital", "einseitig rechts", "einseitig links"]),
    frage("ausbr", "Ausbreitung", []),
    frage("char", "Schmerzcharakter", ["pulsierend", "drückend", "stechend", "dumpf", "brennend", "einschießend"]),
    { id: "nrs", type: "choice", l: "NRS", tl: "- NRS", o: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], inline: true, head: EA },
    frage("bsym", "Begleitsymptome", ["keine", "Übelkeit", "Erbrechen", "Photophobie", "Phonophobie", "Osmophobie"]),
    frage("auton", "Kranioautonomes Syndrom", ["keines", "Rötung der Konjunktiva", "Lakrimation", "Rhinorrhoe", "Nasenschleimhautschwellung", "Lidödem", "Ptosis"]),
    frage("aura", "Aura", ["keine", "visuell", "sensibel", "sprachlich", "motorisch"]),
    frage("verh", "Verhalten während KS (Unruhe, Rückzug)", ["Unruhe/Bewegungsdrang", "Rückzug/Ruhebedürfnis"], { tl: "Verhalten während KS" }),
    frage("trig", "Trigger", ["keine", "Stress", "Schlafmangel", "Alkohol", "Menstruation", "Wetter"]),
    frage("verst", "Verstärkende Faktoren", ["körperliche Aktivität", "Licht", "Lärm"]),
    frage("lind", "Lindernde Faktoren", ["Lage", "Ruhe", "Schlaf", "Dunkelheit"]),
    frage("emed", "Eingenommene Medikation", ["keine", "Paracetamol", "Ibuprofen", "Metamizol", "Diclofenac", "Triptan"]),
    frage("smt", "Schmerzmitteltage pro Monat", ["< 10", "10–14", "≥ 15"])
  ];
  const anamnese = { type: "form", id: "anamnese", title: "Anamnese", short: "Anamnese", colon: false,
    fields: NMA.nfa.ankunft().map(f => f.id === "vit" ? { ...f, inline: false } : f).concat(eigen) };

  /* ---------- Red Flags: ja/nein, alle abfragen ---------- */
  // [Schlüssel, Frage, Wort im Brief]; Wortlaut im Brief nach der Zusammenfassung der Vorlage
  const RF = [
    ["donner", "Donnerschlag", "abrupter Beginn"],
    ["erst", "Erstmaliger KS", "erstmaliger Kopfschmerz"],
    ["veraend", "Veränderter bekannter KS", "Änderung der Charakteristik früherer Kopfschmerzen"],
    ["pos", "Positionsabhängiger KS", "Lageabhängigkeit"],
    ["valsalva", "Verschlechterung bei Niesen, Husten, Anstrengung", "Aggravierung durch Husten, Niesen oder Anstrengung"],
    ["aura", "Erstmalige oder veränderte Aura", "erstmalige oder veränderte Aura"],
    ["zun", "Zunehmender KS", "zunehmender Kopfschmerz"],
    ["dauer", "Neuer Dauerkopfschmerz", "neuer Dauerkopfschmerz"],
    ["einseit", "Streng einseitiger KS", "streng einseitiger Kopfschmerz"],
    ["umschr", "Streng umschriebener KS", "streng umschriebener Kopfschmerz"],
    ["nuecht", "Nüchternerbrechen", "Nüchternerbrechen"],
    ["epi", "Epileptischer Anfall", "epileptischer Anfall"],
    ["alter", "Alter > 50", "Alter > 50"],
    ["immun", "Immunsuppression", "bekannte Immundefizienz"],
    ["ss", "Schwangerschaft/Puerperium", "Schwangerschaft/Puerperium"],
    ["neumed", "Neue Medikamente", "neue Medikamente"],
    ["bsym", "B-Symptomatik", "B-Symptomatik"],
    ["fieber", "Fieber", "Fieber"],
    ["papille", "Papillenödem", "Papillenödem"],
    ["trauma", "Trauma", "Trauma"],
    ["antikoag", "Antikoagulation", "Antikoagulation"],
    ["augen", "Augenschmerzen", "Augenschmerzen"]
  ];
  // einzeln: Alter und Papillenödem kann niemand verneinen, „Übrige nein“ lässt sie offen
  const RFELD = { id: "rf", type: "yn", l: "Red Flags (alle abfragen)", silent: true, einzeln: ["alter", "papille"], groups: [{ items: RF }] };
  const redflags = { type: "form", id: "rf", title: "Red Flags", short: "Red Flags", kind: "Anamnese", ohneBrief: true,
    intro: "Aus anderen Abschnitten übernommen: Tumorerkrankung (Frühere Erkrankungen), kranioautonome Zeichen (Anamnese), Meningismus, Vigilanz, Augenrötung und fokales Defizit (Status, Normaltext = negativ).",
    fields: [RFELD] };

  /* ---------- Frühere Erkrankungen, Medikation, Allergien, Metalle ---------- */
  const vorgeschichte = { type: "form", id: "vg", title: "Frühere Erkrankungen, Medikation, Allergien, Metalle", short: "Vorgeschichte", kind: "Anamnese", colon: false, restDef: "Übrige keine, Tumor verneint",
    fields: [
      { id: "fk", type: "area", l: "Frühere Erkrankungen", rows: 1, offen: true, def: "Tumorerkrankung verneint", defLabel: "Tumorerkrankung verneint" },
      { id: "med", type: "area", l: "Dauermedikation", rows: 1, offen: true, def: "keine", defLabel: "keine" },
      { id: "all", type: "area", l: "Allergien", rows: 1, def: "keine", defLabel: "keine" },
      { id: "met", type: "area", l: "Metalle", rows: 1, def: "keine", defLabel: "keine" }
    ] };

  /* ---------- Neurologischer Status: Normaltexte des Nutzers, „Alles unauffällig“ ---------- */
  const H = "Neurologischer Status";
  const zeile = (id, l, def, x = {}) => ({ id, type: "area", l, rows: 2, head: H, inline: true, def, ...x });
  const STATUS = {
    bew: "Pat. wach, kooperativ, bei klarem Bewusstsein, allseits gut orientiert",
    caput: "HWS frei beweglich, kein Meningismus. Aa. temporales beidseits nicht verhärtet, keine Klopfdolenz an der Kalotte, keine Rhinorrhoe oder nasale Kongestion, keine konjunktivale Injektion, keine Lakrimation, Sinus paranasales nicht klopfdolent, keine Dynamik der Kopfschmerzen bei Kieferöffnung, keine Dynamik der Schmerzen durch Stehen/Liegen, kein Hutchinson-Zeichen, kein vesikuläres Exanthem",
    hn: "Gesichtsfelder fingerperimetrisch unauffällig. Pupillen rund, mittelweit, isokor, reagieren prompt direkt und indirekt auf Licht und bei Konvergenz. Lidspalten gleich weit. Augenmotilität frei und ohne Doppelbilder, kein pathologischer Nystagmus. Augen beidseits palpatorisch nicht verhärtet bzw. keine Seitendifferenz, keine Proptosis, V: seitengleich innerviert, keine Claudicatio masticatoria, Nervenaustrittspunkte nicht druckdolent, VII seitengleich innerviert, VIII: kein pulsatiler Tinnitus, IX, X: Gaumensegel symmetrisch, Phonation und Schluckakt unauffällig. XI: Sternocleidomastoideus und Trapezius stgl. KG 5. XII: Zunge normal beweglich, keine Atrophien, kein Fibrillieren.",
    oe: "Trophik, Tonus, Kraft, Motilität und Feinmotilität unauffällig. VA: Keine Pronation, kein Absinken. FNV zielsicher. SR seitengleich mittellebhaft auslösbar. Knips und Trömner bds. negativ.",
    ue: "Trophik, Tonus, Kraft, Motilität unauffällig. PV: Kein Absinken, KHV unauffällig. SR seitengleich mittellebhaft auslösbar. Keine Pyramidenbahnzeichen.",
    gang: "Gangbild unauffällig, Romberg Stehversuch unauffällig",
    sens: "Berührung seitengleich unauffällig, keine Empfindlichkeit, Allodynie oder Dysästhesie der Kopfhaut",
    sprache: "Keine Aphasie, keine Dysarthrie"
  };
  const status = { type: "form", id: "status", title: H, short: "Status", kind: "Befund", colon: false, allDef: "Alles unauffällig",
    fields: [
      zeile("bew", "Bewusstsein", STATUS.bew, { nolabel: true, rows: 1 }),
      zeile("caput", "Caput", STATUS.caput, { rows: 3 }),
      zeile("hn", "Hirnnerven", STATUS.hn, { rows: 4 }),
      zeile("oe", "Obere Extremitäten", STATUS.oe),
      zeile("ue", "Untere Extremitäten", STATUS.ue),
      zeile("gang", "Bewegungsfähigkeit", STATUS.gang, { rows: 1 }),
      zeile("sens", "Sensibilität", STATUS.sens),
      zeile("sprache", "Sprache", STATUS.sprache, { rows: 1 })
    ] };

  /* ---------- Red Flags für die Zusammenfassung ---------- */
  // Übernommene Red Flags: nein, wenn die Quelle den Normaltext enthält; leer = offen; sonst prüfen
  const herkunft = [
    ["tumor", "Tumorerkrankung", get => { const t = g(get("vg"), "fk"); return t === "keine" ? "Tumorerkrankung verneint" : t; }, "Tumorerkrankung verneint"],   // „FK: keine“ kommt von anderen NFA-Seiten mit
    ["fokal", "neurologisches fokales Defizit", get => {   // alle Statuszeilen mit Normaltext = kein fokales Defizit
      const st = get("status"), ks = ["hn", "oe", "ue", "gang", "sens", "sprache"];
      return ks.some(k => !g(st, k)) ? "" : ks.every(k => g(st, k) === STATUS[k]) ? "ok" : "x"; }, "ok"],
    ["men", "Meningismus", get => g(get("status"), "caput"), "kein Meningismus"],
    ["vig", "Vigilanzstörung, Verwirrtheit", get => g(get("status"), "bew"), "bei klarem Bewusstsein, allseits gut orientiert"],
    ["rot", "einseitige Augenrötung", get => g(get("status"), "caput"), "keine konjunktivale Injektion"],
    ["auton", "kranioautonome Zeichen", get => g(get("anamnese"), "auton"), "keines"]
  ];
  /* Red Flags auswerten: Brief ohne Aufzählung; Offenes und zu Prüfendes nur als Hinweis auf der Seite (Wunsch des Nutzers) */
  function rfStand(get) {
    const s = get("rf") || { f: {} }, v = k => g(s, "rf:" + k);
    const nein = [], ja = [], offen = [], pruefen = [];
    RF.forEach(([k, l, w]) => (v(k) === "nein" ? nein : v(k) === "ja" ? ja : offen).push(v(k) ? w : l));
    herkunft.forEach(([, w, src, normal]) => { const t = src(get); (!t ? offen : t.includes(normal) ? nein : pruefen).push(w); });
    const fertig = !offen.length && !pruefen.length;
    // „alle negativ“ erst, wenn alles abgefragt ist; Positive stehen sofort im Brief
    const satz = ja.length ? `Red Flags positiv: ${ja.join(", ")}.` + (fertig ? " Übrige Red Flags negativ." : "") : fertig ? "Red Flags alle negativ." : "";
    return { satz, offen, pruefen };
  }
  const rfSatz = get => rfStand(get).satz;
  const rfVorschau = get => {
    const r = rfStand(get);
    return [r.satz ? "Im Brief: " + r.satz : "Im Brief noch kein Red-Flag-Satz.",
      r.pruefen.length ? "Prüfen (Text geändert): " + r.pruefen.join(", ") : "",
      r.offen.length ? "Noch nicht abgefragt: " + r.offen.join(", ") : ""].filter(Boolean).join("\n");
  };
  const zus = { type: "form", id: "zus", title: "Zusammenfassung", short: "Zusfg", kind: "Beurteilung", colon: false, deps: true,
    fields: [{ id: "zus", type: "area", l: "Zusammenfassung", rows: 3, nolabelUi: true,
      vorschau: rfVorschau,
      text: (s, get) => [rfSatz(get), g(s, "zus")].filter(Boolean).join("\n") }] };

  NMA.data.nfaKs = NMA.nfa.fertig({ id: "nfa-ks", title: "Kopfschmerz", area: NMA.nfa.area, visits: false,
    modules: [anamnese, redflags, vorgeschichte, status, NMA.nfa.verlauf(), zus, NMA.nfa.prozedere()] });
  NMA.nfa.ksRedFlags = rfSatz;   // für Tests
})(typeof window !== "undefined" ? window : globalThis);
