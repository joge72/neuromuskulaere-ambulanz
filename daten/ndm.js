/* Nicht-dystrophe Myotonien und periodische Paralysen (NDM): eine gemeinsame Seite, Diagnose per Auswahl */
(function (root) {
  "use strict";
  const NMA = root.NMA = root.NMA || {};
  NMA.data = NMA.data || {};
  const ns = NMA.ns, B = ns.brief, M = ns.MUSKELN;

  /* ---------- Neurostatus im Briefstil ---------- */
  const status = {
    type: "exam", style: "brief", id: "status", title: "Neurostatus NDM", short: "Neurostatus",
    groups: [
      { title: "Allgemein", prefix: "", items: [B.bew, B.men] },
      { title: "Hirnnerven", prefix: "HN", items: [
        B.pup,
        { id: "okulo", l: "Okulomotorik", norm: "Keine Bulbusbewegungsstörung, keine Doppelbilder", abn: "{}", o: [["bbs", "Bulbusbewegungsstörung"], ["dop", "Doppelbilder"]] },
        { id: "ptosis", l: "Lider", norm: "Keine Ptosis", abn: "{} {s}", side: true, o: [["ptosis", "Ptosis"]] },
        { id: "v7", l: "V + VII", norm: "V+VII: stgl. innerviert", abn: "V+VII: {}", o: [["fs", "faziale Schwäche"]] },
        B.kaudal
      ]},
      { title: "Sprache", prefix: "Sprache", items: [
        { id: "sprache", l: "Sprache", norm: "Keine Dysarthrie", abn: "{}", o: [["dys", "dysarthrisch"]] }
      ]},
      { title: "Myotonie", prefix: "Myotonie", items: [
        { id: "griff", l: "Griffmyotonie", norm: "Keine Griffmyotonie", nl: "keine", abn: "Griffmyotonie {}", o: [["ja", "vorhanden"], ["warm", "mit Warm-up-Phänomen"]] },
        { id: "parad", l: "Paradoxe Myotonie", norm: "Keine paradoxe Myotonie", nl: "keine", abn: "Paradoxe Myotonie {}", o: [["ja", "vorhanden"]] },
        { id: "lidmyo", l: "Lidmyotonie", norm: "Keine Lidmyotonie", nl: "keine", abn: "Lidmyotonie {}", o: [["ja", "vorhanden"], ["lag", "mit Lid-lag"]] },
        { id: "perk", l: "Perkussionsmyotonie", norm: "Keine Perkussionsmyotonie", nl: "keine", abn: "Perkussionsmyotonie: {}", o: [["thenar", "Thenar"], ["fext", "Fingerextensoren"], ["zunge", "Zunge"]] }
      ]},
      { title: "Muskulatur", prefix: "Muskulatur", items: [
        { id: "volumen", l: "Muskelvolumen", norm: "Muskelvolumen regelrecht", nl: "regelrecht", abn: "{}", o: [["hyper", "generalisierte Muskelhypertrophie"], ["wade", "Wadenhypertrophie"], ["atr", "Atrophie"]] }
      ]},
      { title: "Obere Extremitäten", prefix: "OE", items: [
        B.ton("tonOE"),
        { id: "mrcOE", l: "Kraft", grid: "mrc", rows: [[M.schab[0], "Schulterabduktion", false, true], [M.elle[0], "Ellbogenextension"], [M.ellf[0], "Ellbogenflexion", false, true],
          [M.handext[0], "Handgelenksstreckung", false, true], [M.fflex[0], "Fingerbeugung (tief)"], [M.fext[0], "Fingerstreckung"], [M.fspr[0], "Fingerspreizen"]] },
        B.merOE, B.sens("sensOE")
      ]},
      { title: "Untere Extremitäten", prefix: "UE", items: [
        B.ton("tonUE"),
        { id: "mrcUE", l: "Kraft", grid: "mrc", rows: [[M.hfl[0], "Hüftflexion", false, true], [M.kext[0], "Kniestreckung", false, true], [M.kfl[0], "Kniebeugung"],
          [M.df[0], "Fußdorsalflexion", false, true], [M.pf[0], "Plantarflexion"]] },
        B.merUE, B.bab, B.sens("sensUE")
      ]},
      { title: "Nacken", prefix: "Nacken", items: [
        { id: "mrcNacken", l: "Kraft Nacken", grid: "mrc", rows: [[M.nflex[0], "Nackenbeugung", true], [M.next[0], "Nackenstreckung", true]] }
      ]},
      { title: "Koordination", prefix: "Koordination", items: [B.koord] },
      { title: "Gang", prefix: "", items: [
        { id: "gang", l: "Gangproben", norm: "Zehenspitzengang und Fersengang bds. möglich", nl: "möglich", abn: "{} {s}", side: true,
          o: [["start", "Startschwierigkeiten beim Gehen"], ["zehen", "Zehenspitzengang erschwert"], ["fersen", "Fersengang erschwert"], ["hocke", "Aufstehen aus der Hocke erschwert"]] }
      ]}
    ]
  };

  /* ---------- Messwerte: EKG, CK, Kalium ---------- */
  const mess = {
    type: "scale", id: "mess", title: "Messwerte", short: "Messwerte", kind: "Befund",
    fields: [
      { id: "date", label: "Datum", type: "date" },
      { id: "pr", label: "EKG: PR-Intervall", type: "num", unit: "ms" },
      { id: "qrs", label: "EKG: QRS-Breite", type: "num", unit: "ms" },
      { id: "qtc", label: "EKG: QTc", type: "num", unit: "ms" },
      { id: "ck", label: "CK", type: "num", unit: "U/l" },
      { id: "kalium", label: "Kalium", type: "num", unit: "mmol/l" }
    ],
    init: (s, u) => { s.f.date = u.today(); },
    evaluate(s, u) {
      const v = k => u.num(s.f[k]);
      const pr = v("pr"), qrs = v("qrs"), qtc = v("qtc"), ck = v("ck"), k = v("kalium");
      const parts = [], rows = [];
      const ecg = u.join([pr !== null && `PR ${u.fmt(pr, 0)} ms`, qrs !== null && `QRS ${u.fmt(qrs, 0)} ms`, qtc !== null && `QTc ${u.fmt(qtc, 0)} ms`]);
      if (ecg) { parts.push("EKG: " + ecg); rows.push({ l: "EKG", v: ecg }); }
      if (ck !== null) parts.push(`CK ${u.fmt(ck, 0)} U/l`);
      if (k !== null) parts.push(`Kalium ${u.fmt(k, 1)} mmol/l`);
      const flags = NMA.data.dm1 ? NMA.data.dm1.calc.ecgFlags(pr, qrs, qtc).filter(f => !f.startsWith("PR")) : [];
      if (qtc !== null && qtc > 460) flags.push("Bei Andersen-Tawil-Syndrom auf ventrikuläre Arrhythmien achten.");
      if (k !== null && (k < 3.5 || k > 5.0)) flags.push(`Kalium ${k < 3.5 ? "erniedrigt" : "erhöht"}.`);
      const datum = s.f.date ? ` (${u.fmtD(s.f.date)})` : "";
      return { headline: "", rows: rows.length ? rows : [{ l: "Ergebnis", v: "Noch keine Werte eingetragen." }], flags, text: parts.length ? `Befunde${datum}:\n` + parts.join("; ") + "." : "" };
    }
  };

  /* ---------- Zusammenfassung (Diagnose) und Procedere ---------- */
  const DIAGNOSEN = [
    ["Myotonia congenita", "Myotonia congenita ([Thomsen/Becker]), genetisch gesichert (CLCN1-Variante [__])."],
    ["Paramyotonia congenita", "Paramyotonia congenita (Eulenburg), genetisch gesichert (SCN4A-Variante [__])."],
    ["Natriumkanal-Myotonie", "Natriumkanal-Myotonie, genetisch gesichert (SCN4A-Variante [__])."],
    ["HypoPP", "Hypokaliämische periodische Paralyse, genetisch gesichert ([CACNA1S/SCN4A]-Variante [__])."],
    ["HyperPP", "Hyperkaliämische periodische Paralyse, genetisch gesichert (SCN4A-Variante [__])."],
    ["Andersen-Tawil", "Andersen-Tawil-Syndrom, genetisch gesichert (KCNJ2-Variante [__])."]
  ];
  const PROC_NDM = [
    ["Mexiletin", "Bei alltagsrelevanter Myotonie Beginn mit Mexiletin [Dosis] nach unauffälligem EKG und kardiologischer Rücksprache. EKG-Kontrolle nach Aufdosierung empfohlen."],
    ["Narkosehinweis", "Bei nicht-dystropher Myotonie bzw. periodischer Paralyse besteht ein erhöhtes Narkoserisiko (u. a. Masseterspasmus und generalisierte Myotonie nach depolarisierenden Muskelrelaxantien, Lähmungsattacken durch Kaliumverschiebungen). Succinylcholin vermeiden, auf Normothermie und Elektrolyte achten; vor elektiven Eingriffen anästhesiologische Vorstellung empfohlen."],
    ["Kälte meiden", "Kälteexposition meiden, da sie die Myotonie bzw. Paramyotonie verstärken kann."],
    ["Trigger Lähmungsattacken", "Triggerfaktoren für Lähmungsattacken besprochen (z. B. Ruhe nach körperlicher Belastung, kohlenhydrat- bzw. kaliumreiche Mahlzeiten, Kälte, Fasten); bei Lähmungsattacken Bestimmung des Serumkaliums empfohlen."]
  ];
  const PROC_CHIPS = [NMA.ns.kontrolle("zwölf")]
    .concat(NMA.ns.PROC_SHARED.filter(c => !["ALS-Board", "Augen ng", "Augen h.o."].includes(c[0])), PROC_NDM);

  const anam = NMA.ns.anamnese({
    famDef: "Keine weiteren bekannten Fälle einer Myotonie oder periodischen Lähmung in der Familie.",
    befunde: [["genetik", "Genetik"], ["emg", "EMG inkl. Short Exercise Test"], ["nlg", "NLG"], ["labor", "Labor"], ["ekg", "EKG"], ["sonst", "Sonstiges"]]
  });

  const links = { type: "links", id: "tools", title: "Weitere Werkzeuge", short: "Werkzeuge",
    items: [{ href: "dm1.html", title: "DM1" }, { href: "dm2.html", title: "DM2" }] };

  NMA.data.ndm = {
    id: "ndm", title: "Nicht-dystrophe Myotonien und periodische Paralysen", visits: false,
    order: { alle: ["anam", "status", "mrcsum", "mess", "zus", "proc", "reg", "tools"] },
    modules: [anam, status, NMA.ns.mrcsum({ sumOf: ["mrcOE", "mrcUE"] }), mess, NMA.ns.zus(DIAGNOSEN), NMA.ns.proc(PROC_CHIPS), NMA.registerModule("ndm"), links]
  };
})(typeof window !== "undefined" ? window : globalThis);
