/* Prüft die Rechenregeln der Skalen. Aufruf: node tests/run.js */
"use strict";
require("../assets/nma.js");
require("../daten/neurostatus.js");
require("../daten/als.js");
require("../daten/register.js");
require("../daten/dm.js");
require("../daten/ndm.js");
require("../daten/nfa-regeln.js");
require("../daten/nfa.js");
require("../daten/nfa-epi.js");
require("../daten/nfa-n7.js");
require("../daten/nfa-koma.js");
require("../daten/nfa-ks.js");
require("../daten/nfa-lumbago.js");
require("../daten/nfa-ms.js");
require("../daten/nfa-schwindel.js");
require("../daten/nfa-stroke.js");
require("../daten/nfa-tloc.js");
require("../daten/nfa-bb.js");
const { u, data, exam } = globalThis.NMA;
let fail = 0, n = 0;
function eq(name, got, exp) {
  n++;
  const ok = JSON.stringify(got) === JSON.stringify(exp);
  if (!ok) { fail++; console.log("FEHLER", name, "\n  erwartet:", exp, "\n  erhalten:", got); }
}
const near = (a, b) => Math.abs(a - b) < 1e-6;

/* Hilfsfunktionen */
eq("num Komma", u.num("12,5"), 12.5);
eq("num leer", u.num(""), null);
eq("fmt", u.fmt(0.4567, 2), "0,46");
eq("join ohne false", u.join(["a", false, null, "b"]), "a, b");
eq("fmtD", u.fmtD("2026-03-15"), "15.03.2026");
eq("months 1 Jahr", Math.round(u.months("2025-01-01", "2026-01-01") * 100) / 100, 11.99);

/* ALSFRS-R */
const A = data.als.calc;
const full = v => Object.fromEntries(["i1","i2","i3","i4","i5a","i5b","i6","i7","i8","i9","i10","i11","i12"].map(k => [k, v]));
eq("ALSFRS normal", A.alsfrs(full(4), false).total, 48);
eq("ALSFRS unvollständig", A.alsfrs({ i1: 4 }, false).complete, false);
const ex = { i1: 3, i2: 4, i3: 3, i4: 2, i5a: 3, i6: 3, i7: 3, i8: 2, i9: 1, i10: 4, i11: 4, i12: 4 };
const r = A.alsfrs(ex, false);
eq("ALSFRS Summe", [r.total, r.bulbar, r.fine, r.gross, r.resp], [36, 10, 8, 6, 12]);
eq("ALSFRS 5b statt 5a", A.alsfrs({ ...ex, i5a: 0, i5b: 4 }, true).total, 37);
eq("ΔFS", near(A.deltaFS(36, 12), 1), true);
eq("ΔFS Klassen", [A.deltaFSClass(0.3), A.deltaFSClass(0.5), A.deltaFSClass(1.0), A.deltaFSClass(1.2)], ["langsam", "intermediär", "intermediär", "rasch"]);
eq("ΔFS ohne Dauer", A.deltaFS(40, 0), null);

/* King's */
eq("King's normal = 1", A.kings(full(4), false).stage, 1);
eq("King's bulbär", A.kings({ ...full(4), i2: 3 }, false).stage, 1);
eq("King's 3 Regionen", A.kings(ex, false).stage, 3);
eq("King's 4A Gastrostomie", A.kings({ ...full(4), i5b: 3 }, true).label, "4A");
eq("King's 4B NIV", A.kings({ ...full(4), i12: 3 }, false).label, "4B");
eq("King's 4B Dyspnoe 0", A.kings({ ...full(4), i10: 0 }, false).label, "4B");
eq("King's Dyspnoe 1 ist nicht 4B", A.kings({ ...full(4), i10: 1 }, false).stage, 1);
eq("King's 4A+4B", A.kings({ ...full(4), i12: 2 }, true).label, "4A + 4B");

/* MiToS */
eq("MiToS 0", A.mitos(full(4)).stage, 0);
eq("MiToS Gehen", A.mitos({ ...full(4), i8: 1 }).stage, 1);
eq("MiToS Kommunikation braucht 1 UND 4", A.mitos({ ...full(4), i1: 1 }).stage, 0);
eq("MiToS Kommunikation", A.mitos({ ...full(4), i1: 1, i4: 0 }).stage, 1);
eq("MiToS Atmung Item 12 = 2", A.mitos({ ...full(4), i12: 2 }).stage, 1);
eq("MiToS Atmung Item 12 = 3", A.mitos({ ...full(4), i12: 3 }).stage, 0);
eq("MiToS 4", A.mitos({ ...full(0) }).stage, 4);

/* Gewicht */
eq("Gewichtsverlust", near(A.weightLoss(80, 72), 10), true);
eq("BMI", Math.round(A.bmi(70, 175) * 10) / 10, 22.9);

/* Brieftext ALSFRS-R komplett */
const alsMod = data.als.modules.find(m => m.id === "alsfrs");
const st = { f: { date: "2026-12-04", onset: "2025-12-04", peg: "nein" }, i: ex, list: { prev: [{ v: "40", date: "2026-09-04" }] } };
const out = alsMod.evaluate(st, u);
eq("ALS Text enthält Summe", out.text.includes("ALSFRSR vom 04.12.2026: 36 Punkte (3-4-3-2-3-3-3-2-1-4-4-4)."), true);
eq("ALS Brief ohne ΔFS", out.text.includes("ΔFS"), false);
eq("ΔFS weiter auf dem Bildschirm", out.rows.some(r => r.l.startsWith("ΔFS")), true);
eq("ALS Brief ohne King's-Schätzung und Veränderung", /King|Veränderung/.test(out.text), false);
eq("ALS Brief: zwei ALSFRSR-Zeilen und MiToS", out.text.split("\n").length, 3);
eq("MiToS im Brief", out.text.split("\n")[2], "MiToS-Stadium 0.");

/* DM */
const D = data.dm1.calc;
eq("ESS Klassen", [10, 11, 13, 16].map(D.essClass), ["normal", "leicht erhöhte Tagesschläfrigkeit", "mäßig erhöhte Tagesschläfrigkeit", "ausgeprägte Tagesschläfrigkeit"]);
eq("ESS ungültig", D.essClass(25), null);
eq("EKG normal", D.ecgFlags(180, 100, 420).length, 0);
eq("EKG AV-Block I", D.ecgFlags(220, null, null)[0].startsWith("PR > 200"), true);
eq("EKG PR 240", D.ecgFlags(240, null, null)[0].startsWith("PR ≥ 240"), true);
eq("EKG QRS 120", D.ecgFlags(null, 120, null).length, 1);
const mirs = data.dm1.modules.find(m => m.id === "mirs");
eq("MIRS Text", mirs.evaluate({ i: { mirs: 3 } }).text, "MIRS 3/5 (distale Schwäche).");
for (const k of ["dm1", "dm2"]) {
  eq(k + " Notfallpass im Procedere", data[k].modules.find(m => m.id === "proc").fields[0].chips.some(c => c[1].includes("Notfallpass für Muskelkranke")), true);
  eq(k + " ohne Textbausteine-Modul", data[k].modules.some(m => m.type === "snippets"), false);
  eq(k + " Diagnose in der Zusammenfassung", data[k].modules.find(m => m.id === "zus").fields[0].chips[0][0], "Diagnose");
  eq(k + " Procedere unpersönlich", data[k].modules.find(m => m.id === "proc").fields[0].chips.filter(c => /\b(wir|Wir|unser|uns)\b/.test(c[1])).map(c => c[0]), []);
}
eq("DM1 Familienplanung, DM2 Statine", [data.dm1, data.dm2].map(d => d.modules.find(m => m.id === "proc").fields[0].chips.slice(-1)[0][0]), ["Familienplanung", "Statine"]);
eq("DM2 ohne MIRS", data.dm2.modules.some(m => m.id === "mirs"), false);


/* Neurostatus: Raster */
const mrcIt = globalThis.NMA.ns.mrc(["nflex", "schab", "ellf", "handext", "hfl", "kext", "df"]);
const allFive = {}; ["schab", "ellf", "handext", "hfl", "kext", "df"].forEach(k => { allFive[k + "_r"] = "5"; allFive[k + "_l"] = "5"; });
eq("MRC Summe 60", exam.mrcSum(mrcIt, allFive), { complete: true, sum: 60 });
eq("MRC 4- und 4+ zählen 4", exam.mrcSum(mrcIt, { ...allFive, df_r: "4-", df_l: "4+" }).sum, 58);
eq("MRC unvollständig", exam.mrcSum(mrcIt, { schab_r: "5" }).complete, false);
eq("MRC Text normal", exam.gridText(mrcIt, allFive), "Kraft (MRC): 5/5 in allen geprüften Muskelgruppen; MRC-Summenscore 60/60");
eq("MRC Text Parese", exam.gridText(mrcIt, { ...allFive, df_r: "3", df_l: "4", nflex: "4" }),
  "Kraft (MRC): Nackenbeugung 4; Fußhebung re 3, li 4; übrige geprüfte Muskelgruppen 5/5; MRC-Summenscore 57/60");
eq("MRC nur auffällige Seite", exam.gridText(mrcIt, { ...allFive, df_r: "3" }), "Kraft (MRC): Fußhebung re 3; übrige geprüfte Muskelgruppen 5/5; MRC-Summenscore 58/60");
eq("MRC Text bds gleich", exam.gridText(mrcIt, { hfl_r: "4", hfl_l: "4" }), "Kraft (MRC): Hüftbeugung bds 4; übrige geprüfte Muskelgruppen 5/5");
eq("MRC leer", exam.gridText(mrcIt, {}), null);
const merIt = globalThis.NMA.ns.reflexe();
const merN = {}; ["bsr", "rpr", "tsr", "psr", "asr"].forEach(k => { merN[k + "_r"] = "2"; merN[k + "_l"] = "2"; });
eq("MER normal", exam.gridText(merIt, merN), "MER seitengleich mittellebhaft");
eq("MER auffällig", exam.gridText(merIt, { ...merN, asr_r: "0", asr_l: "0", psr_r: "4", psr_l: "3" }),
  "MER PSR re gesteigert, li lebhaft; ASR bds fehlend; übrige mittellebhaft");

/* Neurostatus: Befundzeilen */
/* ALS: Neurostatus im Briefstil */
const alsSt = data.als.modules.find(m => m.id === "status");
const G = id => alsSt.groups.find(g => g.items.some(i => i.id === id)).items.find(i => i.id === id);
eq("Brief: Normalbefund mit Ergänzung", exam.briefItem(G("atrOE"), { sel: ["n"], note: "bei schlanker Regio interosseus I bds" }),
  "Trophik unauffällig (bei schlanker Regio interosseus I bds)");
eq("Brief: auffällig mit Seite", exam.briefItem(G("knips"), { sel: ["pos"], side: "re" }), "Knips/Trömner Reflex re. positiv");
eq("Brief: Faszikulationen", exam.briefItem(G("faszOE"), { sel: ["bds"] }), "Faszikulationen an beiden Armen");
eq("Brief: PMR", exam.briefItem(G("pmr"), { sel: ["pp"] }), "PMR +/+");
eq("Brief: Kraft", exam.briefGrid(G("mrcOE"), { schab_r: "5", schab_l: "5", faust_r: "4-" }),
  "Kraft: Schulterabduktion: rechts KG5, links KG5. Faustschluss: rechts KG4-");
eq("Brief: Reflexe zusammengefasst", exam.briefGrid(G("merOE"), { tsr_r: "2", tsr_l: "2", bsr_r: "2", bsr_l: "2", rpr_r: "2", rpr_l: "2" }), "TSR, BSR und RPR bds. mlh.");
eq("Brief: Reflexe gemischt", exam.briefGrid(G("merUE"), { psr_r: "4", psr_l: "4", asr_r: "2", asr_l: "0" }), "PSR bds. gesteigert, ASR re. mlh., li. erloschen");
const allN = {}; alsSt.groups.forEach(g => g.items.forEach(it => { if (!it.grid) allN[it.id] = { sel: ["n"] }; }));
const gN = {}; alsSt.groups.forEach(g => g.items.forEach(it => { if (it.grid) { gN[it.id] = {}; const n = it.grid === "mrc" ? "5" : "2"; it.rows.forEach(([id, , single]) => { if (single) gN[it.id][id] = n; else { gN[it.id][id + "_r"] = n; gN[it.id][id + "_l"] = n; } }); } }));
const lines = exam.briefLines(alsSt.groups, { x: allN, g: gN });
eq("Brief: Zeilen", lines, [
  "Patient ist wach, allseits orientiert. Kein Meningismus.",
  "HN: Pupillen rund, mittelweit, isokor, LR stgl. auslösbar. Keine Bulbusbewegungsstörung, keine Doppelbilder. V+VII: stgl. innerviert. Kaudale HN stgl. innerviert. Keine Fibrillationen/Atrophie der Zunge.",
  "Sprache: Keine Dysarthrie, keine Aphasie.",
  "Nacken: Kopfhaltung regelrecht. Kraft: Nackenbeugung: KG5. Nackenstreckung: KG5.",
  "OE: Trophik unauffällig. Tonus: normal. Kraft: Schulterabduktion: rechts KG5, links KG5. Ellbogenextension: rechts KG5, links KG5. Ellbogenflexion: rechts KG5, links KG5. Handgelenksstreckung: rechts KG5, links KG5. Faustschluss: rechts KG5, links KG5. Fingerspreizen: rechts KG5, links KG5. TSR, BSR und RPR bds. mlh. Knips/Trömner Reflex bds. negativ. Sensibilität auf Berührung normal. Keine Faszikulationen. PMR -/-.",
  "UE: Trophik unauffällig. Tonus: normal. Kraft: Hüftflexion: rechts KG5, links KG5. Kniestreckung: rechts KG5, links KG5. Fußdorsalflexion: rechts KG5, links KG5. Plantarflexion: rechts KG5, links KG5. PSR und ASR bds. mlh. Babinski unauffällig. Sensibilität auf Berührung normal. Keine Faszikulationen.",
  "Koordination: FNV und KHV bds. zielsicher.",
  "Zehenspitzengang und Fersengang bds. möglich.",
  "Atmung: unauffällig, keine Atemhilfsmuskulatur.",
  "Affekt: unauffällig.",
  "Kognition/Verhalten: unauffällig."
]);
const gLow = JSON.parse(JSON.stringify(gN)); gLow.mrcOE.handext_r = "4-"; gLow.mrcUE.df_l = "3";
const SUMIT = data.als.mrcSumItem;
eq("MRC-Summenscore über OE und UE", exam.mrcSumOf(SUMIT, alsSt.groups, gLow).sum, 57);
eq("MRC-Summenscore unvollständig", exam.mrcSumOf(SUMIT, alsSt.groups, { mrcOE: { schab_r: "5" } }).complete, false);
eq("Status enthält keinen Summenscore mehr", exam.briefLines(alsSt.groups, { x: {}, g: gN }).some(l => l.includes("Summenscore")), false);
eq("Nackenkraft ohne Seite", exam.briefGrid(G("mrcNacken"), { nflex: "4", next: "5" }), "Kraft: Nackenbeugung: KG4. Nackenstreckung: KG5");

/* Scores: MRC-Summenscore-Modul */
const sumMod = data.als.modules.find(m => m.id === "mrcsum");
const ctxOf = g => ({ state: () => ({ g }), groups: () => alsSt.groups });
const r1 = sumMod.evaluate({ f: { date: "2026-12-10" } }, u, ctxOf(gLow));
eq("Score-Text ohne Vorwerte", r1.text, "MRC-Sum am 10.12.2026: 57/60.");
const r2 = sumMod.evaluate({ f: { date: "2026-12-10" }, list: { prev: [{ v: "59", date: "2026-09-01" }, { v: "60", date: "2026-06-01" }] } }, u, ctxOf(gLow));
eq("MRC-Sum: alle Werte untereinander, ältester zuerst", r2.text, "MRC-Sum am 01.06.2026: 60/60.\nMRC-Sum am 01.09.2026: 59/60.\nMRC-Sum am 10.12.2026: 57/60.");
const r2b = sumMod.evaluate({ f: { date: "2026-12-10" }, list: { prev: [{ v: "58", date: "2026-12-10" }, { v: "", date: "2026-01-01" }, { v: "70", date: "2026-02-01" }] } }, u, ctxOf(gLow));
eq("MRC-Sum: gleicher Tag, leere und unplausible Werte ausgelassen", r2b.text, "MRC-Sum am 10.12.2026: 57/60.");
eq("Score-Verlauf", r2.rows[0].n, "Veränderung zum letzten Wert: −2");
eq("Score unvollständig ohne Text", sumMod.evaluate({ f: {} }, u, ctxOf({})).text, "");
eq("Scores-Überschrift", sumMod.heading, "Scores");

