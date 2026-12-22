/* Neuromuskuläre Ambulanz: gemeinsamer Programmteil.
 *
 * Eine Seite wird mit NMA.page({...}) beschrieben und besteht aus Modulen:
 *   scale     Skala oder Messwerte: Felder (fields) und/oder Items mit Antwortoptionen (groups),
 *             die Funktion evaluate(s, u) liefert Ergebnis, Hinweise und Text für den Brief.
 *   checklist Checkliste mit Gruppen; abgehakte Punkte gehen in den Brief, offene werden angezeigt.
 *   snippets  Textbausteine, die per Klick in den Brief übernommen und vorher angepasst werden können.
 *   exam      Neurostatus: Befundzeilen (normal/auffällig, ggf. Seite) und Raster für Kraft (MRC) und Reflexe.
 *   links     Verweise auf andere Werkzeuge (kein Text).
 *
 * Konsultationsart: Module, Felder, Gruppen, Items und Textbausteine können mit
 * visit: "erst" (nur Erstvorstellung) oder visit: "verlauf" (nur Verlaufskontrolle) markiert werden.
 * Ohne Angabe erscheinen sie bei beiden. Zu Beginn wählt man die Konsultationsart.
 *
 * Es wird nichts gespeichert: Jeder Aufruf startet leer.
 */
