/* Registeraufnahme DM/NDM als Abschnitt der Krankheitsseiten (DM1, DM2, NDM).
 *
 * Felder, Beschriftungen und Reihenfolge entsprechen der bisherigen DM/NDM-Registeraufnahme
 * (dm-ndm-register.html), damit die Registerliste gleich bleibt.
 * Felder mit `from` werden aus anderen Abschnitten übernommen (Anamnese, Neurostatus, Messwerte,
 * Zusammenfassung, Procedere). Nur wenn dort nichts erhoben wurde, erscheint ein Eingabefeld.
 */
(function (root) {
  "use strict";
  const NMA = root.NMA = root.NMA || {};

  const NDM_DIAG = ["Myotonia congenita", "Paramyotonia congenita", "Natriumkanal-Myotonie", "Hypokaliämische periodische Paralyse",
    "Hyperkaliämische periodische Paralyse", "Andersen-Tawil-Syndrom", "Sonstige"];
  const GENES = ["DMPK", "CNBP (ZNF9)", "CLCN1", "SCN4A", "CACNA1S", "KCNJ2", "KCNJ5"];
  const DM_GENES = ["DMPK", "CNBP (ZNF9)"];
  const MRC = [
    ["nflex", "Nackenflexion", true], ["next", "Nackenextension", true],
    ["schab", "Schulterabduktion"], ["ellf", "Ellenbogenflexion"], ["elle", "Ellenbogenextension"],
    ["fflex", "Fingerflexion"], ["fext", "Fingerextension"], ["fspr", "Fingerspreizung"],
    ["hfl", "Hüftflexion"], ["kext", "Knieextension"], ["kfl", "Knieflexion"], ["pf", "Plantarflexion"], ["df", "Dorsalflexion"]
  ];

  /* ---------- Werte aus den anderen Abschnitten ---------- */
  function derive(ctx, type) {
    const st = ctx.state("status") || { x: {}, g: {} }, x = st.x || {}, g = st.g || {};
    const groups = ctx.groups("status");
    const rec = id => x[id] && x[id].sel && x[id].sel.length > 0;
    const abn = id => rec(id) ? (x[id].sel.some(v => v !== "n") ? "ja" : "nein") : null;
    const opt = (id, o) => rec(id) ? (x[id].sel.includes(o) ? "ja" : "nein") : null;
    const anyOf = vals => vals.includes("ja") ? "ja" : vals.some(v => v === "nein") ? "nein" : null;
    // Kraftgrad einer Muskelgruppe aus den Kraftrastern des Neurostatus (4- und 4+ als 4)
    const mrc = (rid, side) => {
      for (const gr of groups) for (const it of gr.items) {
        if (it.grid !== "mrc") continue;
        const row = it.rows.find(r => r[0] === rid);
        if (!row) continue;
        const v = (g[it.id] || {})[row[2] ? rid : rid + "_" + side];
        if (v !== undefined) return String(parseInt(v, 10));
      }
      return null;
    };
    const weak = ids => {
      const vals = ids.flatMap(id => [mrc(id, "r"), mrc(id, "l")]).filter(v => v !== null);
      return vals.length ? (vals.some(v => +v < 5) ? "ja" : "nein") : null;
    };
    const an = ctx.state("anam") || { f: {}, on: {}, list: {} };
    const open = k => an.on && an.on["open:" + k];
    const ms = ctx.state("mess") || { f: {} };
    const num = k => NMA.u.num(ms.f && ms.f[k]);
    const zus = ctx.state("zus"), proc = ctx.state("proc");
    const sideTxt = { re: "rechts", li: "links", bds: "beidseits" };
    return {
      mrc,
      anam: () => (an.f.anam || "").trim() || null,
      vorerk: () => open("vorerk") && (an.f.vorerk || "").trim() || null,
      med: () => {
        const rows = ((an.list && an.list.med) || []).filter(r => (r.name || "").trim())
          .map(r => r.name.trim() + ((r.sig === "Sonstiges" ? (r.free || "").trim() : r.sig) ? " " + (r.sig === "Sonstiges" ? r.free.trim() : r.sig) : ""));
        return rows.length ? rows.join("; ") : null;
      },
      diag: () => type === "dm1" ? "DM1" : type === "dm2" ? "DM2" : null,
      gene: e => type !== "ndm" && e("gen") === "ja" ? (type === "dm1" ? "DMPK" : "CNBP (ZNF9)") : null,
      rep: () => type === "dm1" && num("ctg") !== null ? `ca. ${num("ctg")} CTG` : null,
      pdOE: () => weak(["fflex", "fext", "fspr", "handext"]),
      ppOE: () => weak(["schab", "ellf", "elle"]),
      pdUE: () => weak(["df", "pf"]),
      ppUE: () => weak(["hfl", "kext", "kfl", "hext", "habd"]),
      myoH: () => abn("griff"),
      myoP: () => opt("perk", "thenar"),
      myoZ: () => opt("perk", "zunge"),
      myoL: () => type === "ndm" ? abn("lidmyo") : null,
      warm: () => opt("griff", "warm"),
      parad: () => type === "ndm" ? abn("parad") : null,
      hyper: () => type === "dm2" ? opt("atrUE", "wade") : type === "ndm" ? anyOf([opt("volumen", "hyper"), opt("volumen", "wade")]) : null,
      atro: () => type === "dm1" ? anyOf([abn("atrOE"), abn("atrUE")]) : type === "dm2" ? anyOf([abn("atrOE"), opt("atrUE", "ober")]) : opt("volumen", "atr"),
      dysar: () => abn("sprache"),
      tags: () => num("ess") === null ? null : num("ess") > 10 ? "ja" : "nein",
      ptos: () => abn("ptosis"),
      ptosL: () => abn("ptosis") === "ja" && x.ptosis.side ? sideTxt[x.ptosis.side] : null,
      facies: () => type === "dm1" ? opt("gesicht", "myop") : null,
      zus: () => zus && (zus.f.zus || "").trim() || null,
      proc: () => {
        const lines = proc ? String(proc.f.proc || "").split("\n").map(l => l.trim()).filter(Boolean) : [];
        return lines.length ? lines.map(l => l.startsWith("-") ? l : "- " + l) : null;
      }
    };
  }

  /* ---------- Felder der Registeraufnahme ---------- */
  const yes = k => e => e(k) === "ja";
  const has = (k, v) => e => Array.isArray(e(k)) && e(k).includes(v);
  const G = yes("gen");
  const isDMgene = e => DM_GENES.includes(e("gene"));
  const isNDM = e => G(e) && e("gene") && !isDMgene(e);
  const F = (k, l, t, more) => Object.assign({ k, l, t }, more || {});

  function schema(type) {
    const d = k => ({ from: k });   // Wert kommt aus derive()[k]
    return [
      { id: "anamnese", t: "Anamnese", f: [F("anam", "Anamnese", "area", d("anam")), F("vorerk", "Frühere Erkrankungen", "area", d("vorerk")),
        F("med", "Medikamente", "area", d("med")), F("allerg", "Allergien", "text"), F("metalle", "Metalle", "text")] },
      { id: "diagnose", t: "Diagnose", f: [
        F("diag", "Diagnose", "ch", Object.assign({ w: 1, o: NDM_DIAG }, d("diag"))), F("diagtxt", "Diagnose, Ergänzung", "text", { w: 1 }),
        F("dxdat", "Datum Diagnosestellung", "date"), F("agebeg", "Alter bei ersten Symptomen", "num", { u: "J." }),
        F("agedx", "Alter bei Diagnose", "num", { u: "J." }), F("pedi", "Pedigree-ID", "text")] },
      { id: "sozial", t: "Sozialanamnese", f: [
        F("bild", "Höchster Bildungsabschluss", "ch", { o: ["Pflichtschule", "Höhere Schule", "FH/Universität"] }),
        F("leben", "Lebensumstände", "ch", { o: ["alleinstehend", "Familie", "Institutionelle Wohnform"] }), F("beruf", "Berufstätig", "yn")] },
      { id: "familie", t: "Familienanamnese", f: [
        F("fam", "Positive Familienanamnese", "yn"), F("famn", "Anzahl betroffener Familienmitglieder", "num", { if: yes("fam") }),
        F("famvon", "Vererbt von", "ch", { o: ["Mutter", "Vater", "unbekannt"], if: yes("fam") }),
        F("famage", "Erkrankungsbeginn Elternteil", "num", { u: "J.", if: yes("fam") }),
        F("famkat", "Erkrankungsbeginn Elternteil, Kategorie", "ch", { w: 1, o: ["kongenital", "juvenil (bis 18 J.)", "erwachsen (18–39 J.)", "late onset (> 40 J.)", "asymptomatisch"], if: yes("fam") })] },
      { id: "genetik", t: "Genetik", f: [
        F("gen", "Genetische Untersuchung", "yn"), F("gendat", "Datum der Untersuchung", "date", { if: G }),
        F("gene", "Kausales Gen", "ch", Object.assign({ w: 1, o: type === "ndm" ? GENES.filter(x => !DM_GENES.includes(x)) : GENES, if: G }, d("gene"))),
        F("rep", "Repeatgröße (DM)", "text", Object.assign({ ph: "z. B. ca. 450 CTG", if: e => G(e) && isDMgene(e) }, d("rep"))),
        F("nm", "NM-Transkript (NDM)", "text", { ph: "NM_", if: isNDM }), F("cdna", "cDNA-Position (NDM)", "text", { ph: "c.", if: isNDM }),
        F("aa", "Aminosäureposition (NDM)", "text", { ph: "p.", if: isNDM }),
        F("meth", "Untersuchungsmethode", "ch", { o: ["Einzelgen", "Panel", "WES", "WGS", "Sonstige"], if: G }),
        F("methe", "Methode bei Einzelgen", "ch", { o: ["PCR", "Southern-Blot", "beides"], if: e => G(e) && e("meth") === "Einzelgen" }),
        F("segr", "Segregationsanalyse durchgeführt", "yn", { if: G })] },
      { id: "erstsymptom", t: "Erstsymptom", f: [
        F("erst", "Erstes Symptom", "ch", { w: 1, o: ["Muskelschwäche", "Myotonie", "Katarakt", "Kardial", "Asymptomatisch", "Sonstiges"] }),
        F("ersttxt", "Erstes Symptom, Beschreibung", "text", { w: 1 })] },
      { id: "kraft", t: "Muskelkraft", mrc: true, f: [
        F("pdOE", "Schwäche distal OEX", "yn", d("pdOE")), F("ppOE", "Schwäche proximal OEX", "yn", d("ppOE")),
        F("pdUE", "Schwäche distal UEX", "yn", d("pdUE")), F("ppUE", "Schwäche proximal UEX", "yn", d("ppUE"))] },
      { id: "myotonie", t: "Myotonie", f: [
        F("myoH", "Aktionsmyotonie Hand (Faustschluss)", "yn", d("myoH")), F("myoP", "Perkussionsmyotonie Thenar", "yn", d("myoP")),
        F("myoHr", "Hand: alltagsrelevant", "yn", { if: e => e("myoH") === "ja" || e("myoP") === "ja" }),
        F("myoB", "Myotonie Beine", "yn"), F("myoBr", "Beine: alltagsrelevant", "yn", { if: yes("myoB") }),
        F("myoZ", "Myotonie Zunge", "yn", d("myoZ")), F("myoZr", "Zunge: alltagsrelevant", "yn", { if: yes("myoZ") }),
        F("myoL", "Myotonie der Augenlider", "yn", d("myoL")), F("warm", "Warm-up-Phänomen", "yn", d("warm")),
        F("parad", "Paradoxe Myotonie", "yn", d("parad")), F("trig", "Myotonie-Trigger", "yn"),
        F("trigA", "Art der Trigger", "mc", { w: 1, o: ["Kälte", "Stress", "Infektionen", "Körperliche Aktivität", "Inaktivität", "Perkussion", "Alkohol", "Kaliumspiegel"], if: yes("trig") }),
        F("kaelte", "Effekt von Kälte auf die Myotonie", "ch", { o: ["kein Effekt", "Verbesserung", "Verschlechterung"] })] },
      { id: "symptome", t: "Weitere Symptome", f: [
        F("hyper", "Muskelhypertrophie", "yn", d("hyper")), F("hyperM", "Hypertrophe Muskeln", "text", { if: yes("hyper") }),
        F("atro", "Muskelatrophie", "yn", d("atro")), F("atroM", "Atrophe Muskeln", "text", { if: yes("atro") }),
        F("myalg", "Myalgien", "yn"), F("kramp", "Muskelkrämpfe", "yn"), F("krampM", "Betroffene Muskeln (Krämpfe)", "text", { if: yes("kramp") }),
        F("period", "Periodische Muskelschwäche", "yn"), F("dysar", "Dysarthrie/Dysphonie", "yn", d("dysar")),
        F("tags", "Tagesschläfrigkeit", "yn", d("tags")), F("ptos", "Ptosis", "yn", d("ptos")),
        F("ptosL", "Ptosis, Seite", "ch", Object.assign({ o: ["rechts", "links", "beidseits"], if: yes("ptos") }, d("ptosL"))),
        F("facies", "Facies myopathica", "yn", d("facies")), F("kat", "Katarakt", "yn"),
        F("katL", "Katarakt, Auge", "ch", { o: ["rechts", "links", "beidseits"], if: yes("kat") }),
        F("katAge", "Alter bei erster Katarakt-Diagnose", "num", { u: "J.", if: yes("kat") }),
        F("schluck", "Schluckbeschwerden", "yn"), F("sonde", "Ernährungssonde", "yn"), F("gi", "Gastrointestinale Beschwerden", "yn"),
        F("giA", "Art der GI-Beschwerden", "mc", { w: 1, o: ["Obstipation", "Malabsorption", "Reflux", "Gastroparese", "Cholelithiasis", "Sonstiges"], if: yes("gi") }),
        F("giTxt", "GI-Beschwerden, Sonstiges", "text", { if: e => yes("gi")(e) && has("giA", "Sonstiges")(e) })] },
      { id: "mobilitaet", t: "Mobilität", f: [
        F("sturz", "Stürze", "yn"), F("sturzN", "Stürze im letzten Jahr (geschätzt)", "num", { if: yes("sturz") }),
        F("geh", "Gehvermögen", "ch", { w: 1, o: ["ohne Hilfsmittel", "mit Hilfsmittel", "Gehen nicht möglich"] }),
        F("hilf", "Hilfsmittel", "mc", { w: 1, o: ["Sprunggelenksorthese (AFO)", "Gehstock", "Rollator", "Rollstuhl", "keines"] }),
        F("rs", "Rollstuhlnutzung", "ch", { o: ["nie", "manchmal", "ständig"] }),
        F("rsAge", "Erstmalige Rollstuhlnutzung", "num", { u: "J.", if: e => e("rs") === "manchmal" || e("rs") === "ständig" })] },
      { id: "herzlunge", t: "Herz und Lunge", f: [
        F("herz", "Herzerkrankung", "yn"),
        F("herzA", "Art der Herzerkrankung", "mc", { w: 1, o: ["Kardiomyopathie", "Herzleitungsstörung", "Herzrhythmusstörung", "Sonstiges"], if: yes("herz") }),
        F("herzDat", "Letzte kardiale Untersuchung", "date"), F("lvef", "LVEF", "num", { u: "%" }),
        F("dev", "Kardiale Device-Therapie", "ch", { o: ["keine", "Schrittmacher", "ICD"] }),
        F("devDat", "Datum Implantation", "date", { if: e => e("dev") === "Schrittmacher" || e("dev") === "ICD" }),
        F("pulmo", "Pulmologische Auffälligkeiten", "yn"), F("osas", "Obstruktive Schlafapnoe", "yn"), F("cpap", "CPAP", "yn", { if: yes("osas") }),
        F("pulDat", "Letzte pulmonale Untersuchung", "date"), F("fvc", "FVC", "num", { u: "ml" })] },
      { id: "komorbiditaeten", t: "Komorbiditäten", f: [
        F("dm", "Diabetes mellitus", "yn"), F("hypo", "Hypothyreose", "yn"), F("hyperth", "Hyperthyreose", "yn"),
        F("autoi", "Andere Autoimmunerkrankung", "yn"), F("autoiA", "Art der Autoimmunerkrankung", "text", { if: yes("autoi") }),
        F("tumor", "Tumorerkrankung", "yn"), F("tumorA", "Art der Tumorerkrankung", "text", { if: yes("tumor") }),
        F("infert", "Infertilität", "yn"), F("geburt", "Geburtskomplikationen", "yn"),
        F("schw", "Anzahl Schwangerschaften", "num"), F("kinder", "Anzahl Kinder", "num"),
        F("kog", "Kognitive Funktion", "ch", { w: 1, o: ["keine Testung", "kognitive Dysfunktion", "keine kognitive Dysfunktion"] }),
        F("np", "Neuropsychiatrische Komorbiditäten", "mc", { w: 1, o: ["Depression", "Angststörung", "Sonstiges"] }),
        F("npTxt", "Neuropsychiatrisch, Sonstiges", "text", { if: has("np", "Sonstiges") }),
        F("komTxt", "Andere Komorbiditäten", "area", { w: 1 })] },
      { id: "therapie", t: "Therapie", f: [
        F("thMyo", "Medikation gegen Myotonie", "yn"),
        F("thMyoP", "Präparat Myotonie", "mc", { o: ["Mexiletin", "Lamotrigin", "Sonstiges"], if: yes("thMyo") }),
        F("thMyoTxt", "Präparat Myotonie, Sonstiges", "text", { if: e => yes("thMyo")(e) && has("thMyoP", "Sonstiges")(e) }),
        F("thMyoE", "Effekt der Myotonie-Medikation", "ch", { o: ["kein Effekt", "mäßig", "zufriedenstellend"], if: yes("thMyo") }),
        F("thEDS", "Medikation gegen Tagesschläfrigkeit", "yn"),
        F("thEDSP", "Präparat Tagesschläfrigkeit", "mc", { o: ["Modafinil", "Methylphenidat", "Sonstiges"], if: yes("thEDS") }),
        F("thEDSTxt", "Präparat Tagesschläfrigkeit, Sonstiges", "text", { if: e => yes("thEDS")(e) && has("thEDSP", "Sonstiges")(e) }),
        F("thHerz", "Kardiale Medikation", "yn"), F("thHerzP", "Präparat(e) kardial", "text", { ph: "z. B. ACE-Hemmer, Betablocker", if: yes("thHerz") }),
        F("thGI", "Medikation gegen GI-Symptome", "yn"), F("thGIP", "Präparat(e) GI", "text", { if: yes("thGI") }),
        F("physio", "Physiotherapie", "yn"), F("ergo", "Ergotherapie", "yn"), F("logo", "Logopädie", "yn"),
        F("thSonst", "Sonstige Medikation", "text"), F("thAnd", "Sonstige Therapien", "text")] },
      { id: "labor", t: "Labor", f: [
        F("vitd", "Vitamin D, niedrigster Wert seit Diagnose", "num", { u: "ng/ml" }), F("ck", "Maximale CK seit Diagnose", "num", { u: "U/l" })] },
      { id: "emg", t: "EMG", f: [
        F("emgDat", "Datum EMG", "date"),
        F("set", "Short Exercise Test, Muster", "ch", { w: 1, o: ["unauffällig", "Fournier I", "Fournier II", "Fournier III", "nicht durchgeführt"] }),
        F("runs", "Myotone Entladungen (myotonic runs)", "yn"), F("myop", "Myopathisches Muster", "yn"),
        F("crd", "Komplexe repetitive Entladungen", "yn"), F("spont", "Andere pathologische Spontanaktivität", "yn"),
        F("spontTxt", "Charakterisierung der Spontanaktivität", "text", { w: 1, if: yes("spont") })] },
      { id: "zusammenfassung", t: "Zusammenfassung", f: [F("zus", "Zusammenfassung / Beurteilung", "area", Object.assign({ w: 1 }, d("zus")))] },
      { id: "procedere", t: "Procedere", proc: true, f: [] }
    ];
  }

  /* ---------- Werte, Sichtbarkeit, Text ---------- */
  function evaluator(s, ctx, type) {
    const dv = derive(ctx, type), S = schema(type), FIELD = {};
    S.forEach(sec => sec.f.forEach(f => { FIELD[f.k] = f; }));
    const derived = k => { const f = FIELD[k]; return f && f.from ? dv[f.from](eff) : null; };
    const own = k => s.f[k];
    function eff(k) { const v = derived(k); return v !== null && v !== undefined ? v : own(k); }
    const filled = v => Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && String(v).trim() !== "";
    const shown = f => !f.if || f.if(eff);
    return { S, dv, eff, derived, filled, shown, FIELD };
  }

  function fmtVal(f, v, u) {
    if (Array.isArray(v)) return v.join(" / ");
    if (f.t === "date") return u.fmtD(v);
    return String(v).trim() + (f.u ? " " + f.u : "");
  }

  function regText(s, ctx, type) {
    const u = NMA.u, E = evaluator(s, ctx, type), out = [];
    E.S.forEach(sec => {
      const lines = [];
      sec.f.forEach(f => {
        if (!E.shown(f)) return;
        const v = E.eff(f.k);
        if (E.filled(v)) lines.push(`${f.l}: ${fmtVal(f, v, u)}`);
      });
      if (sec.mrc) MRC.forEach(([k, l, single]) => {
        if (single) { const v = E.dv.mrc(k, "r"); if (v !== null) lines.push(`${l} MRC-Kraftgrad: ${v}`); }
        else [["r", "rechts"], ["l", "links"]].forEach(([sd, sl]) => { const v = E.dv.mrc(k, sd); if (v !== null) lines.push(`${l} ${sl} MRC-Kraftgrad: ${v}`); });
      });
      if (sec.proc) (E.dv.proc() || []).forEach(l => lines.push(l));
      if (lines.length) out.push(sec.t.toUpperCase() + "\n" + lines.join("\n"));
    });
    return out.join("\n\n");
  }

  function render(s, ctx, type, m) {
    const u = NMA.u, E = evaluator(s, ctx, type);
    const btn = (k, v, kind, on) => `<button type="button" class="${kind === "yn" ? "" : "chip pick"}" data-act="c:${kind === "mc" ? "mc" : "set"}" data-m="${m.id}" data-k="${k}" data-v="${u.esc(v)}" data-key="${m.id}|r|${k}|${u.esc(v)}" aria-pressed="${on}">${u.esc(v)}</button>`;
    const fieldHTML = f => {
      const v = s.f[f.k];
      let ctl;
      if (f.t === "yn") ctl = `<span class="seg">${["ja", "nein"].map(o => btn(f.k, o, "yn", v === o)).join("")}</span>`;
      else if (f.t === "ch") ctl = `<div class="ff-chips">${f.o.map(o => btn(f.k, o, "ch", v === o)).join("")}</div>`;
      else if (f.t === "mc") ctl = `<div class="ff-chips">${f.o.map(o => btn(f.k, o, "mc", Array.isArray(v) && v.includes(o))).join("")}</div>`;
      else if (f.t === "area") ctl = `<textarea rows="2" data-m="${m.id}" data-cf="${f.k}" data-key="${m.id}|r|${f.k}">${u.esc(v || "")}</textarea>`;
      else {
        const inp = `<input type="${f.t === "date" ? "date" : "text"}"${f.t === "num" ? ' inputmode="decimal"' : ""} data-m="${m.id}" data-cf="${f.k}" data-key="${m.id}|r|${f.k}" value="${u.esc(v || "")}" placeholder="${u.esc(f.ph || "")}">`;
        ctl = f.u ? `<span class="unit">${inp}<span>${u.esc(f.u)}</span></span>` : inp;
      }
      return `<div class="reg-f${f.w || f.t === "area" || f.t === "mc" ? " wide" : ""}"><span class="lab">${u.esc(f.l)}</span>${ctl}</div>`;
    };
    return E.S.map(sec => {
      const auto = [], inputs = [];
      sec.f.forEach(f => {
        if (!E.shown(f)) return;
        const dv = E.derived(f.k);
        if (dv !== null && dv !== undefined) auto.push(`${u.esc(f.l)}: <b>${u.esc(Array.isArray(dv) ? dv.join(" / ") : String(dv).length > 60 ? String(dv).slice(0, 60) + " …" : dv)}</b>`);
        else if (!f.from || ["diag", "gene", "rep", "pdOE", "ppOE", "pdUE", "ppUE", "myoH", "myoP", "myoZ", "myoL", "warm", "parad", "hyper", "atro", "dysar", "tags", "ptos", "ptosL", "facies"].includes(f.from)) inputs.push(fieldHTML(f));
      });
      if (sec.mrc) {
        const n = MRC.reduce((a, [k, , single]) => a + (single ? (E.dv.mrc(k, "r") !== null ? 1 : 0) : ["r", "l"].filter(sd => E.dv.mrc(k, sd) !== null).length), 0);
        auto.push(`MRC-Kraftgrade: <b>${n ? n + " Werte aus dem Neurostatus" : "noch keine (im Neurostatus erheben)"}</b>`);
      }
      if (sec.proc) { const p = E.dv.proc(); auto.push(`Procedere: <b>${p ? p.length + " Punkte" : "noch keine"}</b>`); }
      if (!auto.length && !inputs.length) return "";
      return `<div class="reg-sec"><h3>${u.esc(sec.t)}</h3>${auto.length ? `<div class="reg-auto"><span>übernommen:</span> ${auto.map(a => `<span>${a}</span>`).join("")}</div>` : ""}${inputs.length ? `<div class="reg-grid">${inputs.join("")}</div>` : ""}</div>`;
    }).join("");
  }

  /* Abschnitt „Registeraufnahme“ für eine Seite (type: "dm1", "dm2" oder "ndm") */
  NMA.registerModule = type => ({
    type: "custom", id: "reg", title: "Registeraufnahme", short: "Register", optional: true, deps: true,
    render(s, ctx) { return render(s, ctx, type, this); },
    regText(s, ctx) { return regText(s, ctx, type); },
    count(s) { return Object.values(s.f).filter(v => Array.isArray(v) ? v.length : String(v || "").trim()).length; },
    onAct(act, d, s) {
      const k = d.k, v = d.v;
      if (act === "set") s.f[k] = s.f[k] === v ? "" : v;
      if (act === "mc") { const a = Array.isArray(s.f[k]) ? s.f[k] : (s.f[k] = []); const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); }
    }
  });
  NMA.register = { derive, schema, regText, evaluator, MRC };
})(typeof window !== "undefined" ? window : globalThis);