/* ALSFRS-R: deutscher Wortlaut */
const af = data.als.modules.find(m => m.id === "alsfrs");
eq("ALSFRS-R ohne Quellenangabe", af.source, undefined);
eq("ALSFRS-R Frage 12", af.groups[3].items[2].label, "12 Atemhilfen");
eq("ALSFRS-R Frage 1 Wortlaut", af.groups[0].items[0].options[0][1], "Normaler Sprachfluss");
eq("Brief: leere Gruppen fehlen", exam.briefLines(alsSt.groups, { x: { affekt: { sel: ["pba"] } }, g: {} }), ["Affekt: pathologisches Lachen/Weinen."]);

/* ALS: Anamnese-Modul */
const anam = data.als.modules.find(m => m.id === "anam");
eq("Anamnese bei beiden Konsultationsarten", anam.visit, undefined);
eq("ALS ohne Konsultationsart", data.als.visits, false);
eq("ALS-Reihenfolge ohne Textbausteine", data.als.order.alle, ["anam", "status", "mrcsum", "alsfrs", "kings", "mess", "check", "zus", "proc", "tools"]);
eq("ALS ohne visit-Markierungen", JSON.stringify(data.als.modules.map(m => [m.visit, (m.items || m.fields || []).map(x => x.visit)])).includes('"erst"') || JSON.stringify(data.als.modules.map(m => [m.visit, (m.items || m.fields || []).map(x => x.visit)])).includes('"verlauf"'), false);
eq("Checkliste optional", data.als.modules.find(m => m.id === "check").optional, true);
eq("Aufklappbare Abschnitte", anam.fields.filter(f => f.collapsible).map(f => f.id), ["vorerk", "fam", "sozial", "veg", "bef"]);
eq("Immer sichtbar: Anamnese, DD, Medikamente", anam.fields.filter(f => !f.collapsible).map(f => f.id), ["anam", "dd", "med"]);
eq("Vegetativum-Vorschläge", anam.fields.find(f => f.id === "veg").chips.join(","), "Orthostatische Dysregulation,Obstipation,Diarrhoe,Stuhlinkontinenz,Harninkontinenz,Einschlafstörung,Durchschlafstörung,Appetitminderung");
eq("Vegetativum unauffällig", anam.fields.find(f => f.id === "veg").def, "Appetit, Verdauung, Miktion und Schlaf regelrecht");
eq("Familienanamnese unauffällig", anam.fields.find(f => f.id === "fam").def, "Keine bekannten Fälle einer ALS, FTD oder anderweitiger Motoneuronerkrankungen. Kein H.a. andere neurologische Erkrankungen.");
eq("Medikamente nach früheren Erkrankungen", anam.fields.map(f => f.id).slice(2, 4), ["vorerk", "med"]);
eq("Signaturen enden mit Sonstiges", anam.fields.find(f => f.id === "med").sigs.slice(-1)[0], "Sonstiges");
eq("DD ohne Überschrift im Brief", anam.fields.find(f => f.id === "dd").nolabel, true);
eq("Vorliegende Befunde: 9 Auswahlpunkte", anam.fields.find(f => f.id === "bef").o.map(o => o[1]).join(","), "EMG,NLG,Labor,cMRT,MRT HWS,MRT LWS,Liquor,Genetik,Sonstiges");
eq("ALS ohne Erstvorstellungs-Checkliste", data.als.modules.some(m => m.id === "checkErst"), false);

/* DM1/DM2: Neurostatus im Briefstil */
const dmSt = k => data[k].modules.find(m => m.id === "status");
const dmItem = (k, id) => dmSt(k).groups.find(g => g.items.some(i => i.id === id)).items.find(i => i.id === id);
eq("DM Status im Briefstil", [dmSt("dm1").style, dmSt("dm2").style], ["brief", "brief"]);
eq("DM1 Ptosis mit Seite", exam.briefItem(dmItem("dm1", "ptosis"), { sel: ["ptosis"], side: "bds" }), "Ptosis bds.");
eq("DM1 Griffmyotonie", exam.briefItem(dmItem("dm1", "griff"), { sel: ["ja", "warm"] }), "Griffmyotonie vorhanden, mit Warm-up-Phänomen");
eq("DM2 Wadenhypertrophie", exam.briefItem(dmItem("dm2", "atrUE"), { sel: ["wade"], side: "bds" }), "Wadenhypertrophie bds.");
const allNormal = k => { const x = {}, g = {}; dmSt(k).groups.forEach(gr => gr.items.forEach(it => { if (it.grid) { g[it.id] = {}; const n = it.grid === "mrc" ? "5" : "2"; it.rows.forEach(([id, , single]) => { if (single) g[it.id][id] = n; else { g[it.id][id + "_r"] = n; g[it.id][id + "_l"] = n; } }); } else x[it.id] = { sel: ["n"] }; })); return { x, g }; };
const dm1Lines = exam.briefLines(dmSt("dm1").groups, allNormal("dm1"));
eq("DM1 Zeilenanfänge", dm1Lines.map(l => l.split(/[:.]/)[0]), ["Patient ist wach, allseits orientiert", "HN", "Sprache", "Nacken", "Myotonie", "OE", "UE", "Koordination", "Zehenspitzengang und Fersengang bds"]);
eq("DM1 Myotonie-Zeile", dm1Lines[4], "Myotonie: Keine Griffmyotonie. Keine Perkussionsmyotonie.");
const dm2Lines = exam.briefLines(dmSt("dm2").groups, allNormal("dm2"));
eq("DM2 mit Muskulatur-Zeile", dm2Lines.some(l => l === "Muskulatur: Kein Muskeldruckschmerz."), true);
eq("DM2 Koordination mit Tremor", dm2Lines.find(l => l.startsWith("Koordination")), "Koordination: FNV und KHV bds. zielsicher. Kein Tremor.");
eq("DM MRC-Sum berechenbar", exam.mrcSumOf({ sumOf: ["mrcOE", "mrcUE"] }, dmSt("dm2").groups, allNormal("dm2").g), { rows: exam.mrcSumOf({ sumOf: ["mrcOE", "mrcUE"] }, dmSt("dm2").groups, allNormal("dm2").g).rows, complete: true, done: 12, sum: 60 });
for (const k of ["dm1", "dm2"]) {
  eq(k + " Reihenfolge", data[k].order.alle.filter(id => ["anam", "status", "mrcsum", "zus", "proc"].includes(id)), ["anam", "status", "mrcsum", "zus", "proc"]);
  const an = data[k].modules.find(m => m.id === "anam");
  eq(k + " Anamnese ohne DD-Feld", an.fields.some(f => f.id === "dd"), false);
  eq(k + " Familienanamnese DM-spezifisch", an.fields.find(f => f.id === "fam").def.includes("myotonen Dystrophie"), true);
}
eq("MIRS unter Scores", mirs.textGroup, "Scores");

/* Konsultationsart */
for (const k of ["als", "dm1", "dm2"]) {
  const d = data[k];
  if (k !== "als") eq(k + " Erst-Checkliste optional", d.modules.find(m => m.id === "checkErst").optional, true);
  eq(k + " Verlaufs-Checkliste optional", d.modules.find(m => m.id === "check").optional, true);
  eq(k + " ohne Konsultationsart", d.visits, false);
  eq(k + " Neurostatus bei beiden", !!d.modules.find(m => m.id === "status") && !d.modules.find(m => m.id === "status").visit, true);
  for (const v of ["alle"]) {
    const ids = d.modules.map(m => m.id);
    eq(k + " Reihenfolge " + v + " kennt alle Module", d.order[v].every(id => ids.includes(id)), true);
  }
}
/* ALS: Vorwert zählt in der Erstvorstellung nicht */
/* ALSFRS-R: Format wie im Brief, letzter Score darüber */
const ex2 = { i1: 2, i2: 2, i3: 3, i4: 4, i5a: 4, i6: 4, i7: 4, i8: 4, i9: 4, i10: 4, i11: 4, i12: 4 };
const t2 = alsMod.evaluate({ f: { date: "2026-03-12", peg: "nein" }, i: ex2, list: { prev: [{ v: "3-2-3-4-4-4-4-4-4-4-4-4", date: "2025-11-03" }] } }, u).text.split("\n");
eq("ALSFRSR Zeile letzter Score", t2[0], "ALSFRSR vom 03.11.2025: 44 Punkte (3-2-3-4-4-4-4-4-4-4-4-4).");
eq("ALSFRSR Zeile aktuell", t2[1], "ALSFRSR vom 12.03.2026: 43 Punkte (2-2-3-4-4-4-4-4-4-4-4-4).");
eq("MiToS mit Domänen", alsMod.evaluate({ f: { date: "2026-03-12", peg: "nein" }, i: { ...ex2, i3: 1, i8: 1 } }, u).text.split("\n").pop(), "MiToS-Stadium 2 (Verlust der Selbständigkeit: Gehen/Selbstversorgung, Schlucken).");
eq("Früherer Score nur Gesamtwert", alsMod.evaluate({ f: { date: "2026-03-12", peg: "nein" }, i: ex2, list: { prev: [{ v: "44", date: "2025-11-03" }] } }, u).text.split("\n")[0], "ALSFRSR vom 03.11.2025: 44 Punkte.");
const t3 = alsMod.evaluate({ f: { date: "2026-03-12", peg: "nein" }, i: ex2, list: { prev: [{ v: "45", date: "2025-11-03" }, { v: "47", date: "2025-03-01" }, { v: "44", date: "2025-12-15" }] } }, u).text.split("\n");
eq("ALSFRS-R: alle früheren Scores untereinander, chronologisch", t3.slice(0, 4), ["ALSFRSR vom 01.03.2025: 47 Punkte.", "ALSFRSR vom 03.11.2025: 45 Punkte.", "ALSFRSR vom 15.12.2025: 44 Punkte.", "ALSFRSR vom 12.03.2026: 43 Punkte (2-2-3-4-4-4-4-4-4-4-4-4)."]);
const t4 = alsMod.evaluate({ f: { date: "2026-03-12", peg: "nein" }, i: ex2, list: { prev: [{ v: "44", date: "2026-03-12" }] } }, u).text.split("\n");
eq("ALSFRS-R: früherer Score vom selben Tag wird nicht doppelt aufgeführt", t4[0], "ALSFRSR vom 12.03.2026: 43 Punkte (2-2-3-4-4-4-4-4-4-4-4-4).");
eq("Letzter Score ungültig", A.parsePrev("3-2-3"), { error: true });
eq("Letzter Score > 48 ungültig", A.parsePrev("50"), { error: true });
eq("Letzter Score mit Leerzeichen", A.parsePrev("3 2 3 4 4 4 4 4 4 4 4 4").total, 44);
eq("Frage 4 Stufe 1", af.groups[1].items[0].options[3][1], "Kann Stift halten, aber nicht schreiben");
eq("Frage 10 Stufe 0 wie Original", af.groups[3].items[0].options[4][1], "Erhebliche Atemnot, maschinelle Beatmung wird erwogen");
eq("Frage 12 ohne Stundenangaben", af.groups[3].items[2].options.some(o => /h\)/.test(o[1])), false);

/* Messwerte: Spirometrie nur nach Anklicken */
const messM = data.als.modules.find(m => m.id === "mess");
eq("FVC ohne Klick nicht im Text", messM.evaluate({ f: { fvc: "70" } }, u).text, "");
eq("FVC nach Klick im Text", messM.evaluate({ f: { spiro: "ja", fvc: "70" } }, u).text, "Messwerte:\nFVC sitzend 70 % Soll.");
eq("Handdynamometrie ohne Klick nicht im Text", messM.evaluate({ f: { handR: "30" } }, u).text, "");
eq("Messwerte-Reihenfolge im Brief", messM.evaluate({ f: { hand: "ja", handR: "32", kg: "70", spiro: "ja", fvc: "80" } }, u).text, "Messwerte:\nHanddynamometrie rechts 32 kg; Gewicht 70,0 kg; FVC sitzend 80 % Soll.");
eq("Messwerte je Thema eine Zeile", messM.fieldRows.map(r => r[0]), ["hand", "kg", "spiro"]);



/* King's-Stadium klinisch */
const sel = v => ({ sel: [v] });
const sugg = A.kingsRegions({ x: { zunge: sel("fib"), faszOE: sel("bds"), atrUE: sel("n") }, g: { mrcUE: { df_r: "5" } } }, { i8: 4 });
eq("Region bulbär aus Zunge", sugg.b, { on: true, why: ["Zunge"] });
eq("Region OE aus Faszikulationen", sugg.oe.on, true);
eq("Region UE nicht betroffen", sugg.ue.on, false);
eq("Region UE aus ALSFRS-R Frage 8", A.kingsRegions({}, { i8: 3 }).ue.why, ["ALSFRS-R Frage 8"]);
eq("Region UE aus Kraft", A.kingsRegions({ g: { mrcUE: { df_l: "4" } } }, {}).ue.on, true);
eq("Aphasie zählt nicht bulbär", A.kingsRegions({ x: { sprache: sel("aph") } }, {}).b.on, false);
eq("King's 2 Regionen", A.kingsClinical({ b: true, oe: true, ue: false }, false, false).label, "2");
eq("King's 4A", A.kingsClinical({ b: true }, true, false).label, "4A");
eq("King's 4A + 4B", A.kingsClinical({}, true, true).label, "4A + 4B");
eq("King's ohne Region", A.kingsClinical({}, false, false).stage, null);
const kMod = data.als.modules.find(m => m.id === "kings");
const kctx = (st, af, ms) => ({ state: id => ({ status: st, alsfrs: af, mess: ms })[id], groups: () => [] });
const k1 = kMod.evaluate({ f: {} }, u, kctx({ x: { zunge: sel("fib"), faszOE: sel("bds") }, g: {} }, { i: {}, f: { peg: "nein" } }, { f: {} }));
eq("King's-Text aus Vorschlag", k1.text, "King's-Stadium 2 (bulbär und obere Extremität betroffen).");
const k2 = kMod.evaluate({ f: { reg_oe: "nein", niv: "ja" } }, u, kctx({ x: { zunge: sel("fib"), faszOE: sel("bds") }, g: {} }, { i: {}, f: {} }, { f: {} }));
eq("King's korrigiert und NIV", k2.text, "King's-Stadium 4B (bulbär betroffen; NIV indiziert).");
const k3 = kMod.evaluate({ f: {} }, u, kctx({ x: {}, g: {} }, { i: { i12: 3 }, f: { peg: "ja" } }, { f: {} }));
eq("King's: liegende PEG und NIV schlagen 4A + 4B vor", k3.text, "King's-Stadium 4A + 4B (Gastrostomie indiziert; NIV indiziert).");
eq("King's in Scores", kMod.textGroup, "Scores");
const k4 = kMod.evaluate({ f: { reg_b: "ja", reg_oe: "ja", reg_ue: "ja" } }, u, kctx({ x: {}, g: {} }, { i: {}, f: {} }, { f: {} }));
eq("King's 3 Regionen sprachlich", k4.text, "King's-Stadium 3 (bulbär, obere und untere Extremität betroffen).");
eq("Kein ALSFRS-Vergleich bei leerer Skala", k4.rows.some(r => r.l === "Zum Vergleich"), false);
eq("ALSFRS-R zeigt King's nicht mehr", alsMod.evaluate(st, u).rows.some(r => r.l.startsWith("King")), false);
eq("Handdynamometrie nach Klick", messM.evaluate({ f: { hand: "ja", handR: "32", handL: "28" } }, u).text, "Messwerte:\nHanddynamometrie rechts 32 kg, links 28 kg.");

