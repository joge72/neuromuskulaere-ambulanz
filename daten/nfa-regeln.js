/* NFA: Regeln für Sammelknöpfe und Prüfhinweise
 *
 * Unter Zeitdruck darf ein Sammelknopf nichts dokumentieren, was anderswo auffällig eingetragen ist oder niemand
 * geprüft hat. Diese Datei enthält nur Regeln, keine Oberfläche:
 *   nst(get)            NST-Punkte, die „Nicht erhobene Punkte unauffällig“ nicht setzen darf
 *   nihss(get)          NIHSS-Teile, die „Übrige 0“ nicht setzen darf
 *   status.lumbago/n7   Zeilen, die „Alles unauffällig“ nicht setzen darf
 *   verneinen(get, k)   Fragen, die „Übrige nein“ nicht verneinen darf (z. B. Donnerschlag bei „Beginn: schlagartig“)
 *   vorgeschichte(get)  Zeilen, die „Übrige keine“ nicht füllen darf (z. B. RF bei VHF im EKG)
 *   pruefen(def, get)   Widersprüche für den Kasten „Bitte prüfen“ (nur auf der Seite, nie im Brief)
 *   platzhalter(text)   offene Platzhalter wie [Datum]
 *
 * Eine Sperre ist { grund, hart, setze }: hart = klarer Widerspruch; weich = kann stimmen, wird aber erst nach
 * ausdrücklicher Bestätigung gesetzt; setze = eindeutiger Befund, der stattdessen übernommen wird.
 *
 * Alle Regeln und Grenzwerte hat Claude entworfen (vom Nutzer zu prüfen).
 * get(id) liefert den Zustand eines Abschnitts: f = Felder, on = Schalter, x = NST-Punkte. */
