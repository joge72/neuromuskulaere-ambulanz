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
    zeile("beginn", "Beginn", { nolabel: true, chips: ["Kein akuter Beginn", "Akuter Beginn"] }),
    zeile("onset", "Onset"),
    yn
  ];

  NMA.data.nfaMs = NMA.nfa.seite({
    id: "nfa-ms", title: "MS-Schub",
    ohne: ["leit", "onset"],
    felder: [["a", a[0]], ["beginn", a[1]], ["onset", a[2]]],
    verlauf: [["hstix", "Harnstix", ["unauffällig"]]],
    hinweis: { labor: "Labor 330, Hstix (Infektausschluss), C/P", hstix: "Infektausschluss" },
    proc: [
      ["HDMP 5 Tage", "5d HDMP lt. Schema\nTag 1-3: 1g Metasol ad 250ml NaCl iv + Pantoloc 40mg\nTag 4-5: 500mg Metasol ad 250ml NaCl iv + Pantoloc 40mg",
        "nach Ausschluss KI: Labor, DM, Glaukom, nicht kontrollierbare Hypertonie"],
      ["MRT", "Zw Schädel-MRT (+ WS)"],
      ["Kontrolle MS-Ambulanz", "Kontrolle in der MS-Ambulanz oder Akutambulanz"]
    ],
    wvAus: true
  });
})(typeof window !== "undefined" ? window : globalThis);