/* Vorbrief: selbst erzeugten Brief zurücklesen */
const VB = globalThis.NMA.vorbrief;
const SIGS = globalThis.NMA.ns.SIGS;
const alsTxt = alsMod.evaluate({ f: { date: "2026-09-10", peg: "nein" }, i: { i1: 4, i2: 4, i3: 4, i4: 3, i5a: 4, i6: 3, i7: 4, i8: 4, i9: 4, i10: 4, i11: 3, i12: 3 }, list: { prev: [{ v: "4-4-4-4-4-3-4-4-4-4-3-3", date: "2026-06-15" }, { v: "46", date: "2026-03-01" }] } }, u).text;
const sumTxt = data.als.modules.find(m => m.id === "mrcsum").evaluate({ f: { date: "2026-09-10" }, list: { prev: [{ v: "60", date: "2026-06-15" }] } }, u, { state: () => ({ g: gLow }), groups: () => alsSt.groups }).text;
const letter = ["Anamnese: Zunehmende Schwäche.\nKeine Schmerzen.", "Frühere Erkrankungen: Arterielle Hypertonie", "Medikamente:\nRiluzol 50 mg 1-0-1\nBaclofen 10 mg 1-1-1\nVitamin D 20.000 IE alle 14 Tage",
  "Familienanamnese: Leer.", "Sozialanamnese: Verheiratet, Lehrer", "Vegetativum: Obstipation", "Neurologischer Status:\nPatient ist wach.", "Scores:\n" + sumTxt + "\n" + alsTxt, "Procedere:\n- Kontrolle in 3 Monaten"].join("\n\n");
const pv = VB.parse(letter, SIGS);
eq("Vorbrief: alle ALSFRS-R-Werte, ältester zuerst", pv.alsfrs.map(x => `${x.date} ${x.total} ${x.items ? x.items.join("-") : "-"}`),
  ["2026-03-01 46 -", "2026-06-15 45 4-4-4-4-4-3-4-4-4-4-3-3", "2026-09-10 44 4-4-4-3-4-3-4-4-4-4-3-3"]);
eq("Vorbrief: alle MRC-Sum-Werte, ältester zuerst", pv.mrc, [{ v: 60, date: "2026-06-15" }, { v: 57, date: "2026-09-10" }]);
eq("Vorbrief: älteres MRC-Format mit „Vorwerte“", VB.parse("MRC-Sum am 10.09.2026: 59/60 (Vorwerte: 60/60 am 15.06.2026, 58/60 am 01.01.2026).", SIGS).mrc.map(x => x.v), [58, 60, 59]);
eq("Vorbrief: Medikamente mit Signatur", pv.meds, [{ name: "Riluzol 50 mg", sig: "1-0-1" }, { name: "Baclofen 10 mg", sig: "1-1-1" }, { name: "Vitamin D 20.000 IE alle 14 Tage", sig: "" }]);
eq("Vorbrief: Abschnitte", [pv.vorerk, pv.fam, pv.sozial], ["Arterielle Hypertonie", "Leer.", "Verheiratet, Lehrer"]);
const pv2 = VB.parse(letter.replace(/\n/g, "\r\n"), SIGS);
eq("Vorbrief: Windows-Zeilenumbrüche", [pv2.alsfrs.length, pv2.meds.length, pv2.sozial], [3, 3, "Verheiratet, Lehrer"]);
const kis = "Frühere Erkrankungen: Diabetes mellitus Typ 2\nMedikamente: Riluzol 50 mg 1-0-1; Metformin 1000 mg 1-0-1\nFamilienanamnese: unauffällig";
const pv3 = VB.parse(kis, SIGS);
eq("Vorbrief: Abschnitte ohne Leerzeilen (KIS)", [pv3.vorerk, pv3.fam], ["Diabetes mellitus Typ 2", "unauffällig"]);
eq("Vorbrief: Medikamente in einer Zeile mit Strichpunkt", pv3.meds.map(r => r.name + "|" + r.sig), ["Riluzol 50 mg|1-0-1", "Metformin 1000 mg|1-0-1"]);
eq("Vorbrief: ALSFRS-R ohne Einzelwerte", VB.parse("ALSFRSR vom 03.11.2025: 44 Punkte.", SIGS).alsfrs, [{ date: "2025-11-03", total: 44, items: null }]);
eq("Vorbrief: ALSFRS-R mit Bindestrich-Schreibweise", VB.parse("ALSFRS-R vom 3.11.2025: 40 Punkte", SIGS).alsfrs[0].date, "2025-11-03");
eq("Vorbrief: unplausibler Wert ignoriert", VB.parse("ALSFRSR vom 03.11.2025: 52 Punkte", SIGS).alsfrs, []);
eq("Vorbrief: gleicher Tag doppelt, Einzelwerte gewinnen", VB.parse("ALSFRSR vom 03.11.2025: 44 Punkte.\nALSFRSR vom 03.11.2025: 44 Punkte (4-4-4-4-4-4-4-4-4-4-2-2).", SIGS).alsfrs.map(x => x.items ? "mit" : "ohne"), ["mit"]);
eq("Vorbrief: leerer Text", VB.parse("", SIGS), { alsfrs: [], mrc: [], meds: [], vorerk: "", fam: "", sozial: "" });
eq("Vorbrief: DM-Befunde mit Datum stören nicht", VB.sections("Befunde (14.12.2026): EKG: PR 180 ms\n\nSozialanamnese: Pensionist")["Sozialanamnese"], "Pensionist");

/* ALSFRS-R-Schnelleingabe */
const qf = alsMod.fields.find(f => f.id === "quick");
const qs = { f: { peg: "nein", quick: "" }, i: {}, exp: { i3: true } };
eq("Schnelleingabe unvollständig", qf.onInput(qs, "4433"), false);
eq("Schnelleingabe übernimmt 12 Werte", [qf.onInput(qs, "4-4-3-3-4-4-4-4-4-4-4-2"), A.alsfrs(qs.i, false).total, qs.i.i12, qs.f.quick], [true, 44, 2, ""]);
const qs2 = { f: { peg: "ja" }, i: {}, exp: {} };
qf.onInput(qs2, "444444444444");
eq("Schnelleingabe mit PEG füllt 5b", [qs2.i.i5b, qs2.i.i5a], [4, undefined]);
eq("Schnelleingabe lehnt Werte über 4 ab", qf.onInput({ f: {}, i: {}, exp: {} }, "444444444445"), false);

/* Procedere-Knöpfe */
for (const k of ["als", "dm1", "dm2"]) {
  const pf = data[k].modules.find(m => m.id === "proc").fields[0];
  eq(k + " Procedere-Knöpfe zeilenweise", [pf.chipLines, pf.chips.length > 5], [true, true]);
}
const alsChips = data.als.modules.find(m => m.id === "proc").fields[0].chips, dmChips = data.dm1.modules.find(m => m.id === "proc").fields[0].chips;
const shared = ["Physiotherapie", "Ergotherapie", "Logopädie", "Basis Lungenfunktion", "Kapnometrie/Polygraphie", "Pulmo ng", "Pulmo h.o.", "ALS-Board", "Ernährung", "Hilfsmittel", "Kardio ng", "Kardio h.o.", "Augen ng", "Augen h.o.", "Laborkontrolle", "Notfallpass", "Genetische Beratung", "Pflegestufe", "Erhöhung Pflegestufe", "Behindertenpass", "Barrierefreie Wohnung", "FSW"];
eq("ALS Procedere-Knöpfe", alsChips.map(c => c[0]), ["Kontrolle", "Riluzol-Beginn", "Riluzol"].concat(shared.filter(x => !["Kardio ng", "Kardio h.o.", "Augen ng", "Augen h.o.", "Laborkontrolle", "Notfallpass"].includes(x)), ["Genetik", "PEG-Aufklärung", "NIV-Einleitung", "Vorausplanung"]));
eq("ALS-Procedere unpersönlich", alsChips.filter(c => /\b(wir|Wir|unser|uns)\b/.test(c[1])).map(c => c[0]), []);
eq("ALS ohne Textbausteine-Modul", data.als.modules.some(m => m.type === "snippets"), false);
eq("Riluzol: Laborkontrollen im ersten Quartal", alsChips.filter(c => c[0].startsWith("Riluzol")).every(c => c[1].includes("monatlich im ersten Quartal, dann alle drei Monate")), true);
eq("NIV-Einleitung", alsChips.find(c => c[0] === "NIV-Einleitung")[1], "Bei [Orthopnoe/nächtlicher Hypoventilation/FVC von __ % Soll] soll die Möglichkeit einer nicht-invasiven Beatmung (NIV) evaluiert werden. Eine Vorstellung an der Universitätsklinik für Pulmologie, Leitstelle 6L, wird empfohlen.");
eq("DM Procedere-Knöpfe ohne ALS-Board", dmChips.map(c => c[0]), ["Kontrolle"].concat(shared.filter(x => x !== "ALS-Board"), ["Aufklärung Multisystem", "Narkosehinweis", "Mexiletin", "Familienplanung"]));
eq("Kontrolle ALS drei, DM zwölf Monate", [alsChips[0][1].includes("in drei Monaten"), dmChips[0][1].includes("in zwölf Monaten")], [true, true]);
eq("Knopf und Brieftext getrennt", alsChips.find(c => c[0] === "ALS-Board"), ["ALS-Board", "Vorstellung ALS-Board (PEG-Planung, NIV)."]);

eq("Basis Lungenfunktion an der Pulmologie", alsChips.find(c => c[0] === "Basis Lungenfunktion")[1].includes("Universitätsklinik für Pulmologie, Leitstelle 6L"), true);
eq("Pulmo ng/h.o. auch bei ALS", ["Pulmo ng", "Pulmo h.o."].every(k => alsChips.some(c => c[0] === k)), true);
eq("Kardio/Augen nur bei DM", [alsChips.some(c => /^(Kardio|Augen)/.test(c[0])), dmChips.filter(c => /^(Kardio|Augen)/.test(c[0])).length], [false, 4]);

/* Vorbrief im neuen Format (Überschrift in eigener Zeile) */
const pvNeu = VB.parse("Anamnese:\nZunehmende Schwäche.\n\nFrühere Erkrankungen:\nArterielle Hypertonie\n\nMedikamente:\nRiluzol 50 mg 1-0-1\n\nFamilienanamnese:\nLeer.\n\nSozialanamnese:\nPensionist\n\nMesswerte:\nGewicht 70,0 kg.", SIGS);
eq("Vorbrief: neues Format", [pvNeu.vorerk, pvNeu.fam, pvNeu.sozial, pvNeu.meds.length], ["Arterielle Hypertonie", "Leer.", "Pensionist", 1]);

/* Registeraufnahme: Registerliste aus den Abschnitten der Seite */
const REG = globalThis.NMA.register;
const regCtx = (page, st) => ({ state: id => st[id], groups: id => id === "status" ? data[page].modules.find(m => m.id === "status").groups : [] });
const stDM1 = {
  status: { x: { griff: { sel: ["ja", "warm"] }, perk: { sel: ["thenar"] }, ptosis: { sel: ["ptosis"], side: "bds" }, sprache: { sel: ["n"] }, gesicht: { sel: ["myop"] } },
            g: { mrcOE: { schab_r: "5", schab_l: "4-" }, mrcNacken: { nflex: "4" } } },
  anam: { f: { anam: "Zunehmende Griffsteife." }, on: {}, list: { med: [{ name: "Mexiletin 200 mg", sig: "1-0-1" }] } },
  mess: { f: { ess: "12", ctg: "450" } }, zus: { f: { zus: "DM1, stabil." } }, proc: { f: { proc: "- Kontrolle in zwölf Monaten." } }
};
const regDM1 = REG.regText({ f: { gen: "ja", meth: "Einzelgen", fam: "nein", allerg: "keine" } }, regCtx("dm1", stDM1), "dm1");
const secTitles = regDM1.split("\n\n").map(b => b.split("\n")[0]);
eq("Register: Abschnitte in alter Reihenfolge", secTitles, ["ANAMNESE", "DIAGNOSE", "FAMILIENANAMNESE", "GENETIK", "MUSKELKRAFT", "MYOTONIE", "WEITERE SYMPTOME", "ZUSAMMENFASSUNG", "PROCEDERE"]);
const regLines = regDM1.split("\n");
const hasL = l => regLines.includes(l);
eq("Register: aus Anamnese", [hasL("Anamnese: Zunehmende Griffsteife."), hasL("Medikamente: Mexiletin 200 mg 1-0-1"), hasL("Allergien: keine")], [true, true, true]);
eq("Register: Diagnose und Gen aus der Seite", [hasL("Diagnose: DM1"), hasL("Kausales Gen: DMPK"), hasL("Repeatgröße (DM): ca. 450 CTG")], [true, true, true]);
eq("Register: Kraftgrade aus dem Neurostatus", [hasL("Nackenflexion MRC-Kraftgrad: 4"), hasL("Schulterabduktion rechts MRC-Kraftgrad: 5"), hasL("Schulterabduktion links MRC-Kraftgrad: 4"), hasL("Schwäche proximal OEX: ja")], [true, true, true, true]);
eq("Register: Myotonie aus dem Neurostatus", [hasL("Aktionsmyotonie Hand (Faustschluss): ja"), hasL("Perkussionsmyotonie Thenar: ja"), hasL("Myotonie Zunge: nein"), hasL("Warm-up-Phänomen: ja")], [true, true, true, true]);
eq("Register: weitere Symptome", [hasL("Dysarthrie/Dysphonie: nein"), hasL("Tagesschläfrigkeit: ja"), hasL("Ptosis: ja"), hasL("Ptosis, Seite: beidseits"), hasL("Facies myopathica: ja")], [true, true, true, true, true]);
eq("Register: Zusammenfassung und Procedere", [hasL("Zusammenfassung / Beurteilung: DM1, stabil."), hasL("- Kontrolle in zwölf Monaten.")], [true, true]);
eq("Register: leer ohne Angaben", REG.regText({ f: {} }, regCtx("dm2", {}), "dm2"), "DIAGNOSE\nDiagnose: DM2");
const regNDM = REG.regText({ f: { diag: "Paramyotonia congenita", gen: "ja", gene: "SCN4A", cdna: "c.4108C>T" } },
  regCtx("ndm", { status: { x: { parad: { sel: ["ja"] }, lidmyo: { sel: ["n"] }, volumen: { sel: ["wade"] } }, g: {} } }), "ndm").split("\n");
eq("Register NDM: Diagnose, Gen, Variante", ["Diagnose: Paramyotonia congenita", "Kausales Gen: SCN4A", "cDNA-Position (NDM): c.4108C>T"].every(l => regNDM.includes(l)), true);
eq("Register NDM: paradoxe Myotonie, Lidmyotonie, Hypertrophie", ["Paradoxe Myotonie: ja", "Myotonie der Augenlider: nein", "Muskelhypertrophie: ja"].every(l => regNDM.includes(l)), true);
eq("Registeraufnahme auf DM1, DM2, NDM, zugeklappt", ["dm1", "dm2", "ndm"].map(k => { const m = data[k].modules.find(x => x.id === "reg"); return !!m && m.optional; }), [true, true, true]);
eq("Kraftraster enthalten alle Register-Muskeln", ["dm1", "dm2", "ndm"].map(k => REG.MRC.every(([rid]) => data[k].modules.find(m => m.id === "status").groups.some(g => g.items.some(it => it.grid === "mrc" && it.rows.some(r => r[0] === rid))))), [true, true, true]);

/* Eindeutige IDs je Seite */
for (const k of ["als", "dm1", "dm2", "ndm"]) {
  const ids = data[k].modules.map(m => m.id);
  eq(k + " Modul-IDs eindeutig", new Set(ids).size, ids.length);
  data[k].modules.filter(m => m.type === "checklist" || m.type === "exam").forEach(m => {
    const it = m.groups.flatMap(g => g.items.map(i => i.id));
    eq(k + " Checklisten-IDs eindeutig", new Set(it).size, it.length);
  });
}

