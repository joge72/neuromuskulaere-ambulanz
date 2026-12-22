/* NFA Lumbago: Vorlage des Nutzers auf der gemeinsamen Basis (daten/nfa.js)
 * Texte wörtlich vom Nutzer (Tippfehler geglättet). Eigener NST mit den Normaltexten der Vorlage.
 * Restharnmessung und Infusion stehen im Verlauf (Regel: Untersuchungen und Therapie in der NFA = Verlauf).
 * Von Claude entworfen (vom Nutzer zu prüfen): Knöpfe bei Auslöser, Schmerzen, Schwäche, Sensibilitätsstörung,
 * Restharn-Normaltext, Sätze bei „ja“ in der Red-Flag-Abfrage. */
(function (root) {
  "use strict";
  const NMA = root.NMA;
  const zeile = (id, l, x = {}) => ({ id, type: "area", l, rows: 1, inline: true, head: "A", ...x });

  /* ---------- A: Zeilen der Vorlage ---------- */
  const yn = { id: "rfl", type: "yn", l: "Red Flags (alle abfragen)", head: "A", nolabel: true, groups: [
    { items: [["bm", "Blasen-/Mastdarmstörung", "Blasen-/Mastdarmfunktionsstörung"]], nein: "Keine Mastdarm-/Blasenfunktionsstörung." },
    { items: [["reit", "Reithosenhypästhesie"]], nein: "Reithose frei." },
    { items: [["fieber", "Fieber"], ["infekt", "Infekt"], ["trauma", "Trauma"]], nein: "Kein Fieber/Infekt/Trauma." }] };
  yn.text = s => NMA.form.ynText(yn, s);
  const a = [
    zeile("onset", "Onset", { nolabel: true, eigen: true, chips: ["kein akuter Onset", "akuter Onset"] }),
    zeile("seit", "Seit"),
    zeile("ausl", "Auslöser", { chips: ["kein Auslöser", "Heben", "Bücken", "Drehbewegung"] }),
    zeile("schm", "Schmerzen", { chips: ["lumbal", "ausstrahlend ins Bein rechts", "ausstrahlend ins Bein links", "bis unter das Knie"] }),
    zeile("schw", "Schwäche", { offen: true, chips: ["keine"] }),
    zeile("sens", "Sensibilitätsstörung", { offen: true, chips: ["keine"] }),
    yn
  ];

  /* ---------- NST: Normaltexte der Vorlage, Zeile für Zeile ---------- */
  const st = (id, l, def, x = {}) => ({ id, type: "area", l, rows: 2, inline: true, def, ...x });
  const nst = { type: "form", id: "nst", title: "NST", short: "NST", kind: "Befund", tight: true, allDef: "Alles unauffällig", sperren: get => NMA.nfa.regeln().status.lumbago(get),
    fields: [
      st("bew", "NST", "Wach, orientiert, kooperativ.", { rows: 1 }),
      st("hws", "HWS, Meningismus", "HWS frei beweglich, kein Meningismus", { nolabel: true, rows: 1 }),
      st("spr", "Sprache, Neglect", "Keine Aphasie, keine Dysarthrie, kein Neglect", { nolabel: true, rows: 1 }),
      st("hn", "HN", "GF fp unauffällig, PERRLA+ mw. Augenmotilität frei, keine DB, kein path. Nystagmus. V+VII stgl innerviert. Fingerreiben bds gehört. kaudale HN unauffällig."),
      st("oe", "OE", "Trophik, Tonus, Kraft stgl unauffällig. AVV keine Pronation/Absinken, MER stgl mlh, FNV bds zielsicher, Eudiadochokinese bds, Feinmotilität unauffällig, Knips/Trömner bds neg."),
      st("ue", "UE", "Trophik, Tonus, Kraft stgl unauffällig, PV kein Absinken, MER stgl mlh, KHV bds unauffällig, Lasègue bds neg, Babinski bds neg"),
      st("sensib", "Sensibilität", "für feine Berührung stgl unauffällig, kein sensibles Niveau, Reithose frei. Miktio/Defäkatio anamnestisch unauff."),
      st("gang", "Bewegungsfähigkeit", "Gangbild schmerzgehemmt, Romberg/UTV keine gerichtete Zug-/Falltendenz, Strichgang sicher\nZehenballen-/Fersengang demonstrierbar.", { rows: 3 })
    ] };

  /* ---------- Prozedere: Knöpfe der Vorlage; Rezepte je Zeile ---------- */
  const proc = [
    ["MRT LWS ng", "Zw für MRT LWS im ng Bereich"],
    ["Vorstellung Neurochirurgie", "Vorstellung Neurochirurgie"],
    ["Befundbesprechung ng", "danach Befundbesprechung beim niedergelassenen Orthopäden"],
    ["Physiotherapie", "Physiotherapie, Zuweisung über den Hausarzt"],
    ["WV bei Defizit", "Bei Auftreten von Schwäche, Taubheit, Blasen- oder Mastdarmstörung bitte sofortige Wiedervorstellung in der Akutambulanz oder NFA"],
    // Rezept A
    ["Rp Tramal Kps", "Rp/ Tramal 50mg Kps bei Bedarf bis 2xtgl"],
    ["Rp Diclobene", "Rp/ Diclobene 50mg 1-(1)-0-1 über 5-7 Tage"],
    ["Rp Pantoloc abends", "Rp/ Pantoloc 40mg 0-0-0-1 über 5-7 Tage"],
    ["Rp Sirdalud 2mg", "Rp/ Sirdalud 2mg 0-0-0-1 (Schlafengehen) für 5-7 Tage"],
    // Rezept B
    ["Rp Deflamat", "Rp/ Deflamat DRS 75mg 1-0-1"],
    ["Rp Pantoloc morgens", "Rp/ Pantoloc 40mg 1-0-0 (für die Dauer der Deflamateinnahme)"],
    ["Rp Sirdalud 4mg", "Rp/ Sirdalud 4mg 0-0-0-1 für 2 Wochen"],
    ["Rp Tramal Tropfen", "Rp/ Tramal Tropfen b.B. 20 Tropfen bis 4x tgl."]
  ];

  const page = NMA.nfa.seite({
    id: "nfa-lumbago", title: "Lumbago",
    ohne: ["leit", "onset", "rf", "sa"],
    felder: [["a", a[0]]].concat(a.slice(1).map((f, i) => [a[i].id, f])),
    verlauf: [["restharn", "Restharnmessung", ["kein relevanter Restharn"]]],
    normal: { ther: [["Infusion", "Elomel 500ml + 75mg Diclobene + 50mg Tramal + 10mg Paspertin + 5mg Gewacalm iv"]] },
    zus: [["Kein Defizit", "Dzt. kein sensomotorisches Defizit."]],
    proc, wvAus: true
  });
  page.modules = page.modules.map(m => m.id === "nst" ? nst : m);
  NMA.data.nfaLumbago = page;
})(typeof window !== "undefined" ? window : globalThis);
