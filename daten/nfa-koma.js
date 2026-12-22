/* NFA Koma: Vorlage des Nutzers auf der gemeinsamen Basis (daten/nfa.js)
 * Texte wörtlich vom Nutzer (Tippfehler geglättet). Von Claude entworfen (vom Nutzer zu prüfen):
 * alle Knöpfe im Komastatus (Befundwörter), Normaltexte „keine Akutpathologie“ (CT + CTA + CTP) und „negativ“ (Drogen).
 * Prozedere der Vorlage (CT + CTA + CTP, cMRT, Labor, Drogen) laut Nutzer im Verlauf, Angaben nur als Hinweis am Knopf. */
(function (root) {
  "use strict";
  const NMA = root.NMA;
  const zeile = (id, l, x = {}) => ({ id, type: "area", l, rows: 1, inline: true, ...x });

  /* Bewusstsein und GCS gleich unter der Ankunft (Reihenfolge der Vorlage) */
  const [bew, gcs] = NMA.nfa.bewusstsein();

  /* Anamnese: Zeilen unter „A:“ */
  const a = [
    zeile("onset", "Onset", { head: "A", chips: ["akut", "nicht akut"] }),
    zeile("begleit", "Begleitsymptome", { head: "A", chips: ["Kopfschmerz", "Fieber", "Krampfanfälle", "Trauma"] })
  ];

  /* Komastatus: je Punkt eine Zeile „Pupillen: …“, Befundwörter per Knopf */
  const koma = { type: "form", id: "koma", title: "Komastatus", short: "Komastatus", kind: "Befund", tight: true,
    fields: [
      zeile("men", "Meningismus", { chips: ["negativ", "positiv", "nicht beurteilbar"] }),
      zeile("aug", "Augenstellung", { chips: ["Mittelstellung", "Déviation conjuguée nach rechts", "Déviation conjuguée nach links", "divergent", "Skew deviation"] }),
      zeile("pup", "Pupillen", { chips: ["rund, isokor, mittelweit, LR prompt", "anisokor re > li", "anisokor li > re", "eng", "weit", "lichtstarr"] }),
      zeile("korn", "Kornealreflex", { chips: ["bds. auslösbar", "rechts erloschen", "links erloschen", "bds. erloschen"] }),
      zeile("blick", "Spontane Blickwendung", { chips: ["vorhanden", "nicht vorhanden"] }),
      zeile("vor", "Vestibulo-okulärer Reflex", { chips: ["auslösbar", "nicht auslösbar"] }),
      zeile("schmerz", "Reaktion auf Schmerzreize an den Extremitäten und trigeminal", { tl: "Reaktion auf Schmerzreize", rows: 2,
        chips: ["gezielte Abwehr", "ungezielte Abwehr", "Grimassieren", "keine Reaktion"] }),
      zeile("syn", "Beuge-/Strecksynergismen", { chips: ["keine", "Beugesynergismen", "Strecksynergismen"] }),
      zeile("bab", "Babinski-Zeichen", { chips: ["bds. negativ", "rechts positiv", "links positiv", "bds. positiv"] }),
      zeile("okulo", "Okulomotorik (unbedingt, DD Locked-in)", { tl: "Okulomotorik", rows: 2,
        chips: ["vertikale Augenbewegungen auf Aufforderung", "Lidschluss auf Aufforderung", "keine Augenbewegungen auf Aufforderung"] }),
      zeile("weitere", "Weitere Auffälligkeiten", { rows: 2, chips: ["Hämatome", "Petechien"] })
    ] };

  NMA.data.nfaKoma = NMA.nfa.seite({
    id: "nfa-koma", title: "Koma",
    ohne: ["leit", "onset"],
    felder: [["begl", bew], ["bew", gcs], ["a", a[0]], ["onset", a[1]]],
    // Prozedere der Vorlage gehört in den Verlauf; die Angaben stehen nur als Hinweis am Knopf
    verlauf: [["ctp", "CT + CTA + CTP", ["keine Akutpathologie"]], ["drogen", "Drogen/Medikamente", ["negativ"]]],
    hinweis: { ctp: "Basilaristhrombose, Percheron", cmrt: "wenn unklar", labor: "Labor 330, BGA inkl. Ammoniak, BZ, TropT", drogen: "in Harn oder Blut" },
    wvAus: true,
    extra: [["vg", koma]]
  });
})(typeof window !== "undefined" ? window : globalThis);
