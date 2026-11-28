'use strict';
/* MIE intent classifier training — Worker B (model v1).
 *
 * Trains a softmax-regression intent classifier with EXACTLY the prototype
 * architecture so the output is drop-in compatible with mie.js classify():
 *   - input: Engine.extract(text).masked  (same masking as inference time)
 *   - features: mie.js featurize() — hashed w:/b:/c3:/c4:, DIM 1<<15, L2-normalised
 *   - model: {intent:{classes, b, W}, name, stop} with classes in prototype order
 *
 * Data (train/ ONLY — heldout/ is never read here):
 *   - mohamed-handlabeled-train.csv (125 rows, owner labels)
 *   - synthetic_augmented-15600-train.csv (10,800 rows, 12 owner labels x 900)
 *   - synthetic_augmented-15600-validation.csv (1,800 rows; tuning, then folded in)
 *   - mie-phrase-grammar-patterns.js: food/budget/nearby_help have NO csv rows,
 *     so their training examples are generated from these grammars with real
 *     slot values from the prototype data (govs, places, cuisines).
 * `name` (ranker weights) and `stop` are INHERITED from the prototype n-model:
 * there is no ranker training data in train/ — no ranker retraining is attempted.
 *
 * Pipeline: load -> generate -> featurize (cached)
 *   -> Stage A: 5-fold CV on the 125 hand rows selects handW + genN
 *      (synthetic validation cannot measure hand-written phrasing, so the
 *      hand rows — train/ data, never heldout — are the tuning signal here)
 *   -> Stage B: sweep of lr / L2 / epochs on synthetic validation, selected
 *      by validation accuracy with mean-p(truth) as tie-break (confidence
 *      matters: mie.js chat() maps p<0.35 to 'other')
 *   -> final fit on train+validation -> round/prune/serialize ->
 *      write model-v1.json + 150,000-byte chunks -> verify reload + reassembly.
 *
 * Usage: node train_intent.js
 *   Env: MIE_SKIP_CV=1 skips Stage A (uses recorded best handW=20, genN=300).
 *        MIE_SKIP_SWEEP=1 skips Stage B (uses MIE_* overrides or defaults).
 *        MIE_LR, MIE_L2, MIE_EPOCHS, MIE_HANDW, MIE_GENN override hyperparameters.
 * Runtime: featurisation ~1 min; Stage A ~20 min; Stage B ~4 min; final fit ~2 min.
 * With both stages skipped: ~3 min.
 */
const fs = require('fs');
const path = require('path');
const BASE = path.resolve(__dirname, '..');
const MIE = require(path.join(BASE, 'prototype/mie.js'));

const CLASSES = ['plan_trip', 'edit_plan', 'discover', 'compare', 'get_there', 'food',
  'budget', 'place_info', 'nearby_help', 'weather', 'greet_help', 'other', 'booking', 'activities'];
const C = CLASSES.length;
const DIM = MIE.DIM; // 1<<15
const CLS = {};
CLASSES.forEach((c, i) => { CLS[c] = i; });

const OWNER_MAP = {
  trip_planning: 'plan_trip', directions: 'get_there',
  recommend_places: 'discover', search_places: 'discover',
  compare_places: 'compare', greeting: 'greet_help',
  out_of_scope: 'other', follow_up: 'edit_plan',
  place_info: 'place_info', weather: 'weather',
  booking: 'booking', activities: 'activities',
};