/* NFA Allgemein: Normalbefund wie Vorlage, Kommas, Satzbeginn, Seitenangaben */
{
  const nst = data.nfaAllgemein.modules.find(m => m.id === "nst");
  const alle = {}; nst.groups.forEach(g => g.items.forEach(it => { alle[it.id] = { sel: ["n"] }; }));
  eq("NFA NST normal", exam.briefLines(nst.groups, { x: alle, g: {} }), [
    "Wach, orientiert allseits, kooperativ.",
    "HWS frei beweglich, kein Meningismus.",
    "Keine Aphasie, keine Dysarthrie, kein Neglect.",
    "HN: GF fp unauffällig, Pupillen rund, isokor, mittelweit, LR prompt bei direkter/indirekter Belichtung. Okulomotorik frei und konjugiert, keine DB, kein path. Nystagmus. Sensibilität im Gesicht stgl normal, kein Fazialisdefizit, kaudale HN unauff.",
    "OE: Trophik stgl unauff, Tonus stgl unauff, AVV ohne Pronieren/Absinken, Kraft allseits KG 5, FNV bds zielsicher, Eudiadochokinese bds, Feinmotilität unauff, MER stgl mlh, Knips/Trömner bds neg.",
    "UE: Trophik stgl unauff, Tonus stgl unauff, PV ohne Absinken, Kraft allseits KG 5, KHV bds zielsicher, MER stgl mlh, Lasègue bds neg, Babinski bds neg.",
    "Sensibilität: für feine Berührung stgl unauffällig.",
    "Bewegungsfähigkeit: Gangbild unauff, Romberg/UTV ohne gerichtete Zug-/Falltendenz, Strichgang sicher, Zehenballen-/Fersengang demonstrierbar."
  ]);
  const auff = { ...alle, vig: { sel: ["somn"] }, ori: { sel: ["zeit", "ort"] }, kraftOE: { sel: ["4", "dist"], side: "re" }, okulo: { sel: ["bp"], side: "li" } };
  const l = exam.briefLines(nst.groups, { x: auff, g: {} });
  eq("NFA auffällig Bewusstsein", l[0], "Somnolent, zeitlich, örtlich desorientiert, kooperativ.");
  eq("NFA neuer Satz groß", l[3].includes("Belichtung. Okulomotorik: Blickparese li., keine DB"), true);
  eq("NFA Kraft mit Seite", l[4].includes("Kraft re. KG 4, distal betont, FNV"), true);
  eq("NFA Teilbefund ohne Großschreibung nach Präfix", exam.briefLines(nst.groups, { x: { sens: { sel: ["n"] } }, g: {} }), ["Sensibilität: für feine Berührung stgl unauffällig."]);
  eq("NFA erste Zeile fehlt, zweite beginnt groß", exam.briefLines(nst.groups, { x: { men: { sel: ["n"] } }, g: {} }), ["Kein Meningismus."]);
}

/* NFA: Brieftext der Formulare und gemeinsame Basis */
{
  const { form, nfa } = globalThis.NMA, P = data.nfaAllgemein, T = form.text;
  const mod = (page, id) => page.modules.find(m => m.id === id);
  const st = (f = {}, on = {}) => ({ f, on, list: {} });
  const anam = mod(P, "anamnese");
  eq("NFA Ankunft mit Begleitung", T(anam, st({ kommt: "liegend", mit: "mit Rettung", begl: "der Tochter" }, { begl: true })), "Pat. kommt liegend mit Rettung in Begleitung der Tochter.");
  eq("NFA nur Begleitung", T(anam, st({}, { begl: true })), "Pat. kommt in Begleitung.");
  eq("NFA Vitalwerte mit Text", T(anam, st({ vit: "stabil", "vit:rr": "160", "vit:rr2": "90", "vit:hf": "88", "vit:spo2": "97", "vit:bz": "110", "vit:temp": "36,8" })),
    "Vitalparameter: stabil (RR 160/90 mmHg, HF 88 bpm, SpO2 97 %, BZ 110 mg/dl, Temp 36,8 °C)");
  eq("NFA Vitalwerte ohne Text", T(anam, st({ "vit:bz": "54" })), "Vitalparameter: BZ 54 mg/dl");
  eq("NFA Leitsymptom mit Onset", T(anam, st({ leit: "Schwindel", onset: "vor drei Tagen" })), "Leitsymptom: Schwindel, Onset vor drei Tagen");
  eq("NFA Onset allein", T(anam, st({ onset: "akut" })), "Onset: akut");
  eq("NFA Reihenfolge Anamnese", T(anam, st({ kommt: "gehend", vit: "stabil", leit: "Kopfschmerz", onset: "akut", a: "Seit heute.", bef: "keine" })),
    "Pat. kommt gehend.\n\nVitalparameter: stabil\n\nLeitsymptom: Kopfschmerz, Onset akut\n\nA:\nSeit heute.\n\nBisherige Befunde:\nkeine");
  eq("NFA FK–SA untereinander", T(mod(P, "vg"), st({ fk: "keine", rf: "aHT, HLP", ss: "nein" })), "FK: keine\nRF: aHT, HLP\nSS: nein");
  eq("NFA Verlauf in Listenreihenfolge, leere fehlen", T(mod(P, "verlauf"), st({ "unt:reeval": "Beschwerden gebessert", "unt:cct": "keine Akutpathologie" }, { "unt:reeval": true, "unt:cct": true, "unt:labor": true })),
    "Verlauf:\n> CCT: keine Akutpathologie\n> Re-Evaluation: Beschwerden gebessert");
  eq("NFA Verlauf: Labor-Normaltext vom Nutzer", mod(P, "verlauf").fields[0].o.find(o => o[0] === "labor")[2], ["keine Auffälligkeiten"]);
  eq("NFA Vitalparameter „bland“ auf allen Seiten", [P, data.nfaEpi, data.nfaN7].map(d => d.modules[0].fields.find(f => f.id === "vit").def),
    Array(3).fill("bland, siehe Triageblatt, insbesondere kein Fieber"));
  eq("NFA Ankunft „alleine von zuhause“", T(mod(P, "anamnese"), st({ kommt: "gehend", mit: "alleine von zuhause" })), "Pat. kommt gehend alleine von zuhause.");
  eq("NFA Prozedere: WV am Ende", T(mod(P, "proc"), st({ proc: "- Vorstellung im niedergelassenen neurologischen Bereich empfohlen." })),
    "Prozedere:\n- Vorstellung im niedergelassenen neurologischen Bereich empfohlen.\n- Jederzeit WV bei Bedarf (Persistenz/Zunahme der Beschwerden).");
  eq("NFA Prozedere: WV abgewählt", T(mod(P, "proc"), st({}, { "nolast:proc": true })), "");
  eq("NFA Zusfg Nichts", T(mod(P, "zus"), st({ zus: "Kein fokal neurologisches Defizit, kein akuter neurologischer Handlungsbedarf." })),
    "Zusfg:\nKein fokal neurologisches Defizit, kein akuter neurologischer Handlungsbedarf.");
  const S = nfa.seite({ id: "t", title: "Test", extra: [["nst", { type: "form", id: "x1", fields: [] }], ["nst", { type: "form", id: "x2", fields: [] }], ["proc", { type: "form", id: "x3", fields: [] }]],
    verlauf: [["zz", "ZZ"]], proc: [["Eigen", "Eigener Satz."]] });
  eq("NFA Basis: eigene Abschnitte an der richtigen Stelle", S.modules.map(m => m.id), ["anamnese", "vg", "nst", "x1", "x2", "verlauf", "zus", "proc", "x3"]);
  eq("NFA Basis: eigene Untersuchung vor Therapie", mod(S, "verlauf").fields[0].o.slice(-3).map(o => o[0]), ["zz", "ther", "reeval"]);
  eq("NFA Basis: eigener Prozedere-Knopf zuerst", mod(S, "proc").fields[0].chips.map(c => c[0]).slice(0, 2), ["Eigen", "Neuro ng"]);
  eq("NFA Basis: Allgemein unverändert", [mod(P, "verlauf").fields[0].o.length, mod(P, "proc").fields[0].chips.length], [14, 5]);
  eq("NFA Basis: Seiten teilen keine Abschnitte", S.modules[0] !== P.modules[0] && S.area.href === "nfa.html", true);
}

/* NFA Epi */
{
  const { form } = globalThis.NMA, E = data.nfaEpi, T = form.text;
  const mod = id => E.modules.find(m => m.id === id);
  const st = (f = {}, on = {}) => ({ f, on, list: {} });
  const A = mod("anamnese");
  eq("Epi Abschnitte", E.modules.map(m => m.id), ["anamnese", "vg", "nst", "verlauf", "zus", "proc", "aufkl"]);
  eq("Epi Felder Anamnese", A.fields.map(f => f.id), ["kommt", "mit", "begl", "vit", "bew", "gcs", "a", "onset", "dauer", "reori", "bekannt", "ausl", "sympt", "motor", "sez", "zunge", "bef", "ekg"]);
  eq("Epi ohne EKG im Verlauf", mod("verlauf").fields[0].o.some(o => o[0] === "ekg"), false);
  eq("Epi Bewusstsein und GCS", T(A, st({ kommt: "gehend", mit: "mit Rettung", "vit:hf": "92", bew: "wach", "gcs:e": "4", "gcs:v": "5", "gcs:m": "6" })),
    "Pat. kommt gehend mit Rettung.\n\nVitalparameter: HF 92 bpm\n\nPat. wach.\nGCS: 15 (Eyes 4/Verbal 5/Motor 6)");
  eq("Epi GCS unvollständig ohne Summe", T(A, st({ "gcs:e": "3", "gcs:m": "5" })), "GCS: (Eyes 3/Motor 5)");
  eq("Epi A mit Anfallszeilen", T(A, st({ a: "Fremdanamnese durch die Ehefrau.", onset: "akut", dauer: "ca. 2 min", sympt: "nein", motor: "ja", zunge: "ja" })),
    "A:\nFremdanamnese durch die Ehefrau.\nOnset: akut\nDauer: ca. 2 min\nSymptomatischer Anfall: nein\nMotorische Entäußerungen: ja\nZungenbiss lateral: ja");
  eq("Epi Anfallszeilen ohne A-Text", T(A, st({ reori: "nach 20 min" })), "A:\nReorientierung: nach 20 min");
  eq("Epi EKG vor FK", T(A, st({ onset: "akut", ekg: "unauffällig" })), "A:\nOnset: akut\n\nEKG: unauffällig");
  eq("Epi Med-Beschriftung", [mod("vg").fields.find(f => f.id === "med").l, T(mod("vg"), st({ med: "Levetiracetam 500 mg 1-0-1" }))], ["Med (regelmäßige Einnahme?)", "Med: Levetiracetam 500 mg 1-0-1"]);
  const p = st(); mod("proc").init(p);
  eq("Epi ohne WV-Zeile", T(mod("proc"), { ...p, f: { proc: "- Labor 330 (CK) + BGA (Laktat) + C2-Spiegel" } }), "Prozedere:\n- Labor 330 (CK) + BGA (Laktat) + C2-Spiegel");
  const pc = mod("proc").fields[0].chips, chip = n => pc.find(c => c[0] === n);
  eq("Epi Hinweise nur am Knopf", [chip("CCT").slice(1), chip("MRT")[1], chip("Levetiracetam").slice(1)],
    [["CCT", "bei Kopftrauma, erstmaligem Anfall (falls nicht weitere Symptome wie KS, Sehstörung etc. V.a. SVT)"], "MRT", ["Levetiracetam [Dosis]", "Niere?"]]);
  eq("Epi Zusfg-Knopf zuerst", mod("zus").fields[0].chips[0][1], "Dzt. kein fokal-neurologisches Defizit, Pat. wieder im Habitualzustand.");
  const a = st(); mod("aufkl").init(a);
  eq("Epi Aufklärung standardmäßig im Brief", Object.keys(a.on), ["fahr", "verh", "erneut"]);
  eq("Epi Empfehlung 4 vollständig", mod("aufkl").items[2].text.split("\n")[4], "- Sollte der Pat. das Bewusstsein nicht wiedererlangen oder sich während des Anfalls verletzen oder erbrechen, ist die Rettung zu verständigen");
  eq("Allgemein weiter mit WV und Leitsymptom", [T(data.nfaAllgemein.modules.find(m => m.id === "proc"), st()), data.nfaAllgemein.modules[0].fields.some(f => f.id === "leit")],
    ["Prozedere:\n- Jederzeit WV bei Bedarf (Persistenz/Zunahme der Beschwerden).", true]);
}

/* NFA N.VII: eigene Briefform */
{
  const { form } = globalThis.NMA, N = data.nfaN7, T = form.text;
  const mod = id => N.modules.find(m => m.id === id);
  const st = (f = {}, on = {}) => ({ f, on, list: {} });
  const defs = m => Object.fromEntries(m.fields.filter(f => f.def).map(f => [f.id, f.def]));
  eq("N7 Abschnitte", N.modules.map(m => m.id), ["anamnese", "vg", "status", "verlauf", "zus", "proc"]);
  const A = mod("anamnese"), Y = A.fields.find(f => f.id === "sym");
  const yn = o => Object.fromEntries(Object.entries(o).map(([k, v]) => ["sym:" + k, v]));
  const alleNein = yn(Object.fromEntries(Y.groups.flatMap(g => g.items).map(([k]) => [k, "nein"])));
  eq("N7 Anamnese ohne Doppelpunkt, alle Symptome verneint", T(A, st({ kommt: "gehend", mit: "alleine von zuhause", vit: "bland, siehe Triageblatt, insbesondere kein Fieber", "vit:rr": "135", "vit:rr2": "80", ea: "Seit gestern Schwäche der linken Gesichtshälfte.", ...alleNein })),
    "Pat. kommt gehend alleine von zuhause.\n\nVitalparameter\nbland, siehe Triageblatt, insbesondere kein Fieber (RR 135/80 mmHg)\n\nEigenanamnese\nSeit gestern Schwäche der linken Gesichtshälfte.\n"
    + "Weitere subjektive sensomotorische Defizite, Kopfschmerzen, Schwindel, Cervikalgie und Doppelbilder verneint.\nZeckenbisse und Erytheme verneint.\nTinnitus, Hörminderung und Otalgie verneint.");
  eq("N7 Symptome: bejaht, Offenes nicht im Brief", T(A, st({ ...alleNein, ...yn({ ks: "ja", schw: "ja", ery: "", ot: "" }) })),
    "Eigenanamnese\nWeitere subjektive sensomotorische Defizite, Cervikalgie und Doppelbilder verneint.\nKopfschmerzen und Schwindel angegeben.\nZeckenbisse verneint.\nTinnitus und Hörminderung verneint.");
  eq("N7 Symptome: sensomotorisch bejaht", form.ynText(Y, st(yn({ sm: "ja" }))).split("\n")[0], "Weitere subjektive sensomotorische Defizite angegeben.");
  eq("N7 Symptome: nichts abgefragt, nichts im Brief", T(A, st()), "");
  eq("N7 Vorgeschichte", T(mod("vg"), st({ all: "keine", met: "keine" })), "Allergien\nkeine\n\nMetalle\nkeine");
  const S = mod("status"), normal = defs(S);
  const lines = T(S, st({ ...normal, seite: "links", stirn: "paretisch", lid: "signe de cils, Bell Phänomen", nlf: "verstrichen", hb: "III" })).split("\n");
  eq("N7 Status: Überschrift und erste Zeile", lines.slice(0, 2), ["Neurologischer Status", "Pat. wach, kooperativ, bei klarem Bewusstsein, allseits gut orientiert"]);
  eq("N7 Status: VII-Block nach Hirnnerven", lines.slice(4, 11), ["VII:", "rechts: unauffällig", "links:", "- Stirnast: paretisch", "- Lidschluss: signe de cils, Bell Phänomen", "- Nasolabialfalte: verstrichen", "- House Brackmann: III"]);
  eq("N7 Status: danach VIII–XII und Extremitäten", [lines[11].slice(0, 20), lines[12].slice(0, 20), lines.length], ["VIII: Weber mittig, ", "Obere Extremitäten: ", 17]);
  eq("N7 Status: rechts betroffen", T(S, st({ seite: "rechts", hb: "II" })), "Neurologischer Status\nVII:\nrechts:\n- House Brackmann: II\nlinks: unauffällig");
  eq("N7 Status: ohne VII-Angaben kein VII-Block", T(S, st({ caput: "x" })), "Neurologischer Status\nCaput: x");
  const zc = s => mod("zus").fields[0].chips(id => id === "status" ? s : null)[0][1];
  eq("N7 Zusfg aus dem Status", [zc(st({ seite: "links", hb: "III" })), zc(st())],
    ["Periphere Facialisparese links (House-Brackmann III)", "Periphere Facialisparese [rechts/links] (House-Brackmann [ ])"]);
  eq("N7 Empfehlungen und Aufklärungen", T(mod("proc"), st({ weiter: "- Prednisolon p.o. 25mg 2-0-0-0 für 10 Tage", aufkl: "- über Prognose aufgeklärt" })),
    "Weitere empfohlene Maßnahmen\n- Prednisolon p.o. 25mg 2-0-0-0 für 10 Tage\n\nErfolgte Aufklärungen\n- über Prognose aufgeklärt");
  eq("N7 Verlauf wie Basis, Hinweise nur am Knopf", [T(mod("verlauf"), st({ "unt:hno": "unauffällig" }, { "unt:hno": true })), mod("verlauf").fields[0].o.filter(o => o[3]).map(o => o[3])],
    ["Verlauf:\n> HNO-Vorstellung: unauffällig", ["Hinweise auf Zoster oticus?", "Uhrglasverband? Augentropfen?"]]);
  const auf = mod("proc").fields.find(f => f.id === "aufkl").chips.map(c => c[1]).join(" ");
  eq("N7 Aufklärung: „mit der Pat.“, kein Fallbezug", [auf.includes("mit der Pat. wird"), auf.includes("Augenast")], [true, false]);
}

