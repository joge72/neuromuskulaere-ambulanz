/* Bausteine für den krankheitsspezifischen Neurostatus.
 *
 * Befundzeile:  { id, l: "Bezeichnung", norm: "Text, wenn unauffällig", nl: "Beschriftung des Normal-Knopfs",
 *                 o: [[schlüssel, "auffälliger Befund"], ...], side: true (Seitenangabe), tl: "Bezeichnung im Text" }
 * Raster:       { id, l, grid: "mrc" | "reflex", rows: [[id, "Bezeichnung", nurEinmal, zähltZumMRCSummenscore]] }
 */
(function (root) {
  "use strict";
  const NMA = root.NMA = root.NMA || {};

  /* Muskelgruppen; ● = MRC-Summenscore (Kleyweg et al. 1991) */
  const MUSKELN = {
    nflex: ["nflex", "Nackenbeugung", true],
    next: ["next", "Nackenstreckung", true],
    schab: ["schab", "Schulterabduktion", false, true],
    ellf: ["ellf", "Ellenbogenbeugung", false, true],
    elle: ["elle", "Ellenbogenstreckung"],
    handext: ["handext", "Handgelenksstreckung", false, true],
    fflex: ["fflex", "Fingerbeugung (tief)"],
    fext: ["fext", "Fingerstreckung"],
    fspr: ["fspr", "Fingerspreizung"],
    dab: ["dab", "Daumenabduktion"],
    hfl: ["hfl", "Hüftbeugung", false, true],
    hext: ["hext", "Hüftstreckung"],
    habd: ["habd", "Hüftabduktion"],
    kext: ["kext", "Kniestreckung", false, true],
    kfl: ["kfl", "Kniebeugung"],
    df: ["df", "Fußhebung", false, true],
    pf: ["pf", "Fußsenkung"],
    gzh: ["gzh", "Großzehenhebung"]
  };

  const ns = {
    mrc: ids => ({ id: "mrc", l: "Kraft (MRC)", tl: "Kraft (MRC)", grid: "mrc", rows: ids.map(k => MUSKELN[k]) }),
    reflexe: (extra = []) => ({ id: "mer", l: "Muskeleigenreflexe", tl: "MER", grid: "reflex",
      rows: [["bsr", "BSR"], ["rpr", "RPR"], ["tsr", "TSR"], ["psr", "PSR"], ["asr", "ASR"]].concat(extra) }),
    sens: (d) => ({ id: "sens", l: "Sensibilität", norm: "Sensibilität intakt", nl: "intakt", d,
      o: [["distal", "distal vermindert", "distal vermindert (strumpf-/handschuhförmig)"], ["vib", "Pallhypästhesie"], ["sonst", "andere Störung"]] }),
    koord: { id: "koord", l: "Koordination", norm: "Koordination unauffällig",
      o: [["parese", "paresebedingt verlangsamt"], ["atax", "ataktisch"]] },
    gang: { id: "gang", l: "Gang", norm: "Gang frei", nl: "frei",
      o: [["spast", "spastisch"], ["stepp", "Steppergang"], ["watschel", "Watschelgang"], ["unsicher", "unsicher"], ["hilfe", "mit Hilfsmittel"], ["nicht", "nicht gehfähig"]] },
    gangproben: (extra = []) => ({ id: "gangprob", l: "Gangproben", norm: "Zehen- und Fersengang sowie Aufstehen aus der Hocke möglich", nl: "möglich",
      o: [["zehen", "Zehengang erschwert"], ["fersen", "Fersengang erschwert"], ["hocke", "Aufstehen aus der Hocke erschwert"], ["stuhl", "Aufstehen vom Stuhl nur mit Armeinsatz"]].concat(extra) }),
    romberg: { id: "romberg", l: "Romberg", norm: "Romberg-Stehversuch unauffällig", o: [["schw", "Schwanken"], ["fall", "Fallneigung"]] },
    okulo: (extra = []) => ({ id: "okulo", l: "Okulomotorik", norm: "Okulomotorik frei", nl: "frei", o: [["einschr", "eingeschränkt"]].concat(extra) })
  };
  ns.MUSKELN = MUSKELN;
  NMA.ns = ns;
})(typeof window !== "undefined" ? window : globalThis);
