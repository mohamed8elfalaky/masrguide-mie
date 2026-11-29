#!/usr/bin/env node
/* Re-verify big271k leakage using mie.js norm() itself (required, not re-implemented).
 * Reads only; writes report JSON to ~/workspace/mie-v2/eval/leakage.json
 * Compares every big271k raw row (3 parts, 271,599) by EXACT normalised-text
 * equality against:
 *   - ALL held-out sets: owner41 (41), instinct102 (102), synthetic3000 (3000),
 *     dialect-corpus eval-HELDOUT (10,080)
 *   - ALL train sets: hand train (125), synthetic train (10,800), validation (1,800)
 * Also computes RAW exact-string matching (no norm) to explain the
 * branch LEAKAGE_REPORT's "1 held-out + 5 train" figure.
 * Also verifies fallback/big271k-clean.jsonl == raw minus the norm-drop set.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const MIE = require('/home/hatch/workspace/mie-training/prototype/mie.js');
const norm = MIE.norm;
const T = '/home/hatch/workspace/mie-training';
const V2 = '/home/hatch/workspace/mie-v2';

/* Minimal CSV parser (same as harness): quoted fields, "" escapes. */
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function loadCSVTexts(file) {
  const table = parseCSV(fs.readFileSync(file, 'utf8'));
  const header = table[0];
  const ti = header.indexOf('text');
  const out = [];
  for (let i = 1; i < table.length; i++) out.push({ row: i + 1, text: table[i][ti], file: path.basename(file) });
  return out;
}

// ---- build reference sets ----
const heldoutFiles = [
  T + '/training-data/heldout/mohamed-handlabeled-HELDOUT.csv',
  T + '/training-data/heldout/instinct-handtest-102-HELDOUT.csv',
  T + '/training-data/heldout/synthetic_augmented-15600-test.csv',
  V2 + '/eval-HELDOUT.csv',
];
const trainFiles = [
  T + '/training-data/train/mohamed-handlabeled-train.csv',
  T + '/training-data/train/synthetic_augmented-15600-train.csv',
  T + '/training-data/train/synthetic_augmented-15600-validation.csv',
];
const heldoutRows = heldoutFiles.flatMap(loadCSVTexts);
const trainRows = trainFiles.flatMap(loadCSVTexts);

// norm -> list of {source file, row, text}
function indexByNorm(rows) {
  const m = new Map();
  for (const r of rows) {
    const n = norm(r.text);
    if (!n) continue;
    if (!m.has(n)) m.set(n, []);
    m.get(n).push({ file: r.file, row: r.row, text: r.text });
  }
  return m;
}
const heldoutNorm = indexByNorm(heldoutRows);
const trainNorm = indexByNorm(trainRows);
// raw exact (no norm) sets
const heldoutRaw = new Map();
for (const r of heldoutRows) { if (!heldoutRaw.has(r.text)) heldoutRaw.set(r.text, []); heldoutRaw.get(r.text).push({ file: r.file, row: r.row, text: r.text }); }
const trainRaw = new Map();
for (const r of trainRows) { if (!trainRaw.has(r.text)) trainRaw.set(r.text, []); trainRaw.get(r.text).push({ file: r.file, row: r.row, text: r.text }); }

// ---- scan big271k ----
const parts = fs.readdirSync(T + '/big271k').filter(f => f.endsWith('.jsonl')).sort();
const drops = []; // every colliding row
const byNormPhrase = {}; // norm -> {count, reason(s), rawVariants:Set}
let total = 0;
const rawExactHeldout = [], rawExactTrain = [];
for (const part of parts) {
  const lines = fs.readFileSync(path.join(T, 'big271k', part), 'utf8').split('\n');
  lines.forEach((line, idx) => {
    if (!line.trim()) return;
    total++;
    const rec = JSON.parse(line);
    const n = norm(rec.text);
    const hitH = heldoutNorm.get(n);
    const hitT = trainNorm.get(n);
    if (hitH || hitT) {
      const reason = hitH ? 'heldout-leak' : 'train-label-conflict';
      // a row could hit both; record both
      drops.push({ part, line: idx + 1, text: rec.text, label: rec.label, dialect: rec.dialect,
        normalised: n, reason, collides_heldout: hitH || null, collides_train: hitT || null });
      const k = n;
      byNormPhrase[k] = byNormPhrase[k] || { count: 0, reasons: new Set(), rawVariants: new Set(), collides_heldout: hitH || null, collides_train: hitT || null };
      byNormPhrase[k].count++;
      byNormPhrase[k].reasons.add(reason);
      byNormPhrase[k].rawVariants.add(rec.text);
    }
    if (heldoutRaw.has(rec.text)) rawExactHeldout.push({ part, line: idx + 1, text: rec.text, normalised: n });
    if (trainRaw.has(rec.text)) rawExactTrain.push({ part, line: idx + 1, text: rec.text, normalised: n });
  });
}
const heldoutDrop = drops.filter(d => d.reason === 'heldout-leak');
const trainDrop = drops.filter(d => d.reason === 'train-label-conflict');
// distinct normalised phrases
const phrases = Object.entries(byNormPhrase).map(([n, v]) => ({
  normalised: n, count: v.count, reasons: [...v.reasons],
  rawVariants: [...v.rawVariants],
  collides_heldout: v.collides_heldout, collides_train: v.collides_train,
})).sort((a, b) => b.count - a.count);

