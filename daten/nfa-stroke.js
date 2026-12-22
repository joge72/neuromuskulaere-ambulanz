/* NFA Stroke: Vorlage des Nutzers auf der gemeinsamen Basis (daten/nfa.js)
 * Regeln wie bei den anderen NFA-Seiten: Untersuchungen und Therapie in der NFA stehen im Verlauf, Indikationen als
 * Hinweis am Knopf; Abfragen, die nichts übersehen dürfen (Kontraindikationen Lyse), per ja/nein, Offenes nur auf der Seite.
 * NIHSS und ABCD2 werden per Knopf erhoben und stehen in der Zusfg (nur vollständige Scores).
 * Texte wörtlich vom Nutzer (Tippfehler geglättet). Von Claude entworfen (vom Nutzer zu prüfen): deutsche Kurzbeschreibungen
 * der NIHSS- und ABCD2-Stufen, Knöpfe bei Onset, Dauer, Verlauf und EKG, Satz „Keine Kontraindikation für eine Lyse.“,
 * Normaltexte im Verlauf, Hinweis „Minor Stroke/TIA: DAPT“ in der Zusfg. */
(function (root) {
  "use strict";
  const NMA = root.NMA;
  const zeile = (id, l, x = {}) => ({ id, type: "area", l, rows: 1, inline: true, head: "A", ...x });

  /* ---------- Anamnese: Bewusstsein/GCS unter der Ankunft, A-Zeilen, EKG ---------- */
  const [bew, gcs] = NMA.nfa.bewusstsein();
  const a = [
    zeile("onset", "Onset (< 4,5 h Lyse, < 6 h Thrombektomie)", { tl: "Onset", chips: ["Wake-up", "unklar"] }),
    zeile("dauer", "Dauer", { chips: ["anhaltend", "< 10 min", "10–59 min", "≥ 60 min"] }),
    zeile("verl", "Verlauf", { chips: ["unverändert", "gebessert", "progredient", "fluktuierend", "vollständig rückläufig"] })
  ];
  const ekg = { id: "ekg", type: "area", l: "EKG", rows: 1, inline: true, chips: ["unauffällig", "Sinusrhythmus", "VHF"] };

  /* ---------- Kontraindikationen Lyse (absolut), ja/nein ---------- */
  const ki = { id: "ki", type: "yn", l: "Kontraindikationen Lyse (absolut)", nolabel: true, groups: [{
    items: [["sept", "Septische Embolien"], ["endo", "Endokarditis"], ["enz", "Enzephalitis"], ["pank", "Pankreatitis"],
      ["icb", "ICB in den letzten 3 Monaten"], ["op", "OP an nicht komprimierbaren Organen in den letzten 10 d"], ["inr", "INR > 1,7"],
      ["trauma", "Schweres Trauma in den letzten 14 d", "schweres Trauma in den letzten 14 d"], ["git", "GIT-Blutung in den letzten 21 d"],
      ["rr", "RR nicht senkbar unter 185 mmHg"], ["caa", "CAA"], ["koag", "Koagulopathie (aPTT verlängert)"],
      ["thrombo", "Thrombozyten < 100.000"], ["bz", "BZ < 50 mg/dl"]],   // vom Nutzer ergänzt
    nein: "Keine Kontraindikation für eine Lyse.", ja: "Kontraindikation für eine Lyse: {}." }] };
  ki.text = s => NMA.form.ynText(ki, s);
  const kontra = { type: "form", id: "ki", title: "Kontraindikationen Lyse", short: "KI Lyse", kind: "Anamnese", fields: [ki] };

  /* ---------- Scores: NIHSS und ABCD2 (stehen in der Zusfg) ---------- */
  const stufen = (...l) => l.map((t, i) => [i, t]);
  const ARM = stufen("kein Absinken", "Absinken", "Anheben gegen Schwerkraft", "kein Anheben gegen Schwerkraft", "keine Bewegung");
  const nihss = { id: "nihss", type: "sum", l: "NIHSS", tl: "NIHSS", kurz: true, best: "min", lang: true, silent: true, parts: [
    { k: "1a", l: "1a Bewusstsein", tl: "Bewusstsein", o: stufen("wach", "somnolent", "soporös", "komatös") },
    { k: "1b", l: "1b Fragen (Monat, Alter)", tl: "Fragen", o: stufen("beide richtig", "eine richtig", "keine richtig") },
    { k: "1c", l: "1c Aufforderungen", tl: "Aufforderungen", o: stufen("beide richtig", "eine richtig", "keine richtig") },
    { k: "2", l: "2 Blickbewegungen", tl: "Blick", o: stufen("normal", "partielle Blickparese", "forcierte Blickdeviation") },
    { k: "3", l: "3 Gesichtsfeld", tl: "Gesichtsfeld", o: stufen("normal", "partielle Hemianopsie", "komplette Hemianopsie", "bilaterale Hemianopsie") },
    { k: "4", l: "4 Fazialisparese", tl: "Fazialis", o: stufen("normal", "gering", "partiell", "vollständig") },
    { k: "5l", l: "5a Arm links", tl: "Arm links", o: ARM },
    { k: "5r", l: "5b Arm rechts", tl: "Arm rechts", o: ARM },
    { k: "6l", l: "6a Bein links", tl: "Bein links", o: ARM },
    { k: "6r", l: "6b Bein rechts", tl: "Bein rechts", o: ARM },
    { k: "7", l: "7 Extremitätenataxie", tl: "Ataxie", o: stufen("keine", "in einer Extremität", "in zwei Extremitäten") },
    { k: "8", l: "8 Sensibilität", tl: "Sensibilität", o: stufen("normal", "leicht bis mittelschwer vermindert", "schwer vermindert") },
    { k: "9", l: "9 Sprache", tl: "Sprache", o: stufen("normal", "leichte bis mittelschwere Aphasie", "schwere Aphasie", "globale Aphasie/stumm") },
    { k: "10", l: "10 Dysarthrie", tl: "Dysarthrie", o: stufen("normal", "leicht bis mittelschwer", "schwer") },
    { k: "11", l: "11 Neglect/Extinktion", tl: "Neglect", o: stufen("keiner", "in einer Modalität", "in mehreren Modalitäten") }
  ]};
  const abcd2 = { id: "abcd2", type: "sum", l: "ABCD2-Score (TIA)", tl: "ABCD2-Score", kurz: true, best: "min", lang: true, silent: true, parts: [
    { k: "a", l: "Alter", o: [[0, "< 60 Jahre"], [1, "≥ 60 Jahre"]] },
    { k: "b", l: "Blutdruck", o: [[0, "< 140/90 mmHg"], [1, "≥ 140/90 mmHg"]] },
    { k: "c", l: "Klinik", o: [[0, "andere"], [1, "Sprachstörung ohne Parese"], [2, "einseitige Parese"]] },
    { k: "d1", l: "Dauer", o: [[0, "< 10 min"], [1, "10–59 min"], [2, "≥ 60 min"]] },
    { k: "d2", l: "Diabetes", o: [[0, "nein"], [1, "ja"]] }
  ]};
  const scores = { type: "form", id: "scores", title: "NIHSS und ABCD2", short: "Scores", kind: "Befund", fields: [nihss, abcd2] };

  /* Zusfg: vollständige Scores, darunter freier Text; Vorschau mit Hinweis auf DAPT */
  const scoreZeilen = get => { const s = get("scores"); if (!s) return [];
    return [nihss, abcd2].map(f => [f, NMA.form.sumText(f, s)]).filter(x => x[1]).map(([f, t]) => `${f.tl}: ${t}`); };
  const summe = (get, f) => { const s = get("scores"); if (!s) return null;
    const v = f.parts.map(p => s.f[`${f.id}:${p.k}`]); return v.every(Boolean) ? v.reduce((x, y) => x + +y, 0) : null; };
  const vorschau = get => {
    const z = scoreZeilen(get), n = summe(get, nihss), t = summe(get, abcd2), out = [];
    out.push(z.length ? "Im Brief: " + z.join(", ") : "Noch kein vollständiger Score (Abschnitt NIHSS und ABCD2).");
    if ((n !== null && n <= 3) || (t !== null && t >= 4)) out.push("Minor Stroke (NIHSS bis 3)/TIA (ABCD2 ab 4): DAPT laut Schema (Verlauf: Loading, Prozedere: DAPT).");
    return out.join("\n");
  };

  /* ---------- Seite ---------- */
  const page = NMA.nfa.seite({
    id: "nfa-stroke", title: "Stroke",
    ohne: ["leit", "onset"],
    felder: [["begl", bew], ["bew", gcs], ["a", a[0]], ["onset", a[1]], ["dauer", a[2]], ["bef", ekg]],
    verlauf: [
      ["ctp", "CT + CTA + CTP", ["keine Akutpathologie"]],
      ["mrtk", "cMRT-Kurzprotokoll + Perfusion", ["unauffällig"]],
      ["gefaess", "Gefäßdarstellung", ["keine relevante Stenose"]]
    ],
    normal: { ther: [["Loading", "Loading 300 mg T-ASS und 300 mg Clopidogrel + 40 mg Pantoloc"]] },
    hinweis: {
      ccta: "innerhalb Zeitfenster: bei großem Defizit",
      cmrt: "innerhalb Zeitfenster: falls unklar",
      ctp: "Wake-up/außerhalb Zeitfenster Lyse, Intervention",
      mrtk: "Wake-up/außerhalb Zeitfenster: DWI-FLAIR-Mismatch für Lyse, FLAIR-Perfusions-Mismatch = Penumbra für Thrombektomie",
      labor: "Labor 330 + BGA (Krea), BG",
      gefaess: "US HG, CTA, MRA; Gefäßstenose? zur RR-Einstellung",
      ther: "Minor Stroke (NIHSS bis 3)/TIA (ABCD2 ab 4): jetzt Loading"
    },
    proc: [
      ["Aufnahme kardiovaskulär", "Stationäre Aufnahme zur kardiovaskulären Abklärung"],
      ["DAPT", "Ab morgen T-ASS 100 mg 1-0-0 und Clopidogrel 75 mg 1-0-0, Pantoloc 40 mg 1-0-0 (Clopidogrel nach 3 Wochen ex)", "Minor Stroke (NIHSS bis 3)/TIA (ABCD2 ab 4)"],
      ["cMRT", "cMRT"],
      ["Vaskuläre Durchuntersuchung", "Vaskuläre Durchuntersuchung (Strokeblute, 24h-EKG, 24h-RR, TTE, US HG und TCD)"]
    ],
    wv: "Bei Aggravierung/Wiederauftreten der Symptomatik bzw. Auftreten von fokal-neurologischen Defiziten (Sensibilitätsstörung, motorische Schwäche, Sehstörung, Sprach-/Sprechstörung, Schluckstörung etc.) sofortige Wiedervorstellung an der Notaufnahme!",
    extra: [["vg", kontra], ["nst", scores]]
  });
  const zm = page.modules.find(m => m.id === "zus");
  zm.deps = true;
  zm.fields = zm.fields.map(f => f.id === "zus" ? { ...f, vorschau, text: (s, get) => [...scoreZeilen(get), (s.f.zus || "").trim()].filter(Boolean).join("\n") } : f);
  NMA.data.nfaStroke = page;
})(typeof window !== "undefined" ? window : globalThis);
