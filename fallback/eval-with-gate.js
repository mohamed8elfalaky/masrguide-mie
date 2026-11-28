// Worker C — heldout evaluation: baseline vs plain-threshold control vs gate.
// Thresholds were fixed on CALIBRATION data only (see train-gate.js); heldout
// is evaluation only. Three arms:
//   A baseline:  prototype n-model, T=0.35 (chat() default), no gate.
//   B control:   same, plain threshold T=0.70 (best plain threshold on calibration).
//   C gate:      gate + grey zone (lo=0.3, hi=0.6, grey threshold 0.5).
// Plus a phrasing-type breakdown of the Instinct 102 set.
'use strict';
const fs = require('fs');
const path = require('path');
const MIE = require('../prototype/mie.js');
const { makeEngine, evaluate, loadHeldout } = require('./eval-harness.js');

const gate = JSON.parse(fs.readFileSync(path.join(__dirname, 'gate-model.json'), 'utf8'));
function gateScore(maskedText) {
  const f = MIE.featurize(maskedText);
  let z = gate.b;
  for (const k in f) { const w = gate.W[k]; if (w) z += w * f[k]; }
  return 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
}

const E = makeEngine();
const sets = loadHeldout();

// The harness classifyText calls opts.gate(masked) — wrap gateScore so the
// harness's own masked text is used (same input the classifier sees).
const gateFn = masked => gateScore(masked);

const arms = {
  A_baseline_T035: { thresh: 0.35 },
  B_plain_T070: { thresh: 0.70 },
  C_gate: { thresh: 0.35, gate: gateFn, greyLo: gate.thresholds.greyLo, greyHi: gate.thresholds.greyHi, greyThresh: gate.thresholds.greyThresh },
};
const results = {};
for (const [name, opts] of Object.entries(arms)) {
  console.error('evaluating', name);
  results[name] = evaluate(E, sets, opts);
}
fs.mkdirSync(path.join(__dirname, 'eval'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'eval', 'with-gate.json'), JSON.stringify(results, null, 2), 'utf8');

// --- phrasing-type tagger for the Instinct 102 set ---
const EGY = /(عايز|عايزه|ازاي|ايه|فين|كام|ده|دي|دول|يعني|طب|بقى|بقي|عندي|ممكن|احجز|وريني|قولي|رتبلي|خليني|عشان|كده|كدا|النهارده|بكره|امبارح|جنب|قدام|تعالى|يلا|انا|احنا|عاوز|نفسي|شوف|هات|جبلي|دكتور|كشري|اركن|عربيتي)/;
const FRANCO = /\b\w*[37]\w*\b|ya3ni|a3mel|3ayez|3ayza|ezay|fein|eh\b|keda|aswan|alexandria/i;
function tagType(text) {
  const hasAr = /[\u0600-\u06FF]/.test(text);
  const hasLat = /[a-zA-Z]/.test(text);
  if (hasAr && hasLat) return 'mixed';
  if (hasAr) return EGY.test(MIE.norm(text)) ? 'egyptian' : 'msa';
  if (FRANCO.test(text)) return 'franco';
  return 'english';
}
const breakdown = {};
for (const [armName, opts] of Object.entries(arms)) {
  const byType = {};
  for (const r of sets.instinct102) {
    const t = tagType(r.text);
    const ent = E.extract(r.text);
    const cl = E.classify(ent.masked);
    let pred;
    if (!opts.gate) pred = cl.p < opts.thresh ? 'other' : cl.intent;
    else {
      const g = gateScore(ent.masked);
      if (g >= opts.greyHi) pred = 'other';
      else if (g <= opts.greyLo) pred = cl.p < opts.thresh ? 'other' : cl.intent;
      else pred = cl.p < opts.greyThresh ? 'other' : cl.intent;
    }
    const b = byType[t] || (byType[t] = { n: 0, ok: 0, other_n: 0, other_ok: 0, in_n: 0, in_ok: 0 });
    b.n++; if (pred === r.gold) b.ok++;
    if (r.gold === 'other') { b.other_n++; if (pred === 'other') b.other_ok++; }
    else { b.in_n++; if (pred === r.gold) b.in_ok++; }
  }
  breakdown[armName] = byType;
}
fs.writeFileSync(path.join(__dirname, 'eval', 'instinct102-phrasing.json'), JSON.stringify({ tagger: 'heuristic: Arabic+EGY markers->egyptian, Arabic w/o markers->msa, Latin+Franco markers (3/7 digits, ya3ni/a3mel/3ayez...)->franco, Latin otherwise->english, both scripts->mixed', breakdown }, null, 2), 'utf8');

// --- gate-score diagnostics on heldout (informational) ---
const diag = {};
for (const [setName, rows] of Object.entries(sets)) {
  const inG = [], outG = [];
  for (const r of rows) {
    const g = gateScore(E.extract(r.text).masked);
    (r.gold === 'other' ? outG : inG).push(g);
  }
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const frac = (a, lo, hi) => a.filter(x => x >= lo && x < hi).length;
  diag[setName] = {
    in_domain_n: inG.length, in_domain_gate_mean: +mean(inG).toFixed(3),
    in_domain_gate_ge06: frac(inG, 0.6, 1.01), in_domain_gate_grey: frac(inG, 0.3, 0.6),
    other_n: outG.length, other_gate_mean: +mean(outG).toFixed(3),
    other_gate_ge06: frac(outG, 0.6, 1.01), other_gate_grey: frac(outG, 0.3, 0.6),
  };
}
fs.writeFileSync(path.join(__dirname, 'eval', 'gate-diagnostics.json'), JSON.stringify(diag, null, 2), 'utf8');
console.log(JSON.stringify({ results: Object.fromEntries(Object.entries(results).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([s, x]) => [s, { n: x.n, acc: x.acc, in_domain_acc: x.in_domain_acc, other_acc: x.other_acc }]))])), breakdown, diag }, null, 2));