/* ---------- utils ---------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
}
function parseCSV(text) {
  const rows = [];
  let i = 0, field = '', row = [], inQ = false;
  while (i < text.length) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; }
        else { inQ = false; i++; }
      } else { field += c; i++; }
    } else if (c === '"') { inQ = true; i++; }
    else if (c === ',') { row.push(field); field = ''; i++; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = []; i++;
    } else { field += c; i++; }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}
function loadCSV(rel) {
  const rows = parseCSV(fs.readFileSync(path.join(BASE, rel), 'utf8'));
  const header = rows[0];
  return rows.slice(1).filter(r => r.length >= 2).map(r => {
    const o = {};
    header.forEach((h, j) => { o[h] = r[j]; });
    return o;
  });
}
function loadChunks(prefix, n) {
  let s = '';
  for (let i = 0; i < n; i++) {
    s += fs.readFileSync(path.join(BASE, prefix + '.' + String(i).padStart(2, '0') + '.txt'), 'utf8').replace(/\n$/, '');
  }
  return s;
}
function countBy(rows, key) {
  const c = {};
  rows.forEach(r => { c[r[key]] = (c[r[key]] || 0) + 1; });
  return c;
}

/* ---------- load prototype data + model (for Engine + inherited fields) ---------- */
console.log('loading prototype data + n-model ...');
const protoModel = JSON.parse(loadChunks('prototype/n', 11));
const data = JSON.parse(loadChunks('prototype/d', 9));
const E = new MIE.Engine(data, protoModel);
console.log('data: ' + data.places.length + ' places, ' + data.govs.length + ' govs, ' + data.cuisines.length + ' cuisines');

/* ---------- load CSV training data ---------- */
const handRows = loadCSV('training-data/train/mohamed-handlabeled-train.csv');
const synTrain = loadCSV('training-data/train/synthetic_augmented-15600-train.csv');
const synVal = loadCSV('training-data/train/synthetic_augmented-15600-validation.csv');
console.log('hand train: ' + handRows.length + ' ' + JSON.stringify(countBy(handRows, 'intent')));
console.log('synthetic train: ' + synTrain.length);
console.log('synthetic validation: ' + synVal.length);

/* ---------- generate food / budget / nearby_help from the grammar file ---------- */
const grammar = require(path.join(BASE, 'training-data/train/mie-phrase-grammar-patterns.js'));
const GEN_CLASSES = ['food', 'budget', 'nearby_help'];
const GEN_TARGET = 900; // per class, = the synthetic 900/class (see README for justification)

function uniq(arr) { return [...new Set(arr.filter(x => x && String(x).trim().length > 0))]; }
const govNames = uniq(data.govs.flatMap(g => [g.ar, g.en].concat((g.cities || []).flatMap(c => [c.ar, c.en]))));
const placeNames = uniq(data.places.flatMap(p => [p.name.ar, p.name.en]));
const cuisineNames = uniq(data.cuisines.flatMap(c => [c.ar, c.en]));
const dayVals = ['يومين', '3 ايام', 'يوم واحد', '4 ايام', '5 ايام', 'اسبوع', 'يوم', '2 days', '3 days', '4 days', '5 days', 'a week', 'يومين', '3 ايام'];
const moneyVals = ['3000 جنيه', '5000 جنيه', '2000 جنيه', '10000 جنيه', '1500 جنيه', '7000 جنيه', '1000 جنيه', '4000 جنيه', '3000', '5000', 'EGP 3000', '2000 جنيه', '6000 جنيه'];
const peopleVals = ['شخصين', '3 اشخاص', '4 افراد', '5 people', '2 people', '6 افراد', '3 people', '4 اشخاص', 'شخصين'];
const catVals = ['ثقافية', 'ترفيهية', 'دينية', 'علاجية', 'رياضية', 'سفاري', 'cultural', 'historical', 'beach', 'religious'];
const SLOT_POOLS = { G: govNames, P: placeNames, C: catVals, F: cuisineNames, O: govNames, D: dayVals, M: moneyVals, N: peopleVals };

function generateGrammarRows(target) {
  const rng = mulberry32(20261128);
  const out = {}; // intent -> [{text, intent}]
  for (const intent of GEN_CLASSES) {
    const templates = grammar[intent];
    const seen = new Set();
    const rows = [];
    let attempts = 0;
    // round-robin over templates so every template is covered evenly
    let ti = 0;
    while (rows.length < target && attempts < 60000) {
      attempts++;
      const tpl = templates[ti % templates.length];
      ti++;
      const slots = {};
      const text = tpl.replace(/\{([GPCFODMN])\}/g, (m, s) => {
        if (!(s in slots)) slots[s] = SLOT_POOLS[s][Math.floor(rng() * SLOT_POOLS[s].length)];
        return slots[s];
      });
      const key = MIE.norm(text);
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ text: text, intent: intent });
    }
    out[intent] = rows;
    console.log('generated ' + intent + ': ' + rows.length + ' unique rows from ' + templates.length +
      ' templates (' + attempts + ' attempts)');
  }
  return out;
}
const genRows = generateGrammarRows(GEN_TARGET);