/* NFA Koma */
{
  const { form } = globalThis.NMA, K = data.nfaKoma, T = form.text;
  const mod = id => K.modules.find(m => m.id === id);
  const st = (f = {}, on = {}) => ({ f, on, list: {} });
  eq("Koma Abschnitte", K.modules.map(m => m.id), ["anamnese", "vg", "koma", "nst", "verlauf", "zus", "proc"]);
  eq("Koma Anamnese-Reihenfolge wie Vorlage", mod("anamnese").fields.map(f => f.id), ["kommt", "mit", "begl", "bew", "gcs", "vit", "a", "onset", "begleit", "bef"]);
  eq("Koma Anamnese im Brief", T(mod("anamnese"), st({ kommt: "liegend", mit: "mit Rettung", bew: "komatös", "gcs:e": "1", "gcs:v": "1", "gcs:m": "2", "vit:rr": "180", "vit:rr2": "100", onset: "akut", begleit: "Kopfschmerz, Trauma" })),
    "Pat. kommt liegend mit Rettung.\n\nPat. komatös.\nGCS: 4 (Eyes 1/Verbal 1/Motor 2)\n\nVitalparameter: RR 180/100 mmHg\n\nA:\nOnset: akut\nBegleitsymptome: Kopfschmerz, Trauma");
  eq("Koma Komastatus Zeilen ohne Überschrift", T(mod("koma"), st({ pup: "anisokor re > li", okulo: "vertikale Augenbewegungen auf Aufforderung", weitere: "Hämatome" })),
    "Pupillen: anisokor re > li\nOkulomotorik: vertikale Augenbewegungen auf Aufforderung\nWeitere Auffälligkeiten: Hämatome");
  const vo = mod("verlauf").fields[0].o, h = k => (vo.find(o => o[0] === k) || [])[3];
  eq("Koma Prozedere der Vorlage im Verlauf, nur als Hinweis", [h("ctp"), h("cmrt"), h("labor"), h("harn")],
    ["Basilaristhrombose, Percheron", "Enzephalitis", "Labor 330 inkl. BZ, Ammoniak", undefined]);
  eq("Koma Verlauf im Brief", T(mod("verlauf"), st({ "unt:ctp": "keine Akutpathologie", "unt:harn": "negativ" }, { "unt:ctp": true, "unt:harn": true })),
    "Verlauf:\n> CT + CTA + CTP: keine Akutpathologie\n> Triageharn: negativ");
  eq("Koma Prozedere ohne eigene Knöpfe", mod("proc").fields[0].chips.map(c => c[0]), ["Neuro ng", "cMRT ng", "Entlassung", "Stationäre Aufnahme", "HA-Kontrolle"]);
  const ps = st(); mod("proc").init(ps);
  eq("Koma ohne WV-Zeile", T(mod("proc"), ps), "");
  eq("Epi GCS weiter aus der gemeinsamen Basis", data.nfaEpi.modules[0].fields.filter(f => f.id === "bew" || f.id === "gcs").length, 2);
}

/* NFA Kopfschmerz: Red Flags per ja/nein, Zusammenfassung automatisch */
{
  const { form } = globalThis.NMA, K = data.nfaKs, T = form.text;
  const mod = id => K.modules.find(m => m.id === id);
  const neu = () => { const S = {}; K.modules.forEach(m => { S[m.id] = { f: {}, on: {}, list: {} }; }); return S; };
  const RF = mod("rf").fields[0].groups[0].items;
  const fuell = S => { RF.forEach(([k]) => { S.rf.f["rf:" + k] = "nein"; }); S.vg.f.fk = "Tumorerkrankung verneint"; S.anamnese.f.auton = "keines";
    mod("status").fields.forEach(f => { S.status.f[f.id] = f.def; }); return S; };
  const zus = S => T(mod("zus"), S.zus, () => true, id => S[id]);
  eq("KS Abschnitte", K.modules.map(m => m.id), ["anamnese", "rf", "vg", "status", "verlauf", "zus", "proc"]);
  eq("KS Red Flags: Nutzer-Ergänzungen dabei, Duplikate nicht", [["trauma", "antikoag", "ss", "augen"].every(k => RF.some(r => r[0] === k)), ["men", "vig", "rot", "auton", "onko", "tumor"].some(k => RF.some(r => r[0] === k))], [true, false]);
  const alle = zus(fuell(neu()));
  eq("KS Zusfg: alle negativ, ohne Aufzählung", alle, "Zusammenfassung\nRed Flags alle negativ.");
  const S2 = fuell(neu()); S2.rf.f["rf:donner"] = "ja"; S2.rf.f["rf:trauma"] = "";
  S2.status.f.caput = "HWS schmerzhaft, Meningismus fraglich."; S2.zus.f.zus = "V.a. SAB.";
  const z2 = zus(S2).split("\n");
  eq("KS Zusfg: positiv, Offenes nicht im Brief", z2, ["Zusammenfassung", "Red Flags positiv: abrupter Beginn.", "V.a. SAB."]);
  eq("KS Vorschau: Prüfen und Offenes als Hinweis", mod("zus").fields[0].vorschau(id => S2[id]).split("\n"),
    ["Im Brief: Red Flags positiv: abrupter Beginn.", "Prüfen (Text geändert): Meningismus, einseitige Augenrötung", "Noch nicht abgefragt: Trauma"]);
  const S3 = fuell(neu()); S3.rf.f["rf:fieber"] = "ja";
  eq("KS Zusfg: positiv, Rest negativ", zus(S3), "Zusammenfassung\nRed Flags positiv: Fieber. Übrige Red Flags negativ.");
  const S4 = fuell(neu()); S4.rf.f["rf:trauma"] = "";
  eq("KS Zusfg: kein „alle negativ“, solange etwas offen ist", zus(S4), "");
  eq("KS Zusfg: nichts abgefragt, kein Satz", zus(neu()), "");
  const A = neu(); Object.assign(A.anamnese.f, { char: "drückend", nrs: "6", smt: "≥ 15" });
  eq("KS Eigenanamnese nur ausgefüllte Zeilen", T(mod("anamnese"), A.anamnese), "Eigenanamnese\n- Schmerzcharakter: drückend\n- NRS: 6\n- Schmerzmitteltage pro Monat: ≥ 15");
  eq("KS Status-Normaltexte geglättet", [mod("status").fields.find(f => f.id === "hn").def.includes("isokor") && mod("status").fields.find(f => f.id === "hn").def.includes("symmetrisch, Phonation"), mod("status").fields.find(f => f.id === "sens").def.includes("Empfindlichkeit,")], [true, true]);
  eq("KS Vitalparameter wie überall", mod("anamnese").fields.find(f => f.id === "vit").def, "bland, siehe Triageblatt, insbesondere kein Fieber");
}

/* NFA Lumbago */
{
  const { form } = globalThis.NMA, L = data.nfaLumbago, T = form.text;
  const mod = id => L.modules.find(m => m.id === id);
  const st = (f = {}, on = {}) => ({ f, on, list: {} });
  eq("Lumbago Abschnitte", L.modules.map(m => m.id), ["anamnese", "vg", "nst", "verlauf", "zus", "proc"]);
  eq("Lumbago A-Zeilen in Reihenfolge der Vorlage", mod("anamnese").fields.map(f => f.id), ["kommt", "mit", "begl", "vit", "a", "onset", "seit", "ausl", "schm", "schw", "sens", "rfl", "bef"]);
  eq("Lumbago FK–SS ohne RF und SA", mod("vg").fields.map(f => f.id), ["fk", "med", "all", "met", "ss"]);
  const nein = { "rfl:bm": "nein", "rfl:reit": "nein", "rfl:fieber": "nein", "rfl:infekt": "nein", "rfl:trauma": "nein" };
  eq("Lumbago A: alle Red Flags nein = Sätze der Vorlage", T(mod("anamnese"), st({ onset: "kein akuter Onset", seit: "3 Tagen", ...nein })),
    "A:\nkein akuter Onset\nSeit: 3 Tagen\nKeine Mastdarm-/Blasenfunktionsstörung.\nReithose frei.\nKein Fieber/Infekt/Trauma.");
  eq("Lumbago A: Trauma ja, Rest der Gruppe verneint", T(mod("anamnese"), st({ ...nein, "rfl:trauma": "ja", "rfl:reit": "" })),
    "A:\nKeine Mastdarm-/Blasenfunktionsstörung.\nFieber und Infekt verneint.\nTrauma angegeben.");
  const nst = T(mod("nst"), st(Object.fromEntries(mod("nst").fields.map(f => [f.id, f.def])))).split("\n");
  eq("Lumbago UE mit Lasègue (Nutzer)", nst[5], "UE: Trophik, Tonus, Kraft stgl unauffällig, PV kein Absinken, MER stgl mlh, KHV bds unauffällig, Lasègue bds neg, Babinski bds neg");
  eq("Lumbago NST nach Vorlage", [nst[0], nst[1], nst[3].slice(0, 25), nst.length], ["NST: Wach, orientiert, kooperativ.", "HWS frei beweglich, kein Meningismus", "HN: GF fp unauffällig, PE", 9]);
  const ther = mod("verlauf").fields[0].o.find(o => o[0] === "ther")[2][0];
  eq("Lumbago Verlauf: Restharn und Infusion", T(mod("verlauf"), st({ "unt:restharn": "kein relevanter Restharn", "unt:ther": ther[1] }, { "unt:restharn": true, "unt:ther": true })),
    "Verlauf:\n> Restharnmessung: kein relevanter Restharn\n> Therapie: Elomel 500ml + 75mg Diclobene + 50mg Tramal + 10mg Paspertin + 5mg Gewacalm iv");
  const ps = st(); mod("proc").init(ps);
  eq("Lumbago Prozedere: eigene WV-Zeile statt der allgemeinen", [T(mod("proc"), ps), mod("proc").fields[0].chips.length], ["", 18]);
  const pt = mod("proc").fields[0].chips.map(c => c[1]);
  eq("Lumbago Prozedere: Neurochirurgie, Orthopäde", [pt.includes("Vorstellung Neurochirurgie"), pt.includes("danach Befundbesprechung beim niedergelassenen Orthopäden")], [true, true]);
  eq("Allgemein Verlauf-Therapie weiter ohne Knöpfe", data.nfaAllgemein.modules.find(m => m.id === "verlauf").fields[0].o.find(o => o[0] === "ther")[2], undefined);
}

/* NFA MS-Schub */
{
  const { form } = globalThis.NMA, M = data.nfaMs, T = form.text;
  const mod = id => M.modules.find(m => m.id === id);
  const st = (f = {}, on = {}) => ({ f, on, list: {} });
  eq("MS Abschnitte", M.modules.map(m => m.id), ["anamnese", "vg", "nst", "verlauf", "zus", "proc"]);
  eq("MS A-Zeilen", mod("anamnese").fields.map(f => f.id), ["kommt", "mit", "begl", "vit", "a", "beginn", "onset", "pseudo", "bef"]);
  eq("MS A: Pseudoschub verneint", T(mod("anamnese"), st({ beginn: "Kein akuter Beginn", onset: "vor 5 Tagen", "pseudo:uhthoff": "nein", "pseudo:fieber": "nein" })),
    "A:\nKein akuter Beginn\nOnset: vor 5 Tagen\nKein Uhthoff-Phänomen, kein Fieber/Temperaturanstieg.");
  eq("MS A: Uhthoff ja", T(mod("anamnese"), st({ "pseudo:uhthoff": "ja", "pseudo:fieber": "nein" })), "A:\nFieber/Temperaturanstieg verneint.\nUhthoff-Phänomen angegeben.");
  const vo = mod("verlauf").fields[0].o, h = k => vo.find(o => o[0] === k)[3];
  eq("MS Verlauf-Hinweise", [h("labor"), h("hstix")], ["Labor 330, Hstix (Infektausschluss), C/P", "Infektausschluss"]);
  const hd = mod("proc").fields[0].chips[0];
  eq("MS HDMP: Schema im Brief, Kontraindikationen nur als Hinweis", [hd[1].split("\n").length, hd[1].includes("KI"), hd[2]], [3, false, "nach Ausschluss KI: Labor, DM, Glaukom, nicht kontrollierbare Hypertonie"]);
  const ps = st(); mod("proc").init(ps);
  eq("MS ohne WV-Zeile", T(mod("proc"), ps), "");
  const pc = mod("proc").fields[0].chips.map(c => c[1]);
  eq("MS Prozedere-Texte vom Nutzer", [pc.includes("cMRT + HWS + KM im ng Bereich, Zuweisung ausgehändigt"), pc.includes("Kontrolle in der MS-Ambulanz nach vorheriger telefonischer Terminvereinbarung unter 01 40400 31240")], [true, true]);
  const pf = st({ proc: "- cMRT + HWS + KM im ng Bereich, Zuweisung ausgehändigt", fortAm: "23.12.", fortOrt: "Erstversorgungsambulanz des AKH", fortZw: "ausgehändigt" }, { fort: true }); mod("proc").init(pf);
  eq("MS Fortführung HDMP als Zeile im Prozedere", T(mod("proc"), pf), "Prozedere:\n- cMRT + HWS + KM im ng Bereich, Zuweisung ausgehändigt\n"
    + "- Fortführung der HDMP-Therapie (1g Methylprednisolon ad 250ml NaCl 0,9% + 40mg Pantoloc p.o.) am 23.12. an der Erstversorgungsambulanz des AKH, Zuweisung ausgehändigt");
  const pl = st({ fortAm: "23.12." }); mod("proc").init(pl);
  eq("MS Fortführung aus: keine Zeile", T(mod("proc"), pl), "");
}

/* NFA Schwindel */
{
  const { form } = globalThis.NMA, P = data.nfaSchwindel, T = form.text;
  const mod = id => P.modules.find(m => m.id === id);
  const st = (f = {}, on = {}) => ({ f, on, list: {} });
  eq("Schwindel Abschnitte", P.modules.map(m => m.id), ["anamnese", "vg", "nst", "verlauf", "zus", "proc"]);
  eq("Schwindel A-Zeilen", mod("anamnese").fields.map(f => f.id), ["kommt", "mit", "begl", "vit", "a", "zeit", "dauer", "ausl", "qual", "erst", "veg", "bsym", "bef"]);
  const Z = mod("anamnese").fields.find(f => f.id === "zeit");
  eq("Schwindel TiTrATE: AVS-Hinweis mit KIT-Warnung", [Z.o.length, Z.hinw["akut anhaltend (AVS)"].includes("unauffälliger KIT beim AVS ist ein zentrales Zeichen")], [4, true]);
  const Y = mod("anamnese").fields.find(f => f.id === "bsym"), nein = {};
  Y.groups.forEach(g => g.items.forEach(([k]) => { nein["bsym:" + k] = "nein"; }));
  eq("Schwindel Begleitsymptome alle nein", T(mod("anamnese"), st(nein)),
    "A:\nKein neurologisches Defizit.\nKeine Hörminderung, kein Tinnitus, kein Ohrdruck.\nKein Kopf-/Nackenschmerz, kein Trauma.\nKein Fieber/Infekt.\nKein Hinweis auf internistische Ursache.");
  eq("Schwindel Begleitsymptome: Doppelbilder ja", T(mod("anamnese"), st({ ...nein, "bsym:db": "ja" })).split("\n").slice(1, 3),
    ["Sprechstörung, Schluckstörung, motorische Schwäche, Gefühlsstörung, Ungeschicklichkeit und Krampfanfälle verneint.", "Doppelbilder/Sehstörung angegeben."]);
  const N = mod("nst"), groups = N.groups.map(g => g.title);
  eq("Schwindel NST: vestibulär nach Hirnnerven", groups.slice(3, 6), ["Hirnnerven", "Vestibulär (HINTS)", "Lagerungsproben"]);
  const vo = mod("verlauf").fields[0].o, h = k => (vo.find(o => o[0] === k) || [])[3];
  eq("Schwindel Verlauf: Untersuchungen mit Hinweis", [h("mrtof"), h("ctaab"), h("labor"), h("innere"), vo.some(o => o[0] === "cmrt"), vo.some(o => o[0] === "befr")],
    ["bei neurologischem (wenn auch transientem) Defizit, bei AVS und nicht sicherer HINTS examination", "bei V.a. vertebrobasiläre Stenosen", "Labor 330, evtl. TropT",
      "bei V.a. internistische Ursache (Labor, EKG etc., Herzinfarkt?)", false, true]);
  eq("Schwindel Zusfg-Knöpfe der Vorlage", mod("zus").fields[0].chips.slice(0, 2).map(c => c[1]),
    ["Dzt. kein fokal-neurologisches Defizit, insbesondere keine cerebellären/Hirnstamm-Zeichen.", "Kein Hinweis auf zentrale Schwindelgenese."]);
  eq("Schwindel eigener WV-Satz", T(mod("proc"), st()), "Prozedere:\n- WV empfohlen bei Beschwerdepersistenz/Zunahme der Beschwerden oder Auftreten neuer neurologischer Symptome.");
  eq("Allgemein WV-Satz unverändert", T(data.nfaAllgemein.modules.find(m => m.id === "proc"), st()), "Prozedere:\n- Jederzeit WV bei Bedarf (Persistenz/Zunahme der Beschwerden).");
}

