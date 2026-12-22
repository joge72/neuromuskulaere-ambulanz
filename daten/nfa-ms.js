/* NFA MS-Schub: Vorlage des Nutzers auf der gemeinsamen Basis (daten/nfa.js)
 * Texte wörtlich vom Nutzer (Tippfehler geglättet). Labor und Harnstix stehen im Verlauf, die Angaben der Vorlage
 * als Hinweis am Knopf; Kontraindikationen der HDMP als Hinweis am Knopf (Regel: Indikationen/Details = Hinweis).
 * Von Claude entworfen (vom Nutzer zu prüfen): Satz bei „nein“ zu Uhthoff/Fieber, Harnstix-Normaltext. */
(function (root) {
  "use strict";
  const NMA = root.NMA;
  const zeile = (id, l, x = {}) => ({ id, type: "area", l, rows: 1, inline: true, head: "A", ...x });

  /* ---------- A: Beginn, Onset, Pseudoschub ausschließen ---------- */
  const yn = { id: "pseudo", type: "yn", l: "Pseudoschub ausschließen", head: "A", nolabel: true, groups: [
    { items: [["uhthoff", "Uhthoff-Phänomen"], ["fieber", "Fieber, Temperaturanstieg", "Fieber/Temperaturanstieg"]],
      nein: "Kein Uhthoff-Phänomen, kein Fieber/Temperaturanstieg." }] };
  yn.text = s => NMA.form.ynText(yn, s);
  const a = [
    zeile("beginn", "Beginn", { nolabel: true, eigen: true, chips: ["Kein akuter Beginn", "Akuter Beginn"] }),
    zeile("onset", "Onset"),
    yn
  ];

  /* Fortführung der HDMP: Schalter, Datum, Ort, Zuweisung; ergibt eine Prozedere-Zeile vor der WV-Zeile */
  const ORTE = ["Akutambulanz für Neurologie, Leitstelle 6A", "Erstversorgungsambulanz des AKH"];
  const fort = s => s.on.fort ? "- Fortführung der HDMP-Therapie (1g Methylprednisolon ad 250ml NaCl 0,9% + 40mg Pantoloc p.o.) am "
    + ((s.f.fortAm || "").trim() || "[Datum]") + " an der " + (s.f.fortOrt || "[Ort]") + (s.f.fortZw ? ", Zuweisung ausgehändigt" : "") : "";
  const offen = s => !!s.on.fort;
  const fortFelder = [
    { id: "fort", type: "toggle", l: "Fortführung HDMP-Therapie", noArea: true, silent: true },
    { id: "fortAm", type: "area", l: "am", rows: 1, inline: true, silent: true, when: offen },
    { id: "fortOrt", type: "choice", l: "an der", o: ORTE, inline: true, silent: true, when: offen },
    { id: "fortZw", type: "choice", l: "Zuweisung", o: ["ausgehändigt"], inline: true, silent: true, when: offen }
  ];

  const page = NMA.nfa.seite({
    id: "nfa-ms", title: "MS-Schub",
    ohne: ["leit", "onset"],
    felder: [["a", a[0]], ["beginn", a[1]], ["onset", a[2]]],
    verlauf: [["hstix", "Harnstix", ["unauffällig"]]],
    hinweis: { labor: "Labor 330, Hstix (Infektausschluss), C/P", hstix: "Infektausschluss" },
    proc: [
      ["HDMP 5 Tage", "5d HDMP lt. Schema\nTag 1-3: 1g Metasol ad 250ml NaCl iv + Pantoloc 40mg\nTag 4-5: 500mg Metasol ad 250ml NaCl iv + Pantoloc 40mg",
        "nach Ausschluss KI: Labor, DM, Glaukom, nicht kontrollierbare Hypertonie"],
      ["MRT ng", "cMRT + HWS + KM im ng Bereich, Zuweisung ausgehändigt"],
      ["Kontrolle MS-Ambulanz", "Kontrolle in der MS-Ambulanz nach vorheriger telefonischer Terminvereinbarung unter 01 40400 31240"]
    ],
    wvAus: true
  });
  const pm = page.modules.find(m => m.id === "proc");
  pm.fields = pm.fields.map(f => f.id === "proc" ? { ...f, text: s => [(s.f.proc || "").trim(), fort(s)].filter(Boolean).join("\n") } : f).concat(fortFelder);
  NMA.data.nfaMs = page;
})(typeof window !== "undefined" ? window : globalThis);
