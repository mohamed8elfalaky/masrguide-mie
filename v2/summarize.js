'use strict';
const fs = require('fs');
const E = '/home/hatch/workspace/mie-v2/eval';
const sets = [
  ['baseline-owner41', 'baseline', 'owner41'],
  ['baseline-instinct102', 'baseline', 'instinct102'],
  ['baseline-synthetic3000', 'baseline', 'synthetic3000'],
  ['baseline-dialect10080', 'baseline', 'dialect10080'],
  ['v1-owner41', 'v1', 'owner41'],
  ['v1-instinct102', 'v1', 'instinct102'],
  ['v1-synthetic3000', 'v1', 'synthetic3000'],
  ['v1-dialect10080', 'v1', 'dialect10080'],
];
const out = {};
for (const [name, model, set] of sets) {
  const r = JSON.parse(fs.readFileSync(`${E}/${name}.json`, 'utf8'));
  // gate effect: rows where rawIntent != predicted (p<0.35 forced to other)
  const gated = r.rows.filter(x => x.rawIntent !== x.predicted);
  const gatedCorrect = gated.filter(x => x.correct).length;
  const gatedWouldBe = r.rows.filter(x => x.rawIntent === x.gold).length; // correct if gate removed
  const perIntent = {};
  for (const [intent, m] of Object.entries(r.perIntent).sort())
    perIntent[intent] = { support: m.support, correct: m.tp, accuracy: m.support ? m.tp / m.support : null };
  out[`${model}_${set}`] = {
    model, set, csv: r.csv, goldSchema: r.goldSchema, threshold: r.threshold,
    overall: { correct: r.overall.correct, total: r.overall.total, accuracy: r.overall.accuracy },
    mappableOnly: r.mappableOnly,
    gate_effect: {
      rows_forced_to_other_by_p_lt_0_35: gated.length,
      of_those_correct_after_gate: gatedCorrect,
      accuracy_if_gate_removed_rawIntent_vs_gold: gatedWouldBe + '/' + r.overall.total + ' = ' + (gatedWouldBe / r.overall.total),
      gated_rows_that_would_have_been_correct_without_gate: gated.filter(x => x.rawIntent === x.gold).length,
      gated_rows_that_would_have_been_wrong_without_gate: gated.filter(x => x.rawIntent !== x.gold).length,
    },
    perIntent,
    confusion: r.confusion,
  };
  console.log(`${model} ${set}: ${r.overall.correct}/${r.overall.total} = ${(r.overall.accuracy*100).toFixed(1)}% | gated->other: ${gated.length} rows, ${gatedCorrect} correct after gate, ${gated.filter(x=>x.rawIntent===x.gold).length} would've been right raw`);
  if (r.mappableOnly) console.log(`   mappable-only: ${r.mappableOnly.correct}/${r.mappableOnly.total} = ${(r.mappableOnly.accuracy*100).toFixed(1)}% (excluded gold: ${r.mappableOnly.excludedGold})`);
}
fs.writeFileSync('/tmp/eval-summary.json', JSON.stringify(out, null, 2));
console.log('written /tmp/eval-summary.json');
