'use strict';
/* MIE intent classifier training — model v2h (checkpoint-6 candidate, DISCOVER/ACTIVITIES CONTRASTIVE C+D).
 *
 * Same architecture as v1 (~/workspace/mie-training/training/train_intent.js,
 * read-only, NOT modified): softmax regression on the prototype featurizer
 * (mie.js featurize(), hashed w:/b:/c3:/c4:, DIM 1<<15, L2-normalised),
 * input = Engine.extract(text).masked, output {intent:{classes, b, W}, name, stop}
 * with name/stop inherited from the prototype n-model (no ranker retraining).
 *
 * Differences vs v1:
 *   - Data: ~/workspace/mie-v2/training-data-v2h/train-v2h.csv (128,978 rows),
 *     columns text,intent,source,split,dialect; intent is ALREADY the MIE
 *     14-class schema (owner labels mapped by the data prep step; see
 *     training-data-v2d/MANIFEST.json). No grammar generation here —
 *     grammar rows are already in the CSV (source grammar). No augmentation.
 *   - v2h = v2g mix (128,719 rows) reproduced EXACTLY (byte-identical
 *     component files: hand55, paraphrase55, dialect-sample) + NEW
 *     contrastive families C + D (259 rows, seed 20261201). The ONLY change
 *     vs v2g is the added contrastive rows. Only data loading changed vs
 *     the v2d script; core training logic identical.
 *   - No Stage A (hand-CV) and no Stage B (sweep): per the coordinator brief,
 *     the v1 final hyperparameters are used directly (skip-CV/sweep path):
 *     lr=4, L2=1e-5, epochs=100, batch=256, seed=7.
 *   - handW=50 (unchanged from v2g; v1/v2d/v2e/v2f used 20) applied to the
 *     real-phrasing rows: sources hand (122), hand55 (55), paraphrase55
 *     (218), contrastive (470) — 865 rows x50 = 43,250 effective weight.
 *     All other rows weight 1 (128,113 rows). Total effective weight
 *     171,363. Contrastive share 470x50/171,363 = 13.71% (v2g 6.66%,
 *     v2e 3.01%, v2f 0.76%); hand share 43,250/171,363 = 25.24% (v2g
 *     19.13%); dialect share 100,000/171,363 = 58.36% (v2g 63.13%).
 *     Rationale (M): v2g diagnosis (V) — the discover->activities boundary
 *     is stuck at ~193 gated because the eval's two dominant discover
 *     templates ("things to do in {P}", "حاجات اعملها في {P}") and the one
 *     failing activities template ("فيه سفاري في {P}") are ALL absent from
 *     the 530k train corpus (0 rows each). The new C + D contrastive rows
 *     add discover-side variety on exactly those templates. No genN.
 *   - Held-out sets are NEVER read here (leakage already verified 0 by the
 *     data prep step: final re-check 0 collisions vs all 13,223 held-out rows).
 *   - Memory: featurised rows store only {idx, val, y, w} (text/masked/src
 *     dropped after featurisation — unused by the trainer — to fit 225k rows).
 *
 * Output: ~/workspace/mie-v2/training/model-v2.json + 150,000-char chunks
 *   (model-v2.00.txt ...), verified by reassembly + Engine reload + probe.
 *   The v2f model is preserved at training/model-v2f.json (+ 20 chunks
 *   model-v2f.NN.txt); v2e at training/model-v2e.json (+ 16 chunks
 *   model-v2e.NN.txt); v2d at training/model-v2d.json (+ 16 chunks
 *   model-v2d.NN.txt), with evals in eval-v2/ (prefix v2d- / v2e- / v2f-).
 *
 * Usage: node train_intent_v2h.js
 * Runtime estimate: featurisation ~8 min, final fit ~6 min (128,719 rows).
 */
const fs = require('fs');
const path = require('path');
const TRAIN_BASE = '/home/hatch/workspace/mie-training'; // prototype mie.js + data + n-model (read-only)
const V2 = '/home/hatch/workspace/mie-v2';
const MIE = require(path.join(TRAIN_BASE, 'prototype/mie.js'));

const CLASSES = ['plan_trip', 'edit_plan', 'discover', 'compare', 'get_there', 'food',
  'budget', 'place_info', 'nearby_help', 'weather', 'greet_help', 'other', 'booking', 'activities'];
const C = CLASSES.length;
const DIM = MIE.DIM; // 1<<15
const CLS = {};
CLASSES.forEach((c, i) => { CLS[c] = i; });

