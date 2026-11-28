#!/usr/bin/env node
/* MIE evaluation harness.
 *
 * Usage:
 *   node harness.js --model <spec> --csv <path> --out <prefix> [options]
 *
 * --model <spec>   Model to evaluate. Either:
 *                    - a chunk prefix, e.g. ../prototype/n  (loads <prefix>.00.txt ...),
 *                    - a single JSON file, e.g. ./m-repaired.json
 * --chunks <n>     Number of chunks for a chunk-prefix model (default 11).
 * --csv <path>     Held-out CSV to evaluate on (evaluation only; never train on it).
 * --out <prefix>   Writes <prefix>.json (per-row results + metrics) and
 *                  <prefix>.md (Markdown per-intent table). Prints the same
 *                  table to stdout.
 * --data <prefix>  Data chunk prefix (default: ../prototype/d relative to this file).
 * --data-chunks <n> Number of data chunks (default 9).
 * --map <owner|mie|auto>  Label schema of the CSV gold column (default auto:
 *                  header "intent_mie" -> mie, otherwise owner labels mapped
 *                  to MIE intents).
 *
 * Method (per FACTS.md / mie.js chat()): fresh engine state per row,
 * E.extract(text) -> E.classify(ent.masked), then the chat() rule
 * cl.p < 0.35 -> 'other'. No plan state, no follow-up override.
 *
 * Owner -> MIE label mapping (FACTS.md):
 *   trip_planning->plan_trip, directions->get_there,
 *   recommend_places + search_places->discover, compare_places->compare,
 *   greeting->greet_help, out_of_scope->other, follow_up->edit_plan,
 *   place_info->place_info, weather->weather,
 *   booking->booking, activities->activities (own classes).
 * food / budget / nearby_help have no owner-schema rows.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const OWNER_MAP = {
  trip_planning: 'plan_trip',
  directions: 'get_there',
  recommend_places: 'discover',
  search_places: 'discover',
  compare_places: 'compare',
  greeting: 'greet_help',
  out_of_scope: 'other',
  follow_up: 'edit_plan',
  place_info: 'place_info',
  weather: 'weather',
  booking: 'booking',
  activities: 'activities',
};

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : def;
}
function hasFlag(name) { return process.argv.includes('--' + name); }

/* Minimal strict-enough CSV parser: quoted fields, "" escapes, CRLF/LF. */
function parseCSV(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQ = false;
      } else field += c;
    } else if (c === '"') {
      inQ = true;
    } else if (c === ',') {
      row.push(field); field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function loadChunks(prefix, n) {
  let t = '';
  for (let i = 0; i < n; i++) {
    const f = prefix + '.' + String(i).padStart(2, '0') + '.txt';
    t += fs.readFileSync(f, 'utf8').replace(/\n$/, '');
  }
  return JSON.parse(t);
}

function loadModel(spec, chunks) {
  if (/\.json$/i.test(spec)) return JSON.parse(fs.readFileSync(spec, 'utf8'));
  return loadChunks(spec, chunks);
}

function metrics(rows) {
  const labels = [...new Set(rows.flatMap(r => [r.gold, r.predicted]))].sort();
  const per = {};
  labels.forEach(l => { per[l] = { support: 0, tp: 0, fp: 0, fn: 0 }; });
  let correct = 0;
  const confusion = {};
  rows.forEach(r => {
    per[r.gold].support++;
    if (r.correct) { correct++; per[r.gold].tp++; }
    else { per[r.gold].fn++; per[r.predicted].fp++; }
    confusion[r.gold] = confusion[r.gold] || {};
    confusion[r.gold][r.predicted] = (confusion[r.gold][r.predicted] || 0) + 1;
  });
  Object.values(per).forEach(m => {
    m.precision = m.tp + m.fp ? m.tp / (m.tp + m.fp) : null;
    m.recall = m.tp + m.fn ? m.tp / (m.tp + m.fn) : null;
    m.f1 = m.precision != null && m.recall != null && m.precision + m.recall
      ? 2 * m.precision * m.recall / (m.precision + m.recall) : null;
  });
  return { labels, perIntent: per, confusion, correct, total: rows.length,
           accuracy: rows.length ? correct / rows.length : null };
}

function mdTable(title, m) {
  const fmt = v => v == null ? '—' : (Math.round(v * 1000) / 10).toFixed(1) + '%';
  const lines = [`## ${title}`, '',
    `Overall accuracy: **${m.correct}/${m.total} = ${(m.accuracy * 100).toFixed(1)}%**`, '',
    '| intent | support | correct | precision | recall | F1 |',
    '|---|---:|---:|---:|---:|---:|'];
  m.labels.forEach(l => {
    const p = m.perIntent[l];
    lines.push(`| ${l} | ${p.support} | ${p.tp} | ${fmt(p.precision)} | ${fmt(p.recall)} | ${fmt(p.f1)} |`);
  });
  lines.push('', '### Confusion (gold -> predicted: count)', '');
  m.labels.forEach(g => {
    const preds = Object.entries(m.confusion[g] || {}).sort((a, b) => b[1] - a[1]);
    lines.push(`- ${g}: ` + preds.map(([p, c]) => `${p} ${c}`).join(', '));
  });
  return lines.join('\n');
}

function main() {
  const modelSpec = arg('model', null);
  const csvPath = arg('csv', null);
  const outPrefix = arg('out', null);
  if (!modelSpec || !csvPath || !outPrefix) {
    console.error('Usage: node harness.js --model <chunk-prefix|model.json> --csv <heldout.csv> --out <prefix> [--chunks N] [--data <prefix>] [--data-chunks N] [--map owner|mie|auto]');
    process.exit(2);
  }
  const modelChunks = parseInt(arg('chunks', '11'), 10);
  const dataChunks = parseInt(arg('data-chunks', '9'), 10);
  const here = __dirname;
  const dataPrefix = arg('data', path.join(here, '..', 'prototype', 'd'));
  const mapOpt = arg('map', 'auto');

  const MIE = require(path.join(here, '..', 'prototype', 'mie.js'));
  const data = loadChunks(dataPrefix, dataChunks);
  let model;
  try {
    model = loadModel(modelSpec, modelChunks);
  } catch (e) {
    console.error(`FAILED to load model ${modelSpec}: ${e.message}`);
    console.error('If this is the m (old 12-class) chunk set, see repair-m-model.js: the shipped m chunks do not parse as JSON.');
    process.exit(1);
  }
  console.error(`Model classes (${model.intent.classes.length}): ${model.intent.classes.join(', ')}`);
  console.error(`Data: ${data.places.length} places, ${data.govs.length} governorates`);

  const csvText = fs.readFileSync(csvPath, 'utf8');
  const table = parseCSV(csvText);
  const header = table[0];
  const textIdx = header.indexOf('text');
  const goldIdx = header.indexOf('intent_mie') >= 0 ? header.indexOf('intent_mie') : header.indexOf('intent');
  if (textIdx < 0 || goldIdx < 0) { console.error('CSV header lacks text/intent column: ' + header.join(',')); process.exit(1); }
  const schema = mapOpt === 'auto' ? (header.indexOf('intent_mie') >= 0 ? 'mie' : 'owner') : mapOpt;
  console.error(`CSV: ${csvPath} (${table.length - 1} rows), gold schema: ${schema}`);

  const E = new MIE.Engine(data, model);
  const rows = [];
  const unmapped = [];
  for (let i = 1; i < table.length; i++) {
    const text = table[i][textIdx];
    const rawGold = (table[i][goldIdx] || '').trim();
    let gold;
    if (schema === 'mie') gold = rawGold;
    else {
      gold = OWNER_MAP[rawGold];
      if (!gold) { unmapped.push({ row: i + 1, text, rawGold }); continue; }
    }
    const ent = E.extract(text);
    const cl = E.classify(ent.masked);
    const predicted = cl.p < 0.35 ? 'other' : cl.intent;
    rows.push({ row: i + 1, text, gold, rawGold: schema === 'mie' ? undefined : rawGold,
                masked: ent.masked, predicted, rawIntent: cl.intent, p: cl.p,
                correct: predicted === gold });
  }
  if (unmapped.length) console.error(`WARNING: ${unmapped.length} rows with unmapped gold label skipped: ` + JSON.stringify(unmapped));

  const m = metrics(rows);
  // Accuracy restricted to rows whose gold label the model can predict at all.
  const mappable = rows.filter(r => model.intent.classes.includes(r.gold));
  const mm = mappable.length === rows.length ? null : metrics(mappable);

  const result = {
    model: path.basename(modelSpec),
    modelClasses: model.intent.classes,
    csv: path.basename(csvPath),
    goldSchema: schema,
    threshold: 0.35,
    method: 'fresh state per row; E.extract(text) -> E.classify(masked); p<0.35 -> other',
    overall: { correct: m.correct, total: m.total, accuracy: m.accuracy },
    mappableOnly: mm ? { correct: mm.correct, total: mm.total, accuracy: mm.accuracy,
      excludedGold: [...new Set(rows.filter(r => !model.intent.classes.includes(r.gold)).map(r => r.gold))] } : null,
    perIntent: m.perIntent,
    confusion: m.confusion,
    rows,
  };
  fs.writeFileSync(outPrefix + '.json', JSON.stringify(result, null, 2) + '\n');

  let md = `# MIE baseline — ${path.basename(csvPath)} (model: ${path.basename(modelSpec)})\n\n`;
  md += mdTable('All rows', m) + '\n';
  if (mm) {
    md += '\n' + mdTable(`Mappable rows only (gold in model classes; ${mm.total}/${m.total})`, mm) + '\n';
  }
  fs.writeFileSync(outPrefix + '.md', md + '\n');
  console.log(md);
  console.error(`Wrote ${outPrefix}.json and ${outPrefix}.md`);
}

main();
