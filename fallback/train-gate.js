// Worker C — fallback gate training + threshold calibration.
//
// DESIGN (see fallback-design.md for full reasoning):
//   Binary logistic-regression gate, P(out-of-scope), over the SAME hashed
//   features the intent classifier sees (MIE.featurize on extract().masked).
//   - Positive (y=1): dialect-BALANCED sample of cleaned big271k out_of_scope
//     rows only: 2,000 per dialect x 7 dialects = 14,000.
//   - Negative (y=0): train/ rows whose MIE intent != other (synthetic train
//     9,900 + owner train 114 = 10,014). The train/ `other` rows are excluded:
//     they are already handled by the classifier's own `other` class.
//   - `unsure` rows (51,493): NEVER trained on (ambiguous label). Used only
//     as a calibration diagnostic (their gate scores should sit mid-range).
//   - Calibration sets (disjoint from gate training): validation 1,650
//     in-domain rows + 500/dialect big271k-clean out_of_scope rows (3,500).
//     Thresholds are picked on THESE sets only — never on heldout.
//   - Inference rule (two thresholds + grey zone):
//       g >= HI  -> 'other'            (gate confident: out of scope)
//       g <= LO  -> classifier rule    (gate confident: in domain)
//       else     -> classifier rule with stricter threshold GREY_T
//     This keeps in-domain behaviour identical where the gate is sure the
//     query is in-domain, and only overrules the classifier where the gate
//     is sure it is out-of-scope.
'use strict';
const fs = require('fs');
const path = require('path');
const MIE = require('../prototype/mie.js');
const { makeEngine, loadCSV, OWNER_TO_MIE } = require('./eval-harness.js');

const ROOT = path.resolve(__dirname, '..');
const DIM = MIE.DIM;

// --- seeded RNG (mulberry32) ---
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}

const E = makeEngine();
function masked(text) { return E.extract(text).masked; }

function sigmoid(x) { return 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, x)))); }

// --- load cleaned big271k, group OOS by dialect ---
const byDialect = {};
for (const line of fs.readFileSync(path.join(__dirname, 'big271k-clean.jsonl'), 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line);
  if (r.label !== 'out_of_scope') continue;
  (byDialect[r.dialect] = byDialect[r.dialect] || []).push(r.text);
}
const DIALECTS = ['egy', 'en', 'gulf', 'levant', 'maghreb', 'iraqi', 'sudanese'];
const rand = rng(20261128);
const gateOOS = [], calibOOS = [];
for (const d of DIALECTS) {
  const rows = shuffle(byDialect[d].slice(), rand);
  gateOOS.push(...rows.slice(0, 2000).map(t => ({ text: t, dialect: d })));
  calibOOS.push(...rows.slice(2000, 2500).map(t => ({ text: t, dialect: d })));
}
console.log('gate OOS:', gateOOS.length, 'calib OOS:', calibOOS.length);

// --- in-domain negatives from train/ ---
function inDomainRows(rel) {
  return loadCSV(rel).filter(r => r.gold !== 'other');
}
const gateNeg = [
  ...inDomainRows('training-data/train/synthetic_augmented-15600-train.csv'),
  ...inDomainRows('training-data/train/mohamed-handlabeled-train.csv'),
];
const calibNeg = inDomainRows('training-data/train/synthetic_augmented-15600-validation.csv');
console.log('gate in-domain:', gateNeg.length, 'calib in-domain:', calibNeg.length);

// --- featurise (masked text, same input the classifier sees) ---
function featuriseAll(rows, y) {
  return rows.map(r => ({ f: MIE.featurize(masked(r.text)), y, text: r.text, dialect: r.dialect || null, gold: r.gold || null }));
}
console.log('featurising gate training rows...');
const train = shuffle([
  ...featuriseAll(gateOOS, 1),
  ...featuriseAll(gateNeg, 0),
], rand);

// --- logistic regression, plain SGD, L2 ---
const W = {}; let b = 0;
const EPOCHS = 10, LR = 0.8, L2 = 1e-5;
for (let ep = 0; ep < EPOCHS; ep++) {
  shuffle(train, rand);
  let loss = 0;
  for (const ex of train) {
    let z = b;
    for (const k in ex.f) { const w = W[k]; if (w) z += w * ex.f[k]; }
    const p = sigmoid(z);
    const err = p - ex.y;
    loss += -(ex.y ? Math.log(Math.max(p, 1e-9)) : Math.log(Math.max(1 - p, 1e-9)));
    b -= LR * err;
    for (const k in ex.f) {
      const g = err * ex.f[k] + L2 * (W[k] || 0);
      W[k] = (W[k] || 0) - LR * g;
      if (Math.abs(W[k]) < 1e-6) delete W[k];
    }
  }
  console.log(`epoch ${ep + 1}/${EPOCHS} avg loss ${(loss / train.length).toFixed(4)} weights ${Object.keys(W).length}`);
}
function gateScore(maskedText) {
  const f = MIE.featurize(maskedText);
  let z = b;
  for (const k in f) { const w = W[k]; if (w) z += w * f[k]; }
  return sigmoid(z);
}

