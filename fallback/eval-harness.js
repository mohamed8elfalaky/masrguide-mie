// Worker C — shared heldout evaluation harness.
// Loads prototype data (d) + prototype n-model, evaluates with the FACTS protocol:
// fresh state per row, ent = extract(text), cl = classify(ent.masked),
// pred = cl.p < THRESH ? 'other' : cl.intent (THRESH=0.35 = chat() default).
// A gate function may be injected: gate(masked) -> P(out-of-scope) in [0,1] or null.
// Heldout is EVALUATION ONLY — nothing here trains or tunes on it.
'use strict';
const fs = require('fs');
const path = require('path');
const MIE = require('../prototype/mie.js');

const ROOT = path.resolve(__dirname, '..');
const OWNER_TO_MIE = {
  trip_planning: 'plan_trip', directions: 'get_there',
  recommend_places: 'discover', search_places: 'discover',
  compare_places: 'compare', greeting: 'greet_help',
  out_of_scope: 'other', follow_up: 'edit_plan',
  place_info: 'place_info', weather: 'weather',
  booking: 'booking', activities: 'activities',
};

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
function loadCSV(rel) {
  const rows = parseCSV(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
  const h = rows[0];
  const ti = h.indexOf('text');
  const li = h.indexOf('intent_mie') >= 0 ? h.indexOf('intent_mie') : h.indexOf('intent');
  const mieCol = h.indexOf('intent_mie') >= 0;
  return rows.slice(1).filter(r => r.length > ti && r[ti]).map(r => ({
    text: r[ti],
    gold: mieCol ? r[li] : OWNER_TO_MIE[r[li]],
    rawLabel: r[li],
  }));
}
function loadChunks(prefix, n) {
  let s = '';
  for (let i = 0; i < n; i++) s += fs.readFileSync(path.join(ROOT, 'prototype', prefix + '.' + String(i).padStart(2, '0') + '.txt'), 'utf8').replace(/\n$/, '');
  return JSON.parse(s);
}

function makeEngine() {
  const data = loadChunks('d', 9);
  const model = loadChunks('n', 11);
  return new MIE.Engine(data, model);
}

// classifyText: the production rule. opts: {thresh, gate, greyLo, greyHi, greyThresh}
//   gate(masked)->pOOS. If gate==null: plain rule.
//   With gate: pOOS>=greyHi -> 'other'; pOOS<=greyLo -> plain rule; else plain rule
//   but with the stricter greyThresh instead of thresh.
function classifyText(E, text, opts) {
  const ent = E.extract(text);
  const cl = E.classify(ent.masked);
  const t = opts.thresh == null ? 0.35 : opts.thresh;
  if (!opts.gate) return { pred: cl.p < t ? 'other' : cl.intent, p: cl.p, raw: cl.intent, gate: null };
  const g = opts.gate(ent.masked);
  const lo = opts.greyLo == null ? 0.3 : opts.greyLo;
  const hi = opts.greyHi == null ? 0.7 : opts.greyHi;
  const gt = opts.greyThresh == null ? 0.5 : opts.greyThresh;
  if (g >= hi) return { pred: 'other', p: cl.p, raw: cl.intent, gate: g };
  if (g <= lo) return { pred: cl.p < t ? 'other' : cl.intent, p: cl.p, raw: cl.intent, gate: g };
  return { pred: cl.p < gt ? 'other' : cl.intent, p: cl.p, raw: cl.intent, gate: g };
}

function evaluate(E, sets, opts) {
  const out = {};
  for (const [name, rows] of Object.entries(sets)) {
    const perIntent = {};
    let correct = 0, inN = 0, inOk = 0, oN = 0, oOk = 0;
    const errors = [];
    for (const r of rows) {
      const res = classifyText(E, r.text, opts);
      const ok = res.pred === r.gold;
      if (ok) correct++;
      if (r.gold === 'other') { oN++; if (ok) oOk++; } else { inN++; if (ok) inOk++; }
      if (!ok && errors.length < 60) errors.push({ text: r.text, gold: r.gold, pred: res.pred, raw: res.raw, p: +res.p.toFixed(3), gate: res.gate == null ? null : +res.gate.toFixed(3) });
      const pi = perIntent[r.gold] || (perIntent[r.gold] = { n: 0, ok: 0 });
      pi.n++; if (ok) pi.ok++;
    }
    out[name] = {
      n: rows.length, correct, acc: +(correct / rows.length).toFixed(4),
      in_domain_n: inN, in_domain_acc: inN ? +(inOk / inN).toFixed(4) : null,
      other_n: oN, other_acc: oN ? +(oOk / oN).toFixed(4) : null,
      per_intent: Object.fromEntries(Object.entries(perIntent).sort().map(([k, v]) => [k, { n: v.n, ok: v.ok, acc: +(v.ok / v.n).toFixed(3) }])),
      errors,
    };
  }
  return out;
}

function loadHeldout() {
  return {
    owner41: loadCSV('training-data/heldout/mohamed-handlabeled-HELDOUT.csv'),
    instinct102: loadCSV('training-data/heldout/instinct-handtest-102-HELDOUT.csv'),
    synthetic3000: loadCSV('training-data/heldout/synthetic_augmented-15600-test.csv'),
  };
}

module.exports = { makeEngine, classifyText, evaluate, loadHeldout, loadCSV, OWNER_TO_MIE };