// ---- verify fallback clean file ----
const cleanPath = T + '/fallback/big271k-clean.jsonl';
const cleanLines = fs.readFileSync(cleanPath, 'utf8').split('\n').filter(l => l.trim());
const cleanTotal = cleanLines.length;
const dropNormSet = new Set(drops.map(d => d.normalised));
let cleanStillColliding = 0;
const cleanCollidingExamples = [];
for (const line of cleanLines) {
  const rec = JSON.parse(line);
  if (dropNormSet.has(norm(rec.text))) {
    cleanStillColliding++;
    if (cleanCollidingExamples.length < 5) cleanCollidingExamples.push(rec.text);
  }
}
// multiset check: raw texts minus clean texts == dropped raw texts?
function multiset(lines) {
  const m = new Map();
  for (const l of lines) { const t = JSON.parse(l).text; m.set(t, (m.get(t) || 0) + 1); }
  return m;
}
const rawAll = [];
for (const part of parts) rawAll.push(...fs.readFileSync(path.join(T, 'big271k', part), 'utf8').split('\n').filter(l => l.trim()));
const rawMs = multiset(rawAll), cleanMs = multiset(cleanLines);
const diff = []; // raw - clean (per exact raw text)
for (const [t, c] of rawMs) {
  const d = c - (cleanMs.get(t) || 0);
  if (d > 0) diff.push({ text: t, count: d });
}
const diffTotal = diff.reduce((a, b) => a + b.count, 0);
const extraInClean = [];
for (const [t, c] of cleanMs) {
  const d = c - (rawMs.get(t) || 0);
  if (d > 0) extraInClean.push({ text: t, count: d });
}
// dropped rows grouped by raw text should equal diff
const dropByRaw = {};
for (const d of drops) dropByRaw[d.text] = (dropByRaw[d.text] || 0) + 1;
const diffMatchesDrops = diff.length === Object.keys(dropByRaw).length &&
  diff.every(x => dropByRaw[x.text] === x.count);

const report = {
  method: 'norm() from prototype/mie.js (required, loaded directly); exact normalised-text equality',
  total_big271k: total,
  heldout_rows_checked: heldoutRows.length,
  heldout_breakdown: heldoutFiles.map(f => ({ file: path.basename(f), rows: loadCSVTexts(f).length })),
  train_rows_checked: trainRows.length,
  train_breakdown: trainFiles.map(f => ({ file: path.basename(f), rows: loadCSVTexts(f).length })),
  norm_match: {
    total_dropped: drops.length,
    heldout_leak_rows: heldoutDrop.length,
    train_conflict_rows: trainDrop.length,
    distinct_normalised_phrases: phrases.length,
    phrases,
  },
  raw_exact_match: {
    // no normalisation at all: raw string equality
    heldout_exact_rows: rawExactHeldout.length,
    train_exact_rows: rawExactTrain.length,
    total_exact_rows: rawExactHeldout.length + rawExactTrain.length,
    heldout_exact: rawExactHeldout,
    train_exact: rawExactTrain,
  },
  clean_file_check: {
    clean_file: 'fallback/big271k-clean.jsonl',
    clean_lines: cleanTotal,
    expected_kept: total - drops.length,
    matches_expected_count: cleanTotal === total - drops.length,
    clean_rows_still_colliding_with_drop_norms: cleanStillColliding,
    clean_colliding_examples: cleanCollidingExamples,
    raw_minus_clean_total: diffTotal,
    raw_minus_clean_matches_drop_set_exactly: diffMatchesDrops,
    rows_in_clean_not_in_raw: extraInClean,
    raw_minus_clean_by_text: diff,
  },
  drops,
};
fs.writeFileSync(V2 + '/eval/leakage.json', JSON.stringify(report, null, 2) + '\n');
console.log('total big271k:', total);
console.log('heldout rows:', heldoutRows.length, 'train rows:', trainRows.length);
console.log('NORM drops total:', drops.length, 'heldout:', heldoutDrop.length, 'train:', trainDrop.length);
console.log('distinct norm phrases:', phrases.length);
phrases.forEach(p => console.log(`  ${p.count}x [${[...p.reasons].join(',')}] ${JSON.stringify(p.normalised)} rawVariants=${JSON.stringify(p.rawVariants)}`));
console.log('RAW exact: heldout', rawExactHeldout.length, 'train', rawExactTrain.length);
rawExactHeldout.forEach(r => console.log('  RAW-H:', JSON.stringify(r)));
rawExactTrain.forEach(r => console.log('  RAW-T:', JSON.stringify(r)));
console.log('clean lines:', cleanTotal, 'expected kept:', total - drops.length, 'match:', cleanTotal === total - drops.length);
console.log('clean still colliding:', cleanStillColliding);
console.log('raw-minus-clean total:', diffTotal, 'matches drop set exactly:', diffMatchesDrops);
if (extraInClean.length) console.log('rows in clean not in raw:', extraInClean);
