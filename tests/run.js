/* Prüft die Rechenregeln der Skalen. Aufruf: node tests/run.js */
"use strict";
require("../assets/nma.js");
require("../daten/als.js");
require("../daten/dm.js");
const { u, data } = globalThis.NMA;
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
const st = { f: { date: "2026-12-04", onset: "2025-12-04", peg: "nein", prevScore: "40", prevDate: "2026-09-04" }, i: ex };
const out = alsMod.evaluate(st, u);
eq("ALS Text enthält Summe", out.text.includes("ALSFRS-R am 04.12.2026: 36/48"), true);
eq("ALS Text ΔFS", /ΔFS 1,00 Punkte\/Monat \(intermediäre Progression/.test(out.text), true);
eq("ALS Text Verlauf", out.text.includes("−4 Punkte (−1,34 Punkte/Monat)"), true);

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
for (const k of ["dm1", "dm2"]) eq(k + " Notfallpass-Baustein", data[k].modules.find(m => m.id === "text").items.some(i => i.id === "notfallpass" && i.text.includes("Notfallpass für Muskelkranke")), true);
eq("DM2 ohne MIRS", data.dm2.modules.some(m => m.id === "mirs"), false);

/* Eindeutige IDs je Seite */
for (const k of ["als", "dm1", "dm2"]) {
  const ids = data[k].modules.map(m => m.id);
  eq(k + " Modul-IDs eindeutig", new Set(ids).size, ids.length);
  data[k].modules.filter(m => m.type === "checklist").forEach(m => {
    const it = m.groups.flatMap(g => g.items.map(i => i.id));
    eq(k + " Checklisten-IDs eindeutig", new Set(it).size, it.length);
  });
}

console.log(`${n - fail}/${n} Tests bestanden`);
process.exit(fail ? 1 : 0);