/* NFA Stroke */
{
  const { form, zeit } = globalThis.NMA, P = data.nfaStroke, T = form.text;
  const mod = id => P.modules.find(m => m.id === id);
  const neu = () => { const S = {}; P.modules.forEach(m => { S[m.id] = { f: {}, on: {}, list: {}, x: {} }; if (m.init) m.init(S[m.id]); }); return S; };
  eq("Stroke Abschnitte (Reihenfolge im Brief)", P.modules.map(m => m.id), ["akut", "anamnese", "vg", "ki", "nst", "nihss", "abcd2", "verlauf", "zus", "proc"]);
  eq("Stroke: Akutes zuerst auf der Seite", P.schirm, ["akut", "nihss", "ki"]);
  eq("Stroke Anamnese-Reihenfolge wie Vorlage", mod("anamnese").fields.map(f => f.id), ["kommt", "mit", "begl", "bew", "gcs", "vit", "a", "onset", "dauer", "verl", "bef", "ekg"]);
  const N = mod("nihss").fields[0], A = mod("abcd2").fields[0], S = neu(), get = id => S[id];
  eq("NIHSS: 15 Teile, Höchstwert 42", [N.parts.length, N.parts.reduce((a, p) => a + Math.max(...p.o.map(o => o[0])), 0)], [15, 42]);
  eq("NIHSS-Teile und Regeln verwenden dieselben Schlüssel und Namen", N.parts.map(p => [p.k, p.tl]).sort(), Object.entries(globalThis.NMA.regeln.NIHSS).sort());
  eq("ABCD2: Höchstwert 7", A.parts.reduce((a, p) => a + Math.max(...p.o.map(o => o[0])), 0), 7);
  eq("ABCD2 ohne Sammelknopf", A.ohneSammel, true);
  N.parts.slice(0, 14).forEach(p => { S.nihss.f["nihss:" + p.k] = "0"; });
  eq("NIHSS unvollständig: nicht im Brief", form.sumText(N, S.nihss), "");
  S.nihss.f["nihss:11"] = "0"; S.nihss.f["nihss:9"] = "2"; S.nihss.f["nihss:5r"] = "1";
  eq("NIHSS vollständig: Summe und auffällige Teile", form.sumText(N, S.nihss), "3 (Arm rechts 1, Sprache 2)");
  S.zus.f.zus = "Minor Stroke.";
  eq("Stroke Zusfg: Score vor dem Text", T(mod("zus"), S.zus, () => true, get), "Zusfg:\nNIHSS: 3 (Arm rechts 1, Sprache 2)\nMinor Stroke.");
  eq("Stroke Zusfg-Vorschau: DAPT-Hinweis bei NIHSS bis 3", mod("zus").fields[0].vorschau(get).split("\n")[1].startsWith("Minor Stroke (NIHSS bis 3)"), true);
  A.parts.forEach(p => { S.abcd2.f["abcd2:" + p.k] = "0"; }); S.abcd2.f["abcd2:c"] = "2";
  eq("ABCD2 im Brief", T(mod("zus"), S.zus, () => true, get).split("\n")[2], "ABCD2-Score: 2 (Klinik 2)");
  const K = mod("ki").fields[0], kn = {};
  K.groups[0].items.forEach(([k]) => { kn["ki:" + k] = "nein"; });
  eq("Stroke KI Lyse: Thrombozyten und BZ ergänzt, DOAK nicht", [K.groups[0].items.length, K.groups[0].items.slice(-2).map(i => i[1]), K.groups[0].items.some(i => /DOAK/.test(i[1]))], [14, ["Thrombozyten < 100.000", "BZ < 50 mg/dl"], false]);
  eq("Stroke KI Lyse: jede Frage steht genau in einem Teil", K.teile.flatMap(t => t.k).sort(), K.groups[0].items.map(x => x[0]).sort());
  eq("Stroke KI Lyse: alle nein", T(mod("ki"), { f: kn, on: {}, list: {} }), "Keine Kontraindikation für eine Lyse.");
  eq("Stroke KI Lyse: INR ja", T(mod("ki"), { f: { ...kn, "ki:inr": "ja" }, on: {}, list: {} }).split("\n")[1], "Kontraindikation für eine Lyse: INR > 1,7.");
  const vo = mod("verlauf").fields[0].o, h = k => (vo.find(o => o[0] === k) || [])[3];
  eq("Stroke Verlauf-Hinweise", [h("ccta"), h("cmrt"), h("ctp"), h("labor")], ["innerhalb Zeitfenster: bei großem Defizit", "innerhalb Zeitfenster: falls unklar", "Wake-up/außerhalb Zeitfenster Lyse, Intervention", "Labor 330 + BGA (Krea), BG"]);
  eq("Stroke WV-Satz der Vorlage", T(mod("proc"), S.proc).startsWith("Prozedere:\n- Bei Aggravierung/Wiederauftreten der Symptomatik"), true);
  eq("Epi GCS weiter mit Höchstwert-Knopf", data.nfaEpi.modules[0].fields.find(f => f.id === "gcs").best, undefined);
  /* Onset: Datum, Brieftext, Zeitfenster */
  const um = (h, m, tag = 22) => new Date(2026, 11, tag, h, m), Z = (z, d, onset = "") => ({ f: { zeit: z, "zeit:d": d, onset }, on: {} });
  eq("Onset: Datum zur Uhrzeit", [zeit.datumZu("09:30", um(11, 40)), zeit.datumZu("23:00", um(1, 30)), zeit.datumZu("01:40", um(1, 30)), zeit.datumZu("", um(1, 30))], ["2026-12-22", "2026-12-21", "2026-12-22", ""]);
  eq("Onset im Brief", [Z("09:30", "2026-12-22"), Z("", "", "Wake-up"), Z("23:00", "2026-12-21", "Wake-up"), Z("09:30", "2026-12-22", "beim Frühstück"), Z("", "")].map(P.onsetText),
    ["22.12.2026, 09:30 Uhr", "Wake-up", "Wake-up, zuletzt gesund gesehen 21.12.2026, 23:00 Uhr", "22.12.2026, 09:30 Uhr, beim Frühstück", ""]);
  const O = neu(); O.akut = Z("09:30", "2026-12-22"); O.anamnese.f.dauer = "anhaltend";
  eq("Onset steht im Brief unter A an der Stelle der Vorlage", T(mod("anamnese"), O.anamnese, () => true, id => O[id]), "A:\nOnset: 22.12.2026, 09:30 Uhr\nDauer: anhaltend");
  eq("Abschnitt Onset hat keinen eigenen Brieftext", T(mod("akut"), O.akut), "");
  const uhr = (s, j) => P.uhr(s, j).map(x => x.t + (x.k ? ` [${x.k}]` : ""));
  eq("Zeitfenster: innerhalb", uhr(Z("09:30", "2026-12-22"), um(11, 40)).slice(0, 3), ["Seit Onset 2 h 10 min", "Lyse (< 4,5 h): noch 2 h 20 min [ok]", "Thrombektomie (< 6 h): noch 3 h 50 min [ok]"]);
  eq("Zeitfenster: letzte Stunde als Warnung", uhr(Z("09:30", "2026-12-22"), um(13, 10))[1], "Lyse (< 4,5 h): noch 50 min [warn]");
  eq("Zeitfenster: genau 4,5 h ist überschritten, dann zählt das Mismatch", uhr(Z("09:30", "2026-12-22"), um(14, 0)).slice(1), ["Lyse (< 4,5 h): überschritten, DWI-FLAIR-Mismatch? [aus]", "Thrombektomie (< 6 h): noch 1 h 30 min [ok]", "Wake-up/außerhalb Zeitfenster: CT + CTA + CTP, cMRT-Kurzprotokoll + Perfusion. [hin]"]);
  eq("Zeitfenster: Wake-up zählt ab zuletzt gesund", uhr(Z("23:00", "2026-12-21", "Wake-up"), um(7, 0))[0], "Zuletzt gesund vor 8 h 0 min");
  eq("Zeitfenster: Tage", uhr(Z("08:00", "2026-12-19"), um(10, 0))[0], "Seit Onset 3 Tage 2 h");
  eq("Zeitfenster: Zukunft", uhr(Z("18:00", "2026-12-22"), um(10, 0)), ["Der Zeitpunkt liegt in der Zukunft: Uhrzeit und Datum prüfen. [warn]"]);
  eq("Zeitfenster: ohne Uhrzeit keine Anzeige, Wake-up mit Hinweis", [P.uhr(Z("", ""), um(10, 0)).length, P.uhr(Z("", "", "Wake-up"), um(10, 0)).length], [0, 1]);
}

/* NFA TLOC */
{
  const { form } = globalThis.NMA, P = data.nfaTloc, T = form.text;
  const mod = id => P.modules.find(m => m.id === id);
  const st = (f = {}, on = {}) => ({ f, on, list: {} });
  eq("TLOC Abschnitte", P.modules.map(m => m.id), ["anamnese", "ursache", "vg", "nst", "verlauf", "zus", "proc"]);
  eq("TLOC Anamnese: Bewusstsein/GCS nach Vitalparametern", mod("anamnese").fields.map(f => f.id).slice(3, 8), ["vit", "bew", "gcs", "a", "onset"]);
  eq("TLOC A-Zeilen mit Strich", T(mod("anamnese"), st({ onset: "akut", trig: "Emotion" })), "A:\n- Onset: akut\n- Trigger: Emotion");
  const U = mod("ursache"), nn = {};
  U.fields.filter(f => f.type === "yn").forEach(f => f.groups[0].items.forEach(([k]) => { nn[f.id + ":" + k] = "nein"; }));
  eq("TLOC Ursache: alle nein", T(U, st(nn)), "Keine Hinweise für neurologische Ursache.\nKein Hinweis auf internistische Ursache.");
  const z = T(U, st({ ...nn, "neuro:zunge": "ja", "intern:herz": "ja" })).split("\n");
  eq("TLOC Ursache: ja-Sätze, verneint großgeschrieben", [z[0].slice(0, 9), z[1], z[3]], ["Neuer KS,", "Hinweise für neurologische Ursache: Zungenbiss lateral.", "V.a. internistische Ursache: Herzrasen."]);
  const vo = mod("verlauf").fields[0].o, h = k => (vo.find(o => o[0] === k) || [])[3];
  eq("TLOC Verlauf-Hinweise", [h("labor").startsWith("Synkope: Labor 330"), h("cct").startsWith("bei Kopftrauma"), h("innere")], [true, true, "bei Synkope"]);
  const pc = mod("proc").fields[0].chips;
  eq("TLOC KFZ-Text geglättet", [pc[0][1].includes("aufgrund der noch unklaren"), pc[0][1].includes("Fahrtauglichkeit nach Einlangen"), pc[0][1].endsWith("aufgeklärt.")], [true, true, true]);
  const ps = st(); mod("proc").init(ps);
  eq("TLOC ohne WV-Zeile", T(mod("proc"), ps), "");
  eq("TLOC Zusfg: Green flags als Hinweis", mod("zus").fields[0].chips[0][2].startsWith("Green flags"), true);
}

/* NFA Befundbesprechung */
{
  const { form } = globalThis.NMA, P = data.nfaBb, T = form.text;
  const mod = id => P.modules.find(m => m.id === id);
  const st = (f = {}, on = {}) => ({ f, on, list: {} });
  eq("BB Abschnitte", P.modules.map(m => m.id), ["anlass", "befunde", "zus", "proc"]);
  eq("BB Satz mit Feldern", T(mod("anlass"), st({ von: "Dr. Muster", vom: "12.12.2026" })), "Pat. kommt zur Befundbesprechung, siehe eJournal NE von Dr. Muster vom 12.12.2026.");
  eq("BB Satz mit Platzhaltern", T(mod("anlass"), st()), "Pat. kommt zur Befundbesprechung, siehe eJournal NE von [XY] vom [Datum].");
  eq("BB Befunde wie Verlauf", T(mod("befunde"), st({ "bef:eeg": "unauffällig", "bef:cmrt": "keine Akutpathologie" }, { "bef:eeg": true, "bef:cmrt": true })),
    "Befunde:\n> EEG: unauffällig\n> cMRT: keine Akutpathologie");
  eq("BB Überschriften Zsfg und Proc", [T(mod("zus"), st({ zus: "Die vorliegenden Befunde sind unauffällig." })), T(mod("proc"), st())],
    ["Zsfg:\nDie vorliegenden Befunde sind unauffällig.", "Proc:\n- Jederzeit WV bei Bedarf (Persistenz/Zunahme der Beschwerden)."]);
  eq("Allgemein weiter Zusfg/Prozedere", T(data.nfaAllgemein.modules.find(m => m.id === "proc"), st()).split("\n")[0], "Prozedere:");
}