(function (root) {
  "use strict";

  /* ---------- Hilfsfunktionen (auch für Daten-Dateien und Tests) ---------- */
  const u = {
    esc: x => String(x ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
    num(x) {
      if (x === undefined || x === null) return null;
      const s = String(x).trim().replace(",", ".");
      if (s === "" || isNaN(+s)) return null;
      return +s;
    },
    fmt(n, d = 1) {
      if (n === null || n === undefined || !isFinite(n)) return "–";
      return n.toFixed(d).replace(".", ",");
    },
    fmtD(iso) {
      if (!iso) return "";
      const p = String(iso).split("-");
      return p.length === 3 ? `${p[2]}.${p[1]}.${p[0]}` : iso;
    },
    today() {
      const d = new Date();
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    },
    /* Monate zwischen zwei ISO-Daten (Tage / 30,44), null bei ungültigen Daten */
    months(fromIso, toIso) {
      if (!fromIso || !toIso) return null;
      const a = Date.parse(fromIso + "T00:00:00Z"), b = Date.parse(toIso + "T00:00:00Z");
      if (isNaN(a) || isNaN(b)) return null;
      return (b - a) / 86400000 / 30.44;
    },
    join: (a, sep = ", ") => a.filter(x => x !== null && x !== undefined && x !== false && String(x).trim() !== "").join(sep),
    signed: (n, d = 0) => (n > 0 ? "+" : n < 0 ? "−" : "±") + u.fmt(Math.abs(n), d)
  };

  const NMA = root.NMA || {};
  NMA.u = u; NMA.defs = {}; NMA.data = NMA.data || {};
  root.NMA = NMA;
  /* ---------- Neurostatus: reine Textfunktionen (auch für Tests) ---------- */
  const SIDES = ["re", "li", "bds"];
  const REFLEX = [["0", "∅", "fehlend"], ["1", "↓", "abgeschwächt"], ["2", "N", "mittellebhaft"], ["3", "↑", "lebhaft"], ["4", "↑↑", "gesteigert"]];
  const MRC = ["0", "1", "2", "3", "4-", "4", "4+", "5"];
  const gridOpts = it => it.grid === "reflex" ? REFLEX : MRC.map(v => [v, v, v]);
  const gridNormal = it => it.grid === "reflex" ? "2" : "5";
  const cells = it => it.rows.flatMap(([id, , single]) => single ? [id] : [id + "_r", id + "_l"]);

  /* MRC-Summenscore (Kleyweg 1991): 6 Muskelgruppen beidseits, 0–5, max. 60; 4- und 4+ zählen als 4 */
  function mrcSum(it, g) {
    const rows = it.rows.filter(r => r[3]);
    if (rows.length !== 6) return null;
    const vals = rows.flatMap(([id]) => [g[id + "_r"], g[id + "_l"]]);
    const complete = vals.every(v => v !== undefined);
    return { complete, sum: vals.reduce((a, v) => a + (v === undefined ? 0 : parseInt(v, 10)), 0) };
  }

  function sidePhrase(r, l) {
    if (r !== undefined && l !== undefined && r === l) return { both: true, v: r };
    return { both: false, r, l };
  }

  function gridText(it, g) {
    const filled = cells(it).filter(c => g[c] !== undefined);
    if (!filled.length) return null;
    const N = gridNormal(it);
    const name = v => it.grid === "reflex" ? REFLEX.find(o => o[0] === v)[2] : v;
    const abn = [];
    it.rows.forEach(([id, lab, single]) => {
      if (single) { if (g[id] !== undefined && g[id] !== N) abn.push(`${lab} ${name(g[id])}`); return; }
      const r = g[id + "_r"], l = g[id + "_l"];
      const ra = r !== undefined && r !== N, la = l !== undefined && l !== N;
      if (!ra && !la) return;
      const p = sidePhrase(r, l);
      // Kraft: nur die auffällige Seite; Reflexe: beide Seiten (Seitendifferenz ist relevant)
      const showR = it.grid === "mrc" ? ra : r !== undefined, showL = it.grid === "mrc" ? la : l !== undefined;
      abn.push(p.both ? `${lab} bds ${name(r)}` : `${lab} ${u.join([showR && `re ${name(r)}`, showL && `li ${name(l)}`])}`);
    });
    const allFilled = filled.length === cells(it).length;
    let t;
    if (it.grid === "mrc") {
      t = abn.length ? `${abn.join("; ")}${abn.length < it.rows.length ? "; übrige geprüfte Muskelgruppen 5/5" : ""}` : "5/5 in allen geprüften Muskelgruppen";
      const ms = mrcSum(it, g);
      if (ms && ms.complete) t += `; MRC-Summenscore ${ms.sum}/60`;
    } else {
      t = abn.length ? `${abn.join("; ")}${abn.length < it.rows.length ? "; übrige mittellebhaft" : ""}` : (allFilled ? "seitengleich mittellebhaft" : "mittellebhaft");
    }
    return `${it.tl || it.l}${it.grid === "reflex" ? " " : ": "}${t}`;
  }

  function examItemText(it, s) {
    if (it.grid) return gridText(it, s.g[it.id] || {});
    const x = s.x[it.id];
    if (!x || !x.sel || !x.sel.length) return null;
    const abn = x.sel.filter(v => v !== "n");
    if (!abn.length) return it.norm || `${it.l} unauffällig`;
    const labs = abn.map(v => { const o = it.o.find(o => o[0] === v); return o ? (o[2] || o[1]) : v; });
    const side = it.side && x.side ? (x.side === "bds" ? " beidseits" : x.side === "re" ? " rechts" : " links") : "";
    const note = (x.note || "").trim();
    return `${it.tl || it.l}: ${labs.join(", ")}${side}${note ? ` (${note})` : ""}`;
  }

  /* ----- Briefstil (style: "brief"): Zeilen wie im Arztbrief, z. B. „OE: … Kraft: Schulterabduktion: rechts KG5, links KG5.“ ----- */
  const REFLEX_KURZ = { "0": "erloschen", "1": "abgeschw.", "2": "mlh.", "3": "lebh.", "4": "gesteigert" };
  const SIDE_KURZ = { re: "re.", li: "li.", bds: "bds." };
  const listDe = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " und " + a[a.length - 1];
  const endDot = t => /[.!?:]$/.test(t) ? t : t + ".";

  function briefGrid(it, g) {
    if (it.grid === "mrc") {
      const parts = it.rows.map(([id, lab, single]) => {
        if (single) return g[id] !== undefined ? `${lab}: KG${g[id]}` : null;
        const r = g[id + "_r"], l = g[id + "_l"];
        if (r === undefined && l === undefined) return null;
        return `${lab}: ${u.join([r !== undefined && "rechts KG" + r, l !== undefined && "links KG" + l])}`;
      }).filter(Boolean);
      return parts.length ? "Kraft: " + parts.join(". ") : null;
    }
    // Reflexe: gleiche Befunde zusammenfassen („TSR, BSR und RPR bds. mlh.“)
    const groups = [];
    it.rows.forEach(([id, lab]) => {
      const r = g[id + "_r"], l = g[id + "_l"];
      if (r === undefined && l === undefined) return;
      const v = r !== undefined && r === l ? "bds. " + REFLEX_KURZ[r]
        : u.join([r !== undefined && "re. " + REFLEX_KURZ[r], l !== undefined && "li. " + REFLEX_KURZ[l]]);
      const grp = groups.find(x => x.v === v);
      if (grp) grp.names.push(lab); else groups.push({ v, names: [lab] });
    });
    return groups.length ? groups.map(x => `${listDe(x.names)} ${x.v}`).join(", ") : null;
  }

  function briefItem(it, x) {
    if (it.grid) return briefGrid(it, x || {});
    if (!x || !x.sel || !x.sel.length) return null;
    const note = (x.note || "").trim();
    const abn = x.sel.filter(v => v !== "n");
    let t;
    if (!abn.length) t = it.norm;
    else {
      const labs = abn.map(v => { const o = it.o.find(o => o[0] === v); return o ? (o[2] || o[1]) : v; }).join(", ");
      const side = it.side && x.side ? SIDE_KURZ[x.side] : "";
      const tpl = it.abn || "{}";
      t = tpl.replace("{}", labs);
      t = tpl.includes("{s}") ? t.replace("{s}", side) : (side ? t + " " + side : t);
      t = t.replace(/\s+/g, " ").trim();
    }
    return t + (note ? ` (${note})` : "");
  }

  /* MRC-Summenscore über mehrere Kraftraster (z. B. OE und UE): die mit ● markierten Zeilen */
  function mrcSumOf(it, groups, gAll) {
    const rows = [];
    groups.forEach(gr => gr.items.forEach(x => {
      if (x.grid === "mrc" && it.sumOf.includes(x.id)) x.rows.filter(r => r[3]).forEach(r => rows.push([x.id, r[0], r[1]]));
    }));
    const vals = rows.flatMap(([gid, id]) => [((gAll[gid] || {})[id + "_r"]), ((gAll[gid] || {})[id + "_l"])]);
    const done = vals.filter(v => v !== undefined).length;
    return { rows, complete: rows.length === 6 && done === 12, done, sum: vals.reduce((a, v) => a + (v === undefined ? 0 : parseInt(v, 10)), 0) };
  }

  /* groups: sichtbare Gruppen; s: Modulzustand. Liefert die Zeilen des Status */
  /* g.join (z. B. ", "): Befunde einer Zeile durch Komma getrennt, Punkt am Zeilenende; it.br: davor neuer Satz.
     Ohne g.prefix beginnt die Zeile mit Großbuchstaben. */
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  function briefLines(groups, s) {
    return groups.map(g => {
      const parts = g.items.map(it => {
        if (it.sumOf) { const r = mrcSumOf(it, groups, s.g); return r.complete ? { it, t: `MRC-Summenscore: ${r.sum}/60` } : null; }
        const t = briefItem(it, it.grid ? s.g[it.id] : s.x[it.id]);
        return t ? { it, t } : null;
      }).filter(Boolean);
      if (!parts.length) return null;
      let body;
      if (g.join) {
        body = parts.map((p, i) => i === 0 ? p.t : p.it.br ? ". " + cap(p.t) : g.join + p.t).join("").replace(/\.\. /g, ". ");
        body = endDot(g.prefix ? body : cap(body));
      } else body = parts.map(x => endDot(x.t)).join(" ");
      return (g.prefix ? g.prefix + ": " : "") + body;
    }).filter(Boolean);
  }

  NMA.exam = { mrcSum, mrcSumOf, gridText, examItemText, briefGrid, briefItem, briefLines, REFLEX, MRC };

  /* ---------- Formular: Brieftext (reine Funktion, auch für Tests) ---------- */
  // vals: kleine Zahlenfelder, im Brief „RR 160/90 mmHg, HF 88/min, …“ (pair: zwei Werte mit „/“, sep: Abstand zur Einheit)
  function valsText(f, s) {
    return u.join((f.vals || []).map(c => {
      const a = (s.f[`${f.id}:${c.k}`] || "").trim(), b = c.pair ? (s.f[`${f.id}:${c.k}2`] || "").trim() : "";
      if (!a && !b) return null;
      return `${c.l} ${a}${b ? "/" + b : ""}${c.sep ?? " "}${c.unit}`;
    }));
  }

  /* ja/nein-Abfrage im Brief: je Gruppe „A, B und C verneint.“ / „D angegeben.“ */
  function ynText(f, s) {
    const und = a => a.length > 1 ? a.slice(0, -1).join(", ") + " und " + a[a.length - 1] : a[0];
    const v = k => s.f[`${f.id}:${k}`];
    if (!f.groups.some(g => g.items.some(([k]) => v(k)))) return "";
    const out = [];
    f.groups.forEach(g => {
      const ja = g.items.filter(([k]) => v(k) === "ja"), nein = g.items.filter(([k]) => v(k) === "nein");
      const w = it => it[2] || it[1];   // [Schlüssel, Knopfname, Wort im Brief]
      // g.nein: eigener Satz, wenn alle Punkte der Gruppe verneint sind (z. B. „Kein Fieber/Infekt/Trauma.“)
      if (g.nein && nein.length === g.items.length) out.push(g.nein);
      else if (nein.length) { const t = und(nein.map(w)); out.push(t.charAt(0).toUpperCase() + t.slice(1) + " verneint."); }
      if (ja.length) { const t = und(ja.map(w)); out.push(g.ja ? g.ja.replace("{}", t) : t.charAt(0).toUpperCase() + t.slice(1) + " angegeben."); }   // g.ja: eigener Satz
    });
    // Offenes steht nur als Hinweis auf der Seite, nicht im Brief (Wunsch des Nutzers)
    return out.join("\n");
  }

  /* Punktwert aus Teilen: „GCS: 15 (Eyes 4/Verbal 5/Motor 6)“; unvollständig ohne Summe.
   * kurz (z. B. NIHSS): nur wenn alle Teile erhoben sind, Summe plus auffällige Teile („4 (Sprache 2, Arm links 2)“) */
  function sumText(f, s) {
    const got = f.parts.map(p => [p, s.f[`${f.id}:${p.k}`]]).filter(x => x[1]);
    const all = got.length === f.parts.length, total = got.reduce((a, x) => a + +x[1], 0);
    if (f.kurz) {
      if (!all) return "";
      const auff = got.filter(x => +x[1] > 0);
      return String(total) + (auff.length ? ` (${auff.map(([p, x]) => `${p.tl || p.l} ${x}`).join(", ")})` : "");
    }
    return got.length ? (all ? total + " " : "") + `(${got.map(([p, x]) => `${p.l} ${x}`).join("/")})` : "";
  }

  function formTextOf(m, s, visFn = () => true, get = () => undefined) {   // get(id): Zustand anderer Abschnitte
    const out = [];
    const col = m.colon === false ? "" : ":";   // colon: false = Überschriften ohne Doppelpunkt („Eigenanamnese“ ↵ Text)
    let chain = false, lastId = null, lastHead = null;
    m.fields.filter(visFn).forEach(f => {
      if (f.silent) return;   // nur Eingabe, steht über ein anderes Feld (text) im Brief
      if (f.collapsible && !s.on["open:" + f.id]) return;
      if (f.type === "picks") {
        const sub = f.o.filter(([k]) => s.on[f.id + ":" + k] && (s.f[f.id + ":" + k] || "").trim())
          .map(([k, l]) => f.line !== undefined ? `${f.line}${l}: ${s.f[f.id + ":" + k].trim()}` : `${l}:\n${s.f[f.id + ":" + k].trim()}`);   // line: „> vBGA: unauffällig“
        if (sub.length) out.push(`${f.tl || f.l}${col}\n${sub.join("\n")}`);
        return;
      }
      if (f.type === "meds") {
        const rows = (s.list[f.id] || []).filter(r => r.name.trim()).map(r => {
          const sig = r.sig === "Sonstiges" ? (r.free || "").trim() : r.sig;
          return r.name.trim() + (sig ? " " + sig : "");
        });
        if (rows.length) out.push(`${f.tl || f.l}:\n${rows.join("\n")}`);
        return;
      }
      if (f.type === "toggle" && !s.on[f.id]) return;
      let v = (s.f[f.id] || "").trim();
      if (f.type === "toggle" && f.tpl && !v) v = " ";   // eingeschaltet, aber ohne Text: nur der Satzteil
      // text: Brieftext aus mehreren Feldern berechnen (z. B. VII-Befund)
      if (f.text) v = (f.text(s, get) || "").trim();
      // sum: Punktwert aus Teilen, z. B. „GCS: 15 (Eyes 4/Verbal 5/Motor 6)“; unvollständig ohne Summe
      if (f.type === "sum") v = sumText(f, s);
      // lastChip: feste Zeile immer am Ende
      if (f.lastChip && !s.on["nolast:" + f.id]) v = (v ? v + "\n" : "") + (f.chipPrefix ?? "- ") + f.lastChip[1];
      // vals: Zahlenfelder (Vitalwerte) in Klammern hinter dem Text („stabil (RR 160/90 mmHg, HF 88/min)“)
      if (f.vals) { const w = valsText(f, s); if (w) v = v ? `${v} (${w})` : w; }
      if (!v) return;
      // tpl: Auswahl als Satzteil („Pat. kommt {}“); attach: an die vorige Angabe anhängen
      if (f.tpl || f.attach) {
        const t = (f.tpl || "{}").replace("{}", v).replace(/\s+/g, " ").trim();
        // attach: an den Satz der vorigen Auswahl anhängen („Pat. kommt gehend mit Rettung in Begleitung …“)
        if (f.attach && chain) out[out.length - 1] = out[out.length - 1].replace(/\.$/, "") + " " + t + ".";
        else out.push((f.alone ? f.alone.replace("{}", t) : t) + ".");
        chain = true; lastId = f.id; lastHead = null;
        return;
      }
      chain = false;
      const label = f.tl || f.l;
      // head: Zeilen gesammelt unter einer Überschrift („A:“ ↵ Text ↵ „Onset: akut“ ↵ „Dauer: …“)
      if (f.head) {
        const line = f.nolabel ? v : `${label}: ${v}`;
        if (lastHead === f.head && out.length) out[out.length - 1] += "\n" + line; else out.push(`${f.head}${col}\n${line}`);
        lastHead = f.head; lastId = f.id;
        return;
      }
      lastHead = null;
      // tight: direkt unter die vorige Angabe, wenn diese ausgefüllt ist (z. B. GCS unter „Pat. wach.“)
      if (f.tight && lastId === f.tight && out.length) { out[out.length - 1] += `\n${label}: ${v}`; lastId = f.id; return; }
      // joinPrev: in dieselbe Zeile wie die vorige Angabe („Leitsymptom: Schwindel, Onset vor drei Tagen“)
      if (f.joinPrev && lastId === f.joinPrev && out.length) { out[out.length - 1] += `, ${f.tl || f.l} ${v}`; lastId = f.id; return; }
      lastId = f.id;
      // Im Brief steht jede Überschrift in einer eigenen Zeile, der Text beginnt darunter (inline: „FK: keine“)
      const t = f.nolabel ? v : f.inline || f.type === "choice" ? `${f.tl || f.l}: ${v}` : `${f.tl || f.l}${col}\n${v}`;
      // nolabel: direkt unter den vorigen Absatz (z. B. Differenzialdiagnosen unter die Anamnese)
      if (f.nolabel && out.length) out[out.length - 1] += "\n" + t; else out.push(t);
    });
    // tight: Angaben ohne Leerzeile untereinander
    return out.join(m.tight ? "\n" : "\n\n");
  }
  NMA.form = { text: formTextOf, valsText, ynText, sumText };

  /* ---------- Vorbrief: einen früheren Brief dieser Seiten zurücklesen ----------
   * Liest das feste Ausgabeformat der Seiten: „ALSFRSR vom …“, „MRC-Sum am …“, Medikamentenliste,
   * frühere Erkrankungen, Familien- und Sozialanamnese. Es wird nichts gespeichert. */
  const VB_LABELS = ["Anamnese", "Frühere Erkrankungen", "Medikamente", "Familienanamnese", "Sozialanamnese", "Vegetativum", "Vorliegende Befunde",
    "Neurologischer Status", "Scores", "Messwerte", "Befunde", "Zusammenfassung", "Procedere"];
  const isoOf = (d, m, y) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  function vbSections(t) {
    const hits = [];
    VB_LABELS.forEach(l => {
      const re = new RegExp("(^|\\n)[ \\t]*" + l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?:[ \\t]*\\([^)\\n]*\\))?[ \\t]*:", "g");
      let m;
      while ((m = re.exec(t))) hits.push({ l, start: m.index + m[1].length, end: m.index + m[0].length });
    });
    hits.sort((a, b) => a.start - b.start);
    const out = {};
    hits.forEach((h, i) => {
      const next = i + 1 < hits.length ? hits[i + 1].start : t.length;
      let body = t.slice(h.end, next);
      const blank = body.search(/\n[ \t]*\n/);          // Abschnitt endet an der nächsten Leerzeile
      if (blank >= 0) body = body.slice(0, blank);
      if (!(h.l in out)) out[h.l] = body.trim();
    });
    return out;
  }

  function parseVorbrief(text, sigs) {
    const t = String(text || "").replace(/\r\n?/g, "\n");
    const out = { alsfrs: [], mrc: [], meds: [], vorerk: "", fam: "", sozial: "" };
    let m;
    // ALSFRS-R: alle Zeilen („ALSFRSR vom 12.03.2026: 43 Punkte (2-2-3-…)“), je Datum eine, ältester zuerst
    const reA = /ALSFRS-?R\s*vom\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*:\s*(\d{1,2})\s*Punkte(?:\s*\(\s*([0-4](?:\s*-\s*[0-4]){11})\s*\))?/gi;
    while ((m = reA.exec(t))) {
      const date = isoOf(m[1], m[2], m[3]), total = +m[4];
      if (total > 48) continue;
      const items = m[5] ? m[5].split("-").map(x => +x.trim()) : null;
      const old = out.alsfrs.find(x => x.date === date);
      if (!old) out.alsfrs.push({ date, total, items });
      else if (!old.items && items) { old.items = items; old.total = total; }
    }
    out.alsfrs.sort((a, b) => a.date.localeCompare(b.date));
    // MRC-Sum: alle Werte (Zeilen „MRC-Sum am …: 57/60“ und ältere „Vorwerte: 60/60 am …“), ältester zuerst
    const seen = {};
    const add = (v, d, mo, y) => { const date = isoOf(d, mo, y); if (!seen[date] && +v <= 60) { seen[date] = true; out.mrc.push({ v: +v, date }); } };
    const reM = /MRC-Sum(?:menscore)?\s*(?:am|vom)\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*:\s*(\d{1,2})\s*\/\s*60/gi;
    while ((m = reM.exec(t))) add(m[4], m[1], m[2], m[3]);
    const reV = /(\d{1,2})\s*\/\s*60\s*(?:am|vom)\s*(\d{1,2})\.(\d{1,2})\.(\d{4})/gi;
    while ((m = reV.exec(t))) add(m[1], m[2], m[3], m[4]);
    out.mrc.sort((a, b) => a.date.localeCompare(b.date));
    // Abschnitte
    const sec = vbSections(t);
    out.vorerk = sec["Frühere Erkrankungen"] || "";
    out.fam = sec["Familienanamnese"] || "";
    out.sozial = sec["Sozialanamnese"] || "";
    // Medikamente: je Zeile „Name Dosis Signatur“
    if (sec["Medikamente"]) {
      let lines = sec["Medikamente"].split("\n").map(x => x.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
      if (lines.length === 1 && lines[0].includes(";")) lines = lines[0].split(";").map(x => x.trim()).filter(Boolean);
      const known = (sigs || []).filter(x => x !== "Sonstiges").slice().sort((a, b) => b.length - a.length);
      out.meds = lines.map(line => {
        const sig = known.find(k => line === k || line.endsWith(" " + k));
        return sig ? { name: line.slice(0, line.length - sig.length).trim(), sig } : { name: line, sig: "" };
      }).filter(r => r.name);
    }
    return out;
  }
  NMA.vorbrief = { parse: parseVorbrief, sections: vbSections };

  if (typeof document === "undefined") return; // Node (Tests): nur Hilfsfunktionen

  /* ---------- Zustand ---------- */
  let DEF = null, ST = {}, INC = {}, appendOpen = false, VISIT = null;
  const blank = m => ({ f: {}, i: {}, c: {}, na: {}, v: {}, on: {}, txt: {}, x: {}, g: {}, list: {}, exp: {}, note: {} });
  let DIRTY = false, COMPACT = true, TAB = "brief";   // Kompaktansicht des Neurostatus ist Standard   // DIRTY: es gibt Eingaben (Nachfrage vor dem Verlassen der Seite)
  const mod = id => DEF.modules.find(m => m.id === id);
  const vis = x => !x.visit || !VISIT || x.visit === VISIT;
  /* sichtbare Module, ggf. je Konsultationsart in eigener Reihenfolge (def.order) */
  const MODS = () => {
    const a = DEF.modules.filter(vis), o = DEF.order && (DEF.order[VISIT] || DEF.order.alle);
    if (!o) return a;
    const ix = m => { const i = o.indexOf(m.id); return i < 0 ? 999 : i; };
    return a.slice().sort((x, y) => ix(x) - ix(y));
  };
  const VISITS = { erst: "Erstvorstellung", verlauf: "Verlaufskontrolle" };

  /* ---------- Rendering ---------- */
  const KIND = { scale: "Skala", checklist: "Checkliste", snippets: "Textbausteine", links: "Weitere Werkzeuge", exam: "Befund", form: "Anamnese" };

  function fieldHTML(m, f) {
    const s = ST[m.id], val = s.f[f.id] ?? "";
    const key = `${m.id}|f|${f.id}`;
    if (f.type === "rows") {
      // Liste mit beliebig vielen Zeilen (z. B. frühere Scores: Wert und Datum)
      const list = s.list[f.id] || [];
      const rows = list.map((r, i) => `<div class="row-line">${f.cols.map(c => `<span class="row-cell${c.type === "date" ? " d" : c.type === "num" ? " n" : ""}"><input type="${c.type === "date" ? "date" : "text"}"${c.type === "num" ? ' inputmode="decimal"' : ""} data-m="${m.id}" data-row="${f.id}" data-idx="${i}" data-rf="${c.k}" data-key="${m.id}|row|${f.id}|${i}|${c.k}" value="${u.esc(r[c.k] || "")}" placeholder="${u.esc(c.ph || "")}" aria-label="${u.esc(c.label || f.label)} ${i + 1}">${c.unit ? `<span>${u.esc(c.unit)}</span>` : ""}</span>`).join("")}
        <button type="button" class="btn small" data-act="rowdel" data-m="${m.id}" data-i="${f.id}" data-idx="${i}" aria-label="Zeile ${i + 1} entfernen">×</button></div>`).join("");
      return `<div class="f span"><span class="lab">${u.esc(f.label)}</span>${rows}
        <span><button type="button" class="btn small" data-act="rowadd" data-m="${m.id}" data-i="${f.id}" data-key="${m.id}|rowadd|${f.id}">${u.esc(f.addLabel || "+ Zeile")}</button>${f.hint ? ` <span class="hint">${u.esc(f.hint)}</span>` : ""}</span></div>`;
    }
    let ctl;
    if (f.type === "flag") {
      ctl = `<span class="seg" role="group" aria-label="${u.esc(f.label)}"><button type="button" data-act="seg" data-m="${m.id}" data-f="${f.id}" data-v="ja" data-key="${key}|ja" aria-pressed="${val === "ja"}">${val === "ja" ? "✓ " : "+ "}${u.esc(f.flagLabel || f.label)}</button></span>`;
    } else if (f.type === "choice") {
      ctl = `<span class="seg" role="group" aria-label="${u.esc(f.label)}">${f.o.map(o =>
        `<button type="button" data-act="seg" data-m="${m.id}" data-f="${f.id}" data-v="${u.esc(o)}" data-key="${key}|${u.esc(o)}" aria-pressed="${val === o}">${u.esc(o)}</button>`).join("")}</span>`;
    } else {
      const type = f.type === "date" ? "date" : "text";
      const im = f.type === "num" ? ' inputmode="decimal"' : "";
      const input = `<input id="${key}" type="${type}"${im} data-m="${m.id}" data-f="${f.id}" data-key="${key}" value="${u.esc(val)}" placeholder="${u.esc(f.ph || "")}">`;
      ctl = f.unit ? `<span class="unit">${input}<span>${u.esc(f.unit)}</span></span>` : input;
    }
    return `<div class="f"><label for="${key}">${f.type === "flag" ? "&nbsp;" : u.esc(f.label)}</label>${ctl}${f.hint ? `<span class="hint">${u.esc(f.hint)}</span>` : ""}</div>`;
  }

  function itemHTML(m, it) {
    const s = ST[m.id], v = s.i[it.id];
    const has = v !== undefined;
    if (has && !s.exp[it.id]) {
      // beantwortet: eine Zeile mit der gewählten Antwort, Klick klappt die Auswahl wieder auf
      const lab = (it.options.find(o => o[0] === v) || [, ""])[1];
      return `<div class="item done folded"><button type="button" class="item-head item-fold" data-act="iexp" data-m="${m.id}" data-i="${it.id}" data-key="${m.id}|exp|${it.id}" aria-expanded="false" title="Antwort ändern">
        <span>${u.esc(it.label)}</span><span class="fold-txt">${u.esc(lab)}</span><span class="val">${v}</span></button></div>`;
    }
    return `<div class="item${has ? " done" : ""}">
      <div class="item-head"><span>${u.esc(it.label)}</span><span class="val">${has ? v : "–"}</span></div>
      <div class="opts" role="group" aria-label="${u.esc(it.label)}">${it.options.map(([val, lab]) =>
        `<button type="button" class="opt" data-act="opt" data-m="${m.id}" data-i="${it.id}" data-v="${val}" data-key="${m.id}|i|${it.id}|${val}" aria-pressed="${v === val}"><span class="sc">${val}</span><span>${u.esc(lab)}</span></button>`).join("")}</div>
    </div>`;
  }

  function evalScale(m) {
    if (!m.evaluate) return null;
    try { ST[m.id].visit = VISIT; return m.evaluate(ST[m.id], u, { state: id => ST[id], groups: id => examGroups(mod(id)) }); } catch (e) { console.error(e); return { headline: "Fehler bei der Auswertung", rows: [], flags: [], text: "" }; }
  }

  function resultHTML(m) {
    const r = evalScale(m);
    if (!r) return "";
    return `${r.headline ? `<div class="big">${r.headline}</div>` : ""}
      ${(r.rows || []).map(x => `<div class="rrow"><span class="rl">${u.esc(x.l)}</span><span class="rv">${x.v}${x.n ? `<span class="rn">${u.esc(x.n)}</span>` : ""}</span></div>`).join("")}
      ${(r.flags || []).map(f => `<span class="flag">${u.esc(f)}</span>`).join("")}`;
  }

  function scaleBody(m) {
    const s = ST[m.id];
    let h = m.intro ? `<p class="m-intro">${m.intro}</p>` : "";
    const shown = f => vis(f) && (!f.show || f.show(s));
    if (m.fieldRows) h += m.fieldRows.map(ids => `<div class="fields f-row">${ids.map(id => m.fields.find(f => f.id === id)).filter(f => f && shown(f)).map(f => fieldHTML(m, f)).join("")}</div>`).join("");
    else if (m.fields && m.fields.length) h += `<div class="fields${m.compactFields ? " compact-f" : ""}">${m.fields.filter(shown).map(f => fieldHTML(m, f)).join("")}</div>`;
    if (m.groups) {
      if (m.tools !== false) h += `<div class="m-tools"><button type="button" class="btn small" data-act="max" data-m="${m.id}">Leere Items auf Normalwert</button><button type="button" class="btn small" data-act="clear" data-m="${m.id}">Skala leeren</button></div>`;
      h += `<div class="${m.compact ? "compact" : ""}">` + m.groups.filter(vis).map(g => {
        const items = g.items.filter(it => vis(it) && (!it.show || it.show(s)));
        const vals = items.map(it => s.i[it.id]).filter(v => v !== undefined);
        const max = items.reduce((a, it) => a + Math.max(...it.options.map(o => o[0])), 0);
        const gsum = g.sum && vals.length ? `<span class="gsum">${vals.reduce((a, b) => a + b, 0)}/${max}</span>` : "";
        return (g.title ? `<div class="group-title"><span>${u.esc(g.title)}</span>${gsum}</div>` : "") + items.map(it => itemHTML(m, it)).join("");
      }).join("") + `</div>`;
    }
    h += `<div class="result" data-result="${m.id}">${resultHTML(m)}</div>`;
    return h;
  }

  /* sichtbare Gruppen mit sichtbaren Items */
  const clGroups = m => m.groups.filter(vis).map(g => ({ ...g, items: g.items.filter(vis) })).filter(g => g.items.length);

  function checklistBody(m) {
    const s = ST[m.id];
    let h = m.intro ? `<p class="m-intro">${m.intro}</p>` : "";
    h += clGroups(m).map(g => {
      const done = g.items.filter(it => s.c[it.id] || s.na[it.id]).length;
      return `<div class="cl-group"><h3><span>${u.esc(g.title)}</span><span class="cnt">${done}/${g.items.length}</span></h3><ul class="cl">${g.items.map(it => {
        const on = !!s.c[it.id], na = !!s.na[it.id];
        const key = `${m.id}|c|${it.id}`;
        return `<li class="ci${on ? " on" : ""}${na ? " na" : ""}" id="ci-${m.id}-${it.id}">
          <div class="ci-row"><button type="button" class="chk" data-act="chk" data-m="${m.id}" data-i="${it.id}" data-key="${key}" aria-pressed="${on}"><span class="box">${on ? "✓" : ""}</span><span>${u.esc(it.l)}${it.flag ? `<span class="tag">${u.esc(it.flag)}</span>` : ""}${it.d ? `<span class="d">${u.esc(it.d)}</span>` : ""}</span></button>
          <button type="button" class="na-btn" data-act="na" data-m="${m.id}" data-i="${it.id}" data-key="${key}|na" aria-pressed="${na}" title="Trifft nicht zu / nicht relevant">n. r.</button></div>
          ${it.inp && on ? `<input type="text" data-m="${m.id}" data-ci="${it.id}" data-key="${key}|v" value="${u.esc(s.v[it.id] ?? "")}" placeholder="${u.esc(it.inp)}" aria-label="${u.esc(it.l)}: ${u.esc(it.inp)}">` : ""}
        </li>`;
      }).join("")}</ul></div>`;
    }).join("");
    return h;
  }

  function snippetsBody(m) {
    const s = ST[m.id];
    let h = m.intro ? `<p class="m-intro">${m.intro}</p>` : "";
    h += `<div class="snips">${m.items.filter(vis).map(it => {
      const on = !!s.on[it.id];
      const txt = s.txt[it.id] ?? it.text;
      return `<div class="snip${on ? " on" : ""}"><div class="snip-head"><b>${u.esc(it.title)}</b>
        <button type="button" class="btn small${on ? " primary" : ""}" data-act="snip" data-m="${m.id}" data-i="${it.id}" data-key="${m.id}|s|${it.id}" aria-pressed="${on}">${on ? "Im Brief ✓" : "In den Brief"}</button></div>
        ${on ? `<textarea rows="${Math.min(10, Math.max(3, Math.ceil(txt.length / 70)))}" data-m="${m.id}" data-si="${it.id}" data-key="${m.id}|s|${it.id}|t" aria-label="${u.esc(it.title)}">${u.esc(txt)}</textarea>` : ""}
      </div>`;
    }).join("")}</div>`;
    return h;
  }

  function linksBody(m) {
    return `<div class="links">${m.items.map(l => `<a class="lk" href="${u.esc(l.href)}"><b>${u.esc(l.title)}</b><span>${u.esc(l.desc || "")}</span></a>`).join("")}</div>`;
  }

  /* ---------- Neurostatus ---------- */
  const examGroups = m => m.groups.filter(vis).map(g => ({ ...g, items: g.items.filter(vis) })).filter(g => g.items.length);
  function examItemHTML(m, it) {
    const s = ST[m.id];
    if (it.sumOf) {
      const r = mrcSumOf(it, examGroups(m), s.g);
      return `<div class="ex-row${r.complete ? " ok" : ""}"><span class="ex-l">${u.esc(it.l)}</span><span class="ex-o">${r.complete
        ? `<b class="gsum">${r.sum}/60</b>`
        : `<span class="hint">wird berechnet, sobald die 6 mit ● markierten Muskelgruppen beidseits erhoben sind (${r.done}/12): ${u.esc(r.rows.map(x => x[2]).join(", "))}</span>`}</span></div>`;
    }
    if (it.grid) {
      const g = s.g[it.id] || {};
      const opts = gridOpts(it);
      const btns = cell => `<span class="gbtns">${opts.map(([v, sym, lab]) =>
        `<button type="button" class="gb${v === gridNormal(it) ? " nrm" : ""}" data-act="grid" data-m="${m.id}" data-i="${it.id}" data-c="${cell}" data-v="${v}" data-key="${m.id}|g|${it.id}|${cell}|${v}" aria-pressed="${g[cell] === v}" title="${u.esc(lab)}">${u.esc(sym)}</button>`).join("")}</span>`;
      const rows = it.rows.map(([id, lab, single, sum]) => `<tr><th scope="row">${u.esc(lab)}${sum ? ' <span class="hint" title="MRC-Summenscore">●</span>' : ""}</th>${single ? `<td${it.rows.every(r => r[2]) ? "" : ' colspan="2"'}>${btns(id)}</td>` : `<td>${btns(id + "_r")}</td><td>${btns(id + "_l")}</td>`}</tr>`).join("");
      const r = it.grid === "mrc" ? mrcSum(it, g) : null;
      return `<div class="ex-grid"><div class="ex-gh"><b>${u.esc(it.l)}</b>${r && r.complete ? `<span class="gsum">MRC-Summenscore ${r.sum}/60</span>` : it.grid === "mrc" && it.rows.some(x => x[3]) ? `<span class="hint">● = MRC-Sum</span>` : ""}</div>
        <div class="tbl-scroll"><table class="grid"><thead><tr><th></th>${it.rows.every(r => r[2]) ? "<th></th>" : "<th>rechts</th><th>links</th>"}</tr></thead><tbody>${rows}</tbody></table></div>
        ${it.grid === "reflex" ? `<p class="hint">∅ fehlend · ↓ abgeschwächt · N mittellebhaft · ↑ lebhaft · ↑↑ gesteigert/verbreitert</p>` : ""}</div>`;
    }
    const x = s.x[it.id] || { sel: [] };
    const sel = x.sel || [];
    const abn = sel.filter(v => v !== "n");
    const key = `${m.id}|x|${it.id}`;
    return `<div class="ex-row${sel.length ? (abn.length ? " abn" : " ok") : ""}">
      <span class="ex-l">${u.esc(it.l)}${it.d ? `<span class="d">${u.esc(it.d)}</span>` : ""}</span>
      <span class="ex-o">
        <button type="button" class="chip nrm" data-act="ex" data-m="${m.id}" data-i="${it.id}" data-v="n" data-key="${key}|n" aria-pressed="${sel.includes("n")}">${u.esc(it.nl || "unauffällig")}</button>
        ${it.o.map(([v, lab]) => `<button type="button" class="chip" data-act="ex" data-m="${m.id}" data-i="${it.id}" data-v="${u.esc(v)}" data-key="${key}|${u.esc(v)}" aria-pressed="${sel.includes(v)}">${u.esc(lab)}</button>`).join("")}
        ${COMPACT && sel.length && !x.note && !s.note[it.id] ? `<button type="button" class="note-btn" data-act="exnote" data-m="${m.id}" data-i="${it.id}" data-key="${key}|nb" title="Ergänzung hinzufügen" aria-label="${u.esc(it.l)}: Ergänzung hinzufügen">✎</button>` : ""}
        ${it.side && abn.length ? `<span class="seg sm" role="group" aria-label="Seite">${SIDES.map(sd => `<button type="button" data-act="exside" data-m="${m.id}" data-i="${it.id}" data-v="${sd}" data-key="${key}|s|${sd}" aria-pressed="${x.side === sd}">${sd}</button>`).join("")}</span>` : ""}
      </span>
      ${(abn.length || (m.style === "brief" && sel.length)) && (!COMPACT || x.note || s.note[it.id]) ? `<input type="text" class="ex-note" data-m="${m.id}" data-xi="${it.id}" data-key="${key}|note" value="${u.esc(x.note || "")}" placeholder="Ergänzung (optional)" aria-label="${u.esc(it.l)}: Ergänzung">` : ""}
    </div>`;
  }

  function examBody(m) {
    let h = m.intro ? `<p class="m-intro">${m.intro}</p>` : "";
    h += `<div class="m-tools"><button type="button" class="btn small" data-act="exnorm" data-m="${m.id}">Nicht erhobene Punkte unauffällig</button><button type="button" class="btn small" data-act="exclear" data-m="${m.id}">Status leeren</button>
      <button type="button" class="btn small" data-act="excompact" data-m="${m.id}" aria-pressed="${COMPACT}">${COMPACT ? "✓ " : ""}Kompaktansicht</button></div>`;
    h += `<div class="${COMPACT ? "ex-compact" : ""}">` + examGroups(m).map(g => `<div class="ex-group"><h3>${u.esc(g.title)}</h3>${g.items.map(it => examItemHTML(m, it)).join("")}</div>`).join("") + `</div>`;
    return h;
  }

  function examText(m) {
    const s = ST[m.id];
    if (m.style === "brief") {
      const bl = briefLines(examGroups(m), s);
      return bl.length ? (m.textTitle || "Neurologischer Status") + (m.titleInline ? ": " : ":\n") + bl.join("\n") : "";
    }
    const lines = examGroups(m).map(g => {
      const parts = g.items.map(it => examItemText(it, s)).filter(Boolean);
      return parts.length ? `${g.title}: ${parts.join("; ")}.` : null;
    }).filter(Boolean);
    return lines.length ? (m.textTitle || "Neurologischer Status") + ":\n" + lines.join("\n") : "";
  }

  function examCount(m) {
    const s = ST[m.id];
    let n = 0, tot = 0;
    examGroups(m).forEach(g => g.items.forEach(it => {
      if (it.sumOf) return;
      tot++;
      if (it.grid) { if (Object.keys(s.g[it.id] || {}).length) n++; }
      else if (s.x[it.id] && s.x[it.id].sel.length) n++;
    }));
    return { n, tot };
  }

  /* ---------- Formular: Textfelder, aufklappbare Felder, Vorschlags-Knöpfe, Befundauswahl ---------- */
  const area = (m, key, label, val, rows) => `<textarea id="${m.id}-${key}" rows="${rows || 2}" data-m="${m.id}" data-f="${u.esc(key)}" data-key="${m.id}|f|${u.esc(key)}" aria-label="${u.esc(label)}">${u.esc(val || "")}</textarea>`;

  /* Einträge eines Feldes mit Knöpfen, durch Komma getrennt („akut“ ist nicht in „nicht akut“ enthalten) */
  const items = t => String(t || "").split(/,\s*/).map(x => x.trim()).filter(Boolean);
  const hasItem = (t, v) => items(t).includes(v);
  function formBody(m) {
    const s = ST[m.id];
    let h = m.intro ? `<p class="m-intro">${m.intro}</p>` : "";
    if (m.allDef) h += `<div class="m-tools"><button type="button" class="btn small" data-act="fdefall" data-m="${m.id}" data-key="${m.id}|defall">${u.esc(m.allDef)}</button></div>`;
    const one = (f, noLab) => {
      const val = s.f[f.id] || "";
      if (f.type === "toggle") {
        const on = !!s.on[f.id];
        return `<div class="ff"><button type="button" class="btn small${on ? " primary" : ""}" data-act="ftog" data-m="${m.id}" data-i="${f.id}" data-key="${m.id}|t|${f.id}" aria-pressed="${on}">${on ? "✓ " : "+ "}${u.esc(f.l)}</button>
          ${on && !f.noArea ? `<div class="ff-in">${area(m, f.id, f.l, val, f.rows || 2)}</div>` : ""}</div>`;   // noArea: nur Schalter
      }
      if (f.type === "meds") {
        const list = s.list[f.id] || [];
        return `<div class="ff"><label class="ff-l">${u.esc(f.l)}</label>
          ${list.map((r, i) => `<div class="med-row">
            <input type="text" data-m="${m.id}" data-med="${f.id}" data-idx="${i}" data-mf="name" data-key="${m.id}|med|${f.id}|${i}|name" value="${u.esc(r.name)}" placeholder="Medikament und Dosis, z. B. Riluzol 50 mg" aria-label="Medikament ${i + 1}">
            <select data-m="${m.id}" data-med="${f.id}" data-idx="${i}" data-mf="sig" data-key="${m.id}|med|${f.id}|${i}|sig" aria-label="Signatur ${i + 1}">
              <option value="">Signatur</option>${f.sigs.map(x => `<option${r.sig === x ? " selected" : ""}>${u.esc(x)}</option>`).join("")}</select>
            ${r.sig === "Sonstiges" ? `<input type="text" class="med-free" data-m="${m.id}" data-med="${f.id}" data-idx="${i}" data-mf="free" data-key="${m.id}|med|${f.id}|${i}|free" value="${u.esc(r.free || "")}" placeholder="Signatur" aria-label="Signatur ${i + 1} selbst eintragen">` : ""}
            <button type="button" class="btn small" data-act="meddel" data-m="${m.id}" data-i="${f.id}" data-idx="${i}" title="Zeile entfernen" aria-label="Medikament ${i + 1} entfernen">×</button>
          </div>`).join("")}
          <button type="button" class="btn small" data-act="medadd" data-m="${m.id}" data-i="${f.id}" data-key="${m.id}|medadd|${f.id}">+ Medikament</button></div>`;
      }
      if (f.type === "choice") {
        // Auswahl per Knopf, ein zweiter Klick hebt sie wieder auf
        return `<div class="ff ff-choice${f.inline ? " ff-inline" : ""}">${noLab ? "" : `<span class="ff-l">${u.esc(f.l)}</span>`}<span class="seg" role="group" aria-label="${u.esc(f.l)}">${f.o.map(o =>
          `<button type="button" data-act="seg" data-m="${m.id}" data-f="${f.id}" data-v="${u.esc(o)}" data-key="${m.id}|f|${f.id}|${u.esc(o)}" aria-pressed="${val === o}">${u.esc(o)}</button>`).join("")}</span>${f.hinw && f.hinw[val] ? `<div class="ff-hints ff-preview">${u.esc(f.hinw[val])}</div>` : ""}</div>`;   // hinw: Hinweis je Auswahl (nicht im Brief)
      }
      if (f.type === "yn") {
        // je Symptom ja/nein; alle müssen abgefragt werden, offene stehen darunter
        const all = f.groups.flatMap(g => g.items), open = all.filter(([k]) => !s.f[`${f.id}:${k}`]);
        return `<div class="ff ff-yn"><span class="ff-l">${u.esc(f.l)}</span>${all.map(([k, l]) => `<div class="sum-row"><span class="sum-l">${u.esc(l)}</span><span class="seg" role="group" aria-label="${u.esc(l)}">${["ja", "nein"].map(v =>
          `<button type="button" data-act="seg" data-m="${m.id}" data-f="${f.id}:${k}" data-v="${v}" data-key="${m.id}|f|${f.id}:${k}|${v}" aria-pressed="${s.f[f.id + ":" + k] === v}">${v}</button>`).join("")}</span></div>`).join("")}
          ${open.length ? `<p class="yn-open">Noch nicht abgefragt: ${u.esc(open.map(o => o[1]).join(", "))}</p>` : ""}</div>`;
      }
      if (f.type === "sum") {
        // je Teil eine Knopfreihe; „max“ setzt alle Teile auf den Höchstwert (z. B. GCS 15)
        const got = f.parts.map(p => s.f[`${f.id}:${p.k}`]), all = got.every(Boolean), max = f.parts.reduce((a, p) => a + Math.max(...p.o.map(o => o[0])), 0);
        return `<div class="ff ff-sum${f.lang ? " lang" : ""}"><div class="sum-head"><span class="ff-l">${u.esc(f.l)}</span>${all ? `<b class="sum-v">${got.reduce((a, x) => a + +x, 0)}</b>` : ""}
          ${f.best === "min" ? `<button type="button" class="chip nrm-btn" data-act="summax" data-m="${m.id}" data-i="${f.id}" data-key="${m.id}|max|${f.id}" aria-pressed="${all}">Übrige 0</button>${all ? "" : `<span class="sum-open">${got.filter(Boolean).length} von ${f.parts.length} erhoben</span>`}`
            : `<button type="button" class="chip nrm-btn" data-act="summax" data-m="${m.id}" data-i="${f.id}" data-key="${m.id}|max|${f.id}" aria-pressed="${all && got.reduce((a, x) => a + +x, 0) === max}">${max}</button>`}</div>
          ${f.parts.map(p => `<div class="sum-row"><span class="sum-l">${u.esc(p.l)}</span><span class="seg" role="group" aria-label="${u.esc(f.l)} ${u.esc(p.l)}">${p.o.map(([n, lab]) =>
            `<button type="button" data-act="seg" data-m="${m.id}" data-f="${f.id}:${p.k}" data-v="${n}" data-key="${m.id}|f|${f.id}:${p.k}|${n}" aria-pressed="${s.f[f.id + ":" + p.k] === String(n)}" title="${u.esc(lab)}"><b>${n}</b> ${u.esc(lab)}</button>`).join("")}</span></div>`).join("")}</div>`;
      }
      if (f.type === "picks") {
        const sel = f.o.filter(([k]) => s.on[f.id + ":" + k]);
        return `<div class="ff">${noLab || f.nolabelUi ? "" : `<label class="ff-l">${u.esc(f.l)}</label>`}
          <div class="ff-chips">${f.o.map(([k, l, , hint]) => `<button type="button" class="chip pick" data-act="fpick" data-m="${m.id}" data-i="${f.id}:${k}" data-key="${m.id}|p|${f.id}:${k}" aria-pressed="${!!s.on[f.id + ":" + k]}"${hint ? ` title="${u.esc(hint)}"` : ""}>${u.esc(l)}${hint ? " ⓘ" : ""}</button>`).join("")}</div>
          ${f.o.some(o => o[3]) ? `<ul class="ff-hints">${f.o.filter(o => o[3]).map(o => `<li><b>${u.esc(o[1])}:</b> ${u.esc(o[3])}</li>`).join("")}</ul>` : ""}
          ${sel.map(([k, l, ch]) => `<div class="ff-sub"><label class="ff-l" for="${m.id}-${f.id}:${k}">${u.esc(l)}</label>${ch ? `<div class="ff-chips">${ch.map(c => { const [lab, v] = Array.isArray(c) ? c : [c, c];
            return `<button type="button" class="chip pick" data-act="fsub" data-m="${m.id}" data-i="${f.id}:${k}" data-v="${u.esc(v)}" data-key="${m.id}|cs|${f.id}:${k}|${u.esc(lab)}" aria-pressed="${hasItem(s.f[f.id + ":" + k], v)}" title="${u.esc(v)}">${u.esc(lab)}</button>`; }).join("")}</div>` : ""}${area(m, f.id + ":" + k, l, s.f[f.id + ":" + k], 2)}</div>`).join("")}</div>`;
      }
      const defBtn = f.def ? `<button type="button" class="chip nrm-btn" data-act="fdef" data-m="${m.id}" data-i="${f.id}" data-key="${m.id}|d|${f.id}" aria-pressed="${val.includes(f.def)}">${u.esc(f.defLabel || "unauffällig")}</button>` : "";
      // lastChip: feste letzte Zeile (z. B. „Jederzeit WV bei Bedarf …“), standardmäßig an
      const lastBtn = f.lastChip ? `<button type="button" class="chip pick" data-act="flast" data-m="${m.id}" data-i="${f.id}" data-key="${m.id}|last|${f.id}" aria-pressed="${!s.on["nolast:" + f.id]}" title="${u.esc(f.lastChip[1])}">${u.esc(f.lastChip[0])}</button>` : "";
      const chipList = typeof f.chips === "function" ? f.chips(id => ST[id]) : (f.chips || []);
      const chips = f.chips || f.def || f.lastChip ? `<div class="ff-chips">${defBtn}${chipList.map(c => { const [lab, v] = Array.isArray(c) ? c : [c, c];   // [Knopfname, Text im Brief, Hinweis]
        return `<button type="button" class="chip pick" data-act="fchip" data-m="${m.id}" data-i="${f.id}" data-v="${u.esc(v)}" data-key="${m.id}|c|${f.id}|${u.esc(lab)}" aria-pressed="${f.chipLines ? (v.includes("\n") ? val.includes((f.chipPrefix ?? "- ") + v) : val.split("\n").some(x => x.trim() === (f.chipPrefix ?? "- ") + v)) : hasItem(val, v)}" title="${u.esc(Array.isArray(c) && c[2] ? c[2] : v)}">${u.esc(lab)}${Array.isArray(c) && c[2] ? " ⓘ" : ""}</button>`; }).join("")}${lastBtn}</div>` : "";
      // Hinweise zu Knöpfen (nur zur Information, nicht im Brief), sichtbar auch am Tablet
      const hints = chipList.filter(c => Array.isArray(c) && c[2]);
      const pv = f.vorschau ? f.vorschau(id => ST[id]) : "";   // vorschau: berechneter Brieftext (z. B. Red Flags), über dem Textfeld
      const hintBox = (pv ? `<div class="ff-hints ff-preview">${u.esc(pv).replace(/\n/g, "<br>")}</div>` : "")
        + (hints.length ? `<ul class="ff-hints">${hints.map(c => `<li><b>${u.esc(c[0])}:</b> ${u.esc(c[2])}</li>`).join("")}</ul>` : "");
      const vals = f.vals ? `<div class="vals">${f.vals.map(c => {
        const inp = (k, ph) => `<input type="text" inputmode="${c.dec ? "decimal" : "numeric"}" data-m="${m.id}" data-f="${f.id}:${k}" data-key="${m.id}|f|${f.id}:${k}" value="${u.esc(s.f[f.id + ":" + k] || "")}"${ph ? ` placeholder="${ph}"` : ""} aria-label="${u.esc(c.l)}${ph ? " " + ph : ""}">`;
        return `<span class="val"><b>${u.esc(c.l)}</b>${c.pair ? inp(c.k, "sys") + "/" + inp(c.k + "2", "dia") : inp(c.k)}<span>${u.esc(c.unit)}</span></span>`; }).join("")}</div>` : "";
      return `<div class="ff${f.inline ? " ff-inline" : ""}">${f.nolabelUi || noLab ? "" : `<label class="ff-l" for="${m.id}-${f.id}">${u.esc(f.l)}</label>`}${chips}${hintBox}${area(m, f.id, f.l, val, f.rows)}${vals}</div>`;
    };
    // collapsible: Abschnitt erst nach Klick sichtbar (z. B. bei Verlaufskontrollen überspringen)
    h += m.fields.filter(vis).filter(f => !f.when || f.when(s)).map(f => {   // when: Feld nur unter Bedingung zeigen
      if (!f.collapsible) return one(f, false);
      const open = !!s.on["open:" + f.id];
      return `<div class="ff ff-coll"><button type="button" class="btn small${open ? " primary" : ""}" data-act="fopen" data-m="${m.id}" data-i="${f.id}" data-key="${m.id}|o|${f.id}" aria-pressed="${open}" aria-expanded="${open}">${open ? "✓ " : "+ "}${u.esc(f.l)}</button>
        ${open ? `<div class="ff-in">${one(f, true)}</div>` : ""}</div>`;
    }).join("");
    return h;
  }

  function formText(m) { return formTextOf(m, ST[m.id], vis, id => ST[id]); }

  function formCount(m) {
    const s = ST[m.id];
    return m.fields.filter(vis).filter(f => !(f.collapsible && !s.on["open:" + f.id])).filter(f => f.type === "meds" ? (s.list[f.id] || []).some(r => r.name.trim()) : f.type === "picks"
      ? f.o.some(([k]) => (s.f[f.id + ":" + k] || "").trim())
      : f.type === "sum" ? f.parts.some(p => s.f[`${f.id}:${p.k}`])
      : f.type === "yn" ? f.groups.some(g => g.items.some(([k]) => s.f[`${f.id}:${k}`]))
      : (f.type !== "toggle" || s.on[f.id]) && ((s.f[f.id] || "").trim() || (f.vals && valsText(f, s)))).length;
  }

  /* optional: Modul ist zunächst zu und zählt erst nach dem Öffnen (Brief, offene Punkte) */
  const OPENM = {};
  const active = m => !m.optional || OPENM[m.id];

  /* Kontext für Module, die Werte anderer Module lesen (z. B. Registeraufnahme) */
  const CTX = () => ({ state: id => ST[id], module: id => mod(id), groups: id => mod(id) && mod(id).type === "exam" ? examGroups(mod(id)) : [], u, page: DEF });

  function moduleHTML(m) {
    if (!active(m)) {
      return `<div class="m-head"><div><span class="kind">${u.esc(m.kind || KIND[m.type])}</span><h2>${u.esc(m.title)}</h2></div>
        <button type="button" class="btn small" data-act="mopen" data-m="${m.id}" data-key="${m.id}|mopen" aria-expanded="false">+ öffnen</button></div>`;
    }
    const body = m.type === "custom" ? m.render(ST[m.id], CTX())
      : { scale: scaleBody, checklist: checklistBody, snippets: snippetsBody, links: linksBody, exam: examBody, form: formBody }[m.type](m);
    return `<div class="m-head"><div><span class="kind">${u.esc(m.kind || KIND[m.type])}</span><h2>${u.esc(m.title)}</h2></div>${m.source ? `<span class="src">${m.source}</span>` : ""}${m.optional ? `<button type="button" class="btn small" data-act="mopen" data-m="${m.id}" data-key="${m.id}|mopen" aria-expanded="true">schließen</button>` : ""}</div><div class="m-body">${body}</div>`;
  }

  function renderModule(id) {
    const el = document.getElementById("m-" + id);
    if (!el) return;
    const active = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
    el.innerHTML = moduleHTML(mod(id));
    if (active) {
      const t = el.querySelector(`[data-key="${CSS.escape(active)}"]`);
      if (t) {
        t.focus({ preventScroll: true });
        try { if (typeof t.value === "string" && t.setSelectionRange) t.setSelectionRange(t.value.length, t.value.length); } catch (e) { }
      }
    }
  }

  /* ---------- Text für den Brief ---------- */
  function moduleText(m) {
    const s = ST[m.id];
    if (m.type === "scale") { const r = evalScale(m); return r && r.text ? r.text : ""; }
    if (m.type === "exam") return examText(m);
    if (m.type === "form") return formText(m);
    if (m.type === "checklist") {
      const lines = clGroups(m).map(g => {
        const parts = g.items.filter(it => s.c[it.id]).map(it => {
          const v = (s.v[it.id] || "").trim();
          return (it.t || it.l) + (v ? ` (${v})` : "");
        });
        return parts.length ? `${g.title}:\n${parts.join("; ")}.` : null;
      }).filter(Boolean);
      return lines.length ? (m.textTitle ? m.textTitle + "\n" : "") + lines.join("\n\n") : "";
    }
    if (m.type === "custom") return m.text ? m.text(s, CTX()) : "";
    if (m.type === "snippets") {
      return m.items.filter(vis).filter(it => s.on[it.id]).map(it => (s.txt[it.id] ?? it.text).trim()).filter(Boolean).join("\n\n");
    }
    return "";
  }

  function openItems() {
    const out = [];
    MODS().filter(m => m.type === "checklist" && active(m)).forEach(m => {
      const s = ST[m.id];
      clGroups(m).forEach(g => g.items.forEach(it => {
        if (!s.c[it.id] && !s.na[it.id]) out.push({ m, g, it });
      }));
    });
    return out;
  }

  function renderOutput() {
    const ta = document.getElementById("outText");
    if (!ta) return;
    // Module mit gleicher textGroup (z. B. „Scores“) stehen im Brief unter einer gemeinsamen Überschrift
    const blocks = [];
    let lastGroup = null;
    MODS().filter(m => m.type !== "links" && INC[m.id] !== false && active(m)).forEach(m => {
      const t = moduleText(m);
      if (!t) return;
      if (m.textGroup && m.textGroup === lastGroup) blocks[blocks.length - 1] += "\n" + t;
      else blocks.push(m.textGroup ? `${m.textGroup}:\n${t}` : t);
      lastGroup = m.textGroup || null;
    });
    const open = openItems();
    if (appendOpen && open.length) blocks.push("Noch offen: " + open.map(o => o.it.l).join("; ") + ".");
    const brief = blocks.length ? blocks.join("\n\n") : "Noch keine Angaben.";
    // zweiter Reiter (z. B. Registerliste), nur solange das zugehörige Modul geöffnet ist
    const regM = MODS().find(m => m.regText && active(m));
    const tabs = document.getElementById("outTabs");
    if (tabs) tabs.hidden = !regM;
    if (!regM) TAB = "brief";
    document.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === TAB)));
    const head = document.getElementById("outTitle");
    if (head) head.textContent = TAB === "reg" ? "Registerliste" : "Text für den Arztbrief";
    const inc = document.getElementById("outInc");
    if (inc) inc.hidden = TAB === "reg";
    ta.value = TAB === "reg" && regM ? (regM.regText(ST[regM.id], CTX()) || "Noch keine Angaben.") : brief;

    const box = document.getElementById("openBox");
    if (!MODS().some(m => m.type === "checklist" && active(m))) { box.hidden = true; } else {
      box.hidden = false;
      box.innerHTML = open.length
        ? `<b>Noch offen: ${open.length} Punkt${open.length > 1 ? "e" : ""}</b><ul>${open.slice(0, 12).map(o => `<li><a href="#ci-${o.m.id}-${o.it.id}">${u.esc(o.it.l)}</a></li>`).join("")}${open.length > 12 ? `<li>… und ${open.length - 12} weitere</li>` : ""}</ul>`
        : `<b>Alle Checklistenpunkte erledigt oder als nicht relevant markiert.</b>`;
    }
    MODS().forEach(m => {
      const a = document.querySelector(`[data-nav="${m.id}"] .n`);
      if (!a) return;
      const s = ST[m.id];
      let txt = "";
      if (m.type === "scale") { const n = Object.keys(s.i).length + Object.keys(s.f).filter(k => String(s.f[k]).trim() !== "" && s.f[k] !== m._f0[k]).length; txt = n ? String(n) : ""; }
      if (m.type === "checklist") { const tot = clGroups(m).reduce((x, g) => x + g.items.length, 0); const n = clGroups(m).reduce((x, g) => x + g.items.filter(it => s.c[it.id] || s.na[it.id]).length, 0); txt = n ? `${n}/${tot}` : ""; }
      if (m.type === "exam") { const c = examCount(m); txt = c.n ? `${c.n}/${c.tot}` : ""; }
      if (m.type === "form") { const n = formCount(m); txt = n ? String(n) : ""; }
      if (m.type === "custom" && m.count) { const n = m.count(s, CTX()); txt = n ? String(n) : ""; }
      if (m.type === "snippets") { const n = m.items.filter(vis).filter(it => s.on[it.id]).length; txt = n ? String(n) : ""; }
      a.textContent = txt;
      a.parentElement.classList.toggle("has", !!txt);
    });
  }

  function refreshDeps(changed) {
    MODS().filter(x => x.deps && x.id !== changed).forEach(x => x.type === "custom" || x.type === "form" ? (active(x) && renderModule(x.id)) : refreshResult(x.id));
  }

  function refreshResult(id) {
    const r = document.querySelector(`[data-result="${id}"]`);
    if (r) r.innerHTML = resultHTML(mod(id));
  }

  /* ---------- Seitenaufbau ---------- */
  NMA.page = function (def) {
    DEF = def;
    NMA.defs[def.id] = def;
    def.modules.forEach(m => { ST[m.id] = blank(m); if (m.init) m.init(ST[m.id], u); m._f0 = { ...ST[m.id].f }; });
    const usesVisit = def.visits !== false && def.modules.some(m => m.visit || (m.groups || m.items || m.fields || []).some(x => x.visit || (x.items || []).some(y => y.visit)));
    VISIT = usesVisit ? null : "alle";
    document.title = def.title + " · neurojg";
    renderShell();
    bind();
  };

  function visitSwitch() {
    return `<span class="seg visit" role="group" aria-label="Konsultationsart">${Object.entries(VISITS).map(([k, l]) =>
      `<button type="button" data-act="visit" data-v="${k}" aria-pressed="${VISIT === k}">${l}</button>`).join("")}</span>`;
  }

  function renderShell() {
    const def = DEF;
    const area = def.area || { href: "nma.html", label: "Neuromuskuläre Ambulanz" };
    const crumbs = [`<a href="index.html">neurojg</a>`, `<a href="${u.esc(area.href)}">${u.esc(area.label)}</a>`].concat((def.crumbs || []).map(c => `<a href="${u.esc(c.href)}">${u.esc(c.label)}</a>`)).join(" · ");
    const header = `
      <header class="top"><div class="top-in pad">
        <div><div class="crumbs">${crumbs}</div><h1>${u.esc(def.title)}</h1>${def.lead ? `<p>${def.lead}</p>` : ""}</div>
        <div class="top-actions">${VISIT && VISIT !== "alle" ? visitSwitch() : ""}${VISIT && def.modules.some(m => m.id === "anam") ? `<button class="btn" type="button" data-act="vbopen" aria-expanded="false">Vorbrief einfügen</button>` : ""}${VISIT ? `<button class="btn" type="button" data-act="print">Drucken</button><button class="btn" type="button" data-act="reset">Alles leeren</button>` : ""}</div>
      </div></header>
      <div class="vb pad" id="vbPanel" hidden><div class="vb-in">
        <label for="vbText"><b>Vorbrief einfügen</b> <span class="hint">Übernimmt frühere Scores, Medikamente, frühere Erkrankungen, Familien- und Sozialanamnese. Nichts wird überschrieben oder gespeichert.</span></label>
        <textarea id="vbText" rows="6" spellcheck="false"></textarea>
        <div class="vb-act"><button type="button" class="btn primary" data-act="vbapply">Übernehmen</button><button type="button" class="btn" data-act="vbclose">Abbrechen</button></div>
      </div></div>
      <div class="vb-note pad" id="vbNote" hidden></div>`;
    if (!VISIT) {
      const sum = k => { const prev = VISIT; VISIT = k; const t = MODS().filter(m => m.type !== "links").map(m => m.short || m.title).join(" · "); VISIT = prev; return t; };
      document.body.innerHTML = header + `
        <div class="choose pad"><h2>Art der Konsultation</h2>
          <div class="choose-grid">${Object.entries(VISITS).map(([k, l]) => `<button type="button" class="choose-btn" data-act="visit" data-v="${k}"><b>${l}</b><span>${u.esc((def.visitInfo || {})[k] || "")}</span><small>${u.esc(sum(k))}</small></button>`).join("")}</div>
          <p class="hint">Die Auswahl lässt sich oben jederzeit wechseln. Bereits eingegebene Werte bleiben erhalten.</p>
        </div>`;
      return;
    }
    const mods = MODS();
    const outMods = mods.filter(m => m.type !== "links" && !(m.type === "custom" && !m.text));
    document.body.innerHTML = header + `
      <nav class="sec" aria-label="Abschnitte"><div class="in pad">${mods.map(m => `<a href="#m-${m.id}" data-nav="${m.id}">${u.esc(m.short || m.title)}<span class="n"></span></a>`).join("")}</div></nav>
      <div class="wrap pad">
        <main>${mods.map(m => (m.heading ? `<h2 class="sec-h">${u.esc(m.heading)}</h2>` : "") + `<section class="m" id="m-${m.id}"></section>`).join("")}</main>
        <aside class="out-col">
          <div class="out">
            <div class="out-tabs" id="outTabs" role="tablist" hidden><button type="button" role="tab" data-act="tab" data-tab="brief" aria-selected="true">Arztbrief</button><button type="button" role="tab" data-act="tab" data-tab="reg" aria-selected="false">Registerliste</button></div>
            <div class="out-head"><b id="outTitle">Text für den Arztbrief</b><button class="btn primary small" type="button" data-act="copy">Kopieren</button></div>
            <div class="out-inc" id="outInc">${outMods.map(m => `<label><input type="checkbox" data-inc="${m.id}"${INC[m.id] === false ? "" : " checked"}>${u.esc(m.short || m.title)}</label>`).join("")}
              ${mods.some(m => m.type === "checklist") ? `<label><input type="checkbox" id="appendOpen"${appendOpen ? " checked" : ""}>offene Punkte anhängen</label>` : ""}</div>
            <textarea id="outText" aria-label="Text für den Arztbrief" spellcheck="false" readonly></textarea>
          </div>
          <div class="open-box" id="openBox" hidden></div>
        </aside>
        <footer class="note">${def.footer || ""} Dokumentationshilfe, kein Medizinprodukt und kein Diagnoseinstrument. Eingaben werden weder gespeichert noch übertragen: Beim Neuladen oder Schließen der Seite ist alles leer; die Seite fragt vorher nach.</footer>
      </div>`;
    mods.forEach(m => renderModule(m.id));
    renderOutput();
  }

  function applyVorbrief(text) {
    const p = parseVorbrief(text, (NMA.ns && NMA.ns.SIGS) || []);
    const done = [], skipped = [];
    // Frühere Werte je Datum einmal in die Liste übernehmen (nichts wird überschrieben)
    const merge = (mid, rows, name) => {
      if (!rows.length || !mod(mid) || !vis(mod(mid))) return;
      const list = ST[mid].list.prev || (ST[mid].list.prev = []);
      const have = new Set(list.map(r => r.date));
      const neu = rows.filter(r => !have.has(r.date));
      neu.forEach(r => list.push(r));
      list.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
      if (neu.length) done.push(`${name}: ${neu.length} frühere${neu.length > 1 ? "" : "r"} Wert${neu.length > 1 ? "e" : ""} (${neu.map(r => u.fmtD(r.date)).join(", ")})`);
      else skipped.push(`${name} (schon vorhanden)`);
    };
    merge("alsfrs", p.alsfrs.map(x => ({ v: x.items ? x.items.join("-") : String(x.total), date: x.date })), "ALSFRS-R");
    merge("mrcsum", p.mrc.map(x => ({ v: String(x.v), date: x.date })), "MRC-Sum");
    if (mod("anam")) {
      const s = ST.anam;
      if (p.meds.length) {
        const list = s.list.med || (s.list.med = []);
        const have = new Set(list.map(r => r.name.trim().toLowerCase()));
        const neu = p.meds.filter(r => !have.has(r.name.toLowerCase()));
        neu.forEach(r => list.push({ name: r.name, sig: r.sig, free: "" }));
        if (neu.length) done.push(`${neu.length} Medikament${neu.length > 1 ? "e" : ""}`);
        else skipped.push("Medikamente (schon vorhanden)");
      }
      [["vorerk", "Frühere Erkrankungen"], ["fam", "Familienanamnese"], ["sozial", "Sozialanamnese"]].forEach(([k, l]) => {
        if (!p[k]) return;
        if (!(s.f[k] || "").trim()) { s.f[k] = p[k]; s.on["open:" + k] = true; done.push(l); }
        else skipped.push(`${l} (schon ausgefüllt)`);
      });
    }
    return { done, skipped };
  }

  function toggleIn(arr, v) { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); return arr; }

  async function copyOut(btn) {
    const ta = document.getElementById("outText");
    let ok = false;
    try { await navigator.clipboard.writeText(ta.value); ok = true; } catch (err) { }
    if (!ok) { try { ta.select(); ok = document.execCommand("copy"); } catch (err) { } }
    btn.textContent = ok ? "Kopiert" : "Text markiert";
    setTimeout(() => { btn.textContent = "Kopieren"; }, 1800);
  }

  function bind() {
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      const act = b.dataset.act;
      if (act === "visit") { VISIT = b.dataset.v; renderShell(); window.scrollTo(0, 0); return; }
      if (act === "copy") { copyOut(b); return; }
      if (act === "tab") { TAB = b.dataset.tab; renderOutput(); return; }
      if (act === "print") { window.print(); return; }
      if (act === "reset") { if (confirm("Alle Eingaben auf dieser Seite löschen?")) { DIRTY = false; location.reload(); } return; }
      if (act === "vbopen" || act === "vbclose") {
        const panel = document.getElementById("vbPanel"), open = act === "vbopen" && panel.hidden;
        panel.hidden = !open;
        document.querySelectorAll('[data-act="vbopen"]').forEach(x => x.setAttribute("aria-expanded", String(open)));
        if (open) { document.getElementById("vbNote").hidden = true; document.getElementById("vbText").focus(); }
        return;
      }
      if (act === "vbapply") {
        const ta = document.getElementById("vbText"), r = applyVorbrief(ta.value);
        ta.value = "";
        document.getElementById("vbPanel").hidden = true;
        document.querySelectorAll('[data-act="vbopen"]').forEach(x => x.setAttribute("aria-expanded", "false"));
        const note = document.getElementById("vbNote");
        const head = r.done.length ? "<b>Übernommen:</b> " + u.esc(r.done.join(" · "))
          : r.skipped.length ? "<b>Nichts Neues übernommen.</b>" : "<b>Nichts gefunden.</b> Erkannt werden Briefe im Format dieser Seite.";
        note.innerHTML = `<div class="vb-note-in${r.done.length ? "" : " warn"}"><span>${head}${r.skipped.length ? `<br><span class="hint">Nicht überschrieben: ${u.esc(r.skipped.join(", "))}</span>` : ""}</span><button type="button" class="btn small" data-act="vbnote">OK</button></div>`;
        note.hidden = false;
        if (r.done.length) DIRTY = true;
        MODS().forEach(x => renderModule(x.id)); renderOutput();
        return;
      }
      if (act === "vbnote") { document.getElementById("vbNote").hidden = true; return; }
      const m = b.dataset.m ? mod(b.dataset.m) : null, s = m ? ST[m.id] : null;
      if (!m) return;
      const id = b.dataset.i;
      if (act.startsWith("c:") && m.onAct) {
        m.onAct(act.slice(2), b.dataset, s);
        DIRTY = true;
        renderModule(m.id); refreshDeps(m.id); renderOutput();
        return;
      }
      switch (act) {
        case "opt": {
          const v = +b.dataset.v;
          if (s.i[id] === v) delete s.i[id]; else s.i[id] = v;
          delete s.exp[id];   // nach der Antwort wieder einzeilig
          break;
        }
        case "iexp": s.exp[id] = !s.exp[id]; break;
        case "seg": s.f[b.dataset.f] = s.f[b.dataset.f] === b.dataset.v ? "" : b.dataset.v; break;
        case "max":
          m.groups.filter(vis).forEach(g => g.items.forEach(it => { if (vis(it) && (!it.show || it.show(s)) && s.i[it.id] === undefined) s.i[it.id] = Math.max(...it.options.map(o => o[0])); }));
          s.exp = {};
          break;
        case "clear": s.i = {}; break;
        case "chk": s.c[id] ? delete s.c[id] : (s.c[id] = true, delete s.na[id]); break;
        case "na": s.na[id] ? delete s.na[id] : (s.na[id] = true, delete s.c[id]); break;
        case "snip": s.on[id] ? delete s.on[id] : (s.on[id] = true); break;
        case "ex": {
          const x = s.x[id] || (s.x[id] = { sel: [], side: "", note: "" });
          const v = b.dataset.v;
          if (v === "n") x.sel = x.sel.includes("n") ? [] : ["n"];
          else { x.sel = toggleIn(x.sel.filter(y => y !== "n"), v); }
          if (!x.sel.length) delete s.x[id];
          break;
        }
        case "exside": { const x = s.x[id]; x.side = x.side === b.dataset.v ? "" : b.dataset.v; break; }
        case "grid": {
          const g = s.g[id] || (s.g[id] = {});
          const c = b.dataset.c;
          if (g[c] === b.dataset.v) delete g[c]; else g[c] = b.dataset.v;
          break;
        }
        case "exnorm":
          examGroups(m).forEach(gr => gr.items.forEach(it => {
            if (it.grid) { const g = s.g[it.id] || (s.g[it.id] = {}); cells(it).forEach(c => { if (g[c] === undefined) g[c] = gridNormal(it); }); }
            else if (!it.sumOf && !s.x[it.id]) s.x[it.id] = { sel: ["n"], side: "", note: "" };
          }));
          break;
        case "exclear": s.x = {}; s.g = {}; s.note = {}; break;
        case "excompact": COMPACT = !COMPACT; break;
        case "exnote": s.note[id] = true; break;
        case "ftog": {
          const f = m.fields.find(x => x.id === id);
          if (s.on[id]) delete s.on[id];
          else { s.on[id] = true; if (f.def && !(s.f[id] || "").trim()) s.f[id] = f.def; }
          break;
        }
        case "fdef": {
          // „unauffällig“: Normaltext einfügen bzw. wieder entfernen
          const f = m.fields.find(x => x.id === id), cur = (s.f[id] || "").trim();
          if (cur.includes(f.def)) s.f[id] = cur.replace(f.def, "").replace(/^[\s,.;]+|[\s,;]+$/g, "");
          else s.f[id] = cur ? cur.replace(/[\s,.;]*$/, "") + ". " + f.def : f.def;
          break;
        }
        case "medadd": (s.list[id] || (s.list[id] = [])).push({ name: "", sig: "", free: "" }); break;
        case "rowadd": (s.list[id] || (s.list[id] = [])).push({}); break;
        case "rowdel": s.list[id].splice(+b.dataset.idx, 1); break;
        case "meddel": s.list[id].splice(+b.dataset.idx, 1); break;
        case "fpick": s.on[id] ? delete s.on[id] : (s.on[id] = true); break;
        case "fdefall": m.fields.forEach(f => { if (f.def && !(s.f[f.id] || "").trim()) s.f[f.id] = f.def; }); break;
        case "summax": {
          const f = m.fields.find(x => x.id === id);
          // best "min" (z. B. NIHSS): nicht erhobene Teile auf 0; sonst alle Teile auf den Höchstwert (GCS 15)
          if (f.best === "min") f.parts.forEach(p => { if (!s.f[`${id}:${p.k}`]) s.f[`${id}:${p.k}`] = String(Math.min(...p.o.map(o => o[0]))); });
          else f.parts.forEach(p => { s.f[`${id}:${p.k}`] = String(Math.max(...p.o.map(o => o[0]))); });
          break;
        }
        case "fsub": {
          // Normaltext einer Untersuchung einfügen bzw. wieder entfernen
          const cur = (s.f[id] || "").trim(), v = b.dataset.v;
          s.f[id] = hasItem(cur, v) ? items(cur).filter(x => x !== v).join(", ") : (cur ? cur.replace(/[\s,.;]*$/, "") + ", " + v : v);
          break;
        }
        case "flast": s.on["nolast:" + id] ? delete s.on["nolast:" + id] : (s.on["nolast:" + id] = true); break;
        case "mopen": OPENM[m.id] = !OPENM[m.id]; break;
        case "fopen": s.on["open:" + id] ? delete s.on["open:" + id] : (s.on["open:" + id] = true); break;
        case "fchip": {
          const f = m.fields.find(x => x.id === id);
          let cur = (s.f[id] || "").trim();
          if (f.def && cur === f.def) cur = "";   // auffälliger Befund ersetzt „unauffällig“
          const v = b.dataset.v;
          if (f.chipLines) {
            // je Knopf eine eigene Zeile „- …“ (z. B. Procedere); zweiter Klick nimmt sie wieder heraus
            const line = (f.chipPrefix ?? "- ") + v;
            if (v.includes("\n")) {   // mehrzeiliger Baustein (z. B. Therapieschema): als Block hinzufügen/entfernen
              s.f[id] = cur.includes(line) ? cur.replace(line, "").replace(/\n{2,}/g, "\n").trim() : (cur ? cur + "\n" : "") + line;
              break;
            }
            const lines = cur ? cur.split("\n") : [], i = lines.findIndex(x => x.trim() === line);
            if (i >= 0) lines.splice(i, 1); else lines.push(line);
            s.f[id] = lines.join("\n");
            break;
          }
          if (hasItem(cur, v)) s.f[id] = items(cur).filter(x => x !== v).join(", ");
          else s.f[id] = cur ? cur.replace(/[\s,.;]*$/, "") + ", " + v : v;
          break;
        }
        default: return;
      }
      if (!["iexp", "mopen", "fopen", "excompact", "exnote"].includes(act)) DIRTY = true;
      renderModule(m.id); refreshDeps(m.id); renderOutput();
      if (act === "medadd") { const ins = document.querySelectorAll(`[data-med="${id}"][data-mf="name"]`); if (ins.length) ins[ins.length - 1].focus(); }
      if (act === "rowadd") { const ins = document.querySelectorAll(`[data-m="${m.id}"][data-row="${id}"][data-rf]`); const n = (s.list[id] || []).length - 1; const first = [...ins].find(x => +x.dataset.idx === n); if (first) first.focus(); }
      if (act === "exnote") { const inp = document.querySelector(`[data-m="${m.id}"][data-xi="${id}"]`); if (inp) inp.focus(); }
    });
    document.addEventListener("input", e => {
      const t = e.target, m = t.dataset.m ? mod(t.dataset.m) : null;
      if (t.dataset.inc) { INC[t.dataset.inc] = t.checked; renderOutput(); return; }
      if (t.id === "appendOpen") { appendOpen = t.checked; renderOutput(); return; }
      if (!m) return;
      const s = ST[m.id];
      DIRTY = true;
      if (t.dataset.f) {
        s.f[t.dataset.f] = t.value;
        const f = m.fields && m.fields.find(x => x.id === t.dataset.f);
        if (f && f.onInput && f.onInput(s, t.value, u)) renderModule(m.id); else refreshResult(m.id);
        refreshDeps(m.id);
      }
      if (t.dataset.ci) s.v[t.dataset.ci] = t.value;
      if (t.dataset.si) s.txt[t.dataset.si] = t.value;
      if (t.dataset.xi && s.x[t.dataset.xi]) s.x[t.dataset.xi].note = t.value;
      if (t.dataset.cf) s.f[t.dataset.cf] = t.value;   // Eingaben eigener Module
      if (t.dataset.row) { s.list[t.dataset.row][+t.dataset.idx][t.dataset.rf] = t.value; refreshResult(m.id); refreshDeps(m.id); }
      if (t.dataset.med) {
        const r = s.list[t.dataset.med][+t.dataset.idx];
        r[t.dataset.mf] = t.value;
        if (t.dataset.mf === "sig") renderModule(m.id);   // „Sonstiges“ blendet ein Freitextfeld ein
      }
      renderOutput();
    });
    // Beim Zurückspringen aus dem Browser-Cache nicht den alten Stand zeigen
    window.addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
    // Vor dem Schließen oder Neuladen nachfragen, wenn es Eingaben gibt (es wird nichts gespeichert)
    window.addEventListener("beforeunload", e => { if (DIRTY) { e.preventDefault(); e.returnValue = ""; } });
  }

  /* für Tests im Browser */
  NMA._debug = { state: () => ST, visit: () => VISIT, dirty: () => DIRTY };
})(typeof window !== "undefined" ? window : globalThis);
