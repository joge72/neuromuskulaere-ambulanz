/* Notfallambulanz (NFA): gemeinsame Basis aller NFA-Seiten und die Seite „Allgemein“
 * Normaltexte wörtlich nach der Vorlage des Nutzers; die Knöpfe für auffällige Befunde und die
 * Procedere-Vorschläge hat Claude entworfen (vom Nutzer zu prüfen).
 *
 * Neue NFA-Seite: eigene Datei daten/nfa-….js mit NMA.nfa.seite({ … }) – siehe unten (Beispiel: nfa-epi.js). */
(function (root) {
  "use strict";
  const NMA = root.NMA = root.NMA || {};
  NMA.data = NMA.data || {};

  const AREA = { href: "nfa.html", label: "Notfallambulanz" };
  /* Regeln für Sammelknöpfe und Prüfhinweise stehen in daten/nfa-regeln.js; fehlt die Datei, gelten keine */
  const REGELN = () => NMA.regeln || { nst: () => ({}), nihss: () => ({}), status: { lumbago: () => ({}), n7: () => ({}) }, vorgeschichte: () => ({}), verneinen: () => "", pruefen: () => [], platzhalter: () => [] };
  /* Vitalwerte (Zahlenfelder), auch für Seiten mit eigener Briefform */
  const VITAL = () => [{ k: "rr", l: "RR", unit: "mmHg", pair: true }, { k: "hf", l: "HF", unit: "bpm" }, { k: "spo2", l: "SpO2", unit: "%" },
    { k: "bz", l: "BZ", unit: "mg/dl" }, { k: "temp", l: "Temp", unit: "°C", dec: true }];

  /* Ankunft und Vitalparameter: auf allen NFA-Seiten gleich (Wunsch des Nutzers) */
  const ANKUNFT = () => [
    { id: "kommt", type: "choice", reihe: true, l: "Pat. kommt", o: ["gehend", "sitzend", "liegend"], tpl: "Pat. kommt {}" },
    { id: "mit", type: "choice", reihe: true, l: "Ankunft", o: ["mit Rettung", "selbstständig", "alleine von zuhause"], tpl: "{}", attach: true, alone: "Pat. kommt {}" },
    { id: "begl", type: "toggle", reihe: true, l: "In Begleitung", rows: 1, tpl: "in Begleitung {}", attach: true, alone: "Pat. kommt {}" },
    { id: "vit", type: "area", l: "Vitalparameter", rows: 1, inline: true, def: "bland, siehe Triageblatt, insbesondere kein Fieber", defLabel: "bland",
      chips: ["stabil"], vals: VITAL() }];

  /* Bewusstsein und GCS (Epi, Koma): Beschreibungen der GCS-Stufen von Claude entworfen */
  const BEWUSSTSEIN = () => [
    { id: "bew", type: "choice", l: "Bewusstsein", o: ["wach", "benommen", "somnolent", "soporös", "komatös"], tpl: "Pat. {}" },
    { id: "gcs", type: "sum", l: "GCS", inline: true, tight: "bew", parts: [
      { k: "e", l: "Eyes", o: [[4, "spontan"], [3, "auf Ansprache"], [2, "auf Schmerzreiz"], [1, "keine"]] },
      { k: "v", l: "Verbal", o: [[5, "orientiert"], [4, "verwirrt"], [3, "inadäquate Worte"], [2, "unverständliche Laute"], [1, "keine"]] },
      { k: "m", l: "Motor", o: [[6, "befolgt Aufforderungen"], [5, "gezielte Abwehr"], [4, "ungezielte Abwehr"], [3, "Beugesynergismen"], [2, "Strecksynergismen"], [1, "keine"]] }
    ]}];

  /* Verlauf: Untersuchungen anklicken, je ein Textfeld; im Brief „> vBGA: unauffällig“.
   * o.verlauf: weitere Punkte, o.normal: { Schlüssel: [Knöpfe] }, o.hinweis: { Schlüssel: Hinweis am Knopf (nicht im Brief) } */
  const VERLAUF = (o = {}) => ({ type: "form", id: "verlauf", title: "Verlauf", short: "Verlauf", kind: "Befund",
    fields: [{ id: "unt", type: "picks", l: "Verlauf", nolabelUi: true, line: "> ",
      // [Schlüssel, Name, Normaltexte, Hinweis]: CCT, cMRT und Labor vom Nutzer, die übrigen Normaltexte von Claude entworfen
      o: [["vbga", "vBGA", ["unauffällig"]], ["labor", "Labor", ["keine Auffälligkeiten"]], ["ekg", "EKG", ["unauffällig"]],
        ["cct", "CCT", ["keine Akutpathologie"]], ["ccta", "CCT + CTA", ["keine Akutpathologie"]], ["cmrt", "cMRT", ["unauffällig"]],
        ["liquor", "Liquor", ["unauffällig"]], ["eeg", "EEG", ["unauffällig"]],
        ["hno", "HNO-Vorstellung", ["unauffällig"]], ["augen", "Augen-Vorstellung", ["unauffällig"]], ["innere", "Innere-Vorstellung", ["unauffällig"]],
        ["nc", "Neurochirurgie-Vorstellung", ["kein neurochirurgischer Handlungsbedarf"]]]
        .concat(o.verlauf || [], [["ther", "Therapie"],
          ["reeval", "Re-Evaluation", [["gebessert", "Beschwerden gebessert"], ["sistiert", "Beschwerden sistiert"], ["unverändert", "Beschwerden unverändert"]]]])
        .map(x => o.normal && o.normal[x[0]] ? [x[0], x[1], o.normal[x[0]].concat(x[2] || []), x[3]] : x)   // o.normal: weitere Normaltext-Knöpfe
        .map(x => o.hinweis && o.hinweis[x[0]] ? [x[0], x[1], x[2], o.hinweis[x[0]]] : x) }] });

  /* Prozedere: Knöpfe der Seite (o.proc) vor den gemeinsamen; feste letzte Zeile WV (o.wvAus: startet aus) */
  const PROZEDERE = (o = {}) => ({ type: "form", id: "proc", title: "Prozedere", short: "Prozedere", kind: "Beurteilung",
    init: st => { if (o.wvAus) st.on["nolast:proc"] = true; },
    fields: [{ id: "proc", type: "area", l: "Prozedere", rows: 4, nolabelUi: true, chipLines: true,
      chips: (o.proc || []).concat([["Neuro ng", "Vorstellung im niedergelassenen neurologischen Bereich empfohlen."], ["cMRT ng", "Durchführung einer cMRT im niedergelassenen Bereich (Zuweisung ausgehändigt)."],
        ["Entlassung", "Entlassung nach Hause."], ["Stationäre Aufnahme", "Stationäre Aufnahme."], ["HA-Kontrolle", "Kontrolle beim Hausarzt empfohlen."]]),
      lastChip: ["WV bei Bedarf", o.wv || "Jederzeit WV bei Bedarf (Persistenz/Zunahme der Beschwerden)."] }] });   // o.wv: eigener WV-Satz

  /* Alle Abschnitte einer NFA-Seite, für jede Seite neu erzeugt (o: siehe NMA.nfa.seite) */
  function basis(o) {
    /* ---------- Aufnahme und Anamnese ---------- */
    const anamnese = {
      type: "form", id: "anamnese", title: "Anamnese", short: "Anamnese",
      fields: [
        ...ANKUNFT(),
        { id: "leit", type: "area", l: "Leitsymptom", rows: 1, inline: true,
          chips: ["Schwindel", "Kopfschmerz", "Rückenschmerz", "Krampfanfall", "Schwäche", "Sensibilitätsstörung", "Sprachstörung", "Sehstörung", "Bewusstseinsstörung"] },
        { id: "onset", type: "area", l: "Onset", rows: 1, inline: true, offen: true, joinPrev: "leit", chips: ["akut", "nicht akut"] },
        { id: "a", type: "area", l: "A", head: "A", nolabel: true, rows: 4, chipLines: true, chipPrefix: "",
          chips: [["Absolute Sprachbarriere", "Absolute Sprachbarriere."], ["Relative Sprachbarriere", "Relative Sprachbarriere."]] },
        { id: "bef", type: "area", l: "Bisherige Befunde", rows: 2 }
      ]
    };

    /* ---------- Vorgeschichte: je eine Zeile ---------- */
    const kurz = (id, def, chips) => ({ id, type: "area", l: id === "fk" ? "FK" : id.charAt(0).toUpperCase() + id.slice(1), rows: 1, inline: true, def, defLabel: def, chips });
    const vorgeschichte = {
      type: "form", id: "vg", title: "FK, RF, Med, All, Met, SS, SA", short: "FK–SA", kind: "Anamnese", tight: true, restDef: "Übrige keine", sperren: get => REGELN().vorgeschichte(get),
      fields: [
        { ...kurz("fk", "keine"), l: "FK", offen: true },   // offen: Textfeld immer sichtbar, hier wird meist getippt
        { ...kurz("rf", "keine", ["aHT", "DM", "HLP", "Nikotin", "VHF", "Adipositas"]), l: "RF" },
        { ...kurz("med", "keine"), offen: true },
        { ...kurz("all", "keine bekannt"), l: "All" },
        kurz("met", "keine"),   // Metalle (MRT)
        { ...kurz("ss", "nein"), l: "SS" },   // Schwangerschaft
        { ...kurz("sa", undefined, ["selbstständig", "lebt allein", "lebt mit Angehörigen", "Pflegeheim"]), l: "SA" }   // Sozialanamnese
      ]
    };

    /* ---------- Neurostatus (NST) im Briefstil: eine Zeile je Gruppe, Befunde durch Komma getrennt ---------- */
    const S = true;   // Seitenangabe möglich
    const nst = {
      sperren: get => REGELN().nst(get),   // was der Sammelknopf nicht „unauffällig“ setzen darf
      type: "exam", style: "brief", id: "nst", title: "NST", short: "NST", textTitle: "NST", titleInline: true,
      groups: [
        { title: "Bewusstsein", prefix: "", join: ", ", items: [
          { id: "vig", l: "Vigilanz", norm: "wach", nl: "wach", abn: "{}", o: [["ben", "benommen"], ["somn", "somnolent"], ["sop", "soporös"], ["kom", "komatös"]] },
          { id: "ori", l: "Orientierung", norm: "orientiert allseits", nl: "allseits", abn: "{} desorientiert", o: [["zeit", "zeitlich"], ["ort", "örtlich"], ["sit", "situativ"], ["pers", "zur Person"]] },
          { id: "koop", l: "Kooperation", norm: "kooperativ", nl: "kooperativ", abn: "{}", o: [["eing", "eingeschränkt kooperativ"], ["nicht", "nicht kooperativ"], ["agit", "agitiert"]] }
        ]},
        { title: "HWS, Meningismus", prefix: "", join: ", ", items: [
          { id: "hws", l: "HWS", norm: "HWS frei beweglich", nl: "frei", abn: "HWS {}", o: [["eing", "schmerzhaft eingeschränkt"]] },
          { id: "men", l: "Meningismus", norm: "kein Meningismus", nl: "kein", abn: "{}", o: [["ja", "Meningismus"]] }
        ]},
        { title: "Sprache, Neglect", prefix: "", join: ", ", items: [
          { id: "aph", l: "Aphasie", norm: "keine Aphasie", nl: "keine", abn: "{}", o: [["mot", "motorische Aphasie"], ["sens", "sensorische Aphasie"], ["glob", "globale Aphasie"], ["amn", "amnestische Aphasie"]] },
          { id: "dys", l: "Dysarthrie", norm: "keine Dysarthrie", nl: "keine", abn: "{}", o: [["ja", "Dysarthrie"]] },
          { id: "neg", l: "Neglect", norm: "kein Neglect", nl: "kein", abn: "{} {s}", side: S, o: [["ja", "Neglect"]] }
        ]},
        { title: "Hirnnerven", prefix: "HN", join: ", ", items: [
          { id: "gf", l: "Gesichtsfeld", norm: "GF fp unauffällig", nl: "unauff.", abn: "GF: {} {s}", side: S, o: [["hemi", "homonyme Hemianopsie"], ["quad", "Quadrantenanopsie"]] },
          { id: "pup", l: "Pupillen", norm: "Pupillen rund, isokor, mittelweit, LR prompt bei direkter/indirekter Belichtung", abn: "Pupillen: {} {s}", side: S,
            o: [["aniso", "anisokor"], ["lrv", "LR verzögert"], ["lrf", "LR fehlend"], ["entr", "entrundet"]] },
          { id: "okulo", l: "Okulomotorik", br: true, norm: "Okulomotorik frei und konjugiert", nl: "frei", abn: "Okulomotorik: {} {s}", side: S,
            o: [["bp", "Blickparese"], ["dev", "Déviation conjuguée"], ["bbs", "Bulbusbewegungsstörung"]] },
          { id: "db", l: "Doppelbilder", norm: "keine DB", nl: "keine", abn: "{}", o: [["ja", "Doppelbilder"]] },
          { id: "nyst", l: "Nystagmus", norm: "kein path. Nystagmus", nl: "kein", abn: "{}", o: [["ja", "Nystagmus"]] },
          { id: "sensG", l: "Sensibilität Gesicht", br: true, norm: "Sensibilität im Gesicht stgl normal", nl: "normal", abn: "Sensibilität im Gesicht: {} {s}", side: S, o: [["hyp", "Hypästhesie"]] },
          { id: "fac", l: "Fazialis", norm: "kein Fazialisdefizit", nl: "kein", abn: "{} {s}", side: S, o: [["zentral", "zentrale Fazialisparese"], ["periph", "periphere Fazialisparese"]] },
          { id: "kaud", l: "Kaudale HN", norm: "kaudale HN unauff.", nl: "unauff.", abn: "kaudale HN: {}", o: [["dysph", "Dysphagie"], ["gaumen", "Gaumensegelparese"], ["zunge", "Zungendeviation"]] }
        ]},
        { title: "Obere Extremitäten", prefix: "OE", join: ", ", items: [
          { id: "trophOE", l: "Trophik", norm: "Trophik stgl unauff", nl: "unauff.", abn: "{} {s}", side: S, o: [["atr", "Atrophie"]] },
          { id: "tonOE", l: "Tonus", norm: "Tonus stgl unauff", nl: "unauff.", abn: "Tonus {} {s}", side: S, o: [["spast", "spastisch erhöht"], ["rigor", "Rigor"], ["vermin", "vermindert"]] },
          { id: "avv", l: "AVV", norm: "AVV ohne Pronieren/Absinken", nl: "unauff.", abn: "AVV: {} {s}", side: S, o: [["pron", "Pronieren"], ["abs", "Absinken"]] },
          { id: "kraftOE", l: "Kraft", norm: "Kraft allseits KG 5", nl: "KG 5", abn: "Kraft {s} {}", side: S,
            o: [["4", "KG 4"], ["3", "KG 3"], ["2", "KG 2"], ["1", "KG 1"], ["0", "KG 0"], ["prox", "proximal betont"], ["dist", "distal betont"]] },
          { id: "fnv", l: "FNV", norm: "FNV bds zielsicher", nl: "zielsicher", abn: "FNV: {} {s}", side: S, o: [["dysm", "dysmetrisch"], ["int", "Intentionstremor"], ["par", "paresebedingt nicht verwertbar"]] },
          { id: "diado", l: "Diadochokinese", norm: "Eudiadochokinese bds", nl: "unauff.", abn: "{} {s}", side: S, o: [["dys", "Dysdiadochokinese"]] },
          { id: "fein", l: "Feinmotilität", norm: "Feinmotilität unauff", nl: "unauff.", abn: "Feinmotilität {} {s}", side: S, o: [["gest", "gestört"]] },
          { id: "merOE", l: "MER", norm: "MER stgl mlh", nl: "stgl mlh", abn: "MER {} {s}", side: S, o: [["gest", "gesteigert"], ["abg", "abgeschwächt"], ["erl", "erloschen"]] },
          { id: "pyrOE", l: "Knips/Trömner", norm: "Knips/Trömner bds neg", nl: "neg", abn: "{} {s}", side: S, o: [["pos", "Knips/Trömner positiv"]] }
        ]},
        { title: "Untere Extremitäten", prefix: "UE", join: ", ", items: [
          { id: "trophUE", l: "Trophik", norm: "Trophik stgl unauff", nl: "unauff.", abn: "{} {s}", side: S, o: [["atr", "Atrophie"]] },
          { id: "tonUE", l: "Tonus", norm: "Tonus stgl unauff", nl: "unauff.", abn: "Tonus {} {s}", side: S, o: [["spast", "spastisch erhöht"], ["rigor", "Rigor"], ["vermin", "vermindert"]] },
          { id: "pv", l: "PV", norm: "PV ohne Absinken", nl: "unauff.", abn: "PV: {} {s}", side: S, o: [["abs", "Absinken"]] },
          { id: "kraftUE", l: "Kraft", norm: "Kraft allseits KG 5", nl: "KG 5", abn: "Kraft {s} {}", side: S,
            o: [["4", "KG 4"], ["3", "KG 3"], ["2", "KG 2"], ["1", "KG 1"], ["0", "KG 0"], ["prox", "proximal betont"], ["dist", "distal betont"]] },
          { id: "khv", l: "KHV", norm: "KHV bds zielsicher", nl: "zielsicher", abn: "KHV: {} {s}", side: S, o: [["dysm", "dysmetrisch"], ["par", "paresebedingt nicht verwertbar"]] },
          { id: "merUE", l: "MER", norm: "MER stgl mlh", nl: "stgl mlh", abn: "MER {} {s}", side: S, o: [["gest", "gesteigert"], ["abg", "abgeschwächt"], ["erl", "erloschen"]] },
          { id: "lasegue", l: "Lasègue", norm: "Lasègue bds neg", nl: "neg", abn: "{} {s}", side: S, o: [["pos", "Lasègue positiv"]] },
          { id: "bab", l: "Babinski", norm: "Babinski bds neg", nl: "neg", abn: "{} {s}", side: S, o: [["pos", "Babinski positiv"]] }
        ]},
        { title: "Sensibilität", prefix: "Sensibilität", join: ", ", items: [
          { id: "sens", l: "Sensibilität", norm: "für feine Berührung stgl unauffällig", nl: "unauff.", abn: "{} {s}", side: S,
            o: [["hyp", "Hypästhesie"], ["hemi", "Hemihypästhesie"], ["dys", "Dysästhesie"], ["pall", "Pallhypästhesie"]] }
        ]},
        { title: "Bewegungsfähigkeit", prefix: "Bewegungsfähigkeit", join: ", ", items: [
          { id: "gangbild", l: "Gangbild", norm: "Gangbild unauff", nl: "unauff.", abn: "Gangbild {}", o: [["atakt", "ataktisch"], ["hemi", "hemiparetisch"], ["klein", "kleinschrittig"], ["breit", "breitbasig"], ["np", "nicht prüfbar"]] },
          { id: "romberg", l: "Romberg/UTV", norm: "Romberg/UTV ohne gerichtete Zug-/Falltendenz", nl: "unauff.", abn: "Romberg/UTV: {} {s}", side: S,
            o: [["zug", "gerichtete Zug-/Falltendenz"], ["schw", "ungerichtetes Schwanken"], ["np", "nicht prüfbar"]] },
          { id: "strich", l: "Strichgang", norm: "Strichgang sicher", nl: "sicher", abn: "Strichgang {}", o: [["uns", "unsicher"], ["nm", "nicht möglich"]] },
          { id: "zf", l: "Zehenballen-/Fersengang", norm: "Zehenballen-/Fersengang demonstrierbar", nl: "demonstrierbar", abn: "{} {s}", side: S,
            o: [["z", "Zehenballengang erschwert"], ["f", "Fersengang erschwert"]] }
        ]}
      ]
    };

    const verlauf = VERLAUF(o);

    /* ---------- Zusammenfassung und Procedere ---------- */
    const zus = { type: "form", id: "zus", title: "Zusammenfassung", short: "Zusfg", kind: "Beurteilung",
      fields: [{ id: "zus", type: "area", l: "Zusfg", rows: 4, nolabelUi: true, chipLines: true, chipPrefix: "",
        chips: (o.zus || []).concat([["Nichts", "Kein fokal neurologisches Defizit, kein akuter neurologischer Handlungsbedarf."]]) }] };
    const proc = PROZEDERE(o);

    return [anamnese, vorgeschichte, nst, verlauf, zus, proc];
  }

  /* Eine NFA-Seite aus der gemeinsamen Basis (Aufbau wie Allgemein):
   *   o.extra:   [[nach Abschnitt, Abschnitt], …] eigene Abschnitte, z. B. [["nst", nihss]]
   *   o.felder:  [[nach Feld, Feld], …] eigene Felder in den Abschnitten der Basis (der Reihe nach verketten)
   *   o.ohne:    Felder der Basis, die fehlen (Feld-ID; „unt:ekg“ = Untersuchung EKG im Verlauf)
   *   o.aendern: { Feld-ID: { Eigenschaften } }, z. B. andere Beschriftung
   *   o.verlauf: weitere Untersuchungen im Verlauf [Schlüssel, Name, Normaltexte], vor Therapie/Re-Evaluation
   *   o.zus, o.proc: weitere Knöpfe [Knopfname, Text], vor den allgemeinen
   *   o.wvAus:   „Jederzeit WV bei Bedarf …“ startet abgewählt */
  /* Alle NFA-Seiten in der Reihenfolge der Übersicht (nfa.html). Jede nfa-….html lädt alle Datendateien, damit man das
   * Krankheitsbild wechseln kann, ohne die Eingaben zu verlieren. */
  const SEITEN = [["nfa-allgemein", "Allgemein", "nfaAllgemein"], ["nfa-epi", "Epi", "nfaEpi"], ["nfa-n7", "N.VII", "nfaN7"], ["nfa-koma", "Koma", "nfaKoma"], ["nfa-ks", "Kopfschmerz", "nfaKs"],
    ["nfa-lumbago", "Lumbago", "nfaLumbago"], ["nfa-schwindel", "Schwindel", "nfaSchwindel"], ["nfa-stroke", "Stroke", "nfaStroke"], ["nfa-bb", "Befundbesprechung", "nfaBb"], ["nfa-ms", "MS-Schub", "nfaMs"], ["nfa-tloc", "TLOC", "nfaTloc"]];

  /* Was alle NFA-Seiten gemeinsam haben, auch die mit eigener Briefform (N.VII, Kopfschmerz) */
  const FERTIG = page => {
    page.nfa = true;
    page.wechsel = () => SEITEN.map(([id, title, key]) => ({ id, title, href: id + ".html", def: NMA.data[key] }));
    page.verneinen = (get, k) => REGELN().verneinen(get, k);
    page.pruefen = get => REGELN().pruefen(page, get);
    page.platzhalter = t => REGELN().platzhalter(t);
    return page;
  };

  NMA.nfa = {
    area: AREA, vital: VITAL, ankunft: ANKUNFT, verlauf: VERLAUF, bewusstsein: BEWUSSTSEIN, prozedere: PROZEDERE, fertig: FERTIG, regeln: REGELN, seiten: SEITEN,
    seite(o) {
      const modules = basis(o), ohne = o.ohne || [];
      modules.forEach(m => {
        if (!m.fields) return;
        m.fields = m.fields.filter(f => !ohne.includes(f.id))
          .map(f => f.type === "picks" ? { ...f, o: f.o.filter(([k]) => !ohne.includes(`${f.id}:${k}`)) } : f)
          .map(f => o.aendern && o.aendern[f.id] ? { ...f, ...o.aendern[f.id] } : f);
      });
      // eigene Felder direkt nach dem genannten Feld; Bezug kann auch ein zuvor eingefügtes Feld sein
      (o.felder || []).forEach(([ref, f]) => {
        const m = modules.find(x => x.fields && x.fields.some(y => y.id === ref));
        if (!m) throw new Error(`NFA ${o.id}: Feld „${ref}“ nicht gefunden`);
        m.fields.splice(m.fields.findIndex(y => y.id === ref) + 1, 0, f);
      });
      // Überschrift der Vorgeschichte nennt nur, was die Seite abfragt („FK, Med, All, Met, SS“, kurz „FK–SS“)
      const vg = modules.find(m => m.id === "vg");
      if (vg) { const n = vg.fields.map(f => f.tl || f.l); vg.title = n.join(", "); vg.short = `${n[0]}–${n[n.length - 1]}`; }
      // eigene Abschnitte; mehrere nach demselben Abschnitt bleiben in ihrer Reihenfolge
      const nach = {};
      (o.extra || []).forEach(([ref, m]) => {
        const i = modules.findIndex(x => x.id === (nach[ref] || ref));
        if (i < 0) throw new Error(`NFA ${o.id}: Abschnitt „${ref}“ nicht gefunden`);
        modules.splice(i + 1, 0, m);
        nach[ref] = m.id;
      });
      return FERTIG({ id: o.id, title: o.title, area: AREA, visits: false, modules });
    }
  };

  NMA.data.nfaAllgemein = NMA.nfa.seite({ id: "nfa-allgemein", title: "Allgemein" });
})(typeof window !== "undefined" ? window : globalThis);