/* NFA: Regeln für Sammelknöpfe und Prüfhinweise (daten/nfa-regeln.js) */
{
  const { exam: X, form, regeln: R } = globalThis.NMA;
  /* leere Seite mit Zustand; setze({ Abschnitt: { Feld: Wert } }), nst({ Punkt: "n" | Befund | [Befund, Seite] }) */
  const auf = key => {
    const P = data[key], S = {};
    P.modules.forEach(m => { S[m.id] = { f: {}, i: {}, on: {}, list: {}, x: {}, g: {}, txt: {}, note: {} }; if (m.init) m.init(S[m.id], u); });
    const get = id => S[id], M = id => P.modules.find(m => m.id === id);
    const o = { P, S, get, M,
      setze(x) { Object.entries(x).forEach(([m, f]) => Object.assign(S[m].f, f)); return o; },
      nst(x) { Object.entries(x).forEach(([k, v]) => { S.nst.x[k] = { sel: [Array.isArray(v) ? v[0] : v], side: Array.isArray(v) ? v[1] : "", note: "" }; }); return o; },
      sammel(art = "exnorm", gruppe) { const r = X.sammel(M("nst").groups, S.nst.x, M("nst").sperren(get), art, gruppe); Object.assign(S.nst.x, r.setzen); return r; },
      hin: () => P.pruefen(get).map(x => x.t), brief: () => X.briefLines(M("nst").groups, S.nst).join("\n") };
    return o;
  };

  const BLAND0 = "bland, siehe Triageblatt, insbesondere kein Fieber";

  /* --- 1. Sammelknopf im NST --- */
  eq("Sammelknopf ohne Auffälligkeiten: alles normal wie bisher", (() => { const p = auf("nfaAllgemein"); p.sammel(); return [Object.keys(p.S.nst.x).length, Object.values(p.S.nst.x).every(x => x.sel[0] === "n"), p.hin()]; })(), [38, true, []]);
  {
    const p = auf("nfaKoma").setze({ anamnese: { bew: "komatös" }, koma: { pup: "anisokor re > li", bab: "rechts positiv" } }); p.sammel();
    eq("Koma: Sammelknopf schreibt nicht „Wach, orientiert“", p.brief().split("\n"), ["Komatös.", "HWS frei beweglich, kein Meningismus.", "OE: Trophik stgl unauff, Tonus stgl unauff, MER stgl mlh, Knips/Trömner bds neg.", "UE: Trophik stgl unauff, Tonus stgl unauff, MER stgl mlh, Babinski positiv re."]);
    eq("Koma: keine Widersprüche nach dem Sammelknopf", p.hin(), []);
  }
  {
    const p = auf("nfaStroke").setze({ nihss: { "nihss:5l": "3", "nihss:9": "2", "nihss:10": "1", "nihss:6r": "4", "nihss:2": "2" } }), r = p.sammel(), x = p.S.nst.x;
    eq("Stroke: Aphasie, AVV, Kraft OE und Gang bleiben offen", ["aph", "avv", "kraftOE", "gangbild", "strich"].map(k => x[k]), Array(5).fill(undefined));
    eq("Stroke: eindeutige NIHSS-Befunde übernommen", [x.dys.sel, x.okulo.sel, [x.kraftUE.sel, x.kraftUE.side], r.ueb.dys], [["ja"], ["dev"], [["0"], "re"], "NIHSS Dysarthrie 1"]);
    eq("Stroke: Unbetroffenes wird normal gesetzt", [x.vig.sel, x.gf.sel, x.pup.sel, x.trophOE.sel], Array(4).fill(["n"]));
    p.sammel("exsoft");
    eq("Stroke: Bestätigung setzt nur weich Gesperrtes", [x.fnv.sel, x.aph, x.kraftOE], [["n"], undefined, undefined]);
  }
  {
    const p = auf("nfaSchwindel").setze({ anamnese: { "bsym:db": "ja" } }); p.sammel(); const x = p.S.nst.x;
    eq("Schwindel: Sammelknopf füllt HINTS und Lagerungsproben nie", ["kit", "vors", "sakk", "folge", "spny", "skew", "hoerst", "lag"].filter(k => x[k]), []);
    eq("Schwindel: bejahte Doppelbilder bleiben zur bewussten Prüfung offen", ["db", "okulo", "gf"].filter(k => x[k]), []);
    p.sammel("exgrp", "Lagerungsproben");
    eq("Schwindel: eigener Knopf der Gruppe", [x.lag.sel, x.kit], [["n"], undefined]);
  }
  eq("Benommen: Vigilanz übernommen, Orientierung offen", (() => { const p = auf("nfaEpi").setze({ anamnese: { bew: "benommen" } }); p.sammel(); return [p.brief().split("\n")[0], p.S.nst.x.ori]; })(), ["Benommen.", undefined]);
  eq("GCS Verbal 4: nicht „orientiert allseits“", (() => { const p = auf("nfaTloc").setze({ anamnese: { "gcs:e": "4", "gcs:v": "4", "gcs:m": "6" } }); p.sammel(); return [p.S.nst.x.ori, p.S.nst.x.vig.sel, p.S.nst.x.aph.sel]; })(), [undefined, ["n"], ["n"]]);

  /* Harte Regel: Kein Sammelknopf erzeugt je einen Widerspruch (2000 Zufallsfälle, fester Startwert) */
  {
    let z = 20261222; const rnd = () => { z |= 0; z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const von = a => a[Math.floor(rnd() * a.length)], vielleicht = (p, fn) => { if (rnd() < p) fn(); };
    let fehler = [], gesetzt = 0;
    for (let i = 0; i < 2000; i++) {
      const key = von(["nfaEpi", "nfaKoma", "nfaStroke", "nfaTloc", "nfaSchwindel"]), p = auf(key), an = p.S.anamnese.f;
      const felder = id => (p.M(id) ? p.M(id).fields : []);
      if (felder("anamnese").some(f => f.id === "bew")) { vielleicht(.6, () => { an.bew = von(["wach", "benommen", "somnolent", "soporös", "komatös"]); }); [["e", 4], ["v", 5], ["m", 6]].forEach(([k, max]) => vielleicht(.5, () => { an["gcs:" + k] = String(1 + Math.floor(rnd() * max)); })); }
      felder("koma").filter(f => f.chips).forEach(f => vielleicht(.4, () => { p.S.koma.f[f.id] = von(f.chips); }));
      felder("anamnese").filter(f => f.id === "bsym" && f.type === "yn").forEach(f => f.groups.flatMap(g => g.items).forEach(([k]) => vielleicht(.3, () => { an["bsym:" + k] = von(["ja", "nein"]); })));
      const N = felder("nihss")[0], ni = () => { if (N) N.parts.forEach(t => vielleicht(.35, () => { p.S.nihss.f["nihss:" + t.k] = String(von(t.o)[0]); })); };
      const vorher = () => p.M("nst").groups.filter(g => !g.einzeln).forEach(g => g.items.forEach(it => vielleicht(.08, () => { p.nst({ [it.id]: [von(it.o)[0], it.side ? von(["re", "li", "bds"]) : ""] }); })));
      let alt;   // Hinweise vor dem Knopfdruck: Widersprüche in den Eingaben selbst sind erlaubt
      if (rnd() < .5) { ni(); vorher(); alt = p.hin(); p.sammel(); }   // erst NIHSS, dann NST-Sammelknopf
      else if (N) { vorher(); ni(); alt = p.hin(); const r = form.sumSammel(N, p.S.nihss, N.sperren(p.get)); Object.entries(r.setzen).forEach(([k, v]) => { p.S.nihss.f["nihss:" + k] = v; }); }   // erst NST, dann „Übrige 0“
      else { alt = p.hin(); p.sammel(); }
      gesetzt += Object.keys(p.S.nst.x).length;
      const neu = p.hin().filter(t => !alt.includes(t) && !/^AVS: HINTS unvollständig/.test(t));   // das ist eine Erinnerung, kein Widerspruch
      if (neu.length) fehler.push([key, neu[0], JSON.stringify(an)]);
    }
    eq("Kein Sammelknopf erzeugt je einen Widerspruch (2000 Fälle)", fehler.slice(0, 3), []);
    eq("… und er setzt trotzdem etwas", gesetzt > 20000, true);
  }

  /* Dieselbe Regel für „Übrige nein“ und „Übrige keine“: beliebige Knöpfe und Werte, dann die Sammelknöpfe */
  {
    let z = 4711; const rnd = () => { z |= 0; z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const von = a => a[Math.floor(rnd() * a.length)], fehler = []; let verneint = 0, gefuellt = 0;
    for (let i = 0; i < 2400; i++) {
      const key = von(["nfaKs", "nfaTloc", "nfaLumbago", "nfaMs", "nfaSchwindel", "nfaN7", "nfaStroke", "nfaEpi"]), p = auf(key);
      p.P.modules.filter(m => m.type === "form" && !["zus", "proc", "verlauf"].includes(m.id)).forEach(m => m.fields.forEach(f => {
        const chips = Array.isArray(f.chips) ? f.chips.map(c => Array.isArray(c) ? c[1] : c) : [], F = p.S[m.id].f;
        if (m.id !== "vg" && chips.length && rnd() < .5) F[f.id] = rnd() < .3 ? `${von(chips)}, ${von(chips)}` : von(chips);
        if (f.type === "choice" && rnd() < .4) F[f.id] = von(f.o);
        if (f.type === "yn") f.groups.flatMap(g => g.items).forEach(([k]) => { if (rnd() < .1) F[`${f.id}:${k}`] = "ja"; });
        if (f.type === "sum") f.parts.forEach(t => { if (rnd() < .2) F[`${f.id}:${t.k}`] = String(von(t.o)[0]); });
      }));
      const an = p.S.anamnese.f, bland = rnd() < .5; if (bland) an.vit = BLAND0; if (rnd() < .4) an["vit:temp"] = von(["36,5", "38,4", "39,1"]); if (rnd() < .3) an["vit:bz"] = von(["45", "110"]);
      if (rnd() < .3) p.S.vg.f.med = von(["Eliquis 5 mg 1-0-1", "Ramipril 5 mg", "Marcoumar lt. Pass"]);
      if (p.M("nst") && p.M("nst").type === "exam") p.M("nst").groups.forEach(g => g.items.forEach(it => { if (rnd() < .06) p.nst({ [it.id]: von(it.o)[0] }); }));
      const alt = p.hin();
      p.P.modules.filter(m => m.type === "form").forEach(m => m.fields.filter(f => f.type === "yn").forEach(f => form.ynTeile(f).forEach((_, t) => form.ynRest(f, p.S[m.id], t, k => p.P.verneinen(p.get, k)).forEach(k => { p.S[m.id].f[`${f.id}:${k}`] = "nein"; verneint++; }))));
      const vg = p.M("vg"), sp = vg.sperren ? vg.sperren(p.get) : {}; vg.fields.filter(f => f.def && !(p.S.vg.f[f.id] || "").trim() && !sp[f.id]).forEach(f => { p.S.vg.f[f.id] = f.def; gefuellt++; });
      const neu = p.hin().filter(t => !alt.includes(t)); if (neu.length) fehler.push([key, neu[0], JSON.stringify(an)]);
    }
    eq("„Übrige nein“ und „Übrige keine“ erzeugen nie einen Widerspruch (2400 Fälle)", fehler.slice(0, 3), []);
    eq("… und sie nehmen trotzdem Arbeit ab", [verneint > 15000, gefuellt > 8000], [true, true]);
  }

  /* --- Status in Textzeilen: „Alles unauffällig“ --- */
  eq("Lumbago: Reithose bejaht sperrt „Reithose frei“", auf("nfaLumbago").setze({ anamnese: { "rfl:reit": "ja" } }).M("nst").sperren(id => ({ anamnese: { f: { "rfl:reit": "ja", schw: "Fußheber rechts" } } })[id]), { sensib: { grund: "Reithosenhypästhesie bejaht", hart: true }, ue: { grund: "Schwäche angegeben", hart: false } });
  eq("Lumbago: ohne Angaben oder „keine“ keine Sperre", data.nfaLumbago.modules.find(m => m.id === "nst").sperren(id => ({ anamnese: { f: { schw: "keine", sens: "keine" } } })[id]), {});
  eq("N.VII: Doppelbilder bejaht lässt Hirnnerven offen", Object.keys(data.nfaN7.modules.find(m => m.id === "status").sperren(id => ({ anamnese: { f: { "sym:db": "ja" } } })[id])), ["hn"]);

  /* --- 2. Prüfhinweise --- */
  const BLAND = "bland, siehe Triageblatt, insbesondere kein Fieber", V = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k === "vit" ? "vit" : "vit:" + k, v]));
  const vit = f => auf("nfaAllgemein").setze({ anamnese: V(f) }).hin();
  eq("Vital: Fieber trotz „kein Fieber“", vit({ vit: BLAND, temp: "39,2" }), ["Temp 39,2 °C, aber „insbesondere kein Fieber“."]);
  eq("Vital: 37,9 ist kein Widerspruch, 38 schon", [vit({ vit: BLAND, temp: "37,9" }), vit({ vit: BLAND, temp: "38" }).length], [[], 1]);
  eq("Vital: „bland“ bei RR 210/120 und SpO2 88", vit({ vit: BLAND, rr: "210", rr2: "120", spo2: "88" }), ["Vitalparameter „bland“, aber RR 210/120, SpO2 88 %."]);
  eq("Vital: „stabil“ bei HF 130", vit({ vit: "stabil", hf: "130" }), ["Vitalparameter „stabil“, aber HF 130."]);
  eq("Vital: normale Werte, kein Hinweis", vit({ vit: BLAND, rr: "135", rr2: "80", hf: "72", spo2: "98", bz: "105", temp: "36,6" }), []);
  eq("Vital: auffällige Werte ohne „bland“ sind kein Widerspruch", vit({ rr: "210", rr2: "120", temp: "39" }), []);
  eq("Vital: Tippfehler", [vit({ temp: "392" }), vit({ rr: "80", rr2: "130" })], [["Temp 392 °C: Tippfehler?"], ["RR 80/130: Werte vertauscht?"]]);
  eq("Fieber verneint bei Temp 38,5 (Lumbago, KS, MS, Schwindel, TLOC)", [["nfaLumbago", "anamnese", "rfl:fieber"], ["nfaKs", "rf", "rf:fieber"], ["nfaMs", "anamnese", "pseudo:fieber"], ["nfaSchwindel", "anamnese", "bsym:fieber"], ["nfaTloc", "ursache", "neuro:fieber"]]
    .map(([p, m, k]) => { const o = auf(p); o.setze({ [m]: { [k]: "nein" } }).setze({ anamnese: { "vit:temp": "38,5" } }); return o.hin(); }), Array(5).fill(["Temp 38,5 °C, aber Fieber verneint."]));
  eq("Fieber bejaht, Vitalparameter „kein Fieber“", auf("nfaKs").setze({ rf: { "rf:fieber": "ja" }, anamnese: { vit: BLAND } }).hin(), ["Fieber bejaht, aber „insbesondere kein Fieber“ bei den Vitalparametern."]);
  eq("„Fieber/Infekt“ bejaht ist kein Widerspruch zu „kein Fieber“", auf("nfaSchwindel").setze({ anamnese: { vit: BLAND, "bsym:fieber": "ja" } }).hin(), []);
  const bw = (bew, e, v, m) => auf("nfaEpi").setze({ anamnese: { bew, "gcs:e": e, "gcs:v": v, "gcs:m": m } }).hin();
  eq("Bewusstsein gegen GCS", [bw("wach", "2", "5", "6"), bw("komatös", "3", "4", "5"), bw("somnolent", "4", "5", "6"), bw("wach", "4", "5", "6"), bw("komatös", "1", "1", "2")],
    [["Pat. wach, aber GCS Eyes 2."], ["Pat. komatös, aber GCS 12."], ["Pat. somnolent, aber GCS 15."], [], []]);
  eq("NST normal trotz NIHSS", auf("nfaStroke").setze({ nihss: { "nihss:9": "2" } }).nst({ aph: "n" }).hin(), ["NIHSS Sprache 2, aber im NST unauffällig: Aphasie."]);
  eq("NIHSS 0 trotz NST-Befund", auf("nfaStroke").setze({ nihss: { "nihss:9": "0" } }).nst({ aph: "mot" }).hin(), ["NIHSS Sprache 0, aber im NST auffällig: Aphasie."]);
  eq("Zusfg „kein fokales Defizit“ trotz Befund", auf("nfaAllgemein").setze({ zus: { zus: "Kein fokal neurologisches Defizit, kein akuter neurologischer Handlungsbedarf." } }).nst({ kraftOE: ["4", "li"], merOE: ["gest", "li"] }).hin(), ["Zusfg „kein fokal-neurologisches Defizit“, aber NST auffällig: Kraft OE."]);
  eq("Entlassung und stationäre Aufnahme", auf("nfaAllgemein").setze({ proc: { proc: "- Entlassung nach Hause.\n- Stationäre Aufnahme." } }).hin(), ["Prozedere: Entlassung und stationäre Aufnahme zugleich."]);
  /* N.VII */
  const n7 = (st, zus = "") => auf("nfaN7").setze({ status: st, zus: { zus } }).hin();
  eq("N.VII: Stirnast ausgespart", n7({ seite: "links", stirn: "ausgespart" }), ["Stirnast ausgespart: spricht für eine zentrale Fazialisparese (Stroke?)."]);
  eq("N.VII: Seite und Grad der Zusfg", n7({ seite: "rechts", hb: "IV", stirn: "paretisch" }, "Periphere Facialisparese links (House-Brackmann III)"), ["Zusfg „links“, aber im Status VII rechts betroffen.", "Zusfg House-Brackmann III, aber im Status IV."]);
  eq("N.VII: stimmiger Fall ohne Hinweis", n7({ seite: "links", hb: "III", stirn: "paretisch", nlf: "verstrichen" }, "Periphere Facialisparese links (House-Brackmann III)"), []);
  /* Schwindel */
  const sw = (an, nst, f = {}) => auf("nfaSchwindel").setze({ anamnese: an, ...f }).nst(nst).hin(), AVS = { zeit: "akut anhaltend (AVS)" };
  eq("Schwindel: AVS mit unauffälligem KIT", sw(AVS, { kit: "n", spny: "l", skew: "n" }), ["AVS mit unauffälligem KIT: zentrales Zeichen (cMRT inkl. MRA/TOF?)."]);
  eq("Schwindel: AVS ohne Nystagmus", sw(AVS, { kit: "n", spny: "n", skew: "n" }), ["AVS ohne Spontannystagmus: HINTS dann nicht aussagekräftig."]);
  eq("Schwindel: HINTS unvollständig erst nach Beginn der Untersuchung", [sw(AVS, {}), sw(AVS, { gangbild: "n" })], [[], ["AVS: HINTS unvollständig, es fehlt KIT, Spontannystagmus, Skew."]]);
  eq("Schwindel: Neuritis vestibularis links, stimmig", sw(AVS, { kit: ["path", "li"], spny: "r", skew: "n" }, { zus: { zus: "V.a. Neuritis vestibularis links." } }), []);
  eq("Schwindel: Neuritis auf der falschen Seite", sw(AVS, { kit: ["path", "li"], spny: "r", skew: "n" }, { zus: { zus: "V.a. Neuritis vestibularis rechts." } }), ["Zusfg Neuritis vestibularis rechts, aber KIT links pathologisch."]);
  eq("Schwindel: „nicht zentral“ trotz Skew und bejahtem Symptom", sw({ "bsym:db": "ja" }, { skew: "ja" }, { zus: { zus: "Kein Hinweis auf zentrale Schwindelgenese." } }), ["Zusfg „kein Hinweis auf zentrale Schwindelgenese“, aber zentrales Zeichen: Skew Deviation.", "Zusfg „kein Hinweis auf zentrale Schwindelgenese“, aber bejaht: Doppelbilder/Sehstörung."]);
  const bpls = (seite, lag, man = "") => sw({ zeit: "episodisch getriggert" }, lag ? { lag } : {}, { zus: { zus: `BPLS des posterioren Bogengangs ${seite}.` }, verlauf: { "unt:befr": man } });
  eq("Schwindel: BPLS stimmig, falsche Seite, negativ, nicht geprüft", [bpls("rechts", ["dh", "re"], "Epley-Manöver rechts, Beschwerden gebessert"), bpls("links", ["dh", "re"], "Epley-Manöver links"), bpls("rechts", "n"), bpls("rechts", null)],
    [[], ["Zusfg BPLS links, aber Dix-Hallpike rechts positiv.", "Epley-Manöver links, aber Dix-Hallpike rechts positiv."], ["Zusfg BPLS, aber Lagerungsproben negativ."], ["Zusfg BPLS, aber keine Lagerungsprobe dokumentiert."]]);
  eq("Schwindel: horizontaler Bogengang ohne Seitenhinweis (apogeotrop)", sw({ zeit: "episodisch getriggert" }, { lag: ["sr", "re"] }, { zus: { zus: "BPLS des horizontalen Bogengangs links." }, verlauf: { "unt:befr": "Barbecue-Manöver links" } }), []);
  /* Lumbago, Stroke, TLOC, Befundbesprechung */
  eq("Lumbago: Reithose", auf("nfaLumbago").setze({ anamnese: { "rfl:reit": "ja" }, nst: { sensib: "für feine Berührung stgl unauffällig, kein sensibles Niveau, Reithose frei." }, zus: { zus: "Dzt. kein sensomotorisches Defizit." } }).hin(),
    ["Reithosenhypästhesie bejaht, aber im NST „Reithose frei“.", "Zusfg „kein sensomotorisches Defizit“, aber angegeben: Reithosenhypästhesie."]);
  const nihssAlle = (o = {}) => Object.fromEntries(Object.keys(R.NIHSS).map(k => ["nihss:" + k, String(o[k] || 0)]));
  eq("Stroke: DAPT nur bis NIHSS 3", [auf("nfaStroke").setze({ nihss: nihssAlle({ 9: 2 }), verlauf: { "unt:ther": "Loading 300 mg" } }).hin(), auf("nfaStroke").setze({ nihss: nihssAlle({ 9: 2, "5l": 3 }), verlauf: { "unt:ther": "Loading 300 mg" } }).hin()], [[], ["Loading gewählt, aber NIHSS 5 (Schema: bis 3)."]]);
  eq("Stroke: BZ 45 bei verneinter KI, RR und DM gegen ABCD2", auf("nfaStroke").setze({ anamnese: { "vit:bz": "45", "vit:rr": "160", "vit:rr2": "90" }, ki: { "ki:bz": "nein" }, abcd2: { "abcd2:b": "0", "abcd2:d2": "0" }, vg: { rf: "aHT, DM" } }).hin(),
    ["BZ 45 mg/dl, aber „BZ < 50 mg/dl“ verneint.", "RR 160/90, aber ABCD2 Blutdruck 0.", "RF „DM“, aber ABCD2 Diabetes 0."]);
  eq("TLOC: Reorientierung und Prodromi", auf("nfaTloc").setze({ anamnese: { reori: "sofort", prod: "Schwitzen, Dyspnoe" }, ursache: { "neuro:postikt": "ja", "intern:dysp": "nein" } }).hin(), ["Reorientierung „sofort“, aber postiktale Desorientiertheit bejaht.", "Prodromi „Dyspnoe“, aber Dyspnoe verneint."]);
  eq("Befundbesprechung: eigener Text trotz „unauffällig“", (() => { const p = auf("nfaBb"); p.S.befunde.on = { "bef:eeg": true, "bef:cmrt": true }; p.setze({ befunde: { "bef:eeg": "unauffällig", "bef:cmrt": "Mikroangiopathie" }, zus: { zus: "Die vorliegenden Befunde sind unauffällig." } }); return p.hin(); })(), ["Zusfg „Befunde unauffällig“, aber eigener Text bei: cMRT."]);
  eq("Leere Seiten: nirgends ein Hinweis", Object.keys(data).filter(k => k.startsWith("nfa") && data[k].pruefen).filter(k => auf(k).hin().length), []);
  eq("Alle Hinweise springen zu einem vorhandenen Abschnitt", ["nfaStroke", "nfaKs", "nfaTloc"].flatMap(k => { const o = auf(k); o.setze({ anamnese: { vit: BLAND, "vit:temp": "39", "vit:bz": "45" } }); if (k === "nfaStroke") o.setze({ ki: { "ki:bz": "nein" } }); return o.P.pruefen(o.get).filter(h => !o.M(h.m)); }), []);

  /* --- 3. Platzhalter --- */
  eq("Platzhalter erkennen, zählen, benennen", R.platzhalter("Periphere Facialisparese [rechts/links] (House-Brackmann [ ])\n- Blut am [Datum]\n- NLG am [Datum]\nHemifazial rechts: [XY], sonst"), ["[rechts/links]", "House-Brackmann [ ]", "[Datum] (2×)", "[XY]"]);
  eq("Platzhalter: vollständiger Brief ohne Meldung", R.platzhalter("NIHSS: 2 (Sprache 2)\n- am 23.12. an der Akutambulanz"), []);

  /* --- 4. „Übrige nein“ --- */
  const ynF = (k, m, id) => data[k].modules.find(x => x.id === m).fields.find(f => f.id === id);
  eq("„Übrige nein“ lässt Alter, Papillenödem und Laborwerte offen", [ynF("nfaKs", "rf", "rf").einzeln, ynF("nfaTloc", "ursache", "neuro").einzeln, ynF("nfaStroke", "ki", "ki").teile[1].k], [["alter", "papille"], ["lak"], ["rr", "bz", "inr", "koag", "thrombo"]]);
  eq("„Übrige nein“ verneint Fieber nicht bei Temp ab 38", [R.verneinen(() => ({ f: { "vit:temp": "38,0" } }), "fieber"), R.verneinen(() => ({ f: { "vit:temp": "37,9" } }), "fieber"), R.verneinen(() => ({ f: { "vit:bz": "49" } }), "bz"), R.verneinen(() => ({ f: { "vit:temp": "39" } }), "trauma")], ["Temp 38 °C", "", "BZ 49 mg/dl", ""]);
  const nicht = (key, an, k, extra = {}) => auf(key).setze({ anamnese: an, ...extra }).P.verneinen(id => auf(key).setze({ anamnese: an, ...extra }).S[id], k);
  eq("Kopfschmerz: „Übrige nein“ verneint Donnerschlag nicht bei schlagartigem Beginn", [nicht("nfaKs", { beginn: "gestern, schlagartig" }, "donner"), nicht("nfaKs", { beginn: "langsam (Stunden bis Tage)" }, "donner")], ["Beginn schlagartig", ""]);
  eq("Kopfschmerz: erstmalig, Antikoagulation, Aura bleiben offen, wenn angegeben", [nicht("nfaKs", { oft: "erstmalig" }, "erst"), nicht("nfaKs", {}, "antikoag", { vg: { med: "Eliquis 5 mg" } }), nicht("nfaKs", { aura: "visuell" }, "aura"), nicht("nfaKs", { aura: "keine" }, "aura")], ["Wie oft: erstmalig", "Medikation Eliquis", "Aura angegeben", ""]);
  eq("Kopfschmerz: Widerspruch wird auch angezeigt, wenn von Hand verneint", auf("nfaKs").setze({ anamnese: { beginn: "schlagartig" }, rf: { "rf:donner": "nein", "rf:antikoag": "nein" }, vg: { med: "Marcoumar" } }).hin(), ["Beginn „schlagartig“, aber Donnerschlag verneint.", "Medikation „Marcoumar“, aber Antikoagulation verneint."]);
  eq("„Übrige keine“ füllt FK nicht bei bekannter Epilepsie und RF nicht bei VHF", [Object.keys(R.vorgeschichte(id => ({ anamnese: { f: { bekannt: "ja" } } })[id])), Object.keys(R.vorgeschichte(id => ({ anamnese: { f: { ekg: "VHF" } } })[id]))], [["fk"], ["rf"]]);
  eq("Leitsymptom bleibt beim Sammelknopf zur bewussten Prüfung offen", (() => { const p = auf("nfaAllgemein").setze({ anamnese: { leit: "Schwäche" } }); p.sammel(); const vor = [p.S.nst.x.kraftOE, p.S.nst.x.kraftUE]; p.sammel("exsoft"); return [vor, p.S.nst.x.kraftOE.sel]; })(), [[undefined, undefined], ["n"]]);
  eq("„Übrige keine“ auf allen Seiten mit Vorgeschichte", Object.keys(data).filter(k => k.startsWith("nfa") && data[k].modules).filter(k => { const m = data[k].modules.find(x => x.id === "vg"); return m && !m.restDef; }), []);

  /* --- 6. Krankheitsbild wechseln --- */
  const W = globalThis.NMA.wechsel;
  {
    const a = auf("nfaAllgemein"), b = auf("nfaStroke"), topf = {};
    a.setze({ anamnese: { kommt: "liegend", mit: "mit Rettung", vit: "stabil", "vit:rr": "190", "vit:rr2": "100", leit: "Sprachstörung", onset: "vor 1 Stunde", a: "Text A" }, vg: { med: "Eliquis", rf: "aHT" }, proc: { proc: "- Stationäre Aufnahme." }, verlauf: { "unt:labor": "keine Auffälligkeiten", "unt:cmrt": "unauffällig" } }).nst({ aph: "mot", kraftOE: ["4", "re"] });
    a.S.verlauf.on = { "unt:labor": true, "unt:cmrt": true };
    const r = W.uebernehmen(a.P, a.S, b.P, b.S, topf);
    eq("Wechsel: gemeinsame Angaben gehen mit", [b.S.anamnese.f.kommt, b.S.anamnese.f["vit:rr2"], b.S.akut.f.onset, b.S.anamnese.f.a, b.S.vg.f.med, b.S.nst.x.kraftOE.side, b.S.verlauf.f["unt:labor"], b.S.verlauf.on["unt:labor"]], ["liegend", "100", "vor 1 Stunde", "Text A", "Eliquis", "re", "keine Auffälligkeiten", true]);
    eq("Wechsel: Zusfg und Prozedere bleiben", [b.S.proc.f.proc, b.S.zus.f.zus], [undefined, undefined]);
    eq("Wechsel: Hinweis nennt, was mitging und was blieb", r, { ja: ["Anamnese", "FK–SA", "NST", "Verlauf"], nein: ["Leitsymptom", "Prozedere"] });
    a.S.nst.x.aph.sel.push("sens"); eq("Wechsel: Zustände sind unabhängig (Kopie)", b.S.nst.x.aph.sel, ["mot"]);
    b.S.vg.f.med = "Eliquis, Bisoprolol"; delete b.S.nst.x.kraftOE; b.S.akut.f.zeit = "08:15"; b.S.akut.f["zeit:d"] = "2026-12-22"; b.S.anamnese.f["vit:rr2"] = "";
    W.uebernehmen(b.P, b.S, a.P, a.S, topf);
    eq("Wechsel zurück: der neuere Stand gilt, auch Gelöschtes", [a.S.vg.f.med, a.S.nst.x.kraftOE, a.S.anamnese.f["vit:rr2"], a.S.anamnese.f.leit, a.S.proc.f.proc], ["Eliquis, Bisoprolol", undefined, "", "Sprachstörung", "- Stationäre Aufnahme."]);
    eq("Wechsel zurück: Onset mit Uhrzeit", a.S.anamnese.f.onset, "22.12.2026, 08:15 Uhr, vor 1 Stunde");
    W.uebernehmen(a.P, a.S, b.P, b.S, topf);
    eq("Wechsel wieder zu Stroke: Onset nicht doppelt", data.nfaStroke.onsetText(b.S.akut), "22.12.2026, 08:15 Uhr, vor 1 Stunde");
    const n = auf("nfaN7"); const rn = W.uebernehmen(a.P, a.S, n.P, n.S, topf);
    eq("Wechsel zu N.VII: Eigenanamnese = A, RF und NST bleiben", [n.S.anamnese.f.ea, n.S.vg.f.med, rn.nein.includes("RF"), rn.nein.includes("NST")], ["Text A", "Eliquis, Bisoprolol", true, true]);
    const e = auf("nfaEpi"); W.uebernehmen(n.P, n.S, e.P, e.S, topf);
    eq("Wechsel über N.VII hinweg: RF nicht verloren", [e.S.vg.f.rf, e.S.nst.x.aph.sel], ["aHT", ["mot"]]);
  }
  eq("Wechsel: Liste entspricht der Übersicht nfa.html", (() => { const h = require("fs").readFileSync(require("path").join(__dirname, "../nfa.html"), "utf8"); return [...h.matchAll(/class="tool" href="([^"]+)\.html"><h2>([^<]+)<\/h2>/g)].map(m => [m[1], m[2]]); })(), globalThis.NMA.nfa.seiten.map(x => [x[0], x[1]]));
  eq("Wechsel: jede NFA-Seite lädt alle Krankheitsbilder und die Regeln", (() => { const fs = require("fs"), path = require("path"), V = require("./version.js"); const soll = fs.readdirSync(path.join(__dirname, "../daten")).filter(f => f.startsWith("nfa")).map(f => "daten/" + f).sort();
    return globalThis.NMA.nfa.seiten.filter(([id, , key]) => { const h = fs.readFileSync(path.join(__dirname, `../${id}.html`), "utf8"); return JSON.stringify(V.verweise(h).map(x => x[0]).filter(x => x.startsWith("daten/nfa")).sort()) !== JSON.stringify(soll) || !h.includes(`NMA.page(NMA.data.${key})`); }).map(x => x[0]); })(), []);
}

/* Seiten: Schrift lokal, Versionskennung der Dateiverweise aktuell */
{
  const fs = require("fs"), path = require("path"), V = require("./version.js");
  const html = Object.fromEntries(V.seiten().map(f => [f, fs.readFileSync(path.join(V.ROOT, f), "utf8")]));
  eq("Seiten: kein Zugriff auf Google-Schriften", Object.keys(html).filter(f => /googleapis|gstatic/.test(html[f])), []);
  eq("Seiten: Schrift lokal eingebunden", Object.keys(html).filter(f => !html[f].includes('href="assets/schrift.css')), []);
  const v = V.kennung();
  eq("Seiten: Version aktuell (sonst: node tests/version.js)", Object.keys(html).filter(f => V.verweise(html[f]).some(([, x]) => x !== v)), []);
  eq("Seiten: alle verwiesenen Dateien vorhanden", Object.keys(html).flatMap(f => V.verweise(html[f]).map(([p]) => p)).filter(p => !fs.existsSync(path.join(V.ROOT, p))), []);
}

console.log(`${n - fail}/${n} Tests bestanden`);
process.exit(fail ? 1 : 0);