/* ---------- assemble labelled rows ---------- */
function toLabelled(csvRows, src) {
  return csvRows.map(r => ({ text: r.text, intent: OWNER_MAP[r.intent], src: src }));
}
const trainRows = toLabelled(handRows, 'hand').concat(toLabelled(synTrain, 'synthetic'));
const valRows = toLabelled(synVal, 'validation');
const genAll = GEN_CLASSES.flatMap(k => genRows[k].map(r => ({ text: r.text, intent: r.intent, src: 'grammar' })));
// sanity: every row mapped
for (const r of trainRows.concat(valRows)) {
  if (!r.intent) throw new Error('unmapped owner label in ' + JSON.stringify(r));
}
console.log('train rows (csv): ' + trainRows.length + ' ' + JSON.stringify(countBy(trainRows, 'intent')));
console.log('validation rows: ' + valRows.length);
console.log('generated rows: ' + genAll.length + ' ' + JSON.stringify(countBy(genAll, 'intent')));

/* ---------- featurise: extract -> masked -> featurize (cached) ---------- */
function featurise(rows, label) {
  const out = new Array(rows.length);
  const t0 = Date.now();
  for (let i = 0; i < rows.length; i++) {
    const ent = E.extract(rows[i].text);
    const f = MIE.featurize(ent.masked);
    const keys = Object.keys(f);
    const idx = new Int32Array(keys.length);
    const val = new Float64Array(keys.length);
    for (let j = 0; j < keys.length; j++) { idx[j] = +keys[j]; val[j] = f[keys[j]]; }
    out[i] = { idx: idx, val: val, y: CLS[rows[i].intent], masked: ent.masked, src: rows[i].src, text: rows[i].text };
    if ((i + 1) % 4000 === 0) console.log('  featurised ' + label + ' ' + (i + 1) + '/' + rows.length + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + 's)');
  }
  console.log('featurised ' + label + ': ' + rows.length + ' rows in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
  return out;
}
const XtrainCsv = featurise(trainRows, 'train-csv');
const Xval = featurise(valRows, 'validation');
const Xgen = featurise(genAll, 'generated');
// distinct masked forms per generated class (effective diversity, cf. README)
for (const intent of GEN_CLASSES) {
  const forms = new Set(Xgen.filter(r => CLASSES[r.y] === intent).map(r => r.masked));
  console.log('distinct masked forms for ' + intent + ': ' + forms.size + ' (of ' + genRows[intent].length + ' raw rows)');
}

/* ---------- trainer: minibatch SGD softmax regression ---------- */
function trainModel(X, hp) {
  const W = new Float64Array(C * DIM);
  const b = new Float64Array(C);
  const gradW = new Float64Array(C * DIM);
  const gradB = new Float64Array(C);
  const touched = new Int32Array(C * DIM); // over-allocated stamp list; we use a flag array instead
  const flag = new Uint8Array(C * DIM);
  const touchedList = [];
  const n = X.length;
  const order = Array.from({ length: n }, (_, i) => i);
  const rng = mulberry32(hp.seed || 7);
  const z = new Float64Array(C);
  for (let ep = 0; ep < hp.epochs; ep++) {
    shuffle(order, rng);
    for (let s = 0; s < n; s += hp.batch) {
      const B = Math.min(hp.batch, n - s);
      gradB.fill(0);
      touchedList.length = 0;
      let sumW = 0;
      for (let bi = 0; bi < B; bi++) {
        const r = X[order[s + bi]];
        const wRow = r.w || 1;
        sumW += wRow;
        for (let c = 0; c < C; c++) z[c] = b[c];
        for (let j = 0; j < r.idx.length; j++) {
          const h = r.idx[j], v = r.val[j];
          const base = h; // W layout: W[c*DIM + h]
          for (let c = 0; c < C; c++) z[c] += W[c * DIM + h] * v;
        }
        let mx = -Infinity;
        for (let c = 0; c < C; c++) if (z[c] > mx) mx = z[c];
        let sum = 0;
        for (let c = 0; c < C; c++) { z[c] = Math.exp(z[c] - mx); sum += z[c]; }
        for (let c = 0; c < C; c++) {
          const d = (z[c] / sum - (c === r.y ? 1 : 0)) * wRow;
          if (d === 0) continue;
          gradB[c] += d;
          for (let j = 0; j < r.idx.length; j++) {
            const gi = c * DIM + r.idx[j];
            if (!flag[gi]) { flag[gi] = 1; touchedList.push(gi); }
            gradW[gi] += d * r.val[j];
          }
        }
      }
      const inv = 1 / sumW;
      for (let c = 0; c < C; c++) b[c] -= hp.lr * gradB[c] * inv;
      for (let t = 0; t < touchedList.length; t++) {
        const gi = touchedList[t];
        W[gi] -= hp.lr * (gradW[gi] * inv + hp.l2 * W[gi]);
        gradW[gi] = 0;
        flag[gi] = 0;
      }
    }
  }
  return { W: W, b: b };
}
function evalDense(X, model) {
  // replicates Engine.classify + p<0.35 -> 'other' on dense weights.
  // Also returns meanPT (mean p of the true class) and lowConf (# rows with
  // p(best)<0.35): on synthetic validation accuracy saturates near 99.8%,
  // so confidence is the informative tie-break — a flat model collapses
  // to 'other' on hand-written text even when its argmax is right.
  const per = {};
  CLASSES.forEach(c => { per[c] = { n: 0, correct: 0 }; });
  let correct = 0, sumPT = 0, lowConf = 0;
  const z = new Float64Array(C);
  for (const r of X) {
    for (let c = 0; c < C; c++) z[c] = model.b[c];
    for (let j = 0; j < r.idx.length; j++) {
      const h = r.idx[j], v = r.val[j];
      for (let c = 0; c < C; c++) z[c] += model.W[c * DIM + h] * v;
    }
    let mx = -Infinity, best = 0;
    for (let c = 0; c < C; c++) if (z[c] > mx) { mx = z[c]; best = c; }
    let sum = 0;
    for (let c = 0; c < C; c++) { z[c] = Math.exp(z[c] - mx); sum += z[c]; }
    const p = z[best] / sum;
    sumPT += z[r.y] / sum;
    if (p < 0.35) lowConf++;
    let pred = best;
    if (p < 0.35) pred = CLS.other;
    const t = CLASSES[r.y];
    per[t].n++;
    if (pred === r.y) { correct++; per[t].correct++; }
  }
  let macroSum = 0, macroN = 0;
  for (const c of CLASSES) {
    if (per[c].n) { macroSum += per[c].correct / per[c].n; macroN++; }
  }
  return { acc: correct / X.length, correct: correct, n: X.length, macro: macroSum / macroN, per: per, meanPT: sumPT / X.length, lowConf: lowConf };
}
function buildTrainSet(handW, genN) {
  // genN is PER generated class (food/budget/nearby_help each get genN rows).
  const X = [];
  for (const r of XtrainCsv) { const c = Object.assign({}, r); c.w = (r.src === 'hand' ? handW : 1); X.push(c); }
  for (const intent of GEN_CLASSES) {
    const rows = Xgen.filter(r => CLASSES[r.y] === intent).slice(0, genN);
    for (const r of rows) { const c = Object.assign({}, r); c.w = 1; X.push(c); }
  }
  return X;
}

/* ---------- Stage A: 5-fold CV on the 125 hand rows -> handW + genN ----------
 * Why CV on hand rows: synthetic validation cannot measure hand-written
 * phrasing — upweighting the hand rows HURTS synthetic validation (they are
 * a different distribution) while HELPING hand-written text. The 125 hand
 * rows are train/ data, so using them for tuning is legitimate; heldout/
 * is never involved. Base config for the CV (from the epochs/L2 probe):
 * lr=2, L2=1e-5, epochs=100. Folds are a seeded shuffle, fold = i % 5.
 * Selection: highest CV accuracy, tie-break highest CV mean-p(truth).
 * Recorded result (2026-11-28): handW 1->68.0%, 5->70.4%, 10->72.0%,
 * 20->73.6%, 40->73.6% (plateau); genN 900 < 300 at handW 10 and 20;
 * ep=200 at handW=20 -> 76.0%. Chosen: handW=20, genN=300.
 */
const XhandOnly = XtrainCsv.filter(r => r.src === 'hand');
const XsynOnly = XtrainCsv.filter(r => r.src === 'synthetic');
function genSlice(genN) {
  const out = [];
  for (const intent of GEN_CLASSES) {
    out.push.apply(out, Xgen.filter(r => CLASSES[r.y] === intent).slice(0, genN));
  }
  return out;
}
function runHandCV(handW, genN, epochs) {
  const handIdx = Array.from({ length: XhandOnly.length }, (_, i) => i);
  shuffle(handIdx, mulberry32(42));
  const folds = [[], [], [], [], []];
  handIdx.forEach((hi, pos) => folds[pos % 5].push(hi));
  const genRowsAll = genSlice(genN);
  let totAcc = 0, totPT = 0, totLow = 0, totN = 0;
  const foldAccs = [];
  for (let f = 0; f < 5; f++) {
    const testSet = new Set(folds[f]);
    const X = XsynOnly.concat(genRowsAll);
    for (let i = 0; i < XhandOnly.length; i++) {
      if (!testSet.has(i)) { const c = Object.assign({}, XhandOnly[i]); c.w = handW; X.push(c); }
    }
    const m = trainModel(X, { lr: 2, l2: 0.00001, epochs: epochs, batch: 256, seed: 7 });
    const ev = evalDense(folds[f].map(i => XhandOnly[i]), m);
    foldAccs.push(+(100 * ev.acc).toFixed(1));
    totAcc += ev.acc * folds[f].length; totPT += ev.meanPT * folds[f].length;
    totLow += ev.lowConf; totN += folds[f].length;
  }
  return { handW: handW, genN: genN, epochs: epochs, cvAcc: +(totAcc / totN).toFixed(4), cvMeanPT: +(totPT / totN).toFixed(4), cvLowConf: totLow, folds: foldAccs };
}
const cvResults = [];
let chosenHandW = parseInt(process.env.MIE_HANDW || '20', 10);
let chosenGenN = parseInt(process.env.MIE_GENN || '300', 10);
if (process.env.MIE_SKIP_CV) {
  console.log('MIE_SKIP_CV set — skipping hand-CV, using handW=' + chosenHandW + ' genN=' + chosenGenN);
} else {
  console.log('--- Stage A: 5-fold hand-CV for handW x genN (lr=2, L2=1e-5, ep=100) ---');
  for (const handW of [1, 5, 10, 20]) {
    const rec = runHandCV(handW, 300, 100);
    cvResults.push(rec);
    console.log('handW=' + handW + ' genN=300 -> HAND-CV ' + (100 * rec.cvAcc).toFixed(1) + '% meanP(T)=' + rec.cvMeanPT.toFixed(3) + ' folds=[' + rec.folds.join(',') + ']');
  }
  cvResults.sort((a, b) => b.cvAcc - a.cvAcc || b.cvMeanPT - a.cvMeanPT);
  chosenHandW = cvResults[0].handW;
  // genN check at the best handW
  const rec900 = runHandCV(chosenHandW, 900, 100);
  cvResults.push(rec900);
  console.log('handW=' + chosenHandW + ' genN=900 -> HAND-CV ' + (100 * rec900.cvAcc).toFixed(1) + '% meanP(T)=' + rec900.cvMeanPT.toFixed(3));
  if (rec900.cvAcc > cvResults[0].cvAcc) { chosenGenN = 900; }
  console.log('STAGE A BEST: handW=' + chosenHandW + ' genN=' + chosenGenN);
}

/* ---------- Stage B: lr / L2 / epochs sweep on synthetic validation ----------
 * Selection: highest validation accuracy; among configs within 0.5pp of the
 * best, highest validation mean-p(truth) (confidence tie-break — see
 * evalDense note). Strong L2 collapses here: with L2=1e-2 the logits shrink
 * so far that p(best)<0.35 almost everywhere and everything becomes 'other'
 * (~9% val accuracy = the 'other' share). That is the mechanism, not a bug.
 */
const DEFAULT_HP = {
  lr: parseFloat(process.env.MIE_LR || '2.0'),
  l2: parseFloat(process.env.MIE_L2 || '0.00001'),
  epochs: parseInt(process.env.MIE_EPOCHS || '200', 10),
  batch: 256, seed: 7,
  handW: chosenHandW, genN: chosenGenN,
};
const sweepResults = [];
let bestHp = Object.assign({}, DEFAULT_HP);
if (process.env.MIE_SKIP_SWEEP) {
  console.log('MIE_SKIP_SWEEP set — skipping sweep, using ' + JSON.stringify(DEFAULT_HP));
} else {
  console.log('--- Stage B: lr / L2 / epochs on validation (handW=' + chosenHandW + ', genN=' + chosenGenN + ') ---');
  const grid = [];
  for (const lr of [1, 2, 4]) grid.push({ lr: lr, l2: 0.00001, epochs: 100 });
  grid.push({ lr: 2, l2: 0.00001, epochs: 25 });
  grid.push({ lr: 2, l2: 0.00001, epochs: 200 });
  grid.push({ lr: 2, l2: 0.0001, epochs: 100 });
  grid.push({ lr: 2, l2: 0.000001, epochs: 100 });
  for (const s of grid) {
    const hp = { lr: s.lr, l2: s.l2, epochs: s.epochs, batch: 256, seed: 7, handW: chosenHandW, genN: chosenGenN };
    const t0 = Date.now();
    const m = trainModel(buildTrainSet(hp.handW, hp.genN), hp);
    const ev = evalDense(Xval, m);
    const rec = Object.assign({ valAcc: +ev.acc.toFixed(4), valMacro: +ev.macro.toFixed(4), valMeanPT: +ev.meanPT.toFixed(4), valLowConf: ev.lowConf, secs: +((Date.now() - t0) / 1000).toFixed(1) }, hp);
    sweepResults.push(rec);
    console.log('lr=' + hp.lr + ' L2=' + hp.l2 + ' epochs=' + hp.epochs + ' -> val acc ' + (100 * ev.acc).toFixed(2) + '% meanP(T)=' + ev.meanPT.toFixed(3) + ' p<0.35:' + ev.lowConf + ' (' + rec.secs + 's)');
  }
  const bestAcc = Math.max.apply(null, sweepResults.map(r => r.valAcc));
  const nearBest = sweepResults.filter(r => r.valAcc >= bestAcc - 0.005);
  nearBest.sort((a, b) => b.valMeanPT - a.valMeanPT);
  const win = nearBest[0];
  bestHp = { lr: win.lr, l2: win.l2, epochs: win.epochs, batch: 256, seed: 7, handW: chosenHandW, genN: chosenGenN };
  console.log('STAGE B BEST: ' + JSON.stringify(bestHp) + ' val acc ' + (100 * win.valAcc).toFixed(2) + '% meanP(T)=' + win.valMeanPT.toFixed(3) + ' (best val acc overall ' + (100 * bestAcc).toFixed(2) + '%)');
}

/* ---------- final fit: train + validation folded in ---------- */
console.log('--- final fit on train + validation (' + (XtrainCsv.length + Xval.length) + ' csv rows + ' + (3 * bestHp.genN) + ' generated, ' + bestHp.genN + '/class) ---');
const Xfinal = [];
for (const r of XtrainCsv) { const c = Object.assign({}, r); c.w = (r.src === 'hand' ? bestHp.handW : 1); Xfinal.push(c); }
for (const r of Xval) { const c = Object.assign({}, r); c.w = 1; Xfinal.push(c); }
for (const intent of GEN_CLASSES) {
  const rows = Xgen.filter(r => CLASSES[r.y] === intent).slice(0, bestHp.genN);
  for (const r of rows) { const c = Object.assign({}, r); c.w = 1; Xfinal.push(c); }
}
console.log('final training rows: ' + Xfinal.length + ' ' + JSON.stringify(countBy(Xfinal.map(r => ({ intent: CLASSES[r.y] })), 'intent')));
const t0 = Date.now();
const finalModel = trainModel(Xfinal, bestHp);
console.log('final fit done in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
// sanity: dense eval on validation (folded in — optimistic, for smoke-check only)
const fitCheck = evalDense(Xval, finalModel);
console.log('sanity check on validation (folded into final fit, optimistic): ' + (100 * fitCheck.acc).toFixed(2) + '%');

/* ---------- serialize: round + prune like the prototype, inherit name/stop ---------- */
function serializeModel(m) {
  const W = [];
  let nnz = 0;
  for (let c = 0; c < C; c++) {
    const row = {};
    for (let h = 0; h < DIM; h++) {
      const v = m.W[c * DIM + h];
      if (v === 0) continue;
      const r = Math.round(v * 100) / 100; // prototype rounds to 2 decimals
      if (Math.abs(r) < 0.05) continue; // prototype min |w| is 0.05
      row[h] = r;
      nnz++;
    }
    W.push(row);
  }
  const model = {
    intent: {
      classes: CLASSES.slice(),
      b: Array.from(m.b, v => Math.round(v * 1000) / 1000),
      W: W,
    },
    name: protoModel.name, // INHERITED — no ranker training data in train/
    stop: protoModel.stop, // INHERITED — same stop list as the prototype
  };
  return { model: model, nnz: nnz };
}
const ser = serializeModel(finalModel);
const json = JSON.stringify(ser.model);
console.log('serialized model: ' + json.length + ' bytes, W nnz ' + ser.nnz + ' (prototype: 1525955 bytes, nnz 115283)');
const OUT = path.join(BASE, 'training');
fs.writeFileSync(path.join(OUT, 'model-v1.json'), json);
fs.writeFileSync(path.join(OUT, 'sweep.json'), JSON.stringify({ best: bestHp, cv: cvResults, results: sweepResults }, null, 2));
// split into ~150,000-byte chunks, prototype pattern (trailing \n per chunk file)
const CHUNK = 150000;
const nChunks = Math.ceil(json.length / CHUNK);
for (let i = 0; i < nChunks; i++) {
  fs.writeFileSync(path.join(OUT, 'model-v1.' + String(i).padStart(2, '0') + '.txt'), json.slice(i * CHUNK, (i + 1) * CHUNK) + '\n');
}
console.log('wrote model-v1.json + ' + nChunks + ' chunks (model-v1.00.txt ...)');

/* ---------- verify: reload from chunks, byte-identical, loads in Engine ---------- */
let re = '';
for (let i = 0; i < nChunks; i++) {
  re += fs.readFileSync(path.join(OUT, 'model-v1.' + String(i).padStart(2, '0') + '.txt'), 'utf8').replace(/\n$/, '');
}
if (re !== json) throw new Error('chunk reassembly mismatch!');
const reModel = JSON.parse(re);
const E2 = new MIE.Engine(data, reModel);
const probe = E2.classify(E2.extract('عايز أخرج في القاهرة فين؟').masked);
console.log('reload check OK: chunk reassembly byte-identical; Engine loads; probe classify -> ' +
  probe.intent + ' p=' + probe.p.toFixed(3));
console.log('DONE. Best hyperparameters: ' + JSON.stringify(bestHp));
