/* ALS/MND: Skalen, Messwerte, Checkliste und Textbausteine */
(function (root) {
  "use strict";
  const NMA = root.NMA = root.NMA || {};
  NMA.data = NMA.data || {};

  /* ---------- ALSFRS-R ---------- */
  const O = (...labels) => labels.map((l, i) => [4 - i, l]);
  const ALSFRS_GROUPS = [
    { title: "Bulbär", sum: true, items: [
      { id: "i1", label: "1 Sprache", options: O("Normaler Sprechvorgang", "Erkennbare Sprechstörung", "Verständlich nach Wiederholung", "Sprache kombiniert mit nonverbaler Kommunikation", "Verlust verwertbarer Sprache") },
      { id: "i2", label: "2 Speichelfluss", options: O("Normal", "Leichter, aber eindeutiger Speichelüberschuss im Mund; evtl. nächtliches Speicheln", "Mäßig vermehrter Speichel; evtl. minimales Speicheln", "Deutlich vermehrter Speichel mit etwas Speicheln", "Ausgeprägtes Speicheln, ständig Taschentuch nötig") },
      { id: "i3", label: "3 Schlucken", options: O("Normale Essgewohnheiten", "Beginnende Essprobleme, gelegentliches Verschlucken", "Änderung der Nahrungskonsistenz", "Ergänzende Sondenernährung", "Ausschließlich parenterale oder enterale Ernährung (nichts per os)") }
    ]},
    { title: "Feinmotorik", sum: true, items: [
      { id: "i4", label: "4 Handschrift", options: O("Normal", "Langsam oder ungenau, alle Wörter lesbar", "Nicht alle Wörter lesbar", "Kann Stift halten, aber nicht schreiben", "Kann Stift nicht halten") },
      { id: "i5a", label: "5a Speisen schneiden, Umgang mit Besteck (ohne Gastrostomie)", show: s => s.f.peg !== "ja",
        options: O("Normal", "Etwas langsam und ungeschickt, aber keine Hilfe nötig", "Kann die meisten Speisen schneiden, langsam und ungeschickt, etwas Hilfe nötig", "Speisen müssen geschnitten werden, kann noch langsam selbst essen", "Muss gefüttert werden") },
      { id: "i5b", label: "5b Umgang mit der Gastrostomie (bei Gastrostomie)", show: s => s.f.peg === "ja",
        options: O("Normal", "Ungeschickt, kann aber alle Handgriffe selbständig ausführen", "Etwas Hilfe bei Verschlüssen und Befestigungen nötig", "Leistet der Pflegeperson geringe Hilfe", "Kann keinen Teil der Aufgabe ausführen") },
      { id: "i6", label: "6 Ankleiden und Körperpflege", options: O("Normal", "Unabhängig und vollständig, mit Mühe oder verminderter Effizienz", "Zeitweise Hilfe oder Ersatzmethoden", "Hilfe durch Pflegeperson nötig", "Vollständig abhängig") }
    ]},
    { title: "Grobmotorik", sum: true, items: [
      { id: "i7", label: "7 Umdrehen im Bett, Bettdecke richten", options: O("Normal", "Etwas langsam und ungeschickt, aber keine Hilfe nötig", "Kann sich allein umdrehen bzw. Bettdecke richten, aber mit großer Mühe", "Kann beginnen, aber nicht allein umdrehen bzw. Bettdecke richten", "Hilflos") },
      { id: "i8", label: "8 Gehen", options: O("Normal", "Beginnende Gehschwierigkeiten", "Gehen mit Hilfe (Person oder Hilfsmittel)", "Nur noch nicht-gehende funktionelle Bewegungen", "Keine zielgerichteten Beinbewegungen") },
      { id: "i9", label: "9 Treppensteigen", options: O("Normal", "Langsam", "Leichte Unsicherheit oder Ermüdung", "Hilfe nötig", "Nicht möglich") }
    ]},
    { title: "Respiratorisch", sum: true, items: [
      { id: "i10", label: "10 Dyspnoe", options: O("Keine", "Beim Gehen", "Bei Essen, Baden oder Ankleiden", "In Ruhe (im Sitzen oder Liegen)", "Erhebliche Schwierigkeiten, maschinelle Atemhilfe wird erwogen") },
      { id: "i11", label: "11 Orthopnoe", options: O("Keine", "Schlafstörung durch nächtliche Atemnot, nicht regelmäßig mehr als 2 Kissen", "Benötigt mehr als 2 Kissen zum Schlafen", "Kann nur im Sitzen schlafen", "Kann nicht schlafen") },
      { id: "i12", label: "12 Respiratorische Insuffizienz", options: O("Keine", "Intermittierende NIV (BiPAP)", "Kontinuierliche NIV nachts", "Kontinuierliche NIV Tag und Nacht", "Invasive Beatmung (Intubation oder Tracheostoma)") }
    ]}
  ];

  /* Reine Rechenfunktionen, getrennt testbar (tests/run.js) */
  const calc = {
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
    weightLoss(pre, now) { return pre && now ? (pre - now) / pre * 100 : null; },
    bmi(kg, cm) { return kg && cm ? kg / Math.pow(cm / 100, 2) : null; }
  };

  const alsfrs = {
    type: "scale", id: "alsfrs", title: "ALSFRS-R", short: "ALSFRS-R",
    source: "Cedarbaum et al., J Neurol Sci 1999. King's-Stadium geschätzt nach Balendra et al. 2014, MiToS nach Chiò et al. 2015.",
    intro: "Revidierte ALS Functional Rating Scale, 12 Items zu je 0–4 Punkten (max. 48). Symptombeginn eintragen, dann wird die Progressionsrate (ΔFS) berechnet; in der Verlaufskontrolle mit einem Vorwert zusätzlich die Veränderung seit der letzten Visite.",
    fields: [
      { id: "date", label: "Datum der Erhebung", type: "date" },
      { id: "onset", label: "Symptombeginn", type: "date", hint: "Tag unbekannt: 15. des Monats wählen" },
      { id: "peg", label: "Gastrostomie (PEG/RIG)", type: "choice", o: ["nein", "ja"], hint: "Bei „ja“ wird Item 5b statt 5a erhoben" },
      { id: "prevScore", label: "Vorwert ALSFRS-R", type: "num", unit: "/48", visit: "verlauf" },
      { id: "prevDate", label: "Datum Vorwert", type: "date", visit: "verlauf" }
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
      const prev = s.visit === "erst" ? null : u.num(s.f.prevScore);
      let slope = null, prevMo = null;
      if (prev !== null) {
        prevMo = u.months(s.f.prevDate, s.f.date);
        const diff = r.total - prev;
        if (prevMo && prevMo > 0) slope = diff / prevMo;
        rows.push({ l: "Verlauf", v: `<b>${u.signed(diff)}</b> Punkte${slope !== null ? ` (${u.signed(slope, 2)} Punkte/Monat)` : ""}`, n: s.f.prevDate ? `seit ${u.fmtD(s.f.prevDate)} (${prev}/48)` : "Datum des Vorwerts eintragen, um die Rate pro Monat zu berechnen." });
      }
      const k = calc.kings(s.i, peg), mi = calc.mitos(s.i, peg);
      rows.push({ l: "King's-Stadium (geschätzt)", v: `<b>${k.label}</b>`, n: k.why });
      rows.push({ l: "MiToS-Stadium", v: `<b>${mi.stage}</b>`, n: mi.lost.length ? "Verlust der Selbständigkeit: " + mi.lost.join(", ") : "kein Verlust der Selbständigkeit in den 4 Domänen" });
      if (s.i.i3 !== undefined && s.i.i3 <= 2 && !peg) flags.push("Schluckstörung mit Konsistenzanpassung: PEG/RIG-Anlage besprechen, solange die Vitalkapazität dies erlaubt.");
      if ((s.i.i10 !== undefined && s.i.i10 <= 2) || (s.i.i11 !== undefined && s.i.i11 <= 3)) flags.push("Dyspnoe oder Orthopnoe: Atemfunktion (FVC, SNIP, nächtliche Kapnometrie/Oxymetrie) und NIV-Indikation prüfen.");

      const datum = s.f.date ? ` am ${u.fmtD(s.f.date)}` : "";
      let t = `ALSFRS-R${datum}: ${r.total}/48 (bulbär ${r.bulbar}/12, Feinmotorik ${r.fine}/12, Grobmotorik ${r.gross}/12, respiratorisch ${r.resp}/12)${peg ? ", Item 5b bei liegender Gastrostomie" : ""}.`;
      if (dfs !== null) t += ` ΔFS ${u.fmt(dfs, 2)} Punkte/Monat (${calc.deltaFSClass(dfs)}e Progression; Symptombeginn ${u.fmtD(s.f.onset)}).`;
      if (prev !== null) t += ` Im Vergleich zum Vorwert ${prev}/48${s.f.prevDate ? " vom " + u.fmtD(s.f.prevDate) : ""}: ${u.signed(r.total - prev)} Punkte${slope !== null ? ` (${u.signed(slope, 2)} Punkte/Monat)` : ""}.`;
      t += ` King's-Stadium ${k.label} (aus ALSFRS-R geschätzt), MiToS-Stadium ${mi.stage}.`;
      return { headline: `${r.total} <small>/ 48 Punkte</small>`, rows, flags, text: t };
    }
  };

  /* ---------- Messwerte ---------- */
  const mess = {
    type: "scale", id: "mess", title: "Gewicht und Atemfunktion", short: "Messwerte", kind: "Messwerte",
    intro: "Nur ausgefüllte Werte erscheinen im Brief. Die Hinweise sind Orientierungswerte und ersetzen keine individuelle Beurteilung.",
    fields: [
      { id: "kg", label: "Gewicht aktuell", type: "num", unit: "kg" },
      { id: "kgPre", label: "Prämorbides Gewicht", type: "num", unit: "kg" },
      { id: "cm", label: "Größe", type: "num", unit: "cm" },
      { id: "fvc", label: "FVC sitzend", type: "num", unit: "% Soll" },
      { id: "fvcL", label: "FVC liegend", type: "num", unit: "% Soll" },
      { id: "snip", label: "SNIP", type: "num", unit: "cmH₂O" },
      { id: "pcf", label: "Hustenstoß (PCF)", type: "num", unit: "l/min" },
      { id: "pco2", label: "pCO₂ (BGA/transkutan)", type: "num", unit: "mmHg" }
    ],
    evaluate(s, u) {
      const v = k => u.num(s.f[k]);
      const kg = v("kg"), pre = v("kgPre"), cm = v("cm"), fvc = v("fvc"), fvcL = v("fvcL"), snip = v("snip"), pcf = v("pcf"), pco2 = v("pco2");
      const rows = [], flags = [], parts = [];
      const bmi = calc.bmi(kg, cm), loss = calc.weightLoss(pre, kg);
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

  /* ---------- Checkliste Verlaufskontrolle ---------- */
  /* ---------- Anamnese und vorliegende Befunde (Erstvorstellung) ---------- */
  const anam = {
    type: "form", id: "anam", title: "Anamnese und vorliegende Befunde", short: "Anamnese", visit: "erst",
    intro: "Freitext. Nur ausgefüllte Felder erscheinen im Brief.",
    fields: [
      { id: "anam", type: "area", l: "Anamnese", rows: 6 },
      { id: "dd", type: "toggle", l: "Hinweise auf Differenzialdiagnosen", rows: 2,
        def: "Keine Schmerzen, keine Sensibilitätsstörung, kein H.a. Umwelttoxine, keine rel. Medikamentenanamnese" },
      { id: "vorerk", type: "area", l: "Frühere Erkrankungen", rows: 3 },
      { id: "fam", type: "area", l: "Familienanamnese", rows: 2 },
      { id: "sozial", type: "area", l: "Sozialanamnese", rows: 2 },
      { id: "veg", type: "area", l: "Vegetativum", rows: 2,
        chips: ["Orthostatische Hypotonie", "Obstipation", "Diarrhoe", "Stuhlinkontinenz", "Harninkontinenz"] },
      { id: "bef", type: "picks", l: "Vorliegende Befunde",
        o: [["emg", "EMG"], ["nlg", "NLG"], ["labor", "Labor"], ["cmrt", "cMRT"], ["mrthws", "MRT HWS"], ["mrtlws", "MRT LWS"], ["liquor", "Liquor"], ["genetik", "Genetik"], ["sonst", "Sonstiges"]] }
    ]
  };

  /* ---------- Neurostatus im Briefstil ---------- */
  const ns = NMA.ns;
  const M = ns.MUSKELN;
  const status = {
    type: "exam", style: "brief", id: "status", title: "Neurostatus ALS", short: "Neurostatus",
    intro: "Je Zeile „unauffällig“ oder die auffälligen Befunde anklicken, bei Bedarf Seite und Ergänzung (z. B. „bei schlanker Regio interosseus I bds“). Mit „Nicht erhobene Punkte unauffällig“ wird der Rest ergänzt. Im Brief erscheint der Status zeilenweise: HN, Sprache, OE, UE, Gang, Affekt.",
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
        { id: "atrOE", l: "Atrophien", norm: "Keine eindeutigen Atrophien", nl: "keine", abn: "Atrophie: {} {s}", side: true, o: [["io", "Interosseus I"], ["thenar", "Thenar"], ["hypo", "Hypothenar"], ["split", "Split-Hand"], ["ua", "Unterarm"], ["schulter", "Schultergürtel"]] },
        { id: "tonOE", l: "Tonus", norm: "Tonus: normal", nl: "normal", abn: "Tonus: {} {s}", side: true, o: [["spast", "spastisch erhöht"], ["schlaff", "schlaff"]] },
        { id: "mrcOE", l: "Kraft", grid: "mrc", rows: [[M.schab[0], "Schulterabduktion", false, true], [M.elle[0], "Ellbogenextension"], [M.ellf[0], "Ellbogenflexion", false, true], [M.handext[0], "Handgelenksstreckung", false, true], ["faust", "Faustschluss"], [M.fspr[0], "Fingerspreizen"]] },
        { id: "merOE", l: "Reflexe", grid: "reflex", rows: [["tsr", "TSR"], ["bsr", "BSR"], ["rpr", "RPR"]] },
        { id: "knips", l: "Knips/Trömner", norm: "Knips/Trömner Reflex bds. negativ", nl: "negativ", abn: "Knips/Trömner Reflex {s} {}", side: true, o: [["pos", "positiv"]] },
        { id: "sensOE", l: "Sensibilität", norm: "Sensibilität auf Berührung normal", nl: "normal", abn: "Sensibilität: {} {s}", side: true, o: [["hyp", "Hypästhesie"], ["pall", "Pallhypästhesie"]] },
        { id: "faszOE", l: "Faszikulationen", norm: "Keine Faszikulationen", nl: "keine", abn: "Faszikulationen {}", o: [["bds", "an beiden Armen"], ["re", "am rechten Arm"], ["li", "am linken Arm"], ["schulter", "im Schultergürtel"], ["hand", "an den Handmuskeln"]] },
        { id: "pmr", l: "Palmomentalreflex", norm: "PMR -/-", nl: "-/-", abn: "PMR {}", o: [["pp", "+/+"], ["pm", "+/-"], ["mp", "-/+"]] }
      ]},
      { title: "Untere Extremitäten", prefix: "UE", items: [
        { id: "atrUE", l: "Atrophien", norm: "Keine eindeutigen Atrophien", nl: "keine", abn: "Atrophie: {} {s}", side: true, o: [["ober", "Oberschenkel"], ["unter", "Unterschenkel"], ["fuss", "Fußmuskulatur"]] },
        { id: "tonUE", l: "Tonus", norm: "Tonus: normal", nl: "normal", abn: "Tonus: {} {s}", side: true, o: [["spast", "spastisch erhöht"], ["schlaff", "schlaff"]] },
        { id: "mrcUE", l: "Kraft", grid: "mrc", rows: [[M.hfl[0], "Hüftflexion", false, true], [M.kext[0], "Kniestreckung", false, true], [M.df[0], "Fußdorsalflexion", false, true], [M.pf[0], "Plantarflexion"]] },
        { id: "merUE", l: "Reflexe", grid: "reflex", rows: [["psr", "PSR"], ["asr", "ASR"]] },
        { id: "bab", l: "Babinski", norm: "Babinski unauffällig", abn: "{} {s}", side: true, o: [["pos", "Babinski positiv"], ["klon", "Fußkloni"], ["add", "gekreuzter Adduktorenreflex"]] },
        { id: "sensUE", l: "Sensibilität", norm: "Sensibilität auf Berührung normal", nl: "normal", abn: "Sensibilität: {} {s}", side: true, o: [["hyp", "Hypästhesie"], ["pall", "Pallhypästhesie"]] },
        { id: "faszUE", l: "Faszikulationen", norm: "Keine Faszikulationen", nl: "keine", abn: "Faszikulationen {}", o: [["ober", "an beiden Oberschenkeln"], ["unter", "an beiden Unterschenkeln"], ["re", "am rechten Bein"], ["li", "am linken Bein"]] }
      ]},
      { title: "MRC-Summenscore", prefix: "", items: [
        { id: "mrcsum", l: "MRC-Summenscore", sumOf: ["mrcOE", "mrcUE"] }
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
    id: "als", title: "ALS / Motoneuronerkrankung", calc,
    lead: "Neurostatus, ALSFRS-R mit Progressionsrate und Stadien, Messwerte, Checklisten und Textbausteine. Der Text für den Arztbrief entsteht laufend mit (rechts, auf dem Handy unten).",
    visitInfo: { erst: "Anamnese und vorliegende Befunde, Neurostatus, Ausgangswerte", verlauf: "ALSFRS-R mit Verlauf zum Vorwert, Neurostatus, Messwerte, Kontrollpunkte" },
    order: { erst: ["anam", "status", "alsfrs", "mess", "text", "tools"], verlauf: ["alsfrs", "status", "mess", "check", "text", "tools"] },
    modules: [anam, alsfrs, status, mess, check, snippets, links]
  };
})(typeof window !== "undefined" ? window : globalThis);
