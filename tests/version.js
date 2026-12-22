/* Versionskennung der Dateiverweise: assets/nma.js?v=… in allen HTML-Seiten.
 * Die Kennung ist die Prüfsumme über assets/ und daten/. Ändert sich dort etwas, laden die Browser sofort die neue
 * Fassung, und es mischen sich nie alte und neue Dateien. Aufruf nach jeder Änderung: node tests/version.js
 * (tests/run.js meldet, wenn es vergessen wurde.) */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const dateien = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? dateien(d + "/" + e.name) : [d + "/" + e.name]);
const seiten = () => fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
function kennung() {
  const h = crypto.createHash("sha256");
  [...dateien("assets"), ...dateien("daten")].sort().forEach(f => { h.update(f); h.update(fs.readFileSync(path.join(ROOT, f))); });
  return h.digest("hex").slice(0, 8);
}
/* lokale Verweise auf assets/ und daten/ in einer Seite: [Pfad, Kennung oder ""] */
const REF = /((?:src|href)=")((?:assets|daten)\/[^"?]+)(?:\?v=([0-9a-f]*))?(")/g;
const verweise = html => [...html.matchAll(REF)].map(m => [m[2], m[3] || ""]);
function setzen() {
  const v = kennung(); let n = 0;
  seiten().forEach(f => {
    const p = path.join(ROOT, f), alt = fs.readFileSync(p, "utf8"), neu = alt.replace(REF, (_, a, pfad, __, z) => `${a}${pfad}?v=${v}${z}`);
    if (neu !== alt) { fs.writeFileSync(p, neu); n++; }
  });
  return { v, n };
}
module.exports = { kennung, seiten, verweise, ROOT };
if (require.main === module) { const r = setzen(); console.log(`Version ${r.v}: ${r.n} Seite${r.n === 1 ? "" : "n"} aktualisiert`); }