const HP = { lr: 4, l2: 1e-5, epochs: 100, batch: 256, seed: 7, handW: 50, genN: null };
console.log('v2h hyperparameters: ' + JSON.stringify(HP) + ' (v1 final, skip-CV/sweep path; handW=50 on hand/hand55/paraphrase55/contrastive — see header)');

/* ---------- utils (same as train_intent.js) ---------- */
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
function loadCSV(absPath) {
  const rows = parseCSV(fs.readFileSync(absPath, 'utf8'));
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
    s += fs.readFileSync(prefix + '.' + String(i).padStart(2, '0') + '.txt', 'utf8').replace(/\n$/, '');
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
const protoModel = JSON.parse(loadChunks(path.join(TRAIN_BASE, 'prototype/n'), 11));
const data = JSON.parse(loadChunks(path.join(TRAIN_BASE, 'prototype/d'), 9));
const E = new MIE.Engine(data, protoModel);
console.log('data: ' + data.places.length + ' places, ' + data.govs.length + ' govs, ' + data.cuisines.length + ' cuisines');

/* ---------- load v2 training set ---------- */
const csvPath = path.join(V2, 'training-data-v2h/train-v2h.csv');
const csvText = fs.readFileSync(csvPath, 'utf8');
const crypto = require('crypto');
const sha = crypto.createHash('sha256').update(csvText).digest('hex');
console.log('train-v2h.csv sha256: ' + sha + ' (MANIFEST expects 04a6ed3b6618afdda90f8a8713dec797b6288202318a8399b724d6c52e797ce2)');
if (sha !== '04a6ed3b6618afdda90f8a8713dec797b6288202318a8399b724d6c52e797ce2') {
  throw new Error('train-v2h.csv sha256 MISMATCH vs MANIFEST — aborting');
}
const rows = loadCSV(csvPath);
console.log('v2h train rows: ' + rows.length + ' ' + JSON.stringify(countBy(rows, 'intent')));
console.log('by source: ' + JSON.stringify(countBy(rows, 'source')));
for (const r of rows) {
  if (!(r.intent in CLS)) throw new Error('unknown intent in train-v2h.csv: ' + JSON.stringify(r));
  if (r.split !== 'train') throw new Error('unexpected split in train-v2h.csv: ' + JSON.stringify(r));
}

/* ---------- featurise: extract -> masked -> featurize ---------- */
function featurise(rs, label) {
  const out = new Array(rs.length);
  const t0 = Date.now();
  for (let i = 0; i < rs.length; i++) {
    const ent = E.extract(rs[i].text);
    const f = MIE.featurize(ent.masked);
    const keys = Object.keys(f);
    const idx = new Int32Array(keys.length);
    const val = new Float64Array(keys.length);
    for (let j = 0; j < keys.length; j++) { idx[j] = +keys[j]; val[j] = f[keys[j]]; }
    // handW=50 (checkpoint-6; v1/v2d/v2e/v2f used 20) on real-phrasing rows only: hand, hand55, paraphrase55, contrastive.
    // text/masked/src are NOT stored (trainer uses idx/val/y/w only) — memory.
    const w = (rs[i].source === 'hand' || rs[i].source === 'hand55' || rs[i].source === 'paraphrase55' || rs[i].source === 'contrastive') ? HP.handW : 1;
    out[i] = { idx: idx, val: val, y: CLS[rs[i].intent], w: w };
    if ((i + 1) % 4000 === 0) console.log('  featurised ' + label + ' ' + (i + 1) + '/' + rs.length + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + 's)');
  }
  console.log('featurised ' + label + ': ' + rs.length + ' rows in ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
  return out;
}
const X = featurise(rows, 'train-v2h');

/* ---------- trainer: minibatch SGD softmax regression (same as v1) ---------- */
function trainModel(Xs, hp) {
  const W = new Float64Array(C * DIM);
  const b = new Float64Array(C);
  const gradW = new Float64Array(C * DIM);
  const gradB = new Float64Array(C);
  const flag = new Uint8Array(C * DIM);
  const touchedList = [];
  const n = Xs.length;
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
        const r = Xs[order[s + bi]];
        const wRow = r.w || 1;
        sumW += wRow;
        for (let c = 0; c < C; c++) z[c] = b[c];
        for (let j = 0; j < r.idx.length; j++) {
          const h = r.idx[j], v = r.val[j];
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
    if ((ep + 1) % 20 === 0) console.log('  epoch ' + (ep + 1) + '/' + hp.epochs + ' (' + ((Date.now() - tFit0) / 1000).toFixed(1) + 's)');
  }
  return { W: W, b: b };
}
function evalDense(Xs, model) {
  // replicates Engine.classify + p<0.35 -> 'other' on dense weights.
  const per = {};
  CLASSES.forEach(c => { per[c] = { n: 0, correct: 0 }; });
  let correct = 0, sumPT = 0, lowConf = 0;
  const z = new Float64Array(C);
  for (const r of Xs) {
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
  return { acc: correct / Xs.length, correct: correct, n: Xs.length, per: per, meanPT: sumPT / Xs.length, lowConf: lowConf };
}

/* ---------- final fit on the full v2 training set ---------- */
console.log('--- final fit on train-v2h (' + X.length + ' rows; hand/hand55/paraphrase55/contrastive weight ' + HP.handW + ', others weight 1) ---');
const tFit0 = Date.now();
const finalModel = trainModel(X, HP);
console.log('final fit done in ' + ((Date.now() - tFit0) / 1000).toFixed(1) + 's');
// sanity: dense eval on a random 2,000-row subsample of the TRAINING set
// (folded into the fit — optimistic, smoke-check only, NOT a held-out number)
const rngSan = mulberry32(99);
const sampleIdx = new Set();
while (sampleIdx.size < 2000) sampleIdx.add(Math.floor(rngSan() * X.length));
const fitCheck = evalDense(X.filter((_, i) => sampleIdx.has(i)), finalModel);
console.log('sanity check on 2,000-row train subsample (folded in, optimistic): ' + (100 * fitCheck.acc).toFixed(2) +
  '% meanP(T)=' + fitCheck.meanPT.toFixed(3) + ' p<0.35:' + fitCheck.lowConf);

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
    name: protoModel.name, // INHERITED — no ranker training data in train-v2
    stop: protoModel.stop, // INHERITED — same stop list as the prototype
  };
  return { model: model, nnz: nnz };
}
const ser = serializeModel(finalModel);
const json = JSON.stringify(ser.model);
console.log('serialized model: ' + json.length + ' bytes, W nnz ' + ser.nnz + ' (v1: 968984 bytes, nnz 72993; prototype: 1525955 bytes, nnz 115283)');
const OUT = path.join(V2, 'training');
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'model-v2.json'), json);
fs.writeFileSync(path.join(OUT, 'hyperparameters.json'), JSON.stringify({
  model: 'v2h', hyperparameters: HP,
  training_set: { file: 'training-data-v2h/train-v2h.csv', rows: rows.length, sha256: sha,
    by_source: countBy(rows, 'source'), by_intent: countBy(rows, 'intent') },
  train_subsample_sanity: { n: fitCheck.n, acc: fitCheck.acc, meanPT: fitCheck.meanPT, lowConf: fitCheck.lowConf },
  serialized: { bytes: json.length, nnz: ser.nnz },
  fit_seconds: (Date.now() - tFit0) / 1000,
  notes: [
    'Stage A (hand-CV) and Stage B (sweep) skipped per brief; v1 final hyperparameters used directly.',
    'handW=50 on real-phrasing rows (sources hand 122, hand55 55, paraphrase55 218, contrastive 470); all other rows weight 1; no separate grammar generation (grammar rows already in CSV).',
    'name/stop inherited from prototype n-model; no ranker retraining.',
  ],
}, null, 2));
// split into ~150,000-byte chunks, prototype pattern (trailing \n per chunk file)
const CHUNK = 150000;
const nChunks = Math.ceil(json.length / CHUNK);
for (let i = 0; i < nChunks; i++) {
  fs.writeFileSync(path.join(OUT, 'model-v2.' + String(i).padStart(2, '0') + '.txt'), json.slice(i * CHUNK, (i + 1) * CHUNK) + '\n');
}
console.log('wrote model-v2.json + ' + nChunks + ' chunks (model-v2.00.txt ...)');

/* ---------- verify: reload from chunks, byte-identical, loads in Engine ---------- */
let re = '';
for (let i = 0; i < nChunks; i++) {
  re += fs.readFileSync(path.join(OUT, 'model-v2.' + String(i).padStart(2, '0') + '.txt'), 'utf8').replace(/\n$/, '');
}
if (re !== json) throw new Error('chunk reassembly mismatch!');
const reModel = JSON.parse(re);
const E2 = new MIE.Engine(data, reModel);
const probe = E2.classify(E2.extract('عايز أخرج في القاهرة فين؟').masked);
console.log('reload check OK: chunk reassembly byte-identical; Engine loads; probe classify -> ' +
  probe.intent + ' p=' + probe.p.toFixed(3));
console.log('DONE. v2h hyperparameters: ' + JSON.stringify(HP));
