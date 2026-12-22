/* NFA TLOC (Transient loss of consciousness): Vorlage des Nutzers auf der gemeinsamen Basis (daten/nfa.js)
 * Regeln wie bei den anderen NFA-Seiten: Untersuchungen in der NFA stehen im Verlauf, Indikationen als Hinweis am Knopf;
 * Hinweise auf neurologische bzw. internistische Ursache per ja/nein (alle abfragen), Offenes nur auf der Seite.
 * Texte wörtlich vom Nutzer (Tippfehler geglättet). Von Claude entworfen (vom Nutzer zu prüfen): Knöpfe bei Dauer,
 * Reorientierung, Position/Aktivität, „keiner/keine/unauffällig“, Sätze bei „nein“/„ja“, Zusfg-Knöpfe. */
(function (root) {
  "use strict";
  const NMA = root.NMA;
  const zeile = (id, l, x = {}) => ({ id, type: "area", l, rows: 1, inline: true, head: "A", ...x, tl: "- " + (x.tl || l) });

  /* ---------- Anamnese: Bewusstsein/GCS unter den Vitalparametern, A-Zeilen „- Frage: Antwort“ ---------- */
  const [bew, gcs] = NMA.nfa.bewusstsein();
  const a = [
    zeile("onset", "Onset", { offen: true, chips: ["akut", "nicht akut"] }),
    zeile("dauer", "Dauer", { chips: ["Sekunden", "< 1 min", "1–2 min", "> 2 min"] }),
    zeile("reori", "Reorientierung", { chips: ["sofort", "verzögert (> 1–2 min)"] }),
    { id: "erst", type: "choice", l: "Erstmalig oder vorbekannt", tl: "- Erstmalig oder vorbekannt", o: ["erstmalig", "vorbekannt"], inline: true, head: "A" },
    zeile("ausl", "Auslöser"),
    zeile("pos", "Position/Aktivität", { chips: ["liegend", "sitzend", "stehend", "beim Aufstehen", "unter Belastung", "im Schlaf"] }),
    zeile("trig", "Trigger", { chips: ["keiner", "Schmerz", "Miktion", "Emotion", "Hitze", "Infekt", "Essen", "Medikament/Noxe"] }),
    zeile("prod", "Prodromi", { chips: ["keine", "Schwindel", "Schwitzen", "Sehstörung", "Hörstörung", "Nausea/Vomitus", "epigastrischer/thorakaler Druck", "Dyspnoe", "Palpitationen", "Aura", "KS"] }),
    zeile("enur", "Enuresis, Enkopresis", { chips: ["keine", "Enuresis", "Enkopresis"] }),
    zeile("sys", "Systemanamnese", { chips: ["unauffällig", "Belastungsdyspnoe", "Leistungsminderung", "Schwindel", "Herzinsuffizienz"] }),
    zeile("fa", "FA", { chips: ["unauffällig", "plötzlicher Herztod", "PM/ICD", "CMP", "Thrombophilie/LE"] })
  ];

  /* ---------- Hinweise auf die Ursache: ja/nein, eigener Absatz ---------- */
  const neuro = { id: "neuro", type: "yn", l: "Hinweise für neurologische Ursache (alle abfragen)", nolabel: true, einzeln: ["lak"], groups: [{   // lak: Laborwert, nicht mit „Übrige nein“
    items: [["ks", "Neuer KS", "neuer KS"], ["fokal", "Fokal-neurologische Defizite", "fokal-neurologische Defizite"], ["zunge", "Zungenbiss lateral"],
      ["schlaf", "Anfall schlafend, liegend", "Anfall schlafend/liegend"], ["aura", "Prodromale Aura", "prodromale Aura"], ["postikt", "Postiktale Desorientiertheit > 1–2 min", "postiktale Desorientiertheit > 1–2 min"],
      ["alk", "Alkohol(entzug)"], ["fieber", "Fieber/Infekt"], ["sht", "St.p. SHT"], ["mening", "St.p. Meningitis/Enzephalitis"], ["stroke", "St.p. Stroke"],
      ["struk", "Strukturelle Hirnschädigung", "strukturelle Hirnschädigung"], ["lak", "Laktat/CK erhöht"]],
    nein: "Keine Hinweise für neurologische Ursache.", ja: "Hinweise für neurologische Ursache: {}." }] };
  neuro.text = s => NMA.form.ynText(neuro, s);
  const intern = { id: "intern", type: "yn", l: "V.a. internistische Ursache (kardial vs. orthostatisch)", nolabel: true, groups: [{
    items: [["prod", "Prodromi (Schwarzwerden)", "Prodromi (Schwarzwerden)"], ["herz", "Herzrasen"], ["dysp", "Dyspnoe"], ["thorax", "Thoraxschmerz"]],
    nein: "Kein Hinweis auf internistische Ursache.", ja: "V.a. internistische Ursache: {}." }] };
  intern.text = s => NMA.form.ynText(intern, s);
  const ursache = { type: "form", id: "ursache", title: "Hinweise auf die Ursache", short: "Ursache", kind: "Anamnese",
    fields: [neuro, intern, { id: "epi", type: "area", l: "V.a. epileptisches Geschehen", rows: 1, inline: true }] };

  /* ---------- Zusfg: häufige Einordnungen; Green flags als Hinweis ---------- */
  const zus = [
    ["V.a. Reflexsynkope", "V.a. Reflexsynkope.", "Green flags: Reflexsynkope durch Trigger Emotionen, Schmerz, autonome Insuffizienz, Hyper-/Hypotonie"],
    ["V.a. orthostatische Synkope", "V.a. orthostatische Synkope."],
    ["V.a. kardiale Synkope", "V.a. kardiale Synkope."],
    ["V.a. epileptischen Anfall", "V.a. epileptischen Anfall."],
    ["Unklare Genese", "TLOC unklarer Genese."]
  ];

  NMA.data.nfaTloc = NMA.nfa.seite({
    id: "nfa-tloc", title: "TLOC",
    ohne: ["leit", "onset"],
    felder: [["vit", bew], ["bew", gcs], ["a", a[0]]].concat(a.slice(1).map((f, i) => [a[i].id, f])),
    hinweis: {
      labor: "Synkope: Labor 330, ggf. TropT, D-Dimer, BNP; Epi: Labor 330 (Hb) + TnT, BNP, BGA",
      cct: "bei Kopftrauma, erstmaligem Anfall (falls nicht weitere Symptome wie KS, Sehstörung etc. V.a. SVT)",
      innere: "bei Synkope"
    },
    zus,
    proc: [
      ["KFZ-Verbot", "Bis zum Abschluss der Abklärung darf aufgrund der noch unklaren Ätiologie der Episoden mit Bewusstseinsverlust (internist. bedingt? epilept?) kein KFZ gelenkt werden. Evaluation der Fahrtauglichkeit nach Einlangen der Befunde und ärztl. Besprechung. Pat. wurde diesbezgl. aufgeklärt."],
      ["Synkopenabklärung ng", "Synkopenabklärung (24h-RR, 24h-EKG, TTE, US-HG, Schellong) beim ng. FÄ/FA für Innere Medizin", "bei Synkope"],
      ["EEG", "Zw EEG ad 6A Neurologie, danach Befundbesprechung, ggf. Zuweisung Schädel-MRT", "bei Epi"]
    ],
    wvAus: true,
    extra: [["anamnese", ursache]]
  });
})(typeof window !== "undefined" ? window : globalThis);
