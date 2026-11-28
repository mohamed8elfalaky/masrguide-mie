// Worker C — big271k cleaning. Uses mie.js norm() verbatim (require, not a copy).
// Drops any big271k row whose NORMALISED text equals any heldout normalised text
// (leakage) or any train/ normalised text (label conflict). Heldout/train are
// read ONLY to build the drop sets — never for training/tuning.
'use strict';
const fs = require('fs');
const path = require('path');
const MIE = require('../prototype/mie.js');
const norm = MIE.norm;

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(__dirname);

// Minimal RFC4180 CSV parser (handles quoted fields, embedded commas/quotes).
function parseCSV(text) {
  const rows = []; let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); field = ''; rows.push(row); row = []; }
    else if (c === '\r') { /* skip */ }
    else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}
function readTexts(csvPath) {
  const rows = parseCSV(fs.readFileSync(csvPath, 'utf8'));
  const header = rows[0];
  const ti = header.indexOf('text');
  return rows.slice(1).filter(r => r.length > ti && r[ti] !== undefined).map(r => r[ti]);
}

const heldoutFiles = [
  'training-data/heldout/instinct-handtest-102-HELDOUT.csv',
  'training-data/heldout/mohamed-handlabeled-HELDOUT.csv',
  'training-data/heldout/synthetic_augmented-15600-test.csv',
];
const trainFiles = [
  'training-data/train/mohamed-handlabeled-train.csv',
  'training-data/train/synthetic_augmented-15600-train.csv',
  'training-data/train/synthetic_augmented-15600-validation.csv',
];

// heldout: normalised text -> {raw, file}
const heldoutMap = new Map();
for (const f of heldoutFiles) {
  for (const t of readTexts(path.join(ROOT, f))) {
    const n = norm(t);
    if (n && !heldoutMap.has(n)) heldoutMap.set(n, { raw: t, file: path.basename(f) });
  }
}
// train: normalised text -> {raw, file, count}
const trainMap = new Map();
for (const f of trainFiles) {
  for (const t of readTexts(path.join(ROOT, f))) {
    const n = norm(t);
    if (!n) continue;
    const e = trainMap.get(n);
    if (e) e.count++;
    else trainMap.set(n, { raw: t, file: path.basename(f), count: 1 });
  }
}

const parts = [
  'big271k/big271k_part00-cef970b3.jsonl',
  'big271k/big271k_part01-70b39e16.jsonl',
  'big271k/big271k_part02-67ebd4be.jsonl',
];

const drops = [];   // {part, line, text, label, dialect, normalised, reason, collides_with}
const kept = [];
let total = 0;
for (const p of parts) {
  const lines = fs.readFileSync(path.join(ROOT, p), 'utf8').split('\n').filter(l => l.trim() !== '');
  lines.forEach((line, idx) => {
    total++;
    const r = JSON.parse(line);
    const n = norm(r.text);
    if (heldoutMap.has(n)) {
      const h = heldoutMap.get(n);
      drops.push({ part: path.basename(p), line: idx + 1, text: r.text, label: r.label, dialect: r.dialect, normalised: n, reason: 'heldout-leak', collides_with: `heldout row "${h.raw}" (${h.file})` });
    } else if (trainMap.has(n)) {
      const t = trainMap.get(n);
      drops.push({ part: path.basename(p), line: idx + 1, text: r.text, label: r.label, dialect: r.dialect, normalised: n, reason: 'train-label-conflict', collides_with: `train/ row "${t.raw}" (${t.file}, x${t.count} in train/)` });
    } else {
      kept.push(line);
    }
  });
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'big271k-clean.jsonl'), kept.join('\n') + '\n', 'utf8');

// Summary stats for the report
const byReason = {};
const byPhrase = {};
for (const d of drops) {
  byReason[d.reason] = (byReason[d.reason] || 0) + 1;
  byPhrase[d.normalised] = (byPhrase[d.normalised] || 0) + 1;
}
const keptLabels = {}, keptDialects = {};
for (const line of kept) { const r = JSON.parse(line); keptLabels[r.label] = (keptLabels[r.label] || 0) + 1; keptDialects[r.dialect] = (keptDialects[r.dialect] || 0) + 1; }

const report = {
  generated: new Date().toISOString(),
  method: 'norm() from prototype/mie.js (required, not re-implemented); exact normalised-text equality vs all heldout + all train/ texts',
  total_in: total,
  dropped: drops.length,
  kept: kept.length,
  by_reason: byReason,
  by_normalised_phrase: byPhrase,
  kept_labels: keptLabels,
  kept_dialects: keptDialects,
  drops,
};
fs.writeFileSync(path.join(OUT, 'drop-report.json'), JSON.stringify(report, null, 2), 'utf8');
console.log(JSON.stringify({ total_in: total, dropped: drops.length, kept: kept.length, by_reason: byReason, by_phrase: byPhrase, kept_labels: keptLabels, kept_dialects: keptDialects }, null, 2));
