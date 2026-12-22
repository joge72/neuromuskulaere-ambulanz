/* NFA Befundbesprechung: Vorgabe des Nutzers
 * „Pat. kommt zur Befundbesprechung, siehe eJournal NE von [ ] vom [ ]“, Befunde per Anklicken, Zusfg, Prozedere
 * (Zusfg und Prozedere wie auf den anderen NFA-Seiten). Befunde im Brief wie der Verlauf: „> EEG: unauffällig“.
 * Von Claude entworfen (vom Nutzer zu prüfen): Liste der Befunde und ihre Normaltexte, Zusfg-Knopf „Befunde unauffällig“. */
(function (root) {
  "use strict";
  const NMA = root.NMA;
  const g = (s, k) => (s.f[k] || "").trim();

  /* ---------- Anlass: ein Satz aus zwei Feldern ---------- */
  const anlass = { type: "form", id: "anlass", title: "Befundbesprechung", short: "Anlass", kind: "Anamnese",
    fields: [
      { id: "von", type: "area", l: "eJournal NE von", rows: 1, inline: true, silent: true },
      { id: "vom", type: "area", l: "vom", rows: 1, inline: true, nolabel: true,
        text: s => `Pat. kommt zur Befundbesprechung, siehe eJournal NE von ${g(s, "von") || "[XY]"} vom ${g(s, "vom") || "[Datum]"}.` }
    ] };

  /* ---------- Befunde per Anklicken ---------- */
  const U = ["unauffällig"];
  const befunde = { type: "form", id: "befunde", title: "Befunde", short: "Befunde", kind: "Befund",
    fields: [{ id: "bef", type: "picks", l: "Befunde", nolabelUi: true, line: "> ", o: [
      ["eeg", "EEG", ["unauffällig", "keine epilepsietypischen Potenziale"]],
      ["cmrt", "cMRT", ["unauffällig", "keine Akutpathologie"]],
      ["mrtws", "MRT WS", U],
      ["cct", "CCT", ["unauffällig", "keine Akutpathologie"]],
      ["cta", "CTA", U],
      ["labor", "Labor", ["keine Auffälligkeiten"]],
      ["liquor", "Liquor", U],
      ["nlg", "NLG/EMG", U],
      ["ep", "EP", U],
      ["ushg", "US-HG", ["keine relevante Stenose"]],
      ["tte", "TTE", U],
      ["ekg24", "24h-EKG", U],
      ["rr24", "24h-RR", U],
      ["hno", "HNO-Befund", U],
      ["augen", "Augen-Befund", U],
      ["sonst", "Sonstiges"]
    ] }] };

  const page = NMA.nfa.seite({ id: "nfa-bb", title: "Befundbesprechung",
    zus: [["Befunde unauffällig", "Die vorliegenden Befunde sind unauffällig."]] });
  page.modules = [anlass, befunde].concat(page.modules.filter(m => m.id === "zus" || m.id === "proc"));
  // Überschriften im Brief laut Nutzer „Zsfg:“ und „Proc:“
  page.modules.forEach(m => { if (m.id === "zus" || m.id === "proc") m.fields = m.fields.map(f => ({ ...f, tl: m.id === "zus" ? "Zsfg" : "Proc" })); });
  NMA.data.nfaBb = page;
})(typeof window !== "undefined" ? window : globalThis);
