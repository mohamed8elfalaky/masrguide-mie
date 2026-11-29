# MIE training v2 — Checkpoint 1 log (reproduction agent)

Date: 2026-11-29 ~15:55–16:00 EET. Workdir: `~/workspace/mie-v2/` (fresh).
Nothing pushed. Nothing under `~/workspace/mie-training/` modified (verified: no files
there newer than the run script). No other branch/repo touched.

Claim labels: **V** = measured on held-out with numbers; **M** = unmeasured/guess.

## What was run

Canonical harness `~/workspace/mie-training/eval/harness.js`, fresh engine state per row,
`E.extract(text) -> E.classify(masked)`, `p<0.35 -> other`. Baseline = prototype n-model
(11 chunks, `--model ../prototype/n --chunks 11`). v1 = `training/model-v1.json`.

Dialect corpus fetched via curl (no git) from
`https://raw.githubusercontent.com/mohamed8elfalaky/masrguide-mie/data/dialect-corpus/eval-HELDOUT.csv`
(branch `data`) into `~/workspace/mie-v2/eval-HELDOUT.csv` — 10,080 rows + header,
sha256 `dbd9744be6f61d53eb0a70999e7beb9029ab7cdc1a7e7fcaa1d4701c36686160`.

Commands (all from `~/workspace/mie-training/eval`, outputs to `~/workspace/mie-v2/eval/`):

```
node harness.js --model ../prototype/n --chunks 11 --csv <heldout> --out <prefix> --map <owner|mie>
node harness.js --model ../training/model-v1.json --csv <heldout> --out <prefix> --map <owner|mie>
```
Sets: `mohamed-handlabeled-HELDOUT.csv` (41, owner), `instinct-handtest-102-HELDOUT.csv`
(102, mie), `synthetic_augmented-15600-test.csv` (3000, owner), `eval-HELDOUT.csv`
(10080, mie). Full script: `~/workspace/mie-v2/run-evals.sh`. Leakage script:
`~/workspace/mie-v2/leakage-check.js` (loads `norm()` directly from `prototype/mie.js`).

## Key numbers (V)

| set | baseline | v1 |
|---|---:|---:|
| owner 41 | 31/41 = 75.6% | 27/41 = 65.9% |
| Instinct 102 | 90/102 = 88.2% | 65/102 = 63.7% |
| synthetic 3,000 | 2,995/3,000 = 99.8% | 2,999/3,000 = 100.0% (99.97%) |
| **dialect 10,080 (NEW — never evaluated for v1 before)** | **6,002/10,080 = 59.5%** | **3,757/10,080 = 37.3%** |

Reproduction check (V): all six previously-stored result JSONs in
`~/workspace/mie-training/eval/` reproduce **exactly** — overall, per-intent, and
per-row predictions identical. The expected numbers were confirmed, not taken on faith.

### Dialect 10,080 per-intent (V) — 720 rows per intent

Baseline: greet_help 91.9%, food 82.1%, other 82.6%, place_info 81.3%, plan_trip 79.2%,
booking 76.7%, get_there 63.2%, discover 57.6%, weather 52.6%, compare 47.9%,
edit_plan 44.9%, nearby_help 43.2%, budget 30.1%, **activities 0.3% (2/720)**.
v1: booking 86.9%, food 72.8%, other 67.8%, greet_help 53.3%, discover 36.9%,
get_there 36.1%, nearby_help 36.1%, compare 31.1%, place_info 24.2%, plan_trip 22.1%,
budget 21.9%, weather 20.7%, edit_plan 10.3%, **activities 1.5% (11/720)**.
Baseline mislabels activities mostly as place_info (334) and other (206). v1 is worse
than baseline on 12 of 14 intents on this set; only booking improves (+10.2 pts).

### Owner 41 / Instinct 102 per-intent (V, summary)

- Owner 41 baseline weakest: discover 6/7, booking 3/4, other 3/4, place_info 3/4,
  weather 3/4; v1 weakest: plan_trip 1/3, discover 4/7, place_info 2/4.
- Instinct 102 baseline weakest: other 6/9, place_info 6/8, food 6/8; v1 weakest:
  **edit_plan 0/8**, place_info 3/8, compare 4/7, budget 4/6.

