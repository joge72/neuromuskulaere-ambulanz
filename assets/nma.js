/* Neuromuskuläre Ambulanz: gemeinsamer Programmteil.
 *
 * Eine Seite wird mit NMA.page({...}) beschrieben und besteht aus Modulen:
 *   scale     Skala oder Messwerte: Felder (fields) und/oder Items mit Antwortoptionen (groups),
 *             die Funktion evaluate(s, u) liefert Ergebnis, Hinweise und Text für den Brief.
 *   checklist Checkliste mit Gruppen; abgehakte Punkte gehen in den Brief, offene werden angezeigt.
 *   snippets  Textbausteine, die per Klick in den Brief übernommen und vorher angepasst werden können.
 *   links     Verweise auf andere Werkzeuge (kein Text).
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
  if (typeof document === "undefined") return; // Node (Tests): nur Hilfsfunktionen

  /* ---------- Zustand ---------- */
  let DEF = null, ST = {}, INC = {}, appendOpen = false;
  const blank = m => ({ f: {}, i: {}, c: {}, na: {}, v: {}, on: {}, txt: {} });
  const mod = id => DEF.modules.find(m => m.id === id);

  /* ---------- Rendering ---------- */
  const KIND = { scale: "Skala", checklist: "Checkliste", snippets: "Textbausteine", links: "Weitere Werkzeuge" };

  function fieldHTML(m, f) {
    const s = ST[m.id], val = s.f[f.id] ?? "";
    const key = `${m.id}|f|${f.id}`;
    let ctl;
    if (f.type === "choice") {
      ctl = `<span class="seg" role="group" aria-label="${u.esc(f.label)}">${f.o.map(o =>
        `<button type="button" data-act="seg" data-m="${m.id}" data-f="${f.id}" data-v="${u.esc(o)}" data-key="${key}|${u.esc(o)}" aria-pressed="${val === o}">${u.esc(o)}</button>`).join("")}</span>`;
    } else {
      const type = f.type === "date" ? "date" : "text";
      const im = f.type === "num" ? ' inputmode="decimal"' : "";
      const input = `<input id="${key}" type="${type}"${im} data-m="${m.id}" data-f="${f.id}" data-key="${key}" value="${u.esc(val)}" placeholder="${u.esc(f.ph || "")}">`;
      ctl = f.unit ? `<span class="unit">${input}<span>${u.esc(f.unit)}</span></span>` : input;
    }
    return `<div class="f"><label for="${key}">${u.esc(f.label)}</label>${ctl}${f.hint ? `<span class="hint">${u.esc(f.hint)}</span>` : ""}</div>`;
  }

  function itemHTML(m, it) {
    const s = ST[m.id], v = s.i[it.id];
    const has = v !== undefined;
    return `<div class="item${has ? " done" : ""}">
      <div class="item-head"><span>${u.esc(it.label)}</span><span class="val">${has ? v : "–"}</span></div>
      <div class="opts" role="group" aria-label="${u.esc(it.label)}">${it.options.map(([val, lab]) =>
        `<button type="button" class="opt" data-act="opt" data-m="${m.id}" data-i="${it.id}" data-v="${val}" data-key="${m.id}|i|${it.id}|${val}" aria-pressed="${v === val}"><span class="sc">${val}</span><span>${u.esc(lab)}</span></button>`).join("")}</div>
    </div>`;
  }

  function evalScale(m) {
    if (!m.evaluate) return null;
    try { return m.evaluate(ST[m.id], u); } catch (e) { console.error(e); return { headline: "Fehler bei der Auswertung", rows: [], flags: [], text: "" }; }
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
    if (m.fields && m.fields.length) h += `<div class="fields">${m.fields.filter(f => !f.show || f.show(s)).map(f => fieldHTML(m, f)).join("")}</div>`;
    if (m.groups) {
      if (m.tools !== false) h += `<div class="m-tools"><button type="button" class="btn small" data-act="max" data-m="${m.id}">Leere Items auf Normalwert</button><button type="button" class="btn small" data-act="clear" data-m="${m.id}">Skala leeren</button></div>`;
      h += `<div class="${m.compact ? "compact" : ""}">` + m.groups.map(g => {
        const items = g.items.filter(it => !it.show || it.show(s));
        const vals = items.map(it => s.i[it.id]).filter(v => v !== undefined);
        const max = items.reduce((a, it) => a + Math.max(...it.options.map(o => o[0])), 0);
        const gsum = g.sum && vals.length ? `<span class="gsum">${vals.reduce((a, b) => a + b, 0)}/${max}</span>` : "";
        return (g.title ? `<div class="group-title"><span>${u.esc(g.title)}</span>${gsum}</div>` : "") + items.map(it => itemHTML(m, it)).join("");
      }).join("") + `</div>`;
    }
    h += `<div class="result" data-result="${m.id}">${resultHTML(m)}</div>`;
    return h;
  }

  function checklistBody(m) {
    const s = ST[m.id];
    let h = m.intro ? `<p class="m-intro">${m.intro}</p>` : "";
    h += m.groups.map(g => {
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
    h += `<div class="snips">${m.items.map(it => {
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

  function moduleHTML(m) {
    const body = { scale: scaleBody, checklist: checklistBody, snippets: snippetsBody, links: linksBody }[m.type](m);
    return `<div class="m-head"><div><span class="kind">${u.esc(m.kind || KIND[m.type])}</span><h2>${u.esc(m.title)}</h2></div>${m.source ? `<span class="src">${m.source}</span>` : ""}</div><div class="m-body">${body}</div>`;
  }

  function renderModule(id) {
    const el = document.getElementById("m-" + id);
    const active = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
    el.innerHTML = moduleHTML(mod(id));
    if (active) {
      const t = el.querySelector(`[data-key="${CSS.escape(active)}"]`);
      if (t) t.focus({ preventScroll: true });
    }
  }

  /* ---------- Text für den Brief ---------- */
  function moduleText(m) {
    const s = ST[m.id];
    if (m.type === "scale") { const r = evalScale(m); return r && r.text ? r.text : ""; }
    if (m.type === "checklist") {
      const lines = m.groups.map(g => {
        const parts = g.items.filter(it => s.c[it.id]).map(it => {
          const v = (s.v[it.id] || "").trim();
          return (it.t || it.l) + (v ? ` (${v})` : "");
        });
        return parts.length ? `${g.title}: ${parts.join("; ")}.` : null;
      }).filter(Boolean);
      return lines.length ? (m.textTitle ? m.textTitle + "\n" : "") + lines.join("\n") : "";
    }
    if (m.type === "snippets") {
      return m.items.filter(it => s.on[it.id]).map(it => (s.txt[it.id] ?? it.text).trim()).filter(Boolean).join("\n\n");
    }
    return "";
  }

  function openItems() {
    const out = [];
    DEF.modules.filter(m => m.type === "checklist").forEach(m => {
      const s = ST[m.id];
      m.groups.forEach(g => g.items.forEach(it => {
        if (!s.c[it.id] && !s.na[it.id]) out.push({ m, g, it });
      }));
    });
    return out;
  }

  function renderOutput() {
    const blocks = DEF.modules.filter(m => m.type !== "links" && INC[m.id] !== false).map(moduleText).filter(Boolean);
    const open = openItems();
    if (appendOpen && open.length) blocks.push("Noch offen: " + open.map(o => o.it.l).join("; ") + ".");
    document.getElementById("outText").value = blocks.length ? blocks.join("\n\n") : "Noch keine Angaben.";

    const box = document.getElementById("openBox");
    const lists = DEF.modules.filter(m => m.type === "checklist");
    if (!lists.length) { box.hidden = true; } else {
      box.hidden = false;
      box.innerHTML = open.length
        ? `<b>Noch offen: ${open.length} Punkt${open.length > 1 ? "e" : ""}</b><ul>${open.slice(0, 12).map(o => `<li><a href="#ci-${o.m.id}-${o.it.id}">${u.esc(o.it.l)}</a></li>`).join("")}${open.length > 12 ? `<li>… und ${open.length - 12} weitere</li>` : ""}</ul>`
        : `<b>Alle Checklistenpunkte erledigt oder als nicht relevant markiert.</b>`;
    }
    DEF.modules.forEach(m => {
      const a = document.querySelector(`[data-nav="${m.id}"] .n`);
      if (!a) return;
      let n = 0;
      const s = ST[m.id];
      if (m.type === "scale") n = Object.keys(s.i).length + Object.keys(s.f).filter(k => String(s.f[k]).trim() !== "" && s.f[k] !== m._f0[k]).length;
      if (m.type === "checklist") { const tot = m.groups.reduce((x, g) => x + g.items.length, 0); n = Object.keys(s.c).length + Object.keys(s.na).length; a.textContent = n ? `${n}/${tot}` : ""; a.parentElement.classList.toggle("has", n > 0); return; }
      if (m.type === "snippets") n = Object.keys(s.on).length;
      a.textContent = n ? n : "";
      a.parentElement.classList.toggle("has", n > 0);
    });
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

    const crumbs = [`<a href="index.html">Neuromuskuläre Ambulanz</a>`].concat((def.crumbs || []).map(c => `<a href="${u.esc(c.href)}">${u.esc(c.label)}</a>`)).join(" · ");
    const outMods = def.modules.filter(m => m.type !== "links");
    document.body.innerHTML = `
      <header class="top"><div class="top-in pad">
        <div><div class="crumbs">${crumbs}</div><h1>${u.esc(def.title)}</h1>${def.lead ? `<p>${def.lead}</p>` : ""}</div>
        <div class="top-actions"><button class="btn" type="button" id="printBtn">Drucken</button><button class="btn" type="button" id="resetBtn">Alles leeren</button></div>
      </div></header>
      <nav class="sec" aria-label="Abschnitte"><div class="in pad">${def.modules.map(m => `<a href="#m-${m.id}" data-nav="${m.id}">${u.esc(m.short || m.title)}<span class="n"></span></a>`).join("")}</div></nav>
      <div class="wrap pad">
        <main>${def.modules.map(m => `<section class="m" id="m-${m.id}"></section>`).join("")}</main>
        <aside class="out-col">
          <div class="out">
            <div class="out-head"><b>Text für den Arztbrief</b><button class="btn primary small" type="button" id="copyBtn">Kopieren</button></div>
            <div class="out-inc">${outMods.map(m => `<label><input type="checkbox" data-inc="${m.id}" checked>${u.esc(m.short || m.title)}</label>`).join("")}
              ${def.modules.some(m => m.type === "checklist") ? `<label><input type="checkbox" id="appendOpen">offene Punkte anhängen</label>` : ""}</div>
            <textarea id="outText" aria-label="Text für den Arztbrief" spellcheck="false"></textarea>
            <div class="out-foot">Wird bei jeder Eingabe neu erstellt. Erst kopieren, dann im Brief nachbearbeiten.</div>
          </div>
          <div class="open-box" id="openBox" hidden></div>
        </aside>
        <footer class="note">${def.footer || ""} Dokumentationshilfe, kein Medizinprodukt und kein Diagnoseinstrument. Eingaben werden weder gespeichert noch übertragen: Beim Neuladen oder Schließen der Seite ist alles leer.</footer>
      </div>`;
    document.title = def.title + " · Neuromuskuläre Ambulanz";
    def.modules.forEach(m => renderModule(m.id));
    renderOutput();
    bind();
  };

  function bind() {
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      const m = b.dataset.m ? mod(b.dataset.m) : null, s = m ? ST[m.id] : null;
      switch (b.dataset.act) {
        case "opt": {
          const v = +b.dataset.v;
          if (s.i[b.dataset.i] === v) delete s.i[b.dataset.i]; else s.i[b.dataset.i] = v;
          break;
        }
        case "seg": s.f[b.dataset.f] = s.f[b.dataset.f] === b.dataset.v ? "" : b.dataset.v; break;
        case "max":
          m.groups.forEach(g => g.items.forEach(it => { if ((!it.show || it.show(s)) && s.i[it.id] === undefined) s.i[it.id] = Math.max(...it.options.map(o => o[0])); }));
          break;
        case "clear": s.i = {}; break;
        case "chk": s.c[b.dataset.i] ? delete s.c[b.dataset.i] : (s.c[b.dataset.i] = true, delete s.na[b.dataset.i]); break;
        case "na": s.na[b.dataset.i] ? delete s.na[b.dataset.i] : (s.na[b.dataset.i] = true, delete s.c[b.dataset.i]); break;
        case "snip": s.on[b.dataset.i] ? delete s.on[b.dataset.i] : (s.on[b.dataset.i] = true); break;
        default: return;
      }
      renderModule(m.id); renderOutput();
    });
    document.addEventListener("input", e => {
      const t = e.target, m = t.dataset.m ? mod(t.dataset.m) : null;
      if (t.dataset.inc) { INC[t.dataset.inc] = t.checked; renderOutput(); return; }
      if (t.id === "appendOpen") { appendOpen = t.checked; renderOutput(); return; }
      if (!m) return;
      const s = ST[m.id];
      if (t.dataset.f) {
        s.f[t.dataset.f] = t.value;
        refreshResult(m.id);
      }
      if (t.dataset.ci) s.v[t.dataset.ci] = t.value;
      if (t.dataset.si) s.txt[t.dataset.si] = t.value;
      renderOutput();
    });
    document.getElementById("copyBtn").addEventListener("click", async e => {
      const ta = document.getElementById("outText"), btn = e.currentTarget;
      let ok = false;
      try { await navigator.clipboard.writeText(ta.value); ok = true; } catch (err) { }
      if (!ok) { try { ta.select(); ok = document.execCommand("copy"); } catch (err) { } }
      btn.textContent = ok ? "Kopiert" : "Text markiert";
      setTimeout(() => { btn.textContent = "Kopieren"; }, 1800);
    });
    document.getElementById("resetBtn").addEventListener("click", () => {
      if (!confirm("Alle Eingaben auf dieser Seite löschen?")) return;
      location.reload();
    });
    document.getElementById("printBtn").addEventListener("click", () => window.print());
    // Beim Zurückspringen aus dem Browser-Cache nicht den alten Stand zeigen
    window.addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
  }
})(typeof window !== "undefined" ? window : globalThis);
