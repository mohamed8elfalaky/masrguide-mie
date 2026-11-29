#!/bin/bash
set -e
cd ~/workspace/mie-training/eval
OUT=~/workspace/mie-v2/eval
H=~/workspace/mie-training/training-data/heldout
DIAL=~/workspace/mie-v2/eval-HELDOUT.csv
echo "=== baseline owner41 ==="
node harness.js --model ../prototype/n --chunks 11 --csv $H/mohamed-handlabeled-HELDOUT.csv --out $OUT/baseline-owner41 --map owner > $OUT/baseline-owner41.log 2>&1
echo "=== baseline instinct102 ==="
node harness.js --model ../prototype/n --chunks 11 --csv $H/instinct-handtest-102-HELDOUT.csv --out $OUT/baseline-instinct102 --map mie > $OUT/baseline-instinct102.log 2>&1
echo "=== baseline synthetic3000 ==="
node harness.js --model ../prototype/n --chunks 11 --csv $H/synthetic_augmented-15600-test.csv --out $OUT/baseline-synthetic3000 --map owner > $OUT/baseline-synthetic3000.log 2>&1
echo "=== baseline dialect10080 ==="
node harness.js --model ../prototype/n --chunks 11 --csv $DIAL --out $OUT/baseline-dialect10080 --map mie > $OUT/baseline-dialect10080.log 2>&1
echo "=== v1 owner41 ==="
node harness.js --model ../training/model-v1.json --csv $H/mohamed-handlabeled-HELDOUT.csv --out $OUT/v1-owner41 --map owner > $OUT/v1-owner41.log 2>&1
echo "=== v1 instinct102 ==="
node harness.js --model ../training/model-v1.json --csv $H/instinct-handtest-102-HELDOUT.csv --out $OUT/v1-instinct102 --map mie > $OUT/v1-instinct102.log 2>&1
echo "=== v1 synthetic3000 ==="
node harness.js --model ../training/model-v1.json --csv $H/synthetic_augmented-15600-test.csv --out $OUT/v1-synthetic3000 --map owner > $OUT/v1-synthetic3000.log 2>&1
echo "=== v1 dialect10080 ==="
node harness.js --model ../training/model-v1.json --csv $DIAL --out $OUT/v1-dialect10080 --map mie > $OUT/v1-dialect10080.log 2>&1
echo "ALL DONE"
