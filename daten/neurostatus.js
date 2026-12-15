/* Bausteine für den krankheitsspezifischen Neurostatus.
 *
 * Befundzeile:  { id, l: "Bezeichnung", norm: "Text, wenn unauffällig", nl: "Beschriftung des Normal-Knopfs",
 *                 o: [[schlüssel, "auffälliger Befund"], ...], side: true (Seitenangabe), tl: "Bezeichnung im Text" }
 * Raster:       { id, l, grid: "mrc" | "reflex", rows: [[id, "Bezeichnung", nurEinmal, zähltZumMRCSummenscore]] }
 */
(function (root) {
  "use strict";
  const NMA = root.NMA = root.NMA || {};

  /* Muskelgruppen; ● = MRC-Summenscore (Kleyweg et al. 1991) */
  const MUSKELN = {
    nflex: ["nflex", "Nackenbeugung", true],
    next: ["next", "Nackenstreckung", true],
    schab: ["schab", "Schulterabduktion", false, true],
    ellf: ["ellf", "Ellenbogenbeugung", false, true],
    elle: ["elle", "Ellenbogenstreckung"],
    handext: ["handext", "Handgelenksstreckung", false, true],
    fflex: ["fflex", "Fingerbeugung (tief)"],
    fext: ["fext", "Fingerstreckung"],
    fspr: ["fspr", "Fingerspreizung"],
    dab: ["dab", "Daumenabduktion"],
    hfl: ["hfl", "Hüftbeugung", false, true],
    hext: ["hext", "Hüftstreckung"],
    habd: ["habd", "Hüftabduktion"],
    kext: ["kext", "Kniestreckung", false, true],
    kfl: ["kfl", "Kniebeugung"],
    df: ["df", "Fußhebung", false, true],
    pf: ["pf", "Fußsenkung"],
    gzh: ["gzh", "Großzehenhebung"]
  };

  const ns = {
    mrc: ids => ({ id: "mrc", l: "Kraft (MRC)", tl: "Kraft (MRC)", grid: "mrc", rows: ids.map(k => MUSKELN[k]) }),
    reflexe: (extra = []) => ({ id: "mer", l: "Muskeleigenreflexe", tl: "MER", grid: "reflex",
      rows: [["bsr", "BSR"], ["rpr", "RPR"], ["tsr", "TSR"], ["psr", "PSR"], ["asr", "ASR"]].concat(extra) }),
    sens: (d) => ({ id: "sens", l: "Sensibilität", norm: "Sensibilität intakt", nl: "intakt", d,
      o: [["distal", "distal vermindert", "distal vermindert (strumpf-/handschuhförmig)"], ["vib", "Pallhypästhesie"], ["sonst", "andere Störung"]] }),
    koord: { id: "koord", l: "Koordination", norm: "Koordination unauffällig",
      o: [["parese", "paresebedingt verlangsamt"], ["atax", "ataktisch"]] },
    gang: { id: "gang", l: "Gang", norm: "Gang frei", nl: "frei",
      o: [["spast", "spastisch"], ["stepp", "Steppergang"], ["watschel", "Watschelgang"], ["unsicher", "unsicher"], ["hilfe", "mit Hilfsmittel"], ["nicht", "nicht gehfähig"]] },
    gangproben: (extra = []) => ({ id: "gangprob", l: "Gangproben", norm: "Zehen- und Fersengang sowie Aufstehen aus der Hocke möglich", nl: "möglich",
      o: [["zehen", "Zehengang erschwert"], ["fersen", "Fersengang erschwert"], ["hocke", "Aufstehen aus der Hocke erschwert"], ["stuhl", "Aufstehen vom Stuhl nur mit Armeinsatz"]].concat(extra) }),
    romberg: { id: "romberg", l: "Romberg", norm: "Romberg-Stehversuch unauffällig", o: [["schw", "Schwanken"], ["fall", "Fallneigung"]] },
    okulo: (extra = []) => ({ id: "okulo", l: "Okulomotorik", norm: "Okulomotorik frei", nl: "frei", o: [["einschr", "eingeschränkt"]].concat(extra) })
  };
  ns.MUSKELN = MUSKELN;

  /* ---------- Gemeinsame Module für alle Krankheitsseiten ---------- */
  ns.SIGS = ["1-0-0", "0-1-0", "0-0-1", "1-0-1", "1-1-1", "1-1-1-1", "½-0-0", "0-0-½", "½-0-½", "bei Bedarf", "1× wöchentlich", "Sonstiges"];

  /* Anamnese: o.dd (Normaltext Differenzialdiagnosen, optional), o.famDef (Familienanamnese unauffällig), o.befunde (Auswahl) */
  ns.anamnese = o => ({
    type: "form", id: "anam", title: "Anamnese und vorliegende Befunde", short: "Anamnese",
    fields: [
      { id: "anam", type: "area", l: "Anamnese", rows: 6 },
      o.dd ? { id: "dd", type: "toggle", l: "Hinweise auf Differenzialdiagnosen", rows: 2, nolabel: true, def: o.dd } : null,
      { id: "vorerk", type: "area", l: "Frühere Erkrankungen", rows: 3, collapsible: true },
      { id: "med", type: "meds", l: "Medikamente", sigs: ns.SIGS },
      { id: "fam", type: "area", l: "Familienanamnese", rows: 2, collapsible: true, def: o.famDef },
      { id: "sozial", type: "area", l: "Sozialanamnese", rows: 2, collapsible: true },
      { id: "veg", type: "area", l: "Vegetativum", rows: 2, collapsible: true,
        def: "Appetit, Verdauung, Miktion und Schlaf regelrecht",
        chips: o.vegChips || ["Orthostatische Dysregulation", "Obstipation", "Diarrhoe", "Stuhlinkontinenz", "Harninkontinenz", "Einschlafstörung", "Durchschlafstörung", "Appetitminderung"] },
      { id: "bef", type: "picks", l: "Vorliegende Befunde", collapsible: true, o: o.befunde }
    ].filter(Boolean)
  });

  /* chips (optional): [Knopfname, Text], je Klick eine eigene Zeile ohne Spiegelstrich */
  ns.zus = chips => ({ type: "form", id: "zus", title: "Zusammenfassung", short: "Zusammenfassung", kind: "Beurteilung",
    fields: [{ id: "zus", type: "area", l: "Zusammenfassung", rows: 5, block: true, nolabelUi: true, chips, chipLines: !!chips, chipPrefix: "" }] });
  /* Procedere-Knöpfe für alle Krankheitsseiten: [Knopfname, Text im Arztbrief] */
  ns.PROC_SHARED = [
    ["Physiotherapie", "Regelmäßige Physiotherapie stark empfohlen."],
    ["Ergotherapie", "Regelmäßige Ergotherapie stark empfohlen."],
    ["Logopädie", "Regelmäßige Logopädie stark empfohlen."],
    ["Basis Lungenfunktion", "Basis Lungenfunktion: Vorstellung an der Universitätsklinik für Pulmologie, Leitstelle 6L (Bodyplethysmographie und Atemmuskelkraft h.e.)."],
    ["Kapnometrie/Polygraphie", "Vorstellung im niedergelassenen pulmologischen Bereich: Kapnometrie/Polygraphie h.e."],
    ["Pulmo ng", "Jährliche Kontrollen im niedergelassenen pulmologischen Bereich empfohlen (OSAS? Respiratorische Insuffizienz? Lungenfunktion h.e.)."],
    ["Pulmo h.o.", "Vorstellung an der Universitätsklinik für Pulmologie, Leitstelle 6L (OSAS? Respiratorische Insuffizienz? Lungenfunktion h.e.), Zuweisung ausgehändigt."],
    ["ALS-Board", "Vorstellung ALS-Board (PEG-Planung, NIV)."],
    ["Ernährung", "Auf ausreichende Kalorienzufuhr achten, Gewichtsverlust vermeiden."],
    ["Hilfsmittel", "Vorstellung an der Universitätsklinik für Physikalische Medizin, Leitstelle 5L (Hilfsmittelversorgung)."],
    ["Kardio ng", "Regelmäßige (mindestens einmal jährliche) kardiologische Kontrollen inkl. EKG und TTE im niedergelassenen Bereich empfohlen (Herzrhythmusstörung? Kardiomyopathie?)."],
    ["Kardio h.o.", "Vorstellung an der Universitätsklinik für Kardiologie, Leitstelle 6L, zur kardiologischen Kontrolle inkl. EKG und TTE (Herzrhythmusstörung? Kardiomyopathie?), Zuweisung ausgehändigt."],
    ["Augen ng", "Jährliche augenärztliche Kontrollen im niedergelassenen Bereich empfohlen (Katarakt?)."],
    ["Augen h.o.", "Vorstellung an der Universitätsklinik für Augenheilkunde, Leitstelle 8I (Katarakt?), Zuweisung ausgehändigt."],
    ["Laborkontrolle", "Jährliche Laborkontrollen inkl. HbA1c, TSH und Leberwerten über den Hausarzt empfohlen."],
    ["Notfallpass", "Es wird empfohlen, den „Notfallpass für Muskelkranke“ über die DGM zu bestellen und stets bei sich zu tragen."],
    ["Genetische Beratung", "Genetische Beratung im Hanusch-Krankenhaus bzw. am Institut für Medizinische Genetik der MUW."],
    ["Pflegestufe", "Beantragung einer Pflegestufe über die Pensionsversicherung."],
    ["Erhöhung Pflegestufe", "Aufgrund der Progression der Grunderkrankung und der damit verbundenen Einschränkungen im Alltag besteht eine deutliche Zunahme des Pflegebedarfs, sodass die aktuelle Pflegestufe [XY] aus neurologischer Sicht inadäquat erscheint."],
    ["Behindertenpass", "Falls erwünscht, ist eine Beantragung des Behindertenpasses online unter www.sozialministeriumservice.gv.at möglich."],
    ["Barrierefreie Wohnung", "Die derzeitige Wohnsituation ist in Anbetracht der Einschränkungen insuffizient, sodass die Zuerkennung einer barrierefreien Wohnung dringend notwendig ist."],
    ["FSW", "Beratung über Unterstützung zu Hause über den FSW (Fonds Soziales Wien) erfolgt."]
  ];
  ns.kontrolle = monate => ["Kontrolle", `Kontrolle in der neuromuskulären Ambulanz in ${monate} Monaten, bei Fragen jederzeit früher nach telefonischer Terminvereinbarung unter 01 40400 31240.`];

  /* chips: häufige Punkte als Knöpfe, je Klick eine Zeile „- …“ */
  ns.proc = chips => ({ type: "form", id: "proc", title: "Procedere", short: "Procedere", kind: "Beurteilung",
    fields: [{ id: "proc", type: "area", l: "Procedere", rows: 5, block: true, nolabelUi: true, chips, chipLines: true }] });

  /* MRC-Sum aus den Kraftrastern des Neurostatus (sum.sumOf: Raster-IDs mit ● markierten Zeilen) */
  ns.mrcsum = sum => ({
    type: "scale", id: "mrcsum", title: "MRC-Summenscore", short: "MRC-Sum", kind: "Score", heading: "Scores", textGroup: "Scores", deps: true, compactFields: true,
    intro: "Aus dem Kraftbefund im Neurostatus berechnet.",
    fields: [
      { id: "date", label: "Datum", type: "date" },
      { id: "prev", type: "rows", label: "Frühere Werte", addLabel: "+ früherer Wert",
        cols: [{ k: "v", type: "num", unit: "/60", label: "MRC-Sum", ph: "z. B. 58" }, { k: "date", type: "date", label: "Datum" }] }
    ],
    init: (s, u) => { s.f.date = u.today(); },
    evaluate(s, u, ctx) {
      const r = ctx ? NMA.exam.mrcSumOf(sum, ctx.groups("status"), ctx.state("status").g) : { complete: false, done: 0, rows: [] };
      // frühere Werte: gültig, nicht vom selben Tag wie die aktuelle Erhebung, ältester zuerst
      const prev = ((s.list && s.list.prev) || []).map(x => ({ v: u.num(x.v), d: x.date || "" }))
        .filter(x => x.v !== null && x.v >= 0 && x.v <= 60 && x.d !== s.f.date)
        .sort((a, b) => a.d.localeCompare(b.d));
      if (!r.complete) {
        return { headline: "", rows: [{ l: "Ergebnis", v: `noch nicht berechenbar: ${r.done}/12 Werte im Neurostatus`, n: "Schulterabduktion, Ellbogenflexion, Handgelenksstreckung, Hüftflexion, Kniestreckung, Fußdorsalflexion, jeweils rechts und links" }], text: "" };
      }
      const datum = s.f.date ? u.fmtD(s.f.date) : "";
      const rows = [];
      if (prev.length) {
        const pts = prev.map(x => `${u.fmt(x.v, 0)}${x.d ? ` (${u.fmtD(x.d)})` : ""}`);
        rows.push({ l: "Verlauf", v: `${pts.join(" → ")} → <b>${r.sum}</b>${datum ? ` (${datum})` : ""}`, n: `Veränderung zum letzten Wert: ${u.signed(r.sum - prev[prev.length - 1].v)}` });
      }
      // im Brief alle Werte untereinander, ältester zuerst
      const line = (d, v) => `MRC-Sum ${d ? "am " + u.fmtD(d) : "(Datum unbekannt)"}: ${u.fmt(v, 0)}/60.`;
      const t = prev.map(x => line(x.d, x.v)).concat(line(s.f.date, r.sum)).join("\n");
      return { headline: `${r.sum} <small>/ 60${datum ? ` · ${datum}` : ""}</small>`, rows, text: t };
    }
  });

  /* Gemeinsame Zeilen des Neurostatus im Briefstil */
  ns.brief = {
    bew: { id: "bew", l: "Bewusstsein, Orientierung", norm: "Patient ist wach, allseits orientiert", abn: "Patient ist {}", o: [["somn", "somnolent"], ["desor", "nicht allseits orientiert"]] },
    men: { id: "men", l: "Meningismus", norm: "Kein Meningismus", nl: "kein", abn: "{}", o: [["ja", "Meningismus"]] },
    pup: { id: "pup", l: "Pupillen", norm: "Pupillen rund, mittelweit, isokor, LR stgl. auslösbar", abn: "Pupillen: {}", side: true, o: [["aniso", "anisokor"], ["lr", "LR vermindert"], ["entr", "entrundet"]] },
    kaudal: { id: "kaudal", l: "Kaudale Hirnnerven", norm: "Kaudale HN stgl. innerviert", abn: "Kaudale HN: {}", o: [["gaumen", "Gaumensegelparese"], ["wuerg", "Würgreflex abgeschwächt"], ["scm", "Schwäche M. sternocleidomastoideus/trapezius"]] },
    ton: id => ({ id, l: "Tonus", norm: "Tonus: normal", nl: "normal", abn: "Tonus: {} {s}", side: true, o: [["spast", "spastisch erhöht"], ["schlaff", "schlaff"]] }),
    sens: id => ({ id, l: "Sensibilität", norm: "Sensibilität auf Berührung normal", nl: "normal", abn: "Sensibilität: {} {s}", side: true, o: [["hyp", "Hypästhesie"], ["pall", "Pallhypästhesie"]] }),
    bab: { id: "bab", l: "Babinski", norm: "Babinski unauffällig", abn: "{} {s}", side: true, o: [["pos", "Babinski positiv"], ["klon", "Fußkloni"], ["add", "gekreuzter Adduktorenreflex"]] },
    koord: { id: "koord", l: "Koordination", norm: "FNV und KHV bds. zielsicher", nl: "zielsicher", abn: "{} {s}", side: true, o: [["parese", "paresebedingt verlangsamt"], ["atax", "ataktisch"], ["dysdiad", "Dysdiadochokinese"]] },
    merOE: { id: "merOE", l: "Reflexe", grid: "reflex", rows: [["tsr", "TSR"], ["bsr", "BSR"], ["rpr", "RPR"]] },
    merUE: { id: "merUE", l: "Reflexe", grid: "reflex", rows: [["psr", "PSR"], ["asr", "ASR"]] }
  };
  NMA.ns = ns;
})(typeof window !== "undefined" ? window : globalThis);