// --- calibration: gate score distributions + threshold sweep ---
console.log('featurising calibration rows...');
const calib = [
  ...calibNeg.map(r => ({ text: r.text, y: 0, gold: r.gold })),
  ...calibOOS.map(r => ({ text: r.text, y: 1, dialect: r.dialect })),
];
// score each once (classifier + gate), reuse for the whole sweep
const scored = calib.map(r => {
  const ent = E.extract(r.text);
  const cl = E.classify(ent.masked);
  return { ...r, p: cl.p, raw: cl.intent, g: gateScore(ent.masked) };
});
function pct(arr, q) { const s = arr.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; }
const gNeg = scored.filter(s => s.y === 0).map(s => s.g);
const gPos = scored.filter(s => s.y === 1).map(s => s.g);
console.log('gate score | in-domain calib: p10=%.3f p50=%.3f p90=%.3f mean=%.3f', pct(gNeg, .1), pct(gNeg, .5), pct(gNeg, .9), gNeg.reduce((a, x) => a + x, 0) / gNeg.length);
console.log('gate score | OOS calib:       p10=%.3f p50=%.3f p90=%.3f mean=%.3f', pct(gPos, .1), pct(gPos, .5), pct(gPos, .9), gPos.reduce((a, x) => a + x, 0) / gPos.length);

// unsure diagnostic: 700 random unsure rows (100/dialect), gate scores only
const unsureByD = {};
for (const line of fs.readFileSync(path.join(__dirname, 'big271k-clean.jsonl'), 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line);
  if (r.label !== 'unsure') continue;
  (unsureByD[r.dialect] = unsureByD[r.dialect] || []).push(r.text);
}
const unsureScores = [];
for (const d of DIALECTS) {
  const rows = shuffle(unsureByD[d].slice(), rand).slice(0, 100);
  for (const t of rows) unsureScores.push(gateScore(masked(t)));
}
console.log('gate score | UNSURE (n=700, diagnostic only): p10=%.3f p50=%.3f p90=%.3f mean=%.3f',
  pct(unsureScores, .1), pct(unsureScores, .5), pct(unsureScores, .9), unsureScores.reduce((a, x) => a + x, 0) / unsureScores.length);

// threshold sweep on calibration only
function runRule(s, lo, hi, gt, baseT) {
  if (s.g >= hi) return 'other';
  if (s.g <= lo) return s.p < baseT ? 'other' : s.raw;
  return s.p < gt ? 'other' : s.raw;
}
function calibAcc(lo, hi, gt, baseT) {
  let ok = 0, inN = 0, inOk = 0, oN = 0, oOk = 0;
  for (const s of scored) {
    const pred = runRule(s, lo, hi, gt, baseT);
    const want = s.y === 1 ? 'other' : s.gold;
    const good = pred === want;
    if (good) ok++;
    if (s.y === 1) { oN++; if (good) oOk++; } else { inN++; if (good) inOk++; }
  }
  return { total: ok / scored.length, inDomain: inOk / inN, oos: oOk / oN };
}
const BASE_T = 0.35;
console.log('calibration baseline (no gate, T=0.35):', JSON.stringify(calibAcc(0, 1.01, 0.35, BASE_T)));
// plain threshold sweep (no gate) — control
for (const t of [0.35, 0.45, 0.5, 0.6, 0.7]) {
  console.log('  plain threshold T=%.2f: %s', t, JSON.stringify(calibAcc(0, 1.01, t, t)));
}
const grid = [];
for (const lo of [0.2, 0.3, 0.4]) for (const hi of [0.6, 0.7, 0.8]) for (const gt of [0.45, 0.5, 0.6]) {
  const a = calibAcc(lo, hi, gt, BASE_T);
  grid.push({ lo, hi, gt, ...a });
}
grid.sort((a, b) => b.total - a.total);
console.log('top gate settings on calibration:');
grid.slice(0, 8).forEach(g => console.log('  ', JSON.stringify(g)));
const best = grid[0];
console.log('CHOSEN:', JSON.stringify(best));

fs.writeFileSync(path.join(__dirname, 'gate-model.json'), JSON.stringify({
  b, W, thresholds: { base: BASE_T, greyLo: best.lo, greyHi: best.hi, greyThresh: best.gt },
  trained_on: { oos_per_dialect: 2000, oos_total: 14000, in_domain_total: gateNeg.length, epochs: EPOCHS, lr: LR, l2: L2, seed: 20261128 },
  calibration: { best, top_grid: grid.slice(0, 8), gate_score_summary: { in_domain: { p10: pct(gNeg, .1), p50: pct(gNeg, .5), p90: pct(gNeg, .9) }, oos: { p10: pct(gPos, .1), p50: pct(gPos, .5), p90: pct(gPos, .9) }, unsure: { p10: pct(unsureScores, .1), p50: pct(unsureScores, .5), p90: pct(unsureScores, .9) } } },
}, null, 2));
console.log('gate model saved.');
