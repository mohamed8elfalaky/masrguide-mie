// Baseline: prototype n-model, no gate, threshold 0.35 (chat() default).
'use strict';
const { makeEngine, evaluate, loadHeldout } = require('./eval-harness.js');
const E = makeEngine();
const sets = loadHeldout();
const res = evaluate(E, sets, { thresh: 0.35 });
console.log(JSON.stringify(res, null, 2));
