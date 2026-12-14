/* ALS/MND: Skalen, Messwerte, Checkliste und Textbausteine */
(function (root) {
  "use strict";
  const NMA = root.NMA = root.NMA || {};
  NMA.data = NMA.data || {};

  /* ---------- ALSFRS-R ---------- */
  const O = (...labels) => labels.map((l, i) => [4 - i, l]);
  /* Wortlaut nach der deutschen Selbstbewertungsskala ALSFRS-R; Frage 4 (Stufe 1), 10 und 12 wie im Original; 5b (bei PEG) ergänzt */
  const ALSFRS_GROUPS = [
    { title: "Bulbär", sum: true, items: [
      { id: "i1", label: "1 Sprache", options: O("Normaler Sprachfluss", "Wahrnehmbare Sprachstörungen", "Verständlich bei Wiederholung", "Sprache kombiniert mit nichtverbaler Kommunikation", "Verlust der verständlichen Sprache") },
      { id: "i2", label: "2 Speichelfluss", options: O("Normal", "Geringfügig, aber eindeutig mit Übermaß an Speichel im Mund; nachts Speichelverlust möglich", "Mäßig vermehrter Speichelfluss; geringer Speichelverlust möglich", "Deutlich vermehrter Speichelfluss; teilweise mit Speichelverlust", "Deutlicher Speichelverlust; Taschentuch ständig erforderlich") },
      { id: "i3", label: "3 Schlucken", options: O("Normale Essgewohnheiten", "Beginnende Essprobleme mit gelegentlichem Verschlucken", "Änderung der Nahrungskonsistenz notwendig", "Ergänzende Ernährung über eine PEG-Sonde erforderlich", "Keine orale Nahrungsaufnahme möglich, ausschließlich PEG-Sondennahrung") }
    ]},
    { title: "Feinmotorik", sum: true, items: [
      { id: "i4", label: "4 Handschrift", options: O("Normal", "Langsam oder unordentlich, alle Wörter lesbar", "Nicht alle Wörter lesbar", "Kann Stift halten, aber nicht schreiben", "Kann Stift nicht halten") },
      { id: "i5a", label: "5 Gebrauch von Besteck", show: s => s.f.peg !== "ja",
        options: O("Normal", "Etwas langsam und unbeholfen, aber keine Hilfe erforderlich", "Kann das Essen meistens schneiden, aber unbeholfen und langsam; braucht teilweise Hilfe", "Essen muss mundgerecht vorgeschnitten werden, kann aber noch langsam allein essen", "Muss gefüttert werden") },
      { id: "i5b", label: "5b Umgang mit der PEG-Sonde (statt 5 bei PEG)", show: s => s.f.peg === "ja",
        options: O("Normal", "Unbeholfen, kann aber alle Handgriffe selbständig ausführen", "Etwas Hilfe bei Verschlüssen und Befestigungen nötig", "Leistet der Pflegeperson geringe Hilfe", "Kann keinen Teil der Aufgabe ausführen") },
      { id: "i6", label: "6 Ankleiden und Körperpflege", options: O("Normale Funktion", "Unabhängige und vollständige Selbstpflege mit Mühe", "Zeitweilige Hilfe oder Hilfsverfahren", "Zur Selbsthilfe ist Hilfspersonal erforderlich", "Vollständige Abhängigkeit") }
    ]},
    { title: "Grobmotorik", sum: true, items: [
      { id: "i7", label: "7 Umdrehen im Bett und Richten der Bettdecke", options: O("Normal", "Etwas langsam und unbeholfen, aber keine Hilfe erforderlich", "Kann sich allein umdrehen oder die Bettdecke zurechtziehen, aber mit großer Mühe", "Kann die Drehung bzw. das Zurechtziehen der Bettdecke beginnen, aber nicht alleine ausführen", "Vollständige Abhängigkeit") },
      { id: "i8", label: "8 Gehen", options: O("Normal", "Beginnende Gehschwierigkeiten durch Schwäche der Beine", "Deutliche Gangstörung; nur mit Unterstützung oder Gebrauch von Hilfsmitteln möglich", "Nicht gehfähig, aber gezielte Bewegungen der Beine möglich", "Keine zielgerichtete Beinbewegung") },
      { id: "i9", label: "9 Treppensteigen", options: O("Normal", "Langsam", "Leichte Unsicherheit oder Ermüdung", "Braucht Unterstützung", "Nicht möglich") }
    ]},
    { title: "Respiratorisch", sum: true, items: [
      { id: "i10", label: "10 Luftnot", options: O("Keine", "Beim Gehen", "Bei Aktivitäten des täglichen Lebens einschließlich Essen, Baden, Ankleiden", "In Ruhe, Atemnot im Sitzen oder Liegen", "Erhebliche Atemnot, maschinelle Beatmung wird erwogen") },
      { id: "i11", label: "11 Luftnot im Liegen", options: O("Keine", "Wiederholte nächtliche Luftnot, aber flaches Liegen ist möglich", "Regelmäßige Verwendung von mehr als 2 Kissen zum Schlafen erforderlich", "Kann nur im Sitzen schlafen", "Hochgradige Schlafstörung") },
      { id: "i12", label: "12 Atemhilfen", options: O("Keine Atemhilfe erforderlich", "Zeitweise Maskenbeatmung (BiPAP)", "Anhaltende Maskenbeatmung in der Nacht", "Anhaltende Maskenbeatmung in der Nacht und am Tag", "Invasive Beatmung durch Intubation oder Tracheotomie") }
    ]}
  ];

  /* Reine Rechenfunktionen, getrennt testbar (tests/run.js) */
  const calc = {
    /* Einzelwerte in der Reihenfolge 1–12 (5a oder 5b an Stelle 5) */
    items(i, peg) { return ["i1", "i2", "i3", "i4", peg ? "i5b" : "i5a", "i6", "i7", "i8", "i9", "i10", "i11", "i12"].map(k => i[k]); },
    /* „Letzter Score“: Gesamtwert (z. B. 44) oder 12 Einzelwerte (z. B. 3-2-3-4-4-4-4-4-4-4-4-4) */
    parsePrev(txt) {
      const t = String(txt || "").trim();
      if (!t) return null;
      if (/^\d{1,2}$/.test(t)) { const n = +t; return n <= 48 ? { total: n, items: null } : { error: true }; }
      const parts = t.split(/[^0-9]+/).filter(Boolean);
      if (parts.length === 12 && parts.every(x => /^[0-4]$/.test(x))) {
        const items = parts.map(Number);
        return { total: items.reduce((a, b) => a + b, 0), items };
      }
      return { error: true };
    },
    /* Liefert null, solange nicht alle 12 Items beantwortet sind */
    alsfrs(i, peg) {
      const ids = ["i1", "i2", "i3", "i4", peg ? "i5b" : "i5a", "i6", "i7", "i8", "i9", "i10", "i11", "i12"];
      const vals = ids.map(k => i[k]);
      const answered = vals.filter(v => v !== undefined).length;
      const sum = a => a.reduce((x, y) => x + (y ?? 0), 0);
      return {
        answered,
        complete: answered === 12,
        total: sum(vals),
        bulbar: sum(vals.slice(0, 3)), fine: sum(vals.slice(3, 6)), gross: sum(vals.slice(6, 9)), resp: sum(vals.slice(9, 12))
      };
    },
    /* ΔFS = (48 − ALSFRS-R) / Monate seit Symptombeginn */
    deltaFS(total, months) { return months && months > 0 ? (48 - total) / months : null; },
    deltaFSClass(d) {
      if (d === null) return "";
      const r = Math.round(d * 100) / 100;                // wie angezeigt (2 Dezimalen) einstufen
      return r < 0.5 ? "langsam" : r <= 1.0 ? "intermediär" : "rasch";
    },
    /* King's-Stadium aus ALSFRS-R geschätzt (Balendra et al. 2014) */
    kings(i, peg) {
      const s4a = !!peg;                                   // Item 5b beantwortet = Gastrostomie
      const s4b = i.i10 === 0 || (i.i12 !== undefined && i.i12 < 4);
      if (s4a || s4b) return { stage: 4, label: "4" + (s4a && s4b ? "A + 4B" : s4a ? "A" : "B"), why: [s4a && "Gastrostomie (4A)", s4b && "respiratorische Insuffizienz (4B)"].filter(Boolean).join(", ") };
      const bulb = ["i1", "i2", "i3"].some(k => i[k] !== undefined && i[k] < 4);
      const arm = ["i4", "i5a"].some(k => i[k] !== undefined && i[k] < 4);
      const leg = i.i8 !== undefined && i.i8 < 4;
      const n = [bulb, arm, leg].filter(Boolean).length;
      const regions = [bulb && "bulbär", arm && "obere Extremität", leg && "untere Extremität"].filter(Boolean);
      return { stage: Math.max(1, n), label: String(Math.max(1, n)), why: n ? regions.join(", ") + " betroffen" : "keine Region mit Funktionsverlust, gilt bei gesicherter Diagnose als Stadium 1" };
    },
    /* MiToS-Stadium (Chiò et al. 2015): Anzahl verlorener Domänen */
    mitos(i, peg) {
      const lt2 = k => i[k] !== undefined && i[k] < 2;
      const dom = {
        "Gehen/Selbstversorgung": lt2("i8") || lt2("i6"),
        "Schlucken": lt2("i3"),
        "Kommunikation": lt2("i1") && lt2("i4"),
        "Atmung": lt2("i10") || (i.i12 !== undefined && i.i12 <= 2)
      };
      const lost = Object.keys(dom).filter(k => dom[k]);
      return { stage: lost.length, lost };
    },
    /* Gewichtsverlust in % gegenüber prämorbidem Gewicht */
    /* Vorschlag betroffener Regionen aus Neurostatus (st: {x, g}) und ALSFRS-R (i) */
    kingsRegions(st, i) {
      const x = (st && st.x) || {}, g = (st && st.g) || {};
      const abn = id => x[id] && x[id].sel.some(v => v !== "n");
      const weak = id => Object.values(g[id] || {}).some(v => v !== "5");
      const merUp = id => Object.values(g[id] || {}).some(v => v === "4");
      const low = k => i && i[k] !== undefined && i[k] < 4;
      const R = (checks) => { const why = checks.filter(c => c[0]).map(c => c[1]); return { on: why.length > 0, why }; };
      return {
        b: R([[abn("v7"), "V+VII"], [abn("kaudal"), "kaudale HN"], [abn("zunge"), "Zunge"], [x.sprache && x.sprache.sel.some(v => v !== "n" && v !== "aph"), "Dysarthrie"],
          [low("i1"), "ALSFRS-R Frage 1"], [low("i2"), "ALSFRS-R Frage 2"], [low("i3"), "ALSFRS-R Frage 3"]]),
        oe: R([[abn("atrOE"), "Trophik"], [abn("tonOE"), "Tonus"], [weak("mrcOE"), "Kraft"], [merUp("merOE"), "MER gesteigert"], [abn("knips"), "Knips/Trömner"], [abn("faszOE"), "Faszikulationen"],
          [low("i4"), "ALSFRS-R Frage 4"], [low("i5a"), "ALSFRS-R Frage 5"]]),
        ue: R([[abn("atrUE"), "Trophik"], [abn("tonUE"), "Tonus"], [weak("mrcUE"), "Kraft"], [merUp("merUE"), "MER gesteigert"], [abn("bab"), "Babinski/Kloni"], [abn("faszUE"), "Faszikulationen"], [abn("gang"), "Gangproben"],
          [low("i8"), "ALSFRS-R Frage 8"]])
      };
    },
    /* King's-Stadium klinisch: Regionen (bulbär, OE, UE), 4A = Gastrostomie indiziert, 4B = NIV indiziert */
    kingsClinical(reg, peg, niv) {
      const names = [reg.b && "bulbär", reg.oe && "obere Extremität", reg.ue && "untere Extremität"].filter(Boolean);
      if (peg || niv) return { stage: 4, label: "4" + (peg && niv ? "A + 4B" : peg ? "A" : "B"), names };
      return names.length ? { stage: names.length, label: String(names.length), names } : { stage: null, label: "–", names };
    },
    weightLoss(pre, now) { return pre && now ? (pre - now) / pre * 100 : null; },
    bmi(kg, cm) { return kg && cm ? kg / Math.pow(cm / 100, 2) : null; }
  };

  const alsfrs = {
    type: "scale", id: "alsfrs", title: "ALSFRS-R", short: "ALSFRS-R",
    kind: "Score", textGroup: "Scores",
    intro: "12 Fragen, je 0–4 Punkte, maximal 48. Mit dem Symptombeginn wird die Progressionsrate (ΔFS) berechnet.",
    fields: [
      { id: "date", label: "Datum der Erhebung", type: "date" },
      { id: "onset", label: "Symptombeginn", type: "date", hint: "Tag unbekannt: 15. des Monats wählen" },
      { id: "peg", label: "PEG-Sonde", type: "choice", o: ["nein", "ja"], hint: "Bei „ja“ wird Frage 5b statt 5 erhoben" },
      { id: "prevScore", label: "Letzter Score", type: "text", ph: "44 oder 3-2-3-4-4-4-4-4-4-4-4-4", hint: "Gesamtwert oder die 12 Einzelwerte" },
      { id: "prevDate", label: "Datum", type: "date", hint: "des letzten Scores" }
    ],
    init: (s, u) => { s.f.date = u.today(); s.f.peg = "nein"; },
    groups: ALSFRS_GROUPS,
    evaluate(s, u) {
      const peg = s.f.peg === "ja";
      const r = calc.alsfrs(s.i, peg);
      if (!r.answered) return { headline: "", rows: [{ l: "Ergebnis", v: "Noch keine Items beantwortet." }], text: "" };
      const rows = [], flags = [];
      rows.push({ l: "Teilbereiche", v: `bulbär <b>${r.bulbar}</b>/12 · Feinmotorik <b>${r.fine}</b>/12 · Grobmotorik <b>${r.gross}</b>/12 · respiratorisch <b>${r.resp}</b>/12` });
      if (!r.complete) {
        return { headline: `${r.total} <small>Punkte, ${r.answered} von 12 Items beantwortet</small>`, rows, flags: ["Gesamtwert, ΔFS und Stadien erst, wenn alle 12 Items beantwortet sind."], text: "" };
      }
      const mo = u.months(s.f.onset, s.f.date);
      const dfs = calc.deltaFS(r.total, mo);
      if (dfs !== null) rows.push({ l: "ΔFS (Progressionsrate)", v: `<b>${u.fmt(dfs, 2)}</b> Punkte/Monat (${calc.deltaFSClass(dfs)})`, n: `(48 − ${r.total}) / ${u.fmt(mo, 1)} Monate seit Symptombeginn. Orientierung: < 0,5 langsam, 0,5–1,0 intermediär, > 1,0 rasch.` });
      else if (s.f.onset) flags.push("Symptombeginn muss vor dem Erhebungsdatum liegen.");
      const pp = calc.parsePrev(s.f.prevScore);
      if (pp && pp.error) flags.push("Letzter Score: bitte Gesamtwert (0–48) oder 12 Einzelwerte von 0–4 eingeben.");
      const prev = pp && !pp.error ? pp.total : null;
      let slope = null, prevMo = null;
      if (prev !== null) {
        prevMo = u.months(s.f.prevDate, s.f.date);
        const diff = r.total - prev;
        if (prevMo && prevMo > 0) slope = diff / prevMo;
        rows.push({ l: "Verlauf", v: `<b>${u.signed(diff)}</b> Punkte${slope !== null ? ` (${u.signed(slope, 2)} Punkte/Monat)` : ""}`, n: s.f.prevDate ? `seit ${u.fmtD(s.f.prevDate)} (${prev}/48)` : "Datum des Vorwerts eintragen, um die Rate pro Monat zu berechnen." });
      }
      const k = calc.kings(s.i, peg), mi = calc.mitos(s.i, peg);
      rows.push({ l: "MiToS-Stadium", v: `<b>${mi.stage}</b>`, n: mi.lost.length ? "Verlust der Selbständigkeit: " + mi.lost.join(", ") : "kein Verlust der Selbständigkeit in den 4 Domänen" });
      if (s.i.i3 !== undefined && s.i.i3 <= 2 && !peg) flags.push("Schluckstörung mit Konsistenzanpassung: PEG/RIG-Anlage besprechen, solange die Vitalkapazität dies erlaubt.");
      if ((s.i.i10 !== undefined && s.i.i10 <= 2) || (s.i.i11 !== undefined && s.i.i11 <= 3)) flags.push("Dyspnoe oder Orthopnoe: Atemfunktion (FVC, SNIP, nächtliche Kapnometrie/Oxymetrie) und NIV-Indikation prüfen.");

      // Untereinander, ältester Wert zuerst: „ALSFRSR vom 03.11.2025: 44 Punkte (3-2-3-4-…).“
      const line = (d, total, items) => `ALSFRSR ${d ? "vom " + u.fmtD(d) : "(Datum unbekannt)"}: ${total} Punkte${items ? ` (${items.join("-")})` : ""}.`;
      const lines = [];
      if (prev !== null) lines.push(line(s.f.prevDate, prev, pp.items));
      lines.push(line(s.f.date, r.total, calc.items(s.i, peg)) + (peg ? " Frage 5 als 5b (PEG)." : ""));
      // Im Brief die Score-Zeilen und MiToS; ΔFS und Verlauf stehen nur auf dem Bildschirm
      // MiToS (aus der ALSFRS-R) direkt unter den ALSFRSR-Zeilen
      lines.push(`MiToS-Stadium ${mi.stage}${mi.lost.length ? ` (Verlust der Selbständigkeit: ${mi.lost.join(", ")})` : ""}.`);
      const t = lines.join("\n");
      return { headline: `${r.total} <small>/ 48 Punkte</small>`, rows, flags, text: t };
    }
  };

  /* ---------- Messwerte ---------- */
  const mess = {
    type: "scale", id: "mess", title: "Messwerte", short: "Messwerte", kind: "Befund",
    /* je Thema eine Zeile: Handdynamometrie, Gewicht, Spirometrie */
    fieldRows: [["hand", "handR", "handL"], ["kg", "kgPre", "cm"], ["spiro", "fvc", "fvcL", "snip", "pcf", "pco2"]],
    intro: "Nur ausgefüllte Werte erscheinen im Brief. Die Hinweise sind Orientierungswerte und ersetzen keine individuelle Beurteilung.",
    fields: [
      { id: "hand", label: "Handdynamometrie", type: "flag", flagLabel: "Handdynamometrie" },
      { id: "handR", label: "rechts", type: "num", unit: "kg", show: s => s.f.hand === "ja" },
      { id: "handL", label: "links", type: "num", unit: "kg", show: s => s.f.hand === "ja" },
      { id: "kg", label: "Gewicht aktuell", type: "num", unit: "kg" },
      { id: "kgPre", label: "prämorbid", type: "num", unit: "kg" },
      { id: "cm", label: "Größe", type: "num", unit: "cm" },
      { id: "spiro", label: "Spirometrie", type: "flag", flagLabel: "Spirometrie" },
      { id: "fvc", label: "FVC sitzend", type: "num", unit: "% Soll", show: s => s.f.spiro === "ja" },
      { id: "fvcL", label: "FVC liegend", type: "num", unit: "% Soll", show: s => s.f.spiro === "ja" },
      { id: "snip", label: "SNIP", type: "num", unit: "cmH₂O", show: s => s.f.spiro === "ja" },
      { id: "pcf", label: "Hustenstoß (PCF)", type: "num", unit: "l/min", show: s => s.f.spiro === "ja" },
      { id: "pco2", label: "pCO₂", type: "num", unit: "mmHg", show: s => s.f.spiro === "ja" }
    ],
    evaluate(s, u) {
      const resp = ["fvc", "fvcL", "snip", "pcf", "pco2"], handK = ["handR", "handL"];
      const v = k => (resp.includes(k) && s.f.spiro !== "ja") || (handK.includes(k) && s.f.hand !== "ja") ? null : u.num(s.f[k]);
      const kg = v("kg"), pre = v("kgPre"), cm = v("cm"), fvc = v("fvc"), fvcL = v("fvcL"), snip = v("snip"), pcf = v("pcf"), pco2 = v("pco2");
      const rows = [], flags = [], parts = [];
      const bmi = calc.bmi(kg, cm), loss = calc.weightLoss(pre, kg);
      const hR = v("handR"), hL = v("handL");
      if (hR !== null || hL !== null) {
        const hd = u.join([hR !== null && `rechts ${u.fmt(hR, 0)} kg`, hL !== null && `links ${u.fmt(hL, 0)} kg`]);
        parts.push("Handdynamometrie " + hd);
        rows.push({ l: "Handdynamometrie", v: hd });
      }
      if (kg !== null) parts.push(`Gewicht ${u.fmt(kg, 1)} kg` + (bmi ? ` (BMI ${u.fmt(bmi, 1)} kg/m²)` : "") + (loss !== null ? `, ${loss >= 0 ? "Gewichtsverlust" : "Gewichtszunahme"} ${u.fmt(Math.abs(loss), 1)} % gegenüber prämorbid (${u.fmt(pre, 1)} kg)` : ""));
      if (bmi) rows.push({ l: "BMI", v: `<b>${u.fmt(bmi, 1)}</b> kg/m²` });
      if (loss !== null) rows.push({ l: "Gewichtsveränderung", v: `<b>${loss >= 0 ? "−" : "+"}${u.fmt(Math.abs(loss), 1)} %</b> gegenüber prämorbid` });
      if (loss !== null && loss >= 5) flags.push(`Gewichtsverlust ≥ ${loss >= 10 ? 10 : 5} %: Ernährungsberatung, hochkalorische Kost und PEG/RIG besprechen.`);
      if (bmi && bmi < 18.5) flags.push("BMI < 18,5 kg/m²: Untergewicht.");
      if (fvc !== null) { parts.push(`FVC sitzend ${u.fmt(fvc, 0)} % Soll`); rows.push({ l: "FVC sitzend", v: `<b>${u.fmt(fvc, 0)}</b> % Soll` }); }
      if (fvcL !== null) {
        parts.push(`FVC liegend ${u.fmt(fvcL, 0)} % Soll`);
        if (fvc) {
          const drop = (fvc - fvcL) / fvc * 100;
          rows.push({ l: "Lageabhängiger Abfall", v: `<b>${u.fmt(drop, 0)} %</b>`, n: "Abfall > 20 % spricht für Zwerchfellschwäche" });
          if (drop > 20) { flags.push("FVC-Abfall im Liegen > 20 %: Hinweis auf Zwerchfellschwäche."); parts.push(`lageabhängiger Abfall ${u.fmt(drop, 0)} %`); }
        }
      }
      if (snip !== null) parts.push(`SNIP ${u.fmt(snip, 0)} cmH₂O`);
      if (pcf !== null) parts.push(`Hustenstoß ${u.fmt(pcf, 0)} l/min`);
      if (pco2 !== null) parts.push(`pCO₂ ${u.fmt(pco2, 0)} mmHg`);
      if (fvc !== null && fvc < 50) flags.push("FVC < 50 %: erhöhtes Risiko bei PEG-Anlage (RIG erwägen); NIV-Indikation prüfen.");
      else if (fvc !== null && fvc < 80) flags.push("FVC < 80 %: bei Symptomen NIV-Indikation prüfen, engmaschige Kontrollen.");
      if (snip !== null && snip < 40) flags.push("SNIP < 40 cmH₂O: NIV-Indikation prüfen.");
      if (pco2 !== null && pco2 > 45) flags.push("pCO₂ > 45 mmHg: Hyperkapnie, NIV-Indikation prüfen.");
      if (pcf !== null && pcf < 270) flags.push("Hustenstoß < 270 l/min: Hustenassistenz (Air-Stacking, mechanischer In-/Exsufflator) erwägen.");
      return { headline: "", rows: rows.length ? rows : [{ l: "Ergebnis", v: "Noch keine Werte eingetragen." }], flags, text: parts.length ? "Messwerte: " + parts.join("; ") + "." : "" };
    }
  };

  /* ---------- King's-Stadium (klinisch) ---------- */
  const REG = [["b", "bulbär"], ["oe", "obere Extremität"], ["ue", "untere Extremität"]];
  const kings = {
    type: "scale", id: "kings", title: "King's-Stadium", short: "King's", kind: "Score", textGroup: "Scores", deps: true,
    intro: "Betroffene Regionen werden aus Neurostatus und ALSFRS-R vorgeschlagen. Per Klick bestätigen oder korrigieren; 4A/4B nach Indikation.",
    evaluate(s, u, ctx) {
      const st = ctx ? ctx.state("status") : {}, af = ctx ? ctx.state("alsfrs") : { i: {}, f: {} }, ms = ctx ? ctx.state("mess") : { f: {} };
      const sug = calc.kingsRegions(st, af.i);
      const eff = k => s.f[k] === "ja" ? true : s.f[k] === "nein" ? false : null;
      const reg = {}; REG.forEach(([k]) => { const e = eff("reg_" + k); reg[k] = e === null ? sug[k].on : e; });
      const pegSug = af.f && af.f.peg === "ja", nivSug = af.i && af.i.i12 !== undefined && af.i.i12 < 4;
      const peg = eff("peg") === null ? pegSug : eff("peg"), niv = eff("niv") === null ? nivSug : eff("niv");
      const k = calc.kingsClinical(reg, peg, niv);
      const btn = (key, on, label, auto, why) => `<button type="button" class="chip pick" data-act="seg" data-m="kings" data-f="${key}" data-v="${on ? "nein" : "ja"}" data-key="kings|f|${key}" aria-pressed="${on}">${on ? "✓ " : ""}${u.esc(label)}</button>${auto ? `<span class="hint"> Vorschlag${why ? ": " + u.esc(why) : ""}</span>` : ""}`;
      const rows = REG.map(([key, lab]) => ({ l: lab, v: btn("reg_" + key, reg[key], reg[key] ? "betroffen" : "nicht betroffen", eff("reg_" + key) === null && sug[key].on, sug[key].why.join(", ")) }));
      // Hilfen für 4A/4B aus den Messwerten
      const n = x => ms && ms.f ? u.num(ms.f[x]) : null;
      const spiro = ms && ms.f && ms.f.spiro === "ja";
      const loss = calc.weightLoss(n("kgPre"), n("kg"));
      const pegHelp = u.join([pegSug && "PEG liegt", loss !== null && `Gewichtsverlust ${u.fmt(loss, 1)} %`, af.i && af.i.i3 !== undefined && `ALSFRS-R Schlucken ${af.i.i3}`]);
      const nivHelp = u.join([nivSug && "NIV läuft (Frage 12)", spiro && n("fvc") !== null && `FVC ${u.fmt(n("fvc"), 0)} %`, spiro && n("snip") !== null && `SNIP ${u.fmt(n("snip"), 0)} cmH₂O`, spiro && n("pco2") !== null && `pCO₂ ${u.fmt(n("pco2"), 0)} mmHg`,
        af.i && af.i.i11 !== undefined && af.i.i11 < 4 && "Orthopnoe"]);
      rows.push({ l: "4A", v: btn("peg", peg, "Gastrostomie indiziert", eff("peg") === null && pegSug, ""), n: pegHelp });
      rows.push({ l: "4B", v: btn("niv", niv, "NIV indiziert", eff("niv") === null && nivSug, ""), n: nivHelp });
      const est = calc.kings(af.i || {}, pegSug);
      if (calc.alsfrs(af.i || {}, pegSug).complete) rows.push({ l: "Zum Vergleich", v: `aus der ALSFRS-R geschätzt: ${est.label}`, n: "Balendra et al. 2014; unterschätzt frühe Stadien, 4A/4B erst bei liegender PEG bzw. laufender NIV" });
      // „bulbär, obere und untere Extremität“ bzw. „bulbär und obere Extremität“
      const ext = reg.oe && reg.ue ? "obere und untere Extremität" : reg.oe ? "obere Extremität" : reg.ue ? "untere Extremität" : null;
      const regTxt = reg.b && ext ? (reg.oe && reg.ue ? "bulbär, " + ext : "bulbär und " + ext) : reg.b ? "bulbär" : ext;
      const detail = u.join([regTxt ? regTxt + " betroffen" : null, peg && "Gastrostomie indiziert", niv && "NIV indiziert"], "; ");
      const text = k.stage === null ? "" : `King's-Stadium ${k.label}${detail ? ` (${detail})` : ""}.`;
      return { headline: k.stage === null ? `– <small>noch keine Region betroffen</small>` : `${k.label}`, rows, text };
    }
  };

  /* ---------- Zusammenfassung und Procedere ---------- */
  const zus = { type: "form", id: "zus", title: "Zusammenfassung", short: "Zusammenfassung", kind: "Beurteilung",
    fields: [{ id: "zus", type: "area", l: "Zusammenfassung", rows: 5, block: true, nolabelUi: true }] };
  const proc = { type: "form", id: "proc", title: "Procedere", short: "Procedere", kind: "Beurteilung",
    fields: [{ id: "proc", type: "area", l: "Procedere", rows: 5, block: true, nolabelUi: true }] };

  /* ---------- Checkliste Verlaufskontrolle ---------- */
  /* ---------- Anamnese und vorliegende Befunde (Erstvorstellung) ---------- */
  const anam = {
    type: "form", id: "anam", title: "Anamnese und vorliegende Befunde", short: "Anamnese",
    intro: "Freitext. Nur ausgefüllte Felder erscheinen im Brief. Weitere Abschnitte per Klick öffnen, bei Verlaufskontrollen einfach überspringen.",
    fields: [
      { id: "anam", type: "area", l: "Anamnese", rows: 6 },
      { id: "dd", type: "toggle", l: "Hinweise auf Differenzialdiagnosen", rows: 2, nolabel: true,
        def: "Keine Schmerzen, keine Sensibilitätsstörung, kein H.a. Umwelttoxine, keine rel. Medikamentenanamnese." },
      { id: "vorerk", type: "area", l: "Frühere Erkrankungen", rows: 3, collapsible: true },
      { id: "med", type: "meds", l: "Medikamente",
        sigs: ["1-0-0", "0-1-0", "0-0-1", "1-0-1", "1-1-1", "1-1-1-1", "½-0-0", "0-0-½", "½-0-½", "bei Bedarf", "1× wöchentlich", "Sonstiges"] },
      { id: "fam", type: "area", l: "Familienanamnese", rows: 2, collapsible: true,
        def: "Keine bekannten Fälle einer ALS, FTD oder anderweitiger Motoneuronerkrankungen. Kein H.a. andere neurologische Erkrankungen." },
      { id: "sozial", type: "area", l: "Sozialanamnese", rows: 2, collapsible: true },
      { id: "veg", type: "area", l: "Vegetativum", rows: 2, collapsible: true,
        def: "Appetit, Verdauung, Miktion und Schlaf regelrecht",
        chips: ["Orthostatische Dysregulation", "Obstipation", "Diarrhoe", "Stuhlinkontinenz", "Harninkontinenz", "Einschlafstörung", "Durchschlafstörung", "Appetitminderung"] },
      { id: "bef", type: "picks", l: "Vorliegende Befunde", collapsible: true,
        o: [["emg", "EMG"], ["nlg", "NLG"], ["labor", "Labor"], ["cmrt", "cMRT"], ["mrthws", "MRT HWS"], ["mrtlws", "MRT LWS"], ["liquor", "Liquor"], ["genetik", "Genetik"], ["sonst", "Sonstiges"]] }
    ]
  };

  /* ---------- Neurostatus im Briefstil ---------- */
  const ns = NMA.ns;
  const M = ns.MUSKELN;
  const status = {
    type: "exam", style: "brief", id: "status", title: "Neurostatus ALS", short: "Neurostatus",
    groups: [
      { title: "Allgemein", prefix: "", items: [
        { id: "bew", l: "Bewusstsein, Orientierung", norm: "Patient ist wach, allseits orientiert", abn: "Patient ist {}", o: [["somn", "somnolent"], ["desor", "nicht allseits orientiert"]] },
        { id: "men", l: "Meningismus", norm: "Kein Meningismus", nl: "kein", abn: "{}", o: [["ja", "Meningismus"]] }
      ]},
      { title: "Hirnnerven", prefix: "HN", items: [
        { id: "pup", l: "Pupillen", norm: "Pupillen rund, mittelweit, isokor, LR stgl. auslösbar", abn: "Pupillen: {}", side: true, o: [["aniso", "anisokor"], ["lr", "LR vermindert"], ["entr", "entrundet"]] },
        { id: "okulo", l: "Okulomotorik", norm: "Keine Bulbusbewegungsstörung, keine Doppelbilder", abn: "{}", o: [["bbs", "Bulbusbewegungsstörung"], ["dop", "Doppelbilder"], ["sakk", "verlangsamte Sakkaden"], ["vert", "vertikale Blickparese"]] },
        { id: "v7", l: "V + VII", norm: "V+VII: stgl. innerviert", abn: "V+VII: {}", side: true, o: [["fp", "Fazialisparese"], ["kau", "Kauschwäche"], ["mass", "Masseterreflex gesteigert"]] },
        { id: "kaudal", l: "Kaudale Hirnnerven", norm: "Kaudale HN stgl. innerviert", abn: "Kaudale HN: {}", o: [["gaumen", "Gaumensegelparese"], ["wuerg", "Würgreflex abgeschwächt"], ["scm", "Schwäche M. sternocleidomastoideus/trapezius"]] },
        { id: "zunge", l: "Zunge", norm: "Keine Fibrillationen/Atrophie der Zunge", abn: "Zunge: {}", o: [["fib", "Fibrillationen"], ["atr", "Atrophie"], ["schw", "Schwäche"], ["verl", "verlangsamte Beweglichkeit"]] }
      ]},
      { title: "Sprache", prefix: "Sprache", items: [
        { id: "sprache", l: "Sprache", norm: "Keine Dysarthrie, keine Aphasie", abn: "{}", o: [["schlaff", "schlaffe Dysarthrie"], ["spast", "spastische Dysarthrie"], ["gem", "gemischte Dysarthrie"], ["anarth", "Anarthrie"], ["aph", "Aphasie"]] }
      ]},
      { title: "Nacken", prefix: "Nacken", items: [
        { id: "kopf", l: "Kopfhaltung", norm: "Kopfhaltung regelrecht", abn: "{}", o: [["nack", "Nackenstreckerschwäche"], ["drop", "Kopfhalteschwäche (head drop)"]] },
        { id: "mrcNacken", l: "Kraft Nacken", grid: "mrc", rows: [[M.nflex[0], "Nackenbeugung", true], [M.next[0], "Nackenstreckung", true]] }
      ]},
      { title: "Obere Extremitäten", prefix: "OE", items: [
        { id: "atrOE", l: "Trophik", norm: "Trophik unauffällig", nl: "unauffällig", abn: "Atrophie: {} {s}", side: true, o: [["io", "Interosseus I"], ["thenar", "Thenar"], ["hypo", "Hypothenar"], ["split", "Split-Hand"], ["ua", "Unterarm"], ["schulter", "Schultergürtel"]] },
        { id: "tonOE", l: "Tonus", norm: "Tonus: normal", nl: "normal", abn: "Tonus: {} {s}", side: true, o: [["spast", "spastisch erhöht"], ["schlaff", "schlaff"]] },
        { id: "mrcOE", l: "Kraft", grid: "mrc", rows: [[M.schab[0], "Schulterabduktion", false, true], [M.elle[0], "Ellbogenextension"], [M.ellf[0], "Ellbogenflexion", false, true], [M.handext[0], "Handgelenksstreckung", false, true], ["faust", "Faustschluss"], [M.fspr[0], "Fingerspreizen"]] },
        { id: "merOE", l: "Reflexe", grid: "reflex", rows: [["tsr", "TSR"], ["bsr", "BSR"], ["rpr", "RPR"]] },
        { id: "knips", l: "Knips/Trömner", norm: "Knips/Trömner Reflex bds. negativ", nl: "negativ", abn: "Knips/Trömner Reflex {s} {}", side: true, o: [["pos", "positiv"]] },
        { id: "sensOE", l: "Sensibilität", norm: "Sensibilität auf Berührung normal", nl: "normal", abn: "Sensibilität: {} {s}", side: true, o: [["hyp", "Hypästhesie"], ["pall", "Pallhypästhesie"]] },
        { id: "faszOE", l: "Faszikulationen", norm: "Keine Faszikulationen", nl: "keine", abn: "Faszikulationen {}", o: [["bds", "an beiden Armen"], ["re", "am rechten Arm"], ["li", "am linken Arm"], ["schulter", "im Schultergürtel"], ["hand", "an den Handmuskeln"]] },
        { id: "pmr", l: "Palmomentalreflex", norm: "PMR -/-", nl: "-/-", abn: "PMR {}", o: [["pp", "+/+"], ["pm", "+/-"], ["mp", "-/+"]] }
      ]},
      { title: "Untere Extremitäten", prefix: "UE", items: [
        { id: "atrUE", l: "Trophik", norm: "Trophik unauffällig", nl: "unauffällig", abn: "Atrophie: {} {s}", side: true, o: [["ober", "Oberschenkel"], ["unter", "Unterschenkel"], ["fuss", "Fußmuskulatur"]] },
        { id: "tonUE", l: "Tonus", norm: "Tonus: normal", nl: "normal", abn: "Tonus: {} {s}", side: true, o: [["spast", "spastisch erhöht"], ["schlaff", "schlaff"]] },
        { id: "mrcUE", l: "Kraft", grid: "mrc", rows: [[M.hfl[0], "Hüftflexion", false, true], [M.kext[0], "Kniestreckung", false, true], [M.df[0], "Fußdorsalflexion", false, true], [M.pf[0], "Plantarflexion"]] },
        { id: "merUE", l: "Reflexe", grid: "reflex", rows: [["psr", "PSR"], ["asr", "ASR"]] },
        { id: "bab", l: "Babinski", norm: "Babinski unauffällig", abn: "{} {s}", side: true, o: [["pos", "Babinski positiv"], ["klon", "Fußkloni"], ["add", "gekreuzter Adduktorenreflex"]] },
        { id: "sensUE", l: "Sensibilität", norm: "Sensibilität auf Berührung normal", nl: "normal", abn: "Sensibilität: {} {s}", side: true, o: [["hyp", "Hypästhesie"], ["pall", "Pallhypästhesie"]] },
        { id: "faszUE", l: "Faszikulationen", norm: "Keine Faszikulationen", nl: "keine", abn: "Faszikulationen {}", o: [["ober", "an beiden Oberschenkeln"], ["unter", "an beiden Unterschenkeln"], ["re", "am rechten Bein"], ["li", "am linken Bein"]] }
      ]},
      { title: "Koordination", prefix: "Koordination", items: [
        { id: "koord", l: "Koordination", norm: "FNV und KHV bds. zielsicher", nl: "zielsicher", abn: "{} {s}", side: true, o: [["parese", "paresebedingt verlangsamt"], ["atax", "ataktisch"], ["dysdiad", "Dysdiadochokinese"]] }
      ]},
      { title: "Gang", prefix: "", items: [
        { id: "gang", l: "Gangproben", norm: "Zehenspitzengang und Fersengang bds. möglich", nl: "möglich", abn: "{} {s}", side: true, o: [["zehen", "Zehenspitzengang erschwert"], ["fersen", "Fersengang erschwert"], ["spast", "spastisches Gangbild"], ["stepp", "Steppergang"], ["hilfe", "Gehen nur mit Hilfsmittel"]] }
      ]},
      { title: "Atmung", prefix: "Atmung", items: [
        { id: "atmung", l: "Atmung", norm: "unauffällig, keine Atemhilfsmuskulatur", abn: "{}", o: [["hilfsm", "Einsatz der Atemhilfsmuskulatur"], ["parad", "paradoxe Bauchatmung"], ["sprech", "Sprechdyspnoe"], ["dysp", "Ruhedyspnoe"], ["husten", "schwacher Hustenstoß"]] }
      ]},
      { title: "Affekt", prefix: "Affekt", items: [
        { id: "affekt", l: "Affekt", norm: "unauffällig", abn: "{}", o: [["pba", "pathologisches Lachen/Weinen"], ["flach", "affektflach"], ["labil", "affektlabil"]] }
      ]},
      { title: "Kognition und Verhalten", prefix: "Kognition/Verhalten", items: [
        { id: "kog", l: "Kognition, Verhalten", norm: "unauffällig", abn: "{}", o: [["exek", "exekutive Defizite"], ["apathie", "Apathie"], ["enthemm", "Enthemmung"], ["verh", "Verhaltensänderung"], ["sprach", "Sprachstörung"]] }
      ]}
    ]
  };

  /* ---------- Scores: MRC-Summenscore aus dem Neurostatus ---------- */
  const SUM = { sumOf: ["mrcOE", "mrcUE"] };
  const mrcsum = {
    type: "scale", id: "mrcsum", title: "MRC-Summenscore", short: "MRC-Sum", kind: "Score", heading: "Scores", textGroup: "Scores", deps: true, compactFields: true,
    intro: "Wird aus dem Kraftbefund im Neurostatus berechnet (6 Muskelgruppen beidseits, je 0–5, maximal 60). Vorwerte zum Vergleich eintragen.",
    fields: [
      { id: "date", label: "Datum", type: "date" },
      { id: "v1", label: "Vorwert 1", type: "num", unit: "/60" },
      { id: "v1d", label: "vom", type: "date" },
      { id: "v2", label: "Vorwert 2", type: "num", unit: "/60" },
      { id: "v2d", label: "vom", type: "date" }
    ],
    init: (s, u) => { s.f.date = u.today(); },
    evaluate(s, u, ctx) {
      const r = ctx ? NMA.exam.mrcSumOf(SUM, ctx.groups("status"), ctx.state("status").g) : { complete: false, done: 0, rows: [] };
      const prev = [["v1", "v1d"], ["v2", "v2d"]].map(([v, d]) => ({ v: u.num(s.f[v]), d: s.f[d] })).filter(x => x.v !== null)
        .sort((a, b) => String(a.d || "").localeCompare(String(b.d || "")));
      const pts = prev.map(x => `${u.fmt(x.v, 0)}${x.d ? ` (${u.fmtD(x.d)})` : ""}`);
      if (!r.complete) {
        return { headline: "", rows: [{ l: "Ergebnis", v: `noch nicht berechenbar: ${r.done}/12 Werte im Neurostatus`, n: "Schulterabduktion, Ellbogenflexion, Handgelenksstreckung, Hüftflexion, Kniestreckung, Fußdorsalflexion, jeweils rechts und links" }], text: "" };
      }
      const datum = s.f.date ? u.fmtD(s.f.date) : "";
      const rows = [];
      if (pts.length) {
        const last = prev[prev.length - 1].v;
        rows.push({ l: "Verlauf", v: `${pts.join(" → ")} → <b>${r.sum}</b>${datum ? ` (${datum})` : ""}`, n: `Veränderung zum letzten Vorwert: ${u.signed(r.sum - last)}` });
      }
      const t = `MRC-Sum${datum ? ` am ${datum}` : ""}: ${r.sum}/60` + (pts.length ? ` (Vorwerte: ${prev.map(x => `${u.fmt(x.v, 0)}/60${x.d ? ` am ${u.fmtD(x.d)}` : ""}`).join(", ")})` : "") + ".";
      return { headline: `${r.sum} <small>/ 60${datum ? ` · ${datum}` : ""}</small>`, rows, text: t };
    }
  };

  const check = {
    type: "checklist", id: "check", title: "Verlaufskontrolle", short: "Checkliste", visit: "verlauf",
    intro: "Abhaken, was besprochen oder veranlasst wurde; „n. r.“ markiert Punkte, die nicht relevant sind. Abgehakte Punkte erscheinen im Brief, offene rechts in der Übersicht.",
    groups: [
      { title: "Krankheitsverlauf", items: [
        { id: "verlauf", l: "Progression und neue Symptome erfragt", t: "Progression und neue Symptome erfragt", inp: "z. B. neue Schwäche li. Hand" },
        { id: "alsfrs", l: "ALSFRS-R erhoben", d: "Modul oben" },
        { id: "status", l: "Neurologischer Status inkl. Kraftgrade" },
        { id: "gewicht", l: "Gewicht und BMI dokumentiert", d: "Verlust ≥ 5–10 % ist prognostisch ungünstig" }
      ]},
      { title: "Therapie", items: [
        { id: "riluzol", l: "Riluzol: Einnahme, Verträglichkeit", t: "Riluzol-Therapie besprochen", inp: "Dosis, Verträglichkeit" },
        { id: "rillab", l: "Riluzol-Labor: Transaminasen, Blutbild", d: "monatlich in den ersten 3 Monaten, danach alle 3 Monate" },
        { id: "sod1", l: "Bei SOD1-Mutation: Tofersen besprochen bzw. Verlauf unter Therapie" },
        { id: "studien", l: "Studienteilnahme angesprochen" }
      ]},
      { title: "Bulbär und Ernährung", items: [
        { id: "schluck", l: "Schluckfunktion erfragt, ggf. Logopädie", d: "Verschlucken, Essensdauer, Konsistenzanpassung" },
        { id: "peg", l: "PEG/RIG besprochen", d: "rechtzeitig, idealerweise bei FVC > 50 %", inp: "Entscheidung, Termin" },
        { id: "diät", l: "Ernährungsberatung, hochkalorische Kost" },
        { id: "speichel", l: "Sialorrhö behandelt", d: "z. B. Amitriptylin, Glycopyrronium, Botulinumtoxin in die Speicheldrüsen" },
        { id: "schleim", l: "Zäher Schleim behandelt", d: "Flüssigkeit, Inhalation, Mukolytika, Hustenassistenz" },
        { id: "kommunikation", l: "Kommunikation: Logopädie, Hilfsmittel, Voice Banking" }
      ]},
      { title: "Atmung", items: [
        { id: "atemsym", l: "Atemsymptome erfragt", d: "Dyspnoe, Orthopnoe, Schlafqualität, Morgenkopfschmerz, Tagesmüdigkeit" },
        { id: "lufu", l: "FVC sitzend/liegend, SNIP gemessen", d: "Modul „Messwerte“" },
        { id: "nacht", l: "Nächtliche Oxymetrie/Kapnometrie bzw. BGA veranlasst" },
        { id: "niv", l: "NIV-Indikation geprüft bzw. NIV-Adhärenz kontrolliert", inp: "Nutzungsdauer, Probleme" },
        { id: "husten", l: "Hustenassistenz geprüft", d: "Hustenstoß < 270 l/min" },
        { id: "impf", l: "Impfungen (Influenza, Pneumokokken, COVID-19)" }
      ]},
      { title: "Symptomkontrolle", items: [
        { id: "kraempfe", l: "Krämpfe", d: "z. B. Mexiletin, Magnesium" },
        { id: "spastik", l: "Spastik", d: "Physiotherapie, Baclofen, Tizanidin" },
        { id: "schmerz", l: "Schmerzen" },
        { id: "pba", l: "Pseudobulbärer Affekt", d: "pathologisches Lachen/Weinen" },
        { id: "stimmung", l: "Stimmung, Angst, Depression" },
        { id: "schlaf", l: "Schlafstörung" },
        { id: "obstip", l: "Obstipation" },
        { id: "kognition", l: "Kognition und Verhalten erfragt bzw. ECAS", d: "auch Fremdanamnese" }
      ]},
      { title: "Versorgung und Hilfsmittel", items: [
        { id: "physio", l: "Physio-, Ergotherapie, Logopädie verordnet" },
        { id: "hilfsm", l: "Hilfsmittel: Orthesen, Gehhilfe, Rollstuhl, Kopfstütze", inp: "was verordnet" },
        { id: "wohnung", l: "Wohnsituation, Pflege, Entlastung der Angehörigen" },
        { id: "sozial", l: "Sozialberatung: Pflegegeld, Behindertenpass, Beruf" },
        { id: "fahr", l: "Fahreignung besprochen" }
      ]},
      { title: "Vorausplanung", items: [
        { id: "aufklaerung", l: "Aufklärung über Diagnose und Verlauf, Fragen beantwortet" },
        { id: "pv", l: "Patientenverfügung und Vorsorgevollmacht angesprochen" },
        { id: "beatmung", l: "Haltung zu invasiver Beatmung/Tracheostoma besprochen" },
        { id: "palliativ", l: "Palliativteam eingebunden" },
        { id: "genetik", l: "Genetische Beratung angeboten", d: "C9orf72, SOD1, TARDBP, FUS; v. a. bei positiver Familienanamnese" }
      ]},
      { title: "Procedere", items: [
        { id: "kontrolle", l: "Nächste Kontrolle vereinbart", t: "Nächste Kontrolle", inp: "z. B. in 3 Monaten" }
      ]}
    ]
  };

  /* ---------- Textbausteine ---------- */
  const snippets = {
    type: "snippets", id: "text", title: "Textbausteine ALS", short: "Textbausteine",
    intro: "Vorlagen zum Anpassen. Eckige Klammern sind Platzhalter. Eigene Formulierungen lassen sich in daten/als.js ergänzen.",
    items: [
      { id: "dx", title: "Diagnose", visit: "erst", text: "Amyotrophe Lateralsklerose (ALS) mit [spinalem/bulbärem] Beginn [Monat/Jahr], Gold-Coast-Kriterien erfüllt." },
      { id: "mitteilung", title: "Diagnosemitteilung", visit: "erst", text: "Die Diagnose wurde dem Patienten/der Patientin [im Beisein von __] ausführlich mitgeteilt. Fragen zu Verlauf, Therapiemöglichkeiten und Unterstützungsangeboten wurden beantwortet. Wir bieten eine engmaschige Anbindung an unsere Ambulanz an." },
      { id: "riluzolStart", title: "Riluzol-Beginn", visit: "erst", text: "Nach Aufklärung über Wirkung und Nebenwirkungen Beginn einer Therapie mit Riluzol 50 mg 1-0-1. Kontrolle von Transaminasen und Blutbild im ersten Quartal monatlich, danach alle drei Monate." },
      { id: "riluzol", title: "Riluzol-Fortführung", visit: "verlauf", text: "Fortführung der Therapie mit Riluzol 50 mg 1-0-1. Kontrolle von Transaminasen und Blutbild im ersten Quartal monatlich, danach alle drei Monate." },
      { id: "peg", title: "PEG-Aufklärung", text: "Wir haben mit dem Patienten/der Patientin und den Angehörigen ausführlich über die Anlage einer perkutanen Gastrostomie gesprochen. Angesichts der zunehmenden Schluckstörung und des Gewichtsverlusts wird die Anlage empfohlen, solange die Atemfunktion dies risikoarm zulässt." },
      { id: "niv", title: "NIV-Einleitung", text: "Bei [Orthopnoe/nächtlicher Hypoventilation/FVC von __ % Soll] besteht die Indikation zur nicht-invasiven Beatmung. Wir veranlassen die Einleitung über [Zentrum]." },
      { id: "vorsorge", title: "Vorausplanung", text: "Wir haben die Möglichkeiten einer Patientenverfügung und Vorsorgevollmacht besprochen und entsprechende Unterlagen mitgegeben. Ein Gespräch über die Haltung zu lebensverlängernden Maßnahmen inkl. invasiver Beatmung wird beim nächsten Termin fortgeführt." }
    ]
  };

  const links = {
    type: "links", id: "tools", title: "Weitere Werkzeuge", short: "Werkzeuge",
    items: [{ href: "als-symptomcheck.html", title: "ALS-Symptomcheck", desc: "UMN-/LMN-Zeichen nach Region, Gold-Coast-Kriterien, Verhalten" }]
  };

  NMA.data.als = {
    id: "als", title: "ALS / Motoneuronerkrankung", calc, mrcSumItem: SUM,
    lead: "Neurostatus, ALSFRS-R mit Progressionsrate und Stadien, Messwerte, Checklisten und Textbausteine. Der Text für den Arztbrief entsteht laufend mit (rechts, auf dem Handy unten).",
    visitInfo: { erst: "Anamnese und vorliegende Befunde, Neurostatus, Ausgangswerte", verlauf: "ALSFRS-R mit Verlauf zum Vorwert, Neurostatus, Messwerte, Kontrollpunkte" },
    order: { erst: ["anam", "status", "mrcsum", "alsfrs", "kings", "mess", "zus", "proc", "text", "tools"], verlauf: ["anam", "status", "mrcsum", "alsfrs", "kings", "mess", "check", "zus", "proc", "text", "tools"] },
    modules: [anam, alsfrs, status, mrcsum, kings, mess, zus, proc, check, snippets, links]
  };
})(typeof window !== "undefined" ? window : globalThis);
