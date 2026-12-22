/* NFA Epi: Vorlage des Nutzers auf der gemeinsamen Basis (daten/nfa.js)
 * Texte wörtlich vom Nutzer (Tippfehler geglättet). Von Claude entworfen (vom Nutzer zu prüfen):
 * GCS-Beschreibungen, Knöpfe „ja“/„nein“, EKG „unauffällig“, Brieftext „Levetiracetam [Dosis]“.
 * Prozedere-Knöpfe: [Knopfname, Text im Brief, Hinweis (nur am Knopf, nicht im Brief)]. */
(function (root) {
  "use strict";
  const NMA = root.NMA;
  const JN = ["ja", "nein"];
  const zeile = (id, l, x = {}) => ({ id, type: "area", l, rows: 1, inline: true, head: "A", ...x });

  /* Bewusstsein und GCS direkt unter den Vitalparametern */
  const bew = { id: "bew", type: "choice", l: "Bewusstsein", o: ["wach", "benommen", "somnolent", "soporös", "komatös"], tpl: "Pat. {}" };
  const gcs = { id: "gcs", type: "sum", l: "GCS", inline: true, tight: "bew", parts: [
    { k: "e", l: "Eyes", o: [[4, "spontan"], [3, "auf Ansprache"], [2, "auf Schmerzreiz"], [1, "keine"]] },
    { k: "v", l: "Verbal", o: [[5, "orientiert"], [4, "verwirrt"], [3, "inadäquate Worte"], [2, "unverständliche Laute"], [1, "keine"]] },
    { k: "m", l: "Motor", o: [[6, "befolgt Aufforderungen"], [5, "gezielte Abwehr"], [4, "ungezielte Abwehr"], [3, "Beugesynergismen"], [2, "Strecksynergismen"], [1, "keine"]] }
  ]};

  /* Anfallsanamnese: Zeilen unter „A:“ */
  const anfall = [
    zeile("onset", "Onset", { chips: ["akut", "nicht akut"] }),
    zeile("dauer", "Dauer"),
    zeile("reori", "Reorientierung"),
    zeile("bekannt", "Bekannte Epilepsie", { chips: JN }),
    zeile("ausl", "Auslöser", { chips: ["Infekt", "Schlafentzug", "Medikamente", "C2", "Drogen"] }),
    zeile("sympt", "Symptomatischer Anfall (Cave HSV, SVT)", { tl: "Symptomatischer Anfall", chips: JN }),
    { id: "motor", type: "choice", l: "Motorische Entäußerungen", o: JN, inline: true, head: "A" },
    { id: "sez", type: "choice", l: "Sezessus", o: JN, inline: true, head: "A" },
    { id: "zunge", type: "choice", l: "Zungenbiss lateral", o: JN, inline: true, head: "A" }
  ];
  const ekg = { id: "ekg", type: "area", l: "EKG", rows: 1, inline: true, chips: ["unauffällig"] };

  /* Aufklärung: Textbausteine, standardmäßig im Brief */
  const AUFKL = [
    { id: "fahr", title: "Fahrtauglichkeit", text: "Über die gesetzlichen Vorgaben zum Lenken von Kraftfahrzeugen wurde aufgeklärt: Für KFZ der Gruppe 1 ist eine komplette Anfallsfreiheit über 1 Jahr gefordert, um wieder KFZ lenken zu dürfen. Somit besteht dzt. keine Fahrtauglichkeit." },
    { id: "verh", title: "Verhaltensmaßnahmen", text: "Weiters wurde über allgemeine Verhaltensmaßnahmen bei Epilepsie informiert: Vermeiden gefährlicher Situationen wie z. B. Schwimmen im offenen Gewässer, Klettern, Tauchen; Vollbäder nur unter Aufsicht; keine Tätigkeiten in exponierter Lage und mit Maschinen mit hohem Verletzungsrisiko." },
    { id: "erneut", title: "Empfehlungen bei erneutem Anfall", text: "Empfehlungen im Falle eines erneuten Anfalles:\n- Pat. in stabile Seitenlage bringen\n- Verhindern von Sekundärverletzungen durch Anschlagen an umliegende Gegenstände\n- Kein Beißkeil\n- Sollte der Pat. das Bewusstsein nicht wiedererlangen oder sich während des Anfalls verletzen oder erbrechen, ist die Rettung zu verständigen\n- Falls die Kapazitäten bestehen und die anderen Empfehlungen eingehalten werden können: Video-Aufnahme des Anfalls" }
  ];
  const aufklaerung = { type: "snippets", id: "aufkl", title: "Aufklärung", short: "Aufklärung", items: AUFKL,
    init: st => AUFKL.forEach(it => { st.on[it.id] = true; }) };

  NMA.data.nfaEpi = NMA.nfa.seite({
    id: "nfa-epi", title: "Epi",
    ohne: ["leit", "onset", "unt:ekg"],
    felder: [["vit", bew], ["bew", gcs], ["a", anfall[0]]].concat(anfall.slice(1).map((f, i) => [anfall[i].id, f]), [["bef", ekg]]),
    aendern: { med: { l: "Med (regelmäßige Einnahme?)", tl: "Med" } },
    zus: [["Habitualzustand", "Dzt. kein fokal-neurologisches Defizit, Pat. wieder im Habitualzustand."]],
    proc: [
      ["Labor", "Labor 330 (CK) + BGA (Laktat) + C2-Spiegel"],
      ["Elomel", "1L Elomel (+100mg Thiamin 2 Ampullen iv bei Alkoholabusus)"],
      ["CCT", "CCT", "bei Kopftrauma, erstmaligem Anfall (falls nicht weitere Symptome wie KS, Sehstörung etc. V.a. SVT)"],
      ["MRT", "MRT", "bei Herpesenzephalitis, SVT oder unklarer Läsion"],
      ["EEG", "Zw EEG ad 6A Neurologie, danach Befundbesprechung in der neurologischen Akutambulanz (Leitstelle 6A)"],
      ["Frisium", "Rp/ Frisium 10 mg 1/2-1/2-1/2 (Tag 1-2), 1/2-0-1/2 (Tag 3-4), 0-0-1/2 (Tag 5-6), danach absetzen"],
      ["Fahrverbot", "KFZ-Fahrverbot und Verhaltensmaßnahmen besprochen"],
      ["Levetiracetam", "Levetiracetam [Dosis]", "Niere?"]
    ],
    wvAus: true,
    extra: [["proc", aufklaerung]]
  });
})(typeof window !== "undefined" ? window : globalThis);
