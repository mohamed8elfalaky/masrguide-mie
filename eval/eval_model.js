'use strict';
/* MIE intent evaluation harness (Worker B minimal version).
 * Usage:
 *   node eval/eval_model.js --model <model.json | chunkprefix:count> --label <name> [--out report.json]
 * Model spec examples:
 *   --model ../prototype/n:11        (chunk files n.00.txt..n.10.txt under prototype/)
 *   --model ../prototype/m:11        (older 12-class model)
 *   --model ../training/model-v1.json
 * Logic (per FACTS.md): fresh state per row; extract -> classify(masked); p < 0.35 -> 'other'.
 * Heldout files are READ ONLY here — never used for training/tuning.
 * CSV label column is `intent` (owner files) or `intent_mie` (Instinct 102).
 */
const fs = require('fs');
const path = require('path');
const BASE = path.resolve(__dirname, '..');
const MIE = require(path.join(BASE, 'prototype/mie.js'));

const OWNER_MAP = {
  trip_planning: 'plan_trip', directions: 'get_there',
  recommend_places: 'discover', search_places: 'discover',
  compare_places: 'compare', greeting: 'greet_help',
  out_of_scope: 'other', follow_up: 'edit_plan',
  place_info: 'place_info', weather: 'weather',
  booking: 'booking', activities: 'activities',
};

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
function loadModel(spec) {
  if (spec.endsWith('.json')) return JSON.parse(fs.readFileSync(path.resolve(spec), 'utf8'));
  const m = /^(.+):(\d+)$/.exec(spec);
  if (!m) throw new Error('model spec must be a .json path or prefix:count, got ' + spec);
  return JSON.parse(loadChunks(m[1], parseInt(m[2], 10)));
}
function args() {
  const o = {};
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i += 2) o[a[i].replace(/^--/, '')] = a[i + 1];
  return o;
}

const opts = args();
if (!opts.model || !opts.label) {
  console.error('usage: node eval/eval_model.js --model <model.json|prefix:count> --label <name> [--out report.json]');
  process.exit(2);
}
const model = loadModel(opts.model);
const data = JSON.parse(loadChunks('prototype/d', 9));
const E = new MIE.Engine(data, model);

const SETS = [
  { name: 'owner-41', file: 'training-data/heldout/mohamed-handlabeled-HELDOUT.csv', map: true },
  { name: 'instinct-102', file: 'training-data/heldout/instinct-handtest-102-HELDOUT.csv', map: false },
  { name: 'synthetic-3000', file: 'training-data/heldout/synthetic_augmented-15600-test.csv', map: true },
];

const report = { label: opts.label, model: opts.model, classes: model.intent.classes.slice(), sets: {} };
for (const set of SETS) {
  const rows = loadCSV(set.file);
  const per = {}; // true intent -> {n, correct, predCounts}
  const errors = [];
  let correct = 0;
  for (const r of rows) {
    const raw = r.intent_mie || r.intent;
    const truth = set.map ? OWNER_MAP[raw] : raw;
    if (!truth) { errors.push({ text: r.text, truth: raw, pred: '?', p: 0, note: 'unmapped label' }); continue; }
    const ent = E.extract(r.text);
    const cl = E.classify(ent.masked);
    const pred = cl.p < 0.35 ? 'other' : cl.intent;
    const cell = per[truth] || (per[truth] = { n: 0, correct: 0, pred: {} });
    cell.n++;
    cell.pred[pred] = (cell.pred[pred] || 0) + 1;
    if (pred === truth) { correct++; cell.correct++; }
    else errors.push({ text: r.text, truth: truth, pred: pred, p: +cl.p.toFixed(3), masked: ent.masked });
  }
  const table = Object.keys(per).sort().map(k => {
    const c = per[k];
    const topPred = Object.entries(c.pred).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([p, n]) => p + ':' + n).join(', ');
    return { intent: k, n: c.n, correct: c.correct, acc: +(c.correct / c.n).toFixed(3), topPred: topPred };
  });
  report.sets[set.name] = {
    n: rows.length, correct: correct,
    acc: +(correct / rows.length).toFixed(4),
    perIntent: table, errors: errors,
  };
  console.log('== ' + set.name + ' (' + opts.label + '): ' + correct + '/' + rows.length + ' = ' + (100 * correct / rows.length).toFixed(1) + '%');
  for (const t of table) {
    console.log('   ' + t.intent.padEnd(12) + ' ' + String(t.correct).padStart(3) + '/' + String(t.n).padStart(3) +
      '  ' + (100 * t.acc).toFixed(1).padStart(5) + '%   [' + t.topPred + ']');
  }
}
if (opts.out) {
  fs.writeFileSync(path.resolve(opts.out), JSON.stringify(report, null, 2));
  console.log('wrote ' + opts.out);
}
