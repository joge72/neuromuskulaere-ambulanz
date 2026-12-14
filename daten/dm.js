/* Myotone Dystrophie Typ 1 und Typ 2: Skalen, Messwerte, Checklisten und Textbausteine */
(function (root) {
  "use strict";
  const NMA = root.NMA = root.NMA || {};
  NMA.data = NMA.data || {};

  /* ---------- Rechenfunktionen (getestet in tests/run.js) ---------- */
  const calc = {
    essClass(v) {
      if (v === null || v < 0 || v > 24) return null;
      return v <= 10 ? "normal" : v <= 12 ? "leicht erhöhte Tagesschläfrigkeit" : v <= 15 ? "mäßig erhöhte Tagesschläfrigkeit" : "ausgeprägte Tagesschläfrigkeit";
    },
    /* EKG-Hinweise bei myotoner Dystrophie; Grenzwerte nach Groh et al., NEJM 2008 */
    ecgFlags(pr, qrs, qtc) {
      const f = [];
      if (pr !== null && pr >= 240) f.push("PR ≥ 240 ms: schwere Leitungsstörung, erhöhtes Risiko für höhergradigen AV-Block und plötzlichen Herztod. Zeitnahe kardiologische Abklärung (EPU, Schrittmacher/ICD) veranlassen.");
      else if (pr !== null && pr > 200) f.push("PR > 200 ms: AV-Block I°. Kardiologische Kontrolle, Verlauf beobachten.");
      if (qrs !== null && qrs >= 120) f.push("QRS ≥ 120 ms: schwere Leitungsstörung (Schenkelblock). Zeitnahe kardiologische Abklärung veranlassen.");
      if (qtc !== null && qtc > 460) f.push("QTc > 460 ms: QT-verlängernde Medikamente meiden; vor Mexiletin kardiologische Rücksprache.");
      return f;
    }
  };

  /* ---------- Messwerte (für DM1 und DM2) ---------- */
  function messModule(type) {
    const fields = [
      { id: "date", label: "Datum", type: "date" },
      type === 1 ? { id: "ctg", label: "CTG-Repeats (DMPK)", type: "num", hint: "laut Befund, falls bekannt" } : null,
      { id: "ess", label: "Epworth Sleepiness Scale", type: "num", unit: "/24", hint: "Summenwert aus dem Fragebogen" },
      type === 2 ? { id: "nrs", label: "Muskelschmerz (NRS)", type: "num", unit: "/10" } : null,
      { id: "pr", label: "EKG: PR-Intervall", type: "num", unit: "ms" },
      { id: "qrs", label: "EKG: QRS-Breite", type: "num", unit: "ms" },
      { id: "qtc", label: "EKG: QTc", type: "num", unit: "ms" },
      { id: "fvc", label: "FVC sitzend", type: "num", unit: "% Soll" },
      { id: "fvcL", label: "FVC liegend", type: "num", unit: "% Soll" },
      { id: "ck", label: "CK", type: "num", unit: "U/l" }
    ].filter(Boolean);
    return {
      type: "scale", id: "mess", title: "Messwerte und Befunde", short: "Messwerte", kind: "Messwerte",
      intro: "Nur ausgefüllte Werte erscheinen im Brief. Die Hinweise sind Orientierungswerte und ersetzen keine individuelle Beurteilung.",
      fields,
      init: (s, u) => { s.f.date = u.today(); },
      evaluate(s, u) {
        const v = k => u.num(s.f[k]);
        const rows = [], parts = [];
        let flags = [];
        const ctg = v("ctg"), ess = v("ess"), nrs = v("nrs"), pr = v("pr"), qrs = v("qrs"), qtc = v("qtc"), fvc = v("fvc"), fvcL = v("fvcL"), ck = v("ck");
        if (ctg !== null) parts.push(`DMPK-CTG-Expansion ca. ${u.fmt(ctg, 0)} Repeats`);
        if (ess !== null) {
          const c = calc.essClass(ess);
          if (c) { rows.push({ l: "Epworth", v: `<b>${u.fmt(ess, 0)}</b>/24`, n: c + " (0–10 normal, 11–12 leicht, 13–15 mäßig, 16–24 ausgeprägt)" }); parts.push(`Epworth Sleepiness Scale ${u.fmt(ess, 0)}/24 (${c})`); }
          else flags.push("Epworth-Summenwert muss zwischen 0 und 24 liegen.");
          if (c && ess > 10) flags.push("Erhöhte Tagesschläfrigkeit: nächtliche Hypoventilation/Schlafapnoe ausschließen (Polygraphie, Kapnometrie); danach ggf. Modafinil.");
        }
        if (nrs !== null) parts.push(`Muskelschmerz NRS ${u.fmt(nrs, 0)}/10`);
        const ecg = u.join([pr !== null && `PR ${u.fmt(pr, 0)} ms`, qrs !== null && `QRS ${u.fmt(qrs, 0)} ms`, qtc !== null && `QTc ${u.fmt(qtc, 0)} ms`]);
        if (ecg) { parts.push("EKG: " + ecg); rows.push({ l: "EKG", v: ecg }); }
        flags = flags.concat(calc.ecgFlags(pr, qrs, qtc));
        if (fvc !== null) { parts.push(`FVC sitzend ${u.fmt(fvc, 0)} % Soll`); rows.push({ l: "FVC sitzend", v: `<b>${u.fmt(fvc, 0)}</b> % Soll` }); }
        if (fvcL !== null) {
          parts.push(`FVC liegend ${u.fmt(fvcL, 0)} % Soll`);
          if (fvc) {
            const drop = (fvc - fvcL) / fvc * 100;
            rows.push({ l: "Lageabhängiger Abfall", v: `<b>${u.fmt(drop, 0)} %</b>`, n: "Abfall > 20 % spricht für Zwerchfellschwäche" });
            if (drop > 20) flags.push("FVC-Abfall im Liegen > 20 %: Hinweis auf Zwerchfellschwäche, pulmologische Abklärung.");
          }
        }
        if (fvc !== null && fvc < 50) flags.push("FVC < 50 %: pulmologische Abklärung, NIV-Indikation prüfen.");
        else if (fvc !== null && fvc < 80) flags.push("FVC < 80 %: nächtliche Hypoventilation ausschließen.");
        if (ck !== null) parts.push(`CK ${u.fmt(ck, 0)} U/l`);
        const datum = s.f.date ? ` (${u.fmtD(s.f.date)})` : "";
        return { headline: "", rows: rows.length ? rows : [{ l: "Ergebnis", v: "Noch keine Werte eingetragen." }], flags, text: parts.length ? `Befunde${datum}: ` + parts.join("; ") + "." : "" };
      }
    };
  }

  /* ---------- MIRS (nur DM1) ---------- */
  const MIRS = [
    [1, "Keine muskuläre Beeinträchtigung"],
    [2, "Minimale Zeichen: Myotonie, Atrophie der Kiefer- und Temporalismuskulatur, Gesichtsschwäche, Schwäche der Nackenbeuger, Ptosis, näselnde Sprache; keine distale Schwäche außer isolierter Schwäche der Fingerbeuger"],
    [3, "Distale Schwäche; keine proximale Schwäche außer isolierter Schwäche der Ellenbogenstrecker"],
    [4, "Leichte bis mäßige proximale Schwäche"],
    [5, "Schwere proximale Schwäche (MRC ≤ 3/5)"]
  ];
  const mirs = {
    type: "scale", id: "mirs", title: "Muscular Impairment Rating Scale (MIRS)", short: "MIRS", tools: false, kind: "Score", textGroup: "Scores",
    source: "Mathieu et al., Neurology 2001. Stufen 1–5, für DM1 entwickelt.",
    intro: "Ordinale Einstufung der Muskelbeteiligung bei DM1 nach klinischer Kraftprüfung. Die höchste zutreffende Stufe wählen.",
    groups: [{ items: [{ id: "mirs", label: "MIRS-Stufe", options: MIRS }] }],
    evaluate(s) {
      const v = s.i.mirs;
      if (v === undefined) return { headline: "", rows: [{ l: "Ergebnis", v: "Noch keine Stufe gewählt." }], text: "" };
      const lab = MIRS.find(o => o[0] === v)[1].split(":")[0].split(";")[0];
      return { headline: `MIRS ${v} <small>/ 5</small>`, rows: [{ l: "Stufe", v: lab }], text: `MIRS ${v}/5 (${lab.charAt(0).toLowerCase() + lab.slice(1)}).` };
    }
  };

  /* ---------- Checklisten ---------- */
  function checklist(type) {
    const dm1 = type === 1;
    const G = [
      { title: "Muskulatur und Mobilität", items: [
        { id: "kraft", l: dm1 ? "Kraft geprüft, MIRS dokumentiert" : "Kraft geprüft, v. a. proximale Bein- und Hüftmuskulatur" },
        { id: "myot", l: "Myotonie und Alltagsrelevanz erfragt", d: "Mexiletin nur nach EKG und kardiologischer Rücksprache" },
        dm1 ? null : { id: "schmerz", l: "Muskelschmerzen erfragt", d: "häufig führendes Symptom bei DM2", inp: "Lokalisation, Therapie" },
        { id: "sturz", l: "Stürze, Gangsicherheit", inp: "Anzahl im letzten Jahr" },
        { id: "hilfsm", l: "Hilfsmittel und Orthesen geprüft", d: dm1 ? "z. B. Peroneusschiene (AFO)" : "z. B. Gehhilfe, Treppenlift" },
        { id: "therapie", l: "Physio-, Ergotherapie, Logopädie" },
        { id: "schluck", l: "Schluckstörung, Dysarthrie erfragt" }
      ]},
      { title: "Herz", items: [
        { id: "ekg", l: "12-Kanal-EKG", t: "12-Kanal-EKG abgeleitet", d: "mindestens jährlich; PR, QRS, QTc ins Modul „Messwerte“", flag: "jährlich" },
        { id: "herzsym", l: "Palpitationen, Synkope, Präsynkope erfragt" },
        { id: "kardio", l: "Kardiologische Anbindung", d: "Langzeit-EKG, Echokardiographie bzw. kardiale MRT nach Befund", inp: "letzte Kontrolle" },
        { id: "device", l: "Schrittmacher/ICD-Kontrolle", d: "falls vorhanden" }
      ]},
      { title: "Atmung und Schlaf", items: [
        { id: "atem", l: "Symptome nächtlicher Hypoventilation erfragt", d: "Orthopnoe, Morgenkopfschmerz, unruhiger Schlaf" },
        { id: "lufu", l: "Lungenfunktion (FVC sitzend/liegend)" },
        { id: "schlaf", l: "Polygraphie/Kapnometrie veranlasst bzw. NIV-Adhärenz geprüft" },
        { id: "ess", l: "Tagesschläfrigkeit und Fatigue erfasst", d: "Epworth Sleepiness Scale" },
        { id: "aspiration", l: "Aspirationsrisiko besprochen" },
        { id: "impf", l: "Impfungen (Influenza, Pneumokokken, COVID-19)" }
      ]},
      { title: "Narkose und Medikamente", items: [
        { id: "narkose", l: "Narkoserisiko besprochen, Notfallpass (DGM) empfohlen", d: "Empfindlichkeit für Sedativa, Opioide und Muskelrelaxantien; postoperative Überwachung", flag: "wichtig" },
        { id: "medlist", l: "Medikamentenliste geprüft", d: dm1 ? "QT-verlängernde und sedierende Substanzen" : "Statine nur mit CK-Kontrolle; QT-verlängernde Substanzen" }
      ]},
      { title: "Augen", items: [
        { id: "katarakt", l: "Katarakt: augenärztliche Kontrolle", d: "jährlich empfohlen" },
        dm1 ? { id: "ptosis", l: "Ptosis, Lidschluss" } : null
      ]},
      { title: "Stoffwechsel und Labor", items: [
        { id: "glukose", l: "HbA1c bzw. Nüchternglukose", d: "Insulinresistenz häufig" },
        { id: "tsh", l: "TSH" },
        { id: "lipide", l: "Lipide, Leberwerte (GGT)" },
        { id: "testo", l: "Testosteron bei Männern mit Symptomen", d: "Hypogonadismus" },
        { id: "vitd", l: "Vitamin D" }
      ]},
      { title: "Magen-Darm und Urogenital", items: [
        { id: "gi", l: dm1 ? "Obstipation, Diarrhö, Reflux, Gallensteine" : "Obstipation, Reflux, Gallensteine" },
        { id: "becken", l: "Inkontinenz, Beckenboden" }
      ]},
      { title: "Kognition und Psyche", items: [
        { id: "kog", l: dm1 ? "Kognition, Apathie, Exekutivfunktionen" : "Kognition, Konzentration", d: "ggf. neuropsychologische Testung" },
        { id: "stimmung", l: "Stimmung, Depression, Angst" }
      ]},
      { title: "Familie und Soziales", items: [
        { id: "genberat", l: "Genetische Beratung, Testung Angehöriger angeboten" },
        { id: "familienplan", l: "Familienplanung und Schwangerschaft besprochen", d: dm1 ? "Antizipation; Risiko kongenitaler DM1 bei Vererbung über die Mutter; Risikoschwangerschaft" : "Schwangerschaft als Risikoschwangerschaft betreuen" },
        { id: "beruf", l: "Beruf, Sozialberatung" },
        { id: "fahr", l: "Fahreignung besprochen", d: "Tagesschläfrigkeit, Synkopen" },
        { id: "tumor", l: "Krebsvorsorge nach allgemeinen Empfehlungen", d: dm1 ? "erhöhtes Risiko u. a. für Haut-, Schilddrüsen- und Endometriumtumoren" : "möglicherweise erhöhtes Tumorrisiko" }
      ]},
      { title: "Procedere", items: [
        { id: "register", l: "Registeraufnahme bzw. -update", d: "DM/NDM-Registeraufnahme" },
        { id: "kontrolle", l: "Nächste Kontrolle vereinbart", t: "Nächste Kontrolle", inp: "z. B. in 12 Monaten" }
      ]}
    ];
    G.forEach(g => { g.items = g.items.filter(Boolean); });
    return {
      type: "checklist", id: "check", title: "Checkliste Jahreskontrolle", short: "Jahreskontrolle", optional: true,
      source: dm1 ? "In Anlehnung an die Consensus-based Care Recommendations für DM1 (Ashizawa et al., Neurol Clin Pract 2018)." : "In Anlehnung an die Consensus-based Care Recommendations für DM2 (Schoser et al., Neurol Clin Pract 2019).",
      intro: "Abhaken, was besprochen oder veranlasst wurde; „n. r.“ markiert Punkte, die nicht relevant sind. Abgehakte Punkte erscheinen im Brief, offene rechts in der Übersicht.",
      groups: G
    };
  }

  /* ---------- Neurostatus ---------- */
  function status(type) {
    const ns = NMA.ns, B = ns.brief, M = ns.MUSKELN, dm1 = type === 1;
    const myo = [
      { id: "griff", l: "Griffmyotonie", norm: "Keine Griffmyotonie", nl: "keine", abn: "Griffmyotonie {}", d: dm1 ? "" : "bei DM2 oft gering oder fehlend", o: [["ja", "vorhanden"], ["warm", "mit Warm-up-Phänomen"]] },
      { id: "perk", l: "Perkussionsmyotonie", norm: "Keine Perkussionsmyotonie", nl: "keine", abn: "Perkussionsmyotonie: {}", o: [["thenar", "Thenar"], ["fext", "Fingerextensoren"], ["zunge", "Zunge"]] }
    ];
    return {
      type: "exam", style: "brief", id: "status", title: `Neurostatus DM${type}`, short: "Neurostatus",
      groups: [
        { title: "Allgemein", prefix: "", items: [B.bew, B.men] },
        { title: "Hirnnerven", prefix: "HN", items: [
          B.pup,
          { id: "okulo", l: "Okulomotorik", norm: "Keine Bulbusbewegungsstörung, keine Doppelbilder", abn: "{}", o: [["bbs", "Bulbusbewegungsstörung"], ["dop", "Doppelbilder"]] },
          { id: "ptosis", l: "Lider", norm: "Keine Ptosis", abn: "{} {s}", side: true, o: [["ptosis", "Ptosis"]] },
          { id: "v7", l: "V + VII", norm: "V+VII: stgl. innerviert", abn: "V+VII: {}", o: dm1
            ? [["fs", "faziale Schwäche"], ["lid", "inkompletter Lidschluss"], ["temp", "Temporalisatrophie"], ["mass", "Masseteratrophie"]]
            : [["fs", "faziale Schwäche"]] },
          dm1 ? { id: "gesicht", l: "Gesicht", norm: "Keine Facies myopathica", nl: "unauffällig", abn: "{}", o: [["myop", "Facies myopathica"], ["glatze", "frontale Glatze"]] } : null,
          B.kaudal
        ].filter(Boolean) },
        { title: "Sprache", prefix: "Sprache", items: [
          { id: "sprache", l: "Sprache", norm: "Keine Dysarthrie", abn: "{}", o: [["nasal", "näselnd"], ["dys", "dysarthrisch"]] }
        ]},
        { title: "Nacken", prefix: "Nacken", items: [
          dm1 ? { id: "scm", l: "M. sternocleidomastoideus", norm: "Keine Atrophie des M. sternocleidomastoideus", nl: "unauffällig", abn: "Atrophie des M. sternocleidomastoideus {s}", side: true, o: [["atr", "Atrophie"]] } : null,
          { id: "mrcNacken", l: "Kraft Nacken", grid: "mrc", rows: [[M.nflex[0], "Nackenbeugung", true], [M.next[0], "Nackenstreckung", true]] }
        ].filter(Boolean) },
        { title: "Myotonie", prefix: "Myotonie", items: myo },
        { title: "Obere Extremitäten", prefix: "OE", items: [
          { id: "atrOE", l: "Trophik", norm: "Trophik unauffällig", nl: "unauffällig", abn: "Atrophie: {} {s}", side: true,
            o: dm1 ? [["ua", "Unterarme distal"], ["hand", "Handmuskulatur"], ["schulter", "Schultergürtel"]] : [["schulter", "Schultergürtel"], ["oa", "Oberarme"]] },
          B.ton("tonOE"),
          { id: "mrcOE", l: "Kraft", grid: "mrc", rows: dm1
            ? [[M.schab[0], "Schulterabduktion", false, true], [M.elle[0], "Ellbogenextension"], [M.ellf[0], "Ellbogenflexion", false, true], [M.handext[0], "Handgelenksstreckung", false, true], [M.fflex[0], "Fingerbeugung (tief)"], [M.fspr[0], "Fingerspreizen"]]
            : [[M.schab[0], "Schulterabduktion", false, true], [M.elle[0], "Ellbogenextension"], [M.ellf[0], "Ellbogenflexion", false, true], [M.handext[0], "Handgelenksstreckung", false, true], [M.fflex[0], "Fingerbeugung (tief)"]] },
          B.merOE,
          B.sens("sensOE")
        ]},
        { title: "Untere Extremitäten", prefix: "UE", items: [
          { id: "atrUE", l: "Trophik", norm: "Trophik unauffällig", nl: "unauffällig", abn: "{} {s}", side: true,
            o: dm1 ? [["unter", "Atrophie Unterschenkel"], ["ober", "Atrophie Oberschenkel"]] : [["wade", "Wadenhypertrophie"], ["ober", "Atrophie Oberschenkel"]] },
          B.ton("tonUE"),
          { id: "mrcUE", l: "Kraft", grid: "mrc", rows: dm1
            ? [[M.hfl[0], "Hüftflexion", false, true], [M.kext[0], "Kniestreckung", false, true], [M.df[0], "Fußdorsalflexion", false, true], [M.pf[0], "Plantarflexion"]]
            : [[M.hfl[0], "Hüftflexion", false, true], [M.hext[0], "Hüftextension"], [M.habd[0], "Hüftabduktion"], [M.kext[0], "Kniestreckung", false, true], [M.kfl[0], "Kniebeugung"], [M.df[0], "Fußdorsalflexion", false, true]] },
          B.merUE,
          B.bab,
          B.sens("sensUE")
        ]},
        dm1 ? null : { title: "Muskulatur", prefix: "Muskulatur", items: [
          { id: "druck", l: "Muskeldruckschmerz", norm: "Kein Muskeldruckschmerz", nl: "kein", abn: "Muskeldruckschmerz {}", o: [["prox", "proximal"], ["diffus", "diffus"]] }
        ]},
        { title: "Koordination", prefix: "Koordination", items: [
          B.koord,
          dm1 ? null : { id: "tremor", l: "Tremor", norm: "Kein Tremor", nl: "kein", abn: "{}", o: [["halte", "Haltetremor"], ["aktion", "Aktionstremor"]] }
        ].filter(Boolean) },
        { title: "Gang", prefix: "", items: [
          { id: "gang", l: "Gangproben", norm: dm1 ? "Zehenspitzengang und Fersengang bds. möglich" : "Zehenspitzengang, Fersengang und Aufstehen aus der Hocke möglich", nl: "möglich", abn: "{} {s}", side: true,
            o: dm1 ? [["zehen", "Zehenspitzengang erschwert"], ["fersen", "Fersengang erschwert"], ["stepp", "Steppergang"], ["hilfe", "Gehen nur mit Hilfsmittel"]]
                   : [["hocke", "Aufstehen aus der Hocke erschwert"], ["stuhl", "Aufstehen vom Stuhl nur mit Armeinsatz"], ["treppe", "Treppensteigen erschwert"], ["watschel", "Watschelgang"], ["hilfe", "Gehen nur mit Hilfsmittel"]] }
        ]}
      ].filter(Boolean)
    };
  }

  /* ---------- Checkliste Erstvorstellung ---------- */
  function checkErst(type) {
    const dm1 = type === 1;
    const G = [
      { title: "Diagnose und Anamnese", items: [
        { id: "gen", l: dm1 ? "Genetische Sicherung (DMPK-CTG-Expansion)" : "Genetische Sicherung (CNBP-CCTG-Expansion)", d: "vorhanden bzw. veranlasst; nach genetischer Beratung und schriftlicher Einwilligung", inp: "Befund" },
        { id: "fam", l: "Familienanamnese, Stammbaum", t: "Familienanamnese erhoben", inp: "Befund" },
        { id: "beginn", l: "Erstsymptom und Erkrankungsbeginn", t: "Erstsymptom und Erkrankungsbeginn erhoben", inp: "z. B. Griffmyotonie seit dem 20. Lj." },
        dm1 ? { id: "form", l: "Verlaufsform eingeordnet", d: "kongenital, kindlich, juvenil/adult, spät beginnend", inp: "Verlaufsform" } : null,
        { id: "symptome", l: "Multisystem-Anamnese", d: "Herz, Atmung/Schlaf, Augen, Magen-Darm, Hormone, Kognition, Schmerz" }
      ]},
      { title: "Basisdiagnostik", items: [
        { id: "ekg", l: "12-Kanal-EKG", t: "12-Kanal-EKG abgeleitet", d: "PR, QRS, QTc ins Modul „Messwerte“" },
        { id: "kardio", l: "Kardiologische Erstvorstellung", d: "Langzeit-EKG, Echokardiographie, ggf. kardiale MRT" },
        { id: "lufu", l: "Lungenfunktion (FVC sitzend/liegend)" },
        { id: "schlaf", l: "Schlafanamnese, ggf. Polygraphie/Kapnometrie" },
        { id: "auge", l: "Augenärztliche Untersuchung (Spaltlampe, Katarakt)" },
        { id: "labor", l: "Labor", d: "CK, Blutbild, Leberwerte inkl. GGT, HbA1c, Lipide, TSH, Vitamin D; Testosteron bei Männern mit Symptomen" },
        dm1 ? { id: "nps", l: "Neuropsychologische Testung" } : null
      ]},
      { title: "Aufklärung", items: [
        { id: "multisystem", l: "Charakter als Multisystemerkrankung erklärt, Bedeutung der Jahreskontrollen" },
        { id: "narkose", l: "Narkoserisiko besprochen, Notfallpass (DGM) empfohlen", flag: "wichtig" },
        { id: "erbgang", l: "Erbgang und genetische Beratung", d: dm1 ? "autosomal-dominant mit Antizipation; Risiko kongenitaler DM1 bei Vererbung über die Mutter" : "autosomal-dominant" },
        { id: "familienplan", l: "Familienplanung und Schwangerschaft besprochen" },
        { id: "fahr", l: "Fahreignung besprochen" },
        { id: "sozial", l: "Sozialberatung, Selbsthilfe (z. B. DGM)" }
      ]},
      { title: "Procedere", items: [
        { id: "register", l: "Registeraufnahme", d: "DM/NDM-Registeraufnahme" },
        { id: "kontrolle", l: "Nächste Kontrolle vereinbart", t: "Nächste Kontrolle", inp: "z. B. in 12 Monaten" }
      ]}
    ];
    G.forEach(g => { g.items = g.items.filter(Boolean); });
    return {
      type: "checklist", id: "checkErst", title: "Checkliste Erstvorstellung", short: "Erstvorstellung", optional: true,
      intro: "Abhaken, was erhoben, veranlasst oder besprochen wurde; „n. r.“ markiert Punkte, die nicht relevant sind. Abgehakte Punkte erscheinen im Brief, offene rechts in der Übersicht.",
      groups: G
    };
  }

  /* ---------- Textbausteine ---------- */
  function snippets(type) {
    const dm1 = type === 1;
    const items = [
      dm1
        ? { id: "dx", title: "Diagnose", text: "Myotone Dystrophie Typ 1 (Curschmann-Steinert), genetisch gesichert (DMPK-CTG-Repeat-Expansion, ca. [__] Repeats), [klassische/milde/juvenile] Verlaufsform." }
        : { id: "dx", title: "Diagnose", text: "Myotone Dystrophie Typ 2 (proximale myotone Myopathie, PROMM), genetisch gesichert (CCTG-Repeat-Expansion im CNBP-Gen)." },
      { id: "aufklaerung", title: "Aufklärung Multisystemerkrankung", text: `Wir haben die Diagnose ausführlich besprochen. Die myotone Dystrophie Typ ${type} ist eine Multisystemerkrankung, die neben der Muskulatur auch Herz, Atmung, Augen, Hormonsystem und Magen-Darm-Trakt betreffen kann. Daher sind jährliche Kontrollen in unserer Ambulanz sowie kardiologische, augenärztliche und pulmologische Kontrollen wichtig.` },
      { id: "narkose", title: "Narkosehinweis", text: `Bei myotoner Dystrophie Typ ${type} besteht ein erhöhtes Narkoserisiko, insbesondere eine erhöhte Empfindlichkeit gegenüber Sedativa, Opioiden und Muskelrelaxantien sowie ein Risiko für verlängerte Hypoventilation und Aspiration. Vor elektiven Eingriffen anästhesiologische Vorstellung und postoperativ verlängerte Überwachung empfohlen.` },
      { id: "notfallpass", title: "Notfallpass", text: "Es wird empfohlen, den „Notfallpass für Muskelkranke“ über die DGM zu bestellen und stets bei sich zu tragen." },
      { id: "proc", title: "Procedere Jahreskontrollen", text: "Vorstellung an der Universitätsklinik für Kardiologie bzw. jährliche kardiologische Kontrollen empfohlen (Herzrhythmusstörung? Kardiomyopathie?), Zuweisung ausgehändigt.\nVorstellung an der Universitätsklinik für Augenheilkunde bzw. Kontrolle im niedergelassenen augenärztlichen Bereich (Katarakt?), Zuweisung ausgehändigt.\nJährliche Kontrollen beim niedergelassenen Facharzt für Pulmologie (OSAS? Respiratorische Insuffizienz? Lungenfunktionstest h.e.)." },
      { id: "mexiletin", title: "Mexiletin", text: "Bei alltagsrelevanter Myotonie Beginn mit Mexiletin [Dosis] nach unauffälligem EKG und kardiologischer Rücksprache. EKG-Kontrolle nach Aufdosierung empfohlen." },
      dm1
        ? { id: "familie", title: "Familienplanung", text: "Wir haben über den autosomal-dominanten Erbgang mit Antizipation gesprochen. Bei Vererbung über die Mutter besteht ein Risiko für eine kongenitale Verlaufsform. Eine humangenetische Beratung vor geplanter Schwangerschaft wird empfohlen; eine Schwangerschaft sollte als Risikoschwangerschaft betreut werden." }
        : { id: "statine", title: "Statine", text: "Unter myotoner Dystrophie Typ 2 kann eine Statintherapie Muskelbeschwerden verstärken. Bei Indikation ist eine Therapie möglich, sollte aber mit Kontrolle von Beschwerden und CK erfolgen." }
    ];
    return {
      type: "snippets", id: "text", title: `Textbausteine DM${type}`, short: "Textbausteine",
      intro: "Vorlagen zum Anpassen. Eckige Klammern sind Platzhalter. Eigene Formulierungen lassen sich in daten/dm.js ergänzen.",
      items
    };
  }

  const links = {
    type: "links", id: "tools", title: "Weitere Werkzeuge", short: "Werkzeuge",
    items: [
      { href: "dm-ndm-register.html", title: "DM/NDM-Registeraufnahme", desc: "Ausführliches Aufnahmeformular mit MRC-Kraftgraden und Registerliste" },
      { href: "dm1.html", title: "Myotone Dystrophie Typ 1", desc: "Neurostatus, MIRS, Messwerte, Checklisten DM1" },
      { href: "dm2.html", title: "Myotone Dystrophie Typ 2", desc: "Neurostatus, Messwerte, Checklisten DM2" }
    ]
  };
  const linksFor = type => ({ ...links, items: links.items.filter(l => l.href !== `dm${type}.html`) });

  /* ---------- Anamnese (gemeinsamer Baustein, DM-spezifische Normaltexte) ---------- */
  const SUM = { sumOf: ["mrcOE", "mrcUE"] };
  const PROC_CHIPS = [
    ["Kontrolle", "Kontrolle in der neuromuskulären Ambulanz in drei Monaten, bei Fragen jederzeit früher nach telefonischer Terminvereinbarung unter 01 40400 31240."],
    ["Kardio", "Regelmäßige (mindestens einmal jährliche) kardiologische Kontrollen inkl. EKG und TTE empfohlen."],
    ["Augen", "Jährliche augenärztliche Kontrollen im niedergelassenen Bereich empfohlen (Katarakt?)."],
    ["Basis Lunge", "Basis Lungenfunktion: Vorstellung an der Universitätsklinik für Neurologie, Leitstelle 6L (Bodyplethysmographie und Atemmuskelkraft h.e.)."],
    ["Laborkontrolle", "Jährliche Laborkontrollen inkl. HbA1c, TSH und Leberwerten über den Hausarzt empfohlen."],
    ["Physiotherapie", "Regelmäßige Physiotherapie stark empfohlen."],
    ["Ergotherapie", "Regelmäßige Ergotherapie stark empfohlen."],
    ["Logopädie", "Regelmäßige Logopädie stark empfohlen."],
    ["Notfallpass", "Es wird empfohlen, den „Notfallpass für Muskelkranke“ über die DGM zu bestellen und stets bei sich zu tragen."],
    ["Genetische Beratung", "Genetische Beratung im Hanusch-Krankenhaus bzw. am Institut für Medizinische Genetik der MUW."]
  ];
  const anam = type => NMA.ns.anamnese({
    famDef: `Keine weiteren bekannten Fälle einer myotonen Dystrophie oder anderer neuromuskulärer Erkrankungen in der Familie.`,
    befunde: [["genetik", "Genetik"], ["emg", "EMG"], ["nlg", "NLG"], ["labor", "Labor"], ["ekg", "EKG"], ["lzekg", "Langzeit-EKG"], ["echo", "Echokardiographie"], ["lufu", "Lungenfunktion"], ["auge", "Augenärztlicher Befund"], ["mrt", "MRT"], ["sonst", "Sonstiges"]]
  });

  NMA.data.dm1 = {
    id: "dm1", title: "Myotone Dystrophie Typ 1", calc,
    visits: false,
    order: { alle: ["anam", "status", "mrcsum", "mirs", "mess", "checkErst", "check", "zus", "proc", "text", "tools"] },
    modules: [anam(1), status(1), NMA.ns.mrcsum(SUM), mirs, messModule(1), checkErst(1), checklist(1), NMA.ns.zus(), NMA.ns.proc(PROC_CHIPS), snippets(1), linksFor(1)]
  };
  NMA.data.dm2 = {
    id: "dm2", title: "Myotone Dystrophie Typ 2", calc,
    visits: false,
    order: { alle: ["anam", "status", "mrcsum", "mess", "checkErst", "check", "zus", "proc", "text", "tools"] },
    modules: [anam(2), status(2), NMA.ns.mrcsum(SUM), messModule(2), checkErst(2), checklist(2), NMA.ns.zus(), NMA.ns.proc(PROC_CHIPS), snippets(2), linksFor(2)]
  };
})(typeof window !== "undefined" ? window : globalThis);