(function (root) {
  "use strict";
  const NMA = root.NMA = root.NMA || {};

  /* ---------- Grenzwerte ---------- */
  const GRENZE = { fieber: 38, rrSys: 180, rrDia: 110, rrTief: 90, hfHoch: 120, hfTief: 50, spo2: 92, bzTief: 70, bzHoch: 250, bzLyse: 50 };

  /* ---------- Zugriff auf den Zustand ---------- */
  const F = (get, m, k) => { const s = get(m); return ((s && s.f && s.f[k]) || "").trim(); };
  const zahl = t => { const x = parseFloat(String(t || "").replace(",", ".")); return isFinite(x) ? x : null; };
  const komma = x => String(x).replace(".", ",");
  const teile = t => String(t || "").split(/,\s*/).map(x => x.trim()).filter(Boolean);
  const punkt = (get, id) => { const s = get("nst"); return (s && s.x && s.x[id]) || { sel: [], side: "" }; };
  const normal = (get, id) => (punkt(get, id).sel || []).includes("n");
  const auff = (get, id) => (punkt(get, id).sel || []).filter(v => v !== "n");
  const SEITE = { re: "rechts", li: "links", bds: "beidseits" };
  /* NIHSS-Teil als Zahl, null = nicht erhoben */
  const N = (get, k) => { const v = F(get, "nihss", "nihss:" + k); return v === "" ? null : +v; };
  const NIHSS = { "1a": "Bewusstsein", "1b": "Fragen", "1c": "Aufforderungen", "2": "Blick", "3": "Gesichtsfeld", "4": "Fazialis", "5l": "Arm links", "5r": "Arm rechts",
    "6l": "Bein links", "6r": "Bein rechts", "7": "Ataxie", "8": "Sensibilität", "9": "Sprache", "10": "Dysarthrie", "11": "Neglect" };
  const nihssSumme = get => { const v = Object.keys(NIHSS).map(k => N(get, k)); return v.some(x => x === null) ? null : v.reduce((a, x) => a + x, 0); };
  const vital = get => { const z = k => zahl(F(get, "anamnese", "vit:" + k)); return { text: F(get, "anamnese", "vit"), sys: z("rr"), dia: z("rr2"), hf: z("hf"), spo2: z("spo2"), bz: z("bz"), temp: z("temp") }; };
  const gcs = get => { const z = k => +F(get, "anamnese", "gcs:" + k) || 0; const e = z("e"), v = z("v"), m = z("m"); return { e, v, m, summe: e && v && m ? e + v + m : null }; };

  const FOKAL = ["aph", "dys", "neg", "gf", "okulo", "db", "sensG", "fac", "kaud", "avv", "kraftOE", "fnv", "diado", "pyrOE", "pv", "kraftUE", "khv", "bab", "sens"];

  /* ---------- Sperren für den NST ---------- */
  /* Punkte, die Mitarbeit brauchen und bei Sopor/Koma nicht prüfbar sind */
  const MITARBEIT = ["ori", "koop", "aph", "dys", "neg", "gf", "okulo", "db", "nyst", "sensG", "fac", "kaud", "avv", "kraftOE", "fnv", "diado", "fein",
    "pv", "kraftUE", "khv", "lasegue", "sens", "gangbild", "romberg", "strich", "zf"];

  function nst(get) {
    const r = {};
    // die strengere Regel gewinnt, bei gleicher Strenge die zuerst genannte
    const sperr = (ids, grund, hart, setze) => ids.forEach(id => { if (!r[id] || (hart && !r[id].hart)) r[id] = { grund, hart: !!hart, setze: setze || null }; });

    // Bewusstsein und GCS (Epi, Koma, Stroke, TLOC)
    const bew = F(get, "anamnese", "bew"), G = gcs(get), VIG = { benommen: "ben", somnolent: "somn", "soporös": "sop", "komatös": "kom" };
    if (bew && bew !== "wach") sperr(["vig"], `Pat. ${bew}`, true, { o: VIG[bew] });
    const tief = bew === "soporös" || bew === "komatös";

    // NIHSS (Stroke): Wert über 0 = der entsprechende NST-Punkt ist nicht unauffällig
    const g = (...ks) => "NIHSS " + ks.filter(k => N(get, k) > 0).map(k => `${NIHSS[k]} ${N(get, k)}`).join(", ");
    const b = N(get, "1a"); if (b > 0) sperr(["vig"], g("1a"), true, { o: ["", "somn", "sop", "kom"][b] });
    if (N(get, "2") > 0) sperr(["okulo"], g("2"), true, { o: N(get, "2") === 1 ? "bp" : "dev" });
    if (N(get, "3") > 0) sperr(["gf"], g("3"), true, N(get, "3") === 2 ? { o: "hemi" } : null);
    if (N(get, "4") > 0) sperr(["fac"], g("4"), true);
    if (N(get, "9") > 0) sperr(["aph"], g("9"), true);
    if (N(get, "10") > 0) sperr(["dys"], g("10"), true, { o: "ja" });
    if (N(get, "11") > 0) sperr(["neg"], g("11"), true);
    if (N(get, "1b") > 0) sperr(["ori"], g("1b"), true);
    if (N(get, "1c") > 0) sperr(["koop"], g("1c"), false);
    const glied = (l, re, absinken, kraft, weich, gang) => {
      const L = N(get, l) || 0, R = N(get, re) || 0, max = Math.max(L, R); if (!max) return;
      const side = L && R ? "bds" : L ? "li" : "re", werte = [L, R].filter(Boolean), grund = g(l, re);
      sperr([absinken], grund, true, werte.every(x => x <= 2) ? { o: "abs", side } : null);        // 1–2: sinkt ab
      sperr([kraft], grund, max >= 2, werte.every(x => x === 4) ? { o: "0", side } : null);          // 4: keine Bewegung = KG 0
      sperr(gang, grund, max >= 2); sperr(weich, grund, false);
    };
    glied("5l", "5r", "avv", "kraftOE", ["fein", "fnv", "diado"], []);
    glied("6l", "6r", "pv", "kraftUE", ["khv"], ["gangbild", "romberg", "strich", "zf"]);
    if (N(get, "7") > 0) sperr(["fnv", "khv"], g("7"), false);
    if (N(get, "8") > 0) sperr(["sens", "sensG"], g("8"), false);

    // Komastatus: dieselben Zeichen stehen auch im NST
    const K = k => F(get, "koma", k), KS = (l, v) => `Komastatus: ${l} ${v}`;
    if (K("men") === "positiv") sperr(["men"], KS("Meningismus", "positiv"), true, { o: "ja" });
    else if (K("men") && K("men") !== "negativ") sperr(["men"], KS("Meningismus", K("men")), true);
    if (K("pup") && K("pup") !== "rund, isokor, mittelweit, LR prompt") sperr(["pup"], KS("Pupillen", K("pup")), true);
    if (K("aug") && K("aug") !== "Mittelstellung") {
      const d = /^Déviation conjuguée nach (rechts|links)$/.exec(K("aug"));
      sperr(["okulo"], KS("Augenstellung", K("aug")), true, d ? { o: "dev", side: d[1] === "rechts" ? "re" : "li" } : null);
    }
    if (K("blick") === "nicht vorhanden") sperr(["okulo"], KS("Spontane Blickwendung", "nicht vorhanden"), true);
    if (K("vor") === "nicht auslösbar") sperr(["okulo"], KS("Vestibulo-okulärer Reflex", "nicht auslösbar"), true);
    if (/vertikale|keine Augenbewegungen/.test(K("okulo"))) sperr(["okulo"], KS("Okulomotorik", K("okulo")), true);
    if (K("syn") && K("syn") !== "keine") sperr(["tonOE", "tonUE", "kraftOE", "kraftUE"], `Komastatus: ${K("syn")}`, true);
    const bab = /^(rechts|links|bds\.) positiv$/.exec(K("bab"));
    if (bab) sperr(["bab"], KS("Babinski", K("bab")), true, { o: "pos", side: { rechts: "re", links: "li", "bds.": "bds" }[bab[1]] });

    // Bewusstsein und GCS: allgemeine Regeln nach den genaueren
    if (tief || b >= 2) sperr(MITARBEIT, tief ? `Pat. ${bew}` : g("1a"), true);
    if (G.m && G.m < 6) sperr(MITARBEIT, `GCS Motor ${G.m}`, true);
    if (G.e && G.e < 4) sperr(["vig"], `GCS Eyes ${G.e}`, true);
    if (G.v && G.v < 5) sperr(["ori"], `GCS Verbal ${G.v}`, true);
    if (G.v && G.v < 4) sperr(["aph", "dys"], `GCS Verbal ${G.v}`, G.v < 3);
    if (bew === "benommen" || bew === "somnolent") sperr(["ori", "koop"], `Pat. ${bew}`, false);

    // Schwindel: bejahte Begleitsymptome bewusst prüfen (können bei der Untersuchung abgeklungen sein)
    const ja = k => F(get, "anamnese", "bsym:" + k) === "ja";
    if (ja("db")) sperr(["db", "okulo", "gf"], "Doppelbilder/Sehstörung bejaht", false);
    if (ja("spr")) sperr(["aph", "dys"], "Sprechstörung bejaht", false);
    if (ja("schl")) sperr(["kaud"], "Schluckstörung bejaht", false);
    if (ja("mot")) sperr(["avv", "kraftOE", "pv", "kraftUE"], "Motorische Schwäche bejaht", false);
    if (ja("sens")) sperr(["sens", "sensG"], "Gefühlsstörung bejaht", false);
    if (ja("ung")) sperr(["fnv", "diado", "fein", "khv"], "Ungeschicklichkeit bejaht", false);
    if (ja("hoer")) sperr(["hoerst"], "Hörminderung bejaht", false);

    // Allgemein: das Leitsymptom selbst bewusst untersuchen
    const LEIT = { "Schwäche": ["kraftOE", "kraftUE"], "Sensibilitätsstörung": ["sens", "sensG"], "Sprachstörung": ["aph", "dys"], "Sehstörung": ["gf", "db"], "Bewusstseinsstörung": ["vig", "ori"] };
    teile(F(get, "anamnese", "leit")).forEach(l => { if (LEIT[l]) sperr(LEIT[l], `Leitsymptom ${l}`, false); });
    return r;
  }

  /* ---------- Sperren für „Alles unauffällig“ (Status in Textzeilen) ---------- */
  const bejaht = (get, m, k) => F(get, m, k) === "ja";
  const angabe = t => t && t !== "keine";
  const status = {
    lumbago(get) {
      const r = {}, A = k => F(get, "anamnese", k);
      if (angabe(A("sens"))) r.sensib = { grund: "Sensibilitätsstörung angegeben", hart: false };
      if (bejaht(get, "anamnese", "rfl:bm")) r.sensib = { grund: "Blasen-/Mastdarmstörung bejaht", hart: true };
      if (bejaht(get, "anamnese", "rfl:reit")) r.sensib = { grund: "Reithosenhypästhesie bejaht", hart: true };
      if (angabe(A("schw"))) r.ue = { grund: "Schwäche angegeben", hart: false };
      return r;
    },
    n7(get) {
      const r = {}, ja = k => bejaht(get, "anamnese", "sym:" + k);
      if (ja("sm")) ["oe", "ue", "sens"].forEach(k => { r[k] = { grund: "Sensomotorische Defizite bejaht", hart: false }; });
      if (ja("db")) r.hn = { grund: "Doppelbilder bejaht", hart: false };
      if (ja("hoer")) r.n8 = { grund: "Hörminderung bejaht", hart: false };
      return r;
    }
  };

  /* ---------- Sperren für „Übrige 0“ im NIHSS ---------- */
  const PAAR = [["2", ["okulo"], ["bp", "dev"]], ["3", ["gf"]], ["4", ["fac"]], ["9", ["aph"]], ["10", ["dys"]], ["11", ["neg"]]];   // NIHSS-Teil, NST-Punkte, ggf. nur diese Befunde
  function nihss(get) {
    const r = {}, sperr = (ks, grund, setze) => ks.forEach(k => { if (!r[k]) r[k] = { grund, hart: true, setze: setze === undefined ? null : setze }; });
    const bew = F(get, "anamnese", "bew"), G = gcs(get), alle = Object.keys(NIHSS);
    const stufe = { somnolent: 1, "soporös": 2, "komatös": 3 }[bew];
    if (bew && bew !== "wach") sperr(["1a"], `Pat. ${bew}`, stufe);
    if (bew === "soporös" || bew === "komatös") sperr(alle, `Pat. ${bew}`);
    if (G.e && G.e < 4) sperr(["1a"], `GCS Eyes ${G.e}`);
    if (G.v && G.v < 5) sperr(["1b"], `GCS Verbal ${G.v}`);
    if (G.m && G.m < 6) sperr(["1c"], `GCS Motor ${G.m}`);
    if (G.m && G.m < 5) sperr(["5l", "5r", "6l", "6r"], `GCS Motor ${G.m}`);
    PAAR.concat([["5l", ["kraftOE", "avv"]], ["5r", ["kraftOE", "avv"]], ["6l", ["kraftUE", "pv"]], ["6r", ["kraftUE", "pv"]], ["7", ["fnv", "khv"]], ["8", ["sens", "sensG"]]])
      .forEach(([k, ids, nur]) => { if (ids.some(id => auff(get, id).some(v => !nur || nur.includes(v)))) sperr([k], "NST auffällig"); });
    return r;
  }

  /* ---------- „Übrige nein“: was anderen Angaben widerspräche, bleibt offen ----------
   * k: Schlüssel der Frage; Ergebnis: Grund oder "" */
  const ANTIKOAG = /eliquis|xarelto|lixiana|pradaxa|marcoumar|sintrom|apixaban|rivaroxaban|edoxaban|dabigatran|phenprocoumon|acenocoumarol|warfarin|lovenox|enoxaparin|fragmin|dalteparin|fraxiparin|nadroparin|heparin/i;
  const antikoag = get => (ANTIKOAG.exec(F(get, "vg", "med")) || [])[0];
  function verneinen(get, k) {
    const v = vital(get), A = f => teile(F(get, "anamnese", f)), hat = (f, w) => A(f).includes(w);
    switch (k) {
      case "fieber": return v.temp !== null && v.temp >= GRENZE.fieber ? `Temp ${komma(v.temp)} °C` : hat("trig", "Infekt") ? "Trigger Infekt" : "";
      case "bz": return v.bz !== null && v.bz < GRENZE.bzLyse ? `BZ ${komma(v.bz)} mg/dl` : "";
      // Kopfschmerz
      case "donner": return hat("beginn", "schlagartig") ? "Beginn schlagartig" : "";
      case "erst": return hat("oft", "erstmalig") ? "Wie oft: erstmalig" : "";
      case "antikoag": return antikoag(get) ? `Medikation ${antikoag(get)}` : "";
      // Kopfschmerz und TLOC: Aura ist angegeben
      case "aura": return hat("prod", "Aura") || (F(get, "anamnese", "aura") && !hat("aura", "keine")) ? "Aura angegeben" : "";
      // TLOC: dieselbe Angabe steht schon bei Prodromi, Position oder Reorientierung
      case "dysp": return hat("prod", "Dyspnoe") ? "Prodromi Dyspnoe" : "";
      case "herz": return hat("prod", "Palpitationen") ? "Prodromi Palpitationen" : "";
      case "ks": return hat("prod", "KS") ? "Prodromi KS" : "";
      case "schlaf": return hat("pos", "liegend") || hat("pos", "im Schlaf") ? "Position liegend/im Schlaf" : "";
      case "postikt": return A("reori").some(x => /^verzögert/.test(x)) ? "Reorientierung verzögert" : "";
      case "fokal": return FOKAL.some(id => auff(get, id).length) ? "NST auffällig" : "";
      default: return "";
    }
  }

  /* ---------- „Übrige keine“ bei FK–SA ---------- */
  function vorgeschichte(get) {
    const r = {}, A = k => teile(F(get, "anamnese", k));
    if (A("bekannt").includes("ja")) r.fk = { grund: "Bekannte Epilepsie", hart: true };
    if (A("ekg").includes("VHF")) r.rf = { grund: "EKG VHF", hart: true };
    if (F(get, "abcd2", "abcd2:d2") === "1") r.rf = { grund: "ABCD2 Diabetes", hart: true };
    return r;
  }

  /* ---------- Prüfhinweise ---------- */
  /* Namen der NST-Punkte einer Seite („Kraft OE“) */
  const punktName = (g, it) => it.l + (/^(Trophik|Tonus|Kraft|MER)$/.test(it.l) && g.prefix ? " " + g.prefix : "");
  const nstNamen = def => { const m = def.modules.find(x => x.id === "nst" && x.type === "exam"), o = {}; if (m) m.groups.forEach(g => g.items.forEach(it => { o[it.id] = punktName(g, it); })); return o; };
  const liste = (a, max = 4) => a.length > max + 1 ? `${a.slice(0, max).join(", ")} und ${a.length - max} weitere` : a.join(", ");
  /* Fieberfragen der Seiten: [Abschnitt, Feld, nur Fieber (nicht „Fieber/Infekt“)] */
  const FIEBER = [["rf", "rf:fieber", true], ["anamnese", "rfl:fieber", true], ["anamnese", "pseudo:fieber", true], ["anamnese", "bsym:fieber", false], ["ursache", "neuro:fieber", false]];

  const allgemein = {
    vitalparameter(get) {
      const v = vital(get), out = [], wort = (/\b(bland|stabil)\b/i.exec(v.text) || [])[1], ohneFieber = /kein Fieber/i.test(v.text);
      if (v.temp !== null && (v.temp < 25 || v.temp > 45)) out.push(`Temp ${komma(v.temp)} °C: Tippfehler?`);
      const heiss = v.temp !== null && v.temp >= GRENZE.fieber && v.temp <= 45;
      if (heiss && ohneFieber) out.push(`Temp ${komma(v.temp)} °C, aber „insbesondere kein Fieber“.`);
      if (v.sys !== null && v.dia !== null && v.sys <= v.dia) out.push(`RR ${v.sys}/${v.dia}: Werte vertauscht?`);
      const w = [];
      if ((v.sys !== null && (v.sys >= GRENZE.rrSys || v.sys < GRENZE.rrTief)) || (v.dia !== null && v.dia >= GRENZE.rrDia)) w.push(`RR ${v.sys ?? "–"}/${v.dia ?? "–"}`);
      if (v.hf !== null && (v.hf >= GRENZE.hfHoch || v.hf < GRENZE.hfTief)) w.push(`HF ${v.hf}`);
      if (v.spo2 !== null && v.spo2 < GRENZE.spo2) w.push(`SpO2 ${komma(v.spo2)} %`);
      if (v.bz !== null && (v.bz < GRENZE.bzTief || v.bz > GRENZE.bzHoch)) w.push(`BZ ${komma(v.bz)}`);
      if (heiss && !ohneFieber) w.push(`Temp ${komma(v.temp)} °C`);
      if (wort && w.length) out.push(`Vitalparameter „${wort}“, aber ${w.join(", ")}.`);
      FIEBER.forEach(([m, k, nur]) => {
        const a = F(get, m, k);
        if (a === "nein" && heiss) out.push(`Temp ${komma(v.temp)} °C, aber Fieber verneint.`);
        if (a === "ja" && nur && ohneFieber) out.push("Fieber bejaht, aber „insbesondere kein Fieber“ bei den Vitalparametern.");
      });
      if (teile(F(get, "anamnese", "begleit")).includes("Fieber") && ohneFieber) out.push("Begleitsymptom Fieber, aber „insbesondere kein Fieber“ bei den Vitalparametern.");
      return out.map(t => [t, "anamnese"]);
    },
    bewusstsein(get) {
      const bew = F(get, "anamnese", "bew"), G = gcs(get), n = N(get, "1a"), out = [];
      if (bew === "wach" && G.e && G.e < 4) out.push(`Pat. wach, aber GCS Eyes ${G.e}.`);
      if (bew === "komatös" && G.summe > 8) out.push(`Pat. komatös, aber GCS ${G.summe}.`);
      if (bew && bew !== "wach" && bew !== "komatös" && G.summe === 15) out.push(`Pat. ${bew}, aber GCS 15.`);
      if (bew === "wach" && n > 0) out.push(`Pat. wach, aber NIHSS Bewusstsein ${n}.`);
      if (bew && bew !== "wach" && n === 0) out.push(`Pat. ${bew}, aber NIHSS Bewusstsein 0.`);
      return out.map(t => [t, "anamnese"]);
    },
    nstTrotzBefund(get, def) {
      const name = nstNamen(def), sp = nst(get), grp = {}, out = [];
      Object.keys(sp).filter(id => name[id] && sp[id].hart && normal(get, id)).forEach(id => { (grp[sp[id].grund] || (grp[sp[id].grund] = [])).push(name[id]); });
      Object.entries(grp).forEach(([grund, a]) => out.push(`${grund}, aber im NST unauffällig: ${liste(a)}.`));
      if (N(get, "7") > 0 && normal(get, "fnv") && normal(get, "khv")) out.push(`NIHSS Ataxie ${N(get, "7")}, aber FNV und KHV im NST zielsicher.`);
      if (N(get, "8") > 0 && normal(get, "sens") && normal(get, "sensG")) out.push(`NIHSS Sensibilität ${N(get, "8")}, aber Sensibilität im NST unauffällig.`);
      PAAR.forEach(([k, ids, nur]) => { const a = ids.filter(id => name[id] && auff(get, id).some(v => !nur || nur.includes(v))); if (N(get, k) === 0 && a.length) out.push(`NIHSS ${NIHSS[k]} 0, aber im NST auffällig: ${a.map(id => name[id]).join(", ")}.`); });
      return out.map(t => [t, "nst"]);
    },
    zusammenfassung(get, def) {
      const z = F(get, "zus", "zus"); if (!/kein fokal[- ]neurologisches Defizit/i.test(z)) return [];
      const name = nstNamen(def), a = FOKAL.filter(id => name[id] && auff(get, id).length).map(id => name[id]);
      const punkte = Object.keys(NIHSS).some(k => N(get, k) > 0), summe = nihssSumme(get);
      const w = [punkte && `NIHSS ${summe === null ? "über 0" : summe}`, a.length && `NST auffällig: ${liste(a)}`].filter(Boolean);
      return w.length ? [[`Zusfg „kein fokal-neurologisches Defizit“, aber ${w.join("; ")}.`, "zus"]] : [];
    },
    vorgeschichte(get) {
      const sp = vorgeschichte(get);
      return Object.entries(sp).filter(([k]) => F(get, "vg", k) === "keine").map(([k, r]) => [`${r.grund}, aber ${k.toUpperCase()} „keine“.`, "vg"]);
    },
    prozedere(get) {
      const p = F(get, "proc", "proc");
      return /Entlassung nach Hause/.test(p) && /Stationäre Aufnahme/.test(p) ? [["Prozedere: Entlassung und stationäre Aufnahme zugleich.", "proc"]] : [];
    }
  };

  /* Regeln einzelner Seiten */
  const seiten = {
    "nfa-ks"(get) {
      const nein = k => F(get, "rf", "rf:" + k) === "nein", hat = (f, w) => teile(F(get, "anamnese", f)).includes(w), out = [];
      if (hat("beginn", "schlagartig") && nein("donner")) out.push(["Beginn „schlagartig“, aber Donnerschlag verneint.", "rf"]);
      if (hat("oft", "erstmalig") && nein("erst")) out.push(["Kopfschmerz „erstmalig“, aber „Erstmaliger KS“ verneint.", "rf"]);
      if (antikoag(get) && nein("antikoag")) out.push([`Medikation „${antikoag(get)}“, aber Antikoagulation verneint.`, "rf"]);
      return out;
    },
    "nfa-n7"(get) {
      const S = k => F(get, "status", k), z = F(get, "zus", "zus"), out = [];
      if (teile(S("stirn")).includes("ausgespart")) out.push(["Stirnast ausgespart: spricht für eine zentrale Fazialisparese (Stroke?).", "status"]);
      const seite = (/Facialisparese (rechts|links)/.exec(z) || [])[1], hb = (/House-Brackmann (I{1,3}|IV|VI?)\)/.exec(z) || [])[1];
      if (seite && S("seite") && seite !== S("seite")) out.push([`Zusfg „${seite}“, aber im Status VII ${S("seite")} betroffen.`, "zus"]);
      if (hb && S("hb") && hb !== S("hb")) out.push([`Zusfg House-Brackmann ${hb}, aber im Status ${S("hb")}.`, "zus"]);
      if (S("hb") === "I" && ["stirn", "lid", "nlf", "mw"].some(k => S(k))) out.push(["House-Brackmann I bedeutet normale Funktion, es sind aber Paresezeichen eingetragen.", "status"]);
      return out;
    },
    "nfa-schwindel"(get) {
      const z = F(get, "zus", "zus"), avs = F(get, "anamnese", "zeit") === "akut anhaltend (AVS)", out = [], zentral = [];
      const da = id => (punkt(get, id).sel || []).length > 0, seite = id => punkt(get, id).side;
      const kitZentral = avs && normal(get, "kit") && !normal(get, "spny");
      if (kitZentral) out.push(["AVS mit unauffälligem KIT: zentrales Zeichen (cMRT inkl. MRA/TOF?).", "nst"]);
      if (avs && normal(get, "spny")) out.push(["AVS ohne Spontannystagmus: HINTS dann nicht aussagekräftig.", "nst"]);
      const fehlt = [["kit", "KIT"], ["spny", "Spontannystagmus"], ["skew", "Skew"]].filter(([id]) => !da(id)).map(x => x[1]);
      const begonnen = z || Object.keys((get("nst") || {}).x || {}).length;   // nicht schon beim Anklicken von AVS melden
      if (avs && fehlt.length && begonnen) out.push([`AVS: HINTS unvollständig, es fehlt ${fehlt.join(", ")}.`, "nst"]);
      if (kitZentral) zentral.push("KIT unauffällig bei AVS");
      if (auff(get, "skew").length) zentral.push("Skew Deviation");
      if (auff(get, "spny").includes("brn")) zentral.push("Blickrichtungsnystagmus");
      if (auff(get, "spny").includes("vert")) zentral.push("vertikaler Nystagmus");
      const peripher = /Kein Hinweis auf zentrale Schwindelgenese/.test(z) ? "kein Hinweis auf zentrale Schwindelgenese" : (/(BPLS|Neuritis vestibularis)/.exec(z) || [])[1];
      if (peripher && zentral.length) out.push([`Zusfg „${peripher}“, aber zentrales Zeichen: ${zentral.join(", ")}.`, "zus"]);
      const neuro = [["db", "Doppelbilder/Sehstörung"], ["spr", "Sprechstörung"], ["schl", "Schluckstörung"], ["mot", "motorische Schwäche"], ["sens", "Gefühlsstörung"], ["ung", "Ungeschicklichkeit"], ["anf", "Krampfanfälle"]]
        .filter(([k]) => F(get, "anamnese", "bsym:" + k) === "ja").map(x => x[1]);
      if (/Kein Hinweis auf zentrale Schwindelgenese/.test(z) && neuro.length) out.push([`Zusfg „kein Hinweis auf zentrale Schwindelgenese“, aber bejaht: ${neuro.join(", ")}.`, "zus"]);
      // Seiten: Dix-Hallpike, Epley/Semont und posteriorer BPLS müssen zusammenpassen. Für den horizontalen Bogengang gilt das
      // nicht: Bei apogeotropem Nystagmus ist die Gegenseite betroffen, ein Hinweis wäre dort falscher Alarm.
      const dh = auff(get, "lag").includes("dh"), ls = SEITE[seite("lag")], andere = x => dh && ls && ls !== "beidseits" && ls !== x;
      const bpls = /BPLS des (posterioren|horizontalen) Bogengangs (rechts|links)/.exec(z);
      if (bpls && normal(get, "lag")) out.push(["Zusfg BPLS, aber Lagerungsproben negativ.", "zus"]);
      if (bpls && !da("lag")) out.push(["Zusfg BPLS, aber keine Lagerungsprobe dokumentiert.", "nst"]);
      if (bpls && bpls[1] === "posterioren" && andere(bpls[2])) out.push([`Zusfg BPLS ${bpls[2]}, aber Dix-Hallpike ${ls} positiv.`, "zus"]);
      const man = /(Epley|Semont)-Manöver (rechts|links)/.exec(F(get, "verlauf", "unt:befr"));
      if (man && andere(man[2])) out.push([`${man[1]}-Manöver ${man[2]}, aber Dix-Hallpike ${ls} positiv.`, "verlauf"]);
      const neu = (/Neuritis vestibularis (rechts|links)/.exec(z) || [])[1], ks = SEITE[seite("kit")];
      if (neu && normal(get, "kit")) out.push(["Zusfg Neuritis vestibularis, aber KIT unauffällig.", "zus"]);
      if (neu && auff(get, "kit").length && ks && ks !== neu) out.push([`Zusfg Neuritis vestibularis ${neu}, aber KIT ${ks} pathologisch.`, "zus"]);
      return out;
    },
    "nfa-lumbago"(get) {
      const s = F(get, "nst", "sensib"), z = F(get, "zus", "zus"), out = [], ja = k => bejaht(get, "anamnese", "rfl:" + k), A = k => F(get, "anamnese", k);
      if (ja("reit") && /Reithose frei/.test(s)) out.push(["Reithosenhypästhesie bejaht, aber im NST „Reithose frei“.", "nst"]);
      if (ja("bm") && /Miktio\/Defäkatio anamnestisch unauff/.test(s)) out.push(["Blasen-/Mastdarmstörung bejaht, aber im NST „Miktio/Defäkatio anamnestisch unauff.“", "nst"]);
      const w = [angabe(A("schw")) && "Schwäche", angabe(A("sens")) && "Sensibilitätsstörung", ja("reit") && "Reithosenhypästhesie", ja("bm") && "Blasen-/Mastdarmstörung"].filter(Boolean);
      if (/kein sensomotorisches Defizit/i.test(z) && w.length) out.push([`Zusfg „kein sensomotorisches Defizit“, aber angegeben: ${w.join(", ")}.`, "zus"]);
      return out;
    },
    "nfa-stroke"(get) {
      const v = vital(get), n = nihssSumme(get), out = [], A = k => F(get, "abcd2", "abcd2:" + k);
      const dapt = [/Loading/.test(F(get, "verlauf", "unt:ther")) && "Loading", /T-ASS 100 mg/.test(F(get, "proc", "proc")) && "DAPT"].filter(Boolean);
      if (dapt.length && n > 3) out.push([`${dapt.join(" und ")} gewählt, aber NIHSS ${n} (Schema: bis 3).`, "proc"]);
      if (F(get, "ki", "ki:bz") === "nein" && v.bz !== null && v.bz < GRENZE.bzLyse) out.push([`BZ ${komma(v.bz)} mg/dl, aber „BZ < 50 mg/dl“ verneint.`, "ki"]);
      if (A("b") === "0" && ((v.sys !== null && v.sys >= 140) || (v.dia !== null && v.dia >= 90))) out.push([`RR ${v.sys ?? "–"}/${v.dia ?? "–"}, aber ABCD2 Blutdruck 0.`, "abcd2"]);
      if (A("d2") === "0" && teile(F(get, "vg", "rf")).includes("DM")) out.push(["RF „DM“, aber ABCD2 Diabetes 0.", "abcd2"]);
      return out;
    },
    "nfa-tloc"(get, def) {
      const A = k => teile(F(get, "anamnese", k)), U = k => F(get, "ursache", k), out = [], name = nstNamen(def);
      const fokal = FOKAL.filter(id => name[id] && auff(get, id).length).map(id => name[id]);
      if (U("neuro:fokal") === "nein" && fokal.length) out.push([`Fokal-neurologische Defizite verneint, aber NST auffällig: ${liste(fokal)}.`, "ursache"]);
      if (A("trig").includes("Infekt") && U("neuro:fieber") === "nein") out.push(["Trigger „Infekt“, aber Fieber/Infekt verneint.", "ursache"]);
      if (A("reori").includes("sofort") && U("neuro:postikt") === "ja") out.push(["Reorientierung „sofort“, aber postiktale Desorientiertheit bejaht.", "ursache"]);
      if (A("reori").some(x => /^verzögert/.test(x)) && U("neuro:postikt") === "nein") out.push(["Reorientierung „verzögert“, aber postiktale Desorientiertheit verneint.", "ursache"]);
      [["Aura", "neuro:aura", "prodromale Aura"], ["Dyspnoe", "intern:dysp", "Dyspnoe"], ["Palpitationen", "intern:herz", "Herzrasen"]]
        .forEach(([p, k, w]) => { if (A("prod").includes(p) && U(k) === "nein") out.push([`Prodromi „${p}“, aber ${w} verneint.`, "ursache"]); });
      const pos = A("pos").find(x => x === "liegend" || x === "im Schlaf");
      if (pos && U("neuro:schlaf") === "nein") out.push([`Position „${pos}“, aber „Anfall schlafend, liegend“ verneint.`, "ursache"]);
      return out;
    },
    "nfa-bb"(get, def) {
      if (!/Befunde sind unauffällig/.test(F(get, "zus", "zus"))) return [];
      const f = def.modules.find(m => m.id === "befunde").fields[0], s = get("befunde");
      const a = f.o.filter(([k, , ch]) => s && s.on["bef:" + k] && F(get, "befunde", "bef:" + k) && !teile(F(get, "befunde", "bef:" + k)).every(t => (ch || []).includes(t))).map(o => o[1]);
      return a.length ? [[`Zusfg „Befunde unauffällig“, aber eigener Text bei: ${a.join(", ")}.`, "zus"]] : [];
    }
  };

  /* Alle Hinweise einer Seite: [{ t: Text, m: Abschnitt zum Hinspringen }], ohne Doppelte */
  function pruefen(def, get) {
    const roh = Object.values(allgemein).flatMap(fn => fn(get, def)).concat(seiten[def.id] ? seiten[def.id](get, def) : []);
    const gesehen = new Set();
    return roh.filter(([t]) => !gesehen.has(t) && gesehen.add(t)).map(([t, m]) => ({ t, m }));
  }

  /* ---------- Platzhalter im Brief: „[Datum]“, „[rechts/links]“, „House-Brackmann [ ]“ ---------- */
  function platzhalter(text) {
    const t = String(text || ""), z = {};
    for (const m of t.matchAll(/\[([^\[\]\n]{0,40})\]/g)) {
      const innen = m[1].trim(), davor = (/([^\s([]+)\s*$/.exec(t.slice(0, m.index)) || ["", ""])[1];   // leer: das Wort davor nennen
      const k = innen ? `[${innen}]` : `${davor} [ ]`.trim();
      z[k] = (z[k] || 0) + 1;
    }
    return Object.entries(z).map(([k, n]) => k + (n > 1 ? ` (${n}×)` : ""));
  }

  NMA.regeln = { GRENZE, MITARBEIT, nst, nihss, status, verneinen, vorgeschichte, pruefen, platzhalter, punktName, nihssSumme, NIHSS };
})(typeof window !== "undefined" ? window : globalThis);
