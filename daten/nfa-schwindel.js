/* NFA Schwindel: Vorlage des Nutzers auf der gemeinsamen Basis (daten/nfa.js), mit den vereinbarten Verbesserungen:
 * Zeitverlauf nach TiTrATE mit Hinweis je Auswahl, Begleitsymptome und internistische Zeichen per ja/nein,
 * vestibulärer Status (HINTS, Lagerungsproben) im NST, Untersuchungen im Verlauf (Indikationen als Hinweis),
 * Befreiungsmanöver, Zusfg-Knöpfe für häufige Diagnosen, eigener WV-Satz, ambulante Abklärung.
 * Texte wörtlich vom Nutzer (Tippfehler geglättet). Von Claude entworfen und vom Nutzer bestätigt („passt“):
 * TiTrATE-Hinweise, Knöpfe bei Dauer und „kein Auslöser“, Sätze bei „nein“, Befundknöpfe im vestibulären Status,
 * Befreiungsmanöver- und Diagnose-Knöpfe. */
(function (root) {
  "use strict";
  const NMA = root.NMA;
  const zeile = (id, l, x = {}) => ({ id, type: "area", l, rows: 1, inline: true, head: "A", ...x });

  /* ---------- A: Zeitverlauf (TiTrATE), Auslöser, Qualität ---------- */
  const ZEIT = {
    "akut anhaltend (AVS)": "HINTS durchführen (KIT, Nystagmus, Skew). Cave: unauffälliger KIT beim AVS ist ein zentrales Zeichen. HINTS nicht sicher peripher: cMRT inkl. MRA/TOF.",
    "episodisch getriggert": "Lagerungsproben (Dix-Hallpike, Supine roll); orthostatische Ursache bedenken (Schellong).",
    "episodisch spontan": "DD vestibuläre Migräne, M. Menière, vertebrobasiläre TIA, kardiale Ursache.",
    "chronisch": "DD PNP, Hypothyreose, phobischer Schwankschwindel, bilaterale Vestibulopathie, Medikamente."
  };
  const yn = { id: "bsym", type: "yn", l: "Begleitsymptome (alle abfragen)", head: "A", nolabel: true, groups: [
    { items: [["db", "Doppelbilder/Sehstörung"], ["spr", "Sprechstörung"], ["schl", "Schluckstörung"], ["mot", "Motorische Schwäche", "motorische Schwäche"],
      ["sens", "Gefühlsstörung"], ["ung", "Ungeschicklichkeit"], ["anf", "Krampfanfälle"]], nein: "Kein neurologisches Defizit." },
    { items: [["hoer", "Hörminderung"], ["tin", "Tinnitus"], ["ohr", "Ohrdruck"]], nein: "Keine Hörminderung, kein Tinnitus, kein Ohrdruck." },
    { items: [["ks", "Kopfschmerz (ICB?)", "Kopfschmerz"], ["nacken", "Nackenschmerz (Dissektion?)", "Nackenschmerz"], ["trauma", "Trauma"]], nein: "Kein Kopf-/Nackenschmerz, kein Trauma." },
    { items: [["fieber", "Fieber/Infekt"]], nein: "Kein Fieber/Infekt." },
    { items: [["prod", "Prodromi (Schwarzwerden)", "Prodromi"], ["herz", "Herzrasen"], ["dysp", "Dyspnoe"], ["thorax", "Thoraxschmerz"], ["bewl", "Bewusstlosigkeit"]],
      nein: "Kein Hinweis auf internistische Ursache." }] };
  yn.text = s => NMA.form.ynText(yn, s);
  const a = [
    { id: "zeit", type: "choice", l: "Zeitverlauf", o: Object.keys(ZEIT), hinw: ZEIT, inline: true, head: "A" },
    zeile("dauer", "Dauer", { chips: ["Sekunden", "Minuten", "Stunden", "Tage", "anhaltend"] }),
    zeile("ausl", "Auslöser", { chips: ["Kopfposition", "Aufstehen", "Lagewechsel", "kein Auslöser"] }),
    zeile("qual", "Qualität", { chips: ["drehend", "schwankend", "unsystematisch"] }),
    { id: "erst", type: "choice", l: "Erstmalig oder vorbekannt", tl: "Auftreten", o: ["erstmalig", "vorbekannt"], inline: true, head: "A" },
    zeile("veg", "Vegetativ", { chips: ["keine", "Übelkeit", "Erbrechen"] }),
    yn
  ];

  /* ---------- Vestibulärer Status: zwei Zeilen nach den Hirnnerven ----------
   * einzeln: Der Sammelknopf des NST füllt diese Gruppen nie, denn sie werden nicht bei jedem geprüft, und ein
   * unauffälliger KIT ist beim AVS ein zentrales Zeichen. Jede Gruppe hat einen eigenen Knopf „Geprüft, unauffällig“. */
  const S = true;
  const vestibulaer = [
    { title: "Vestibulär (HINTS)", prefix: "", join: ", ", einzeln: true, items: [
      { id: "kit", l: "KIT", norm: "KIT neg bds", nl: "neg", abn: "KIT {} {s}", side: S, o: [["path", "pathologisch"]] },
      { id: "vors", l: "VOR-Suppression", norm: "VOR Suppression oB", nl: "oB", abn: "VOR-Suppression {}", o: [["gest", "gestört"]] },
      { id: "sakk", l: "Sakkaden", norm: "Sakkaden: regelrecht", nl: "regelrecht", abn: "Sakkaden: {}", o: [["hypo", "hypometrisch"], ["hyper", "hypermetrisch"], ["verl", "verlangsamt"]] },
      { id: "folge", l: "Blickfolge", norm: "Blickfolge: glatt", nl: "glatt", abn: "Blickfolge: {}", o: [["sakk", "sakkadiert"]] },
      { id: "spny", l: "Spontannystagmus", norm: "Kein SpNy (unter Frenzelbrille, nach Kopfschütteln)", nl: "kein", abn: "{}",
        o: [["r", "SpNy horizontal nach rechts schlagend"], ["l", "SpNy horizontal nach links schlagend"], ["brn", "Blickrichtungsnystagmus"], ["vert", "vertikaler Nystagmus"]] },
      { id: "skew", l: "Skew Deviation", norm: "keine Skew Deviation", nl: "keine", abn: "{}", o: [["ja", "Skew Deviation"]] },
      { id: "hoerst", l: "Hörstörung", norm: "keine Hörstörung", nl: "keine", abn: "{} {s}", side: S, o: [["ja", "Hörminderung"]] }
    ]},
    { title: "Lagerungsproben", prefix: "", join: ", ", einzeln: true, items: [
      { id: "lag", l: "Dix-Hallpike, Supine roll", norm: "Dix Hallpike und Supine roll neg (kein Ny und keine Beschwerden provozierbar)", nl: "neg", abn: "{} {s}", side: S,
        o: [["dh", "Dix-Hallpike positiv"], ["sr", "Supine roll positiv"]] }
    ]}
  ];

  /* ---------- Zusfg: Sätze der Vorlage und häufige Diagnosen ---------- */
  const zus = [
    ["Kein Defizit", "Dzt. kein fokal-neurologisches Defizit, insbesondere keine cerebellären/Hirnstamm-Zeichen."],
    ["Nicht zentral", "Kein Hinweis auf zentrale Schwindelgenese."],
    ["BPLS post. re", "BPLS des posterioren Bogengangs rechts."], ["BPLS post. li", "BPLS des posterioren Bogengangs links."],
    ["BPLS horiz. re", "BPLS des horizontalen Bogengangs rechts."], ["BPLS horiz. li", "BPLS des horizontalen Bogengangs links."],
    ["Neuritis vest. re", "V.a. Neuritis vestibularis rechts."], ["Neuritis vest. li", "V.a. Neuritis vestibularis links."],
    ["V.a. zentral", "V.a. zentrale Schwindelgenese."]
  ];

  const page = NMA.nfa.seite({
    id: "nfa-schwindel", title: "Schwindel",
    ohne: ["leit", "onset", "unt:cmrt", "unt:ccta"],
    felder: [["a", a[0]]].concat(a.slice(1).map((f, i) => [a[i].id, f])),
    aendern: { fk: { chips: ["PNP", "Hypothyreose", "Phobischer Schwankschwindel", "HWS-Problematik"] } },
    verlauf: [
      ["mrtof", "cMRT inkl. MRA/TOF", ["unauffällig"]],
      ["ctaab", "CT + CTA ab Aortenbogen", ["keine Akutpathologie"]],
      ["befr", "Befreiungsmanöver", [["Epley re", "Epley-Manöver rechts"], ["Epley li", "Epley-Manöver links"], ["Semont re", "Semont-Manöver rechts"],
        ["Semont li", "Semont-Manöver links"], ["Barbecue re", "Barbecue-Manöver rechts"], ["Barbecue li", "Barbecue-Manöver links"], ["gebessert", "Beschwerden gebessert"]]]
    ],
    hinweis: {
      mrtof: "bei neurologischem (wenn auch transientem) Defizit, bei AVS und nicht sicherer HINTS examination",
      ctaab: "bei V.a. vertebrobasiläre Stenosen",
      labor: "Labor 330, evtl. TropT",
      innere: "bei V.a. internistische Ursache (Labor, EKG etc., Herzinfarkt?)"
    },
    zus,
    proc: [
      ["Ambulant internistisch", "Ambulant internistische Abklärung (24h-EKG, 24h-RR, US-HG, Schellong bzw. Kipptisch)", "bei unsystematischem Schwindel, unklar, multifaktoriell"],
      ["cMRT im Intervall", "cMRT inkl. TOF im Intervall"]
    ],
    wv: "WV empfohlen bei Beschwerdepersistenz/Zunahme der Beschwerden oder Auftreten neuer neurologischer Symptome."
  });
  // vestibulärer Status direkt nach den Hirnnerven
  const nst = page.modules.find(m => m.id === "nst");
  const hn = nst.groups.findIndex(g => g.title === "Hirnnerven");
  nst.groups = nst.groups.slice(0, hn + 1).concat(vestibulaer, nst.groups.slice(hn + 1));
  NMA.data.nfaSchwindel = page;
})(typeof window !== "undefined" ? window : globalThis);
