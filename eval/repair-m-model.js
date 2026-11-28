#!/usr/bin/env node
/* Repair the shipped m (old 12-class) model chunks into a loadable JSON file.
 *
 * FORENSIC FINDING (2026-11-28, Worker A):
 * The m chunks as shipped do NOT parse: concatenating m.00-m.10 (stripping the
 * trailing newline per chunk, exactly as prototype/index.html does) fails with
 * "Unexpected number in JSON at position 150001" — the m.00/m.01 seam.
 *   m.00 ends:  ...,"655":-0.18,"656":
 *   m.01 begins: 019":-0.16,"11021":0.41,...
 *   joined:      ...,"655":-0.18,"656":019":-0.16,...   <- invalid JSON
 * m.01-m.10 are BYTE-IDENTICAL to n.01-n.10. Only m.00 differs: it carries a
 * genuine 12-class header (classes without booking/activities, b of 12 values)
 * and the first ~2.5 W rows of a different training run. The parsed remainder
 * shows m W[3..14] == n W[2..13] exactly, so the on-disk m file is a splice:
 * a 12-class prefix grafted onto the n model's tail. It is NOT a coherent
 * 12-class model even after repair — classify() uses W[3..11] = n's W[2..10],
 * i.e. rows shifted by one class from m class 3 on. Any number produced with
 * it is indicative only, never a true reproduction of the original 12-class run.
 *
 * REPAIR (minimal, principled): insert `0,"11` at byte 150000 of the
 * concatenated stream, giving ...,"656":0,"11019":-0.16,"11021":...
 * - Key "11019" is the only reconstruction consistent with the evidence:
 *   W-object keys are strictly ascending everywhere in both models, keys are
 *   hash buckets < 32768 (DIM = 1<<15), and the shared tail's next key is
 *   11021 with value -0.16 for 11019 in n's corresponding row.
 * - The value of key "656" itself is unrecoverable from the shipped files
 *   (it was lost at the seam); 0 is the neutral choice — a single hashed
 *   feature weight in one row, negligible for accuracy.
 * - The alternative repair `0,"656` also parses but creates dead key 656019
 *   (> DIM, never looked up) and breaks key ordering; rejected.
 *
 * Usage: node repair-m-model.js  -> writes m-repaired.json next to this file.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const base = path.join(__dirname, '..', 'prototype');
let t = '';
for (let i = 0; i < 11; i++) {
  t += fs.readFileSync(path.join(base, 'm.' + String(i).padStart(2, '0') + '.txt'), 'utf8').replace(/\n$/, '');
}
try {
  JSON.parse(t);
  console.log('NOTE: raw m chunks parse cleanly — no repair needed. Not overwriting.');
  process.exit(0);
} catch (e) {
  console.log('Raw m chunks fail to parse (expected): ' + e.message);
}
const SEAM = 150000;
console.log('Seam context: ' + JSON.stringify(t.slice(SEAM - 40, SEAM + 40)));
const repaired = t.slice(0, SEAM) + '0,"11' + t.slice(SEAM);
const model = JSON.parse(repaired);
console.log('Repaired model parses: classes=' + model.intent.classes.length +
  ' (' + model.intent.classes.join(',') + '), b=' + model.intent.b.length +
  ', W rows=' + model.intent.W.length);
// Sanity: keys ascending, all < DIM, in every W row.
const DIM = 1 << 15;
let bad = 0;
model.intent.W.forEach((row, i) => {
  const ks = Object.keys(row).map(Number);
  const sorted = ks.every((k, j) => j === 0 || k > ks[j - 1]);
  const over = ks.filter(k => k >= DIM);
  if (!sorted || over.length) { bad++; console.log(`W[${i}] sorted=${sorted} keys>=DIM: ${over}`); }
});
console.log(bad ? `WARNING: ${bad} rows fail sanity checks` : 'Sanity OK: all W rows sorted, all keys < 32768');
const out = path.join(__dirname, 'm-repaired.json');
fs.writeFileSync(out, JSON.stringify(model) + '\n');
console.log('Wrote ' + out);