### p<0.35 → other gate effect (V)

Rows forced to `other` by the gate: baseline owner41 0, instinct102 1, synthetic 0,
dialect 1,041; v1 owner41 5, instinct102 11, synthetic 1, dialect 3,050.
On dialect the gate is very costly: baseline loses a net 236 correct (249 gated rows
would have been right raw, only 13 correct after gating); v1 loses a net 726
(762 would have been right raw, 36 correct after). Without the gate, baseline dialect
would be 6,238/10,080 = 61.9% and v1 dialect 4,483/10,080 = 44.5% (V, computed from
per-row rawIntent vs gold in the harness output). v1's probabilities collapse on
dialect data — 30% of its dialect rows fall below p=0.35.

## Leakage re-verification (V)

- Checked all 271,599 big271k rows (3 local parts) by exact normalised-text equality
  (mie.js `norm()`) against ALL held-out (13,223 rows incl. dialect 10,080) and ALL
  train (12,725 rows: hand 125 + synthetic train 10,800 + validation 1,800).
- **Result: 97 colliding rows — 3 held-out + 94 train, 7 distinct normalised phrases.**
  Held-out (3x): `سعر الدولار انهارده كام` (Instinct 102 row, label other).
  Train (94x): `ازيك عامل ايه` 23, `يا ازيك عامل ايه` 21, `عايز وصفه مكرونه` 19,
  `احكيلي نكته` 12, `عايز وصفه كيك` 11, `tell me a joke` 8.
  The dialect corpus contributed **zero** additional collisions.
- **Resolution: FACTS.md (97) is CORRECT. The branch LEAKAGE_REPORT (6) is wrong as a
  drop count.** Recomputed raw exact-string matching (no norm): 1 held-out + 5 train
  = 6 rows — exactly the branch figure. It misses punctuation/diacritic variants
  that `norm()` collapses (`؟`, `ة`→`ه`, `إ`→`ا`, `ى`→`ي`, `?`/spaces). The model
  sees normalised text, so `norm()` is the correct criterion. Correct drop = 97 →
  271,502 usable.
- Clean-file check (V): `fallback/big271k-clean.jsonl` has 271,502 lines =
  271,599 − 97; 0 rows in it still collide with any dropped normalised phrase; and
  the raw-minus-clean multiset (by exact raw text) equals exactly the 97 dropped
  rows — no extra rows in clean, none missing. The clean file matches the expected
  cleaned set exactly.

## Caveats

- README's dialect figures (baseline 62.1%, 72.1% after training on a 60k sample) are
  NOT reproduced: measured baseline is 59.5% with the gate, 61.9% without it (V).
  Hypothesis (M): the 62.1% figure may have been computed without the p<0.35 gate
  (61.9% ≈ 62.1%), or on a different model/data snapshot. The 72.1% post-training
  figure refers to training on a 60k sample, which v1 did not do — v1 was trained on
  synthetic+hand data only, so v1's 37.3% does not contradict it (M).
- v1's collapse on dialect (37.3% vs baseline 59.5%) is consistent with v1 never
  having seen dialect-corpus-style phrasing (M: distribution shift + low-confidence
  gating); the numbers are V, the cause is M.
- Activities is near-zero on dialect for both models (V); cause uninvestigated (M).
- Synthetic 3,000 is near-saturated for both models (99.8%/100.0%) and is a weak
  discriminator (V numbers, M judgement); the hand-written and dialect sets are the
  informative ones.
- No live Firebase / real-device testing was done or needed for this reproduction.

## Files written

- `~/workspace/mie-v2/eval/` — 8× `.json` + `.md` harness outputs, 8× `.log` stdout
  captures, `leakage.json` (full drop list + clean-file check).
- `~/workspace/mie-v2/eval-HELDOUT.csv` — dialect corpus copy (sha256 above).
- `~/workspace/mie-v2/run-evals.sh`, `~/workspace/mie-v2/leakage-check.js`,
  `~/workspace/mie-v2/summarize.js` — rerunnable scripts.
- `~/workspace/mie-v2/checkpoint-1/metrics.json` — overall + per-intent for baseline
  + v1 on all four sets, gate effects, leakage verification, reproduction check.
- `~/workspace/mie-v2/checkpoint-1/LOG.md` — this file.
