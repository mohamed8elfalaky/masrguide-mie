# MIE model v1 — held-out evaluation report (Worker B, 2026-11-28)

Evaluated with Worker A's `eval/harness.js` (fresh state per row,
`extract → classify`, `p<0.35 → other`), per-row outputs in
`model-v1-{owner41,instinct102,synthetic3000}.{json,md}`.
Cross-checked with the spare `eval_model.js` — **identical headline
numbers** (27/41, 65/102, 2,999/3,000). Baseline is the prototype n-model,
reproduced exactly by Worker A (`baseline-report.md`).

## Headline: v1 vs baseline

| held-out set | model-v1 | prototype baseline | Δ |
|---|---:|---:|---:|
| owner 41 (`mohamed-handlabeled-HELDOUT.csv`) | 27/41 = **65.9%** | 31/41 = 75.6% | −4 rows |
| Instinct 102 (`instinct-handtest-102-HELDOUT.csv`) | 65/102 = **63.7%** | 90/102 = 88.2% | −25 rows |
| synthetic 3,000 (`synthetic_augmented-15600-test.csv`) | 2,999/3,000 = **100.0%** (99.97%) | 2,995/3,000 = 99.8% | +4 rows |

**Plain statement:** v1 beats the baseline on synthetic text and trails it
on both hand-written sets — by a little on owner-41, by a lot on
Instinct-102. It is not a drop-in improvement over the prototype for
hand-written traffic. The rest of this report is the per-intent evidence
and the diagnosis.

Trajectory within this run (same harness): the first v1 configuration
(lr=1, L2=1e-3, ep=25, handW=1, genN=300) scored 24/41 (58.5%) /
50/102 (49.0%) / 2,989/3,000 (99.6%). The stronger final configuration
(handW=20, lr=4, L2=1e-5, ep=100) recovered +3 owner rows and +15
Instinct rows. The tuning worked; it did not close the gap.

## 1. Owner 41 — v1: 27/41 = 65.9% (baseline 31/41 = 75.6%)

| intent | support | v1 correct | v1 recall | baseline recall |
|---|---:|---:|---:|---:|
| activities | 4 | 2 | 50.0% | 25.0% |
| booking | 4 | 4 | 100.0% | 75.0% |
| compare | 4 | 2 | 50.0% | 50.0% |
| discover | 7 | 4 | 57.1% | 85.7% |
| get_there | 4 | 3 | 75.0% | 100.0% |
| greet_help | 3 | 3 | 100.0% | 100.0% |
| other | 4 | 3 | 75.0% | 75.0% |
| place_info | 4 | 2 | 50.0% | 75.0% |
| plan_trip | 3 | 1 | 33.3% | 100.0% |
| weather | 4 | 3 | 75.0% | 75.0% |

v1 confusion (gold → predicted): activities → weather 1, discover 1;
compare → plan_trip 1, get_there 1; discover → other 2, get_there 1;
get_there → other 1; other → compare 1; place_info → discover 2;
plan_trip → other 2; weather → compare 1.

v1 wins on activities (2/4 vs 1/4) and booking (4/4 vs 3/4); loses on
discover (4/7 vs 6/7), plan_trip (1/3 vs 3/3), place_info (2/4 vs 3/4),
get_there (3/4 vs 4/4). Small-n set: each row is ~2.4pp.

## 2. Instinct 102 — v1: 65/102 = 63.7% (baseline 90/102 = 88.2%)

| intent | support | v1 correct | v1 recall | baseline recall |
|---|---:|---:|---:|---:|
| budget | 6 | 4 | 66.7% | 100.0% |
| compare | 7 | 4 | 57.1% | 100.0% |
| discover | 13 | 8 | 61.5% | 84.6% |
| edit_plan | 8 | 0 | **0.0%** | 100.0% |
| food | 8 | 6 | 75.0% | 75.0% |
| get_there | 12 | 9 | 75.0% | 91.7% |
| greet_help | 6 | 5 | 83.3% | 83.3% |
| nearby_help | 5 | 4 | 80.0% | 80.0% |
| other | 9 | 6 | 66.7% | 66.7% |
| place_info | 8 | 3 | 37.5% | 75.0% |
| plan_trip | 16 | 13 | 81.3% | 100.0% |
| weather | 4 | 3 | 75.0% | 100.0% |

v1 confusion (gold → predicted): budget → other 1, edit_plan 1;
compare → plan_trip 2, discover 1; discover → other 2, food 1,
activities 1, nearby_help 1; **edit_plan → other 5, budget 3**;
food → discover 1, other 1; get_there → food 1, nearby_help 1, other 1;
greet_help → other 1; nearby_help → food 1; other → booking 2, food 1;
place_info → other 3, food 2; plan_trip → budget 2, other 1;
weather → other 1.

The gap is concentrated: `edit_plan` 0/8 (baseline 8/8), `compare` 4/7
(baseline 7/7), `place_info` 3/8 (baseline 6/8), `plan_trip` 13/16
(baseline 16/16), `discover` 8/13 (baseline 11/13), `budget` 4/6
(baseline 6/6). `food`, `greet_help`, `nearby_help`, `other` match the
baseline exactly.

## 3. Synthetic 3,000 — v1: 2,999/3,000 = 100.0% (baseline 2,995/3,000)

| intent | support | v1 correct | v1 recall | baseline recall |
|---|---:|---:|---:|---:|
| activities | 250 | 250 | 100.0% | 100.0% |
| booking | 250 | 250 | 100.0% | 100.0% |
| compare | 250 | 250 | 100.0% | 100.0% |
| discover | 500 | 500 | 100.0% | 100.0% |
| edit_plan | 250 | 249 | 99.6% | 99.6% |
| get_there | 250 | 250 | 100.0% | 100.0% |
| greet_help | 250 | 250 | 100.0% | 100.0% |
| other | 250 | 250 | 100.0% | 100.0% |
| place_info | 250 | 250 | 100.0% | 100.0% |
| plan_trip | 250 | 250 | 100.0% | 100.0% |
| weather | 250 | 250 | 100.0% | 100.0% |

v1's single error: one `edit_plan` row → `discover`. The baseline's 5
errors were 4× gold `other` + 1× `edit_plan`; v1 fixes all 5 and adds
none. (Synthetic is optimistic by construction — README says so — but
the direction is the one that matters: v1 did not trade synthetic
accuracy for anything.)

## 4. The three grammar-trained intents, reported separately

`food` / `budget` / `nearby_help` have no CSV rows; their training
examples come from the supervisor's grammar file (see
`../training/README.md`). Their Instinct-102 numbers, kept apart from
the averages so any template-overlap effect stays visible:

| intent | support | v1 | baseline | note |
|---|---:|---:|---:|---|
| food | 8 | 6 (75.0%) | 6 (75.0%) | tied; errors → discover 1, other 1 |
| budget | 6 | 4 (66.7%) | 6 (100.0%) | errors → other 1, edit_plan 1 |
| nearby_help | 5 | 4 (80.0%) | 4 (80.0%) | tied; error → food 1 |

Food and nearby_help match the baseline; budget trails by 2 rows.
Budget is also the least diverse generated class (900 raw rows collapse
to **45 distinct masked forms**), so its training signal is 45 patterns
repeated — the most likely reason it lags.

## 5. Diagnosis — why v1 trails on hand-written text

**It is mostly a ranking gap, not a threshold gap.** With the `p<0.35 →
other` rule removed (raw argmax), v1 would score 30/41 on owner-41 and
70/102 on Instinct-102 — still below the baseline's argmax scores
(31/41, 91/102). The rule itself costs v1 a net 3 owner rows and a net
5 Instinct rows (6 argmax-right rows flipped to `other`, partly offset
by 1 gold-`other` row flipped in); on synthetic it gains 1 row
(2,998 → 2,999). The prototype loses exactly 1 row in 3,143 the same
way. Rows sitting below 0.35 at all: v1 6/41, 16/102, 5/3000;
prototype 0/41, 1/102, 0/3000. The threshold was **not** tuned — it is
`mie.js` chat logic.

**Confidence / weight scale.** v1 is less confident than the prototype
on hand-written text: mean p(truth) on Instinct-102 is 0.345 for the
first v1 configuration (45/102 rows below threshold); the final v1
improved this substantially (validation mean-p(truth) 0.961 vs 0.776
for the first config) but still trails the prototype (0.989 on the same
validation set). Weight scale: prototype mean |w| 0.288, max 11.20,
nnz 115,283; v1-final 0.231 / 9.00 / 72,993; first v1 0.179 / 4.77 /
41,819. Biases differ most for `edit_plan` (prototype 2.48 vs v1 1.23),
`place_info` (1.94 vs 0.34), `greet_help` (2.57 vs 1.40), `other`
(2.92 vs 1.61) — the prototype's large positive biases act as strong
priors that keep probabilities high on short, ambiguous hand-written
rows.

**`edit_plan` 0/8 is the single biggest hole.** The 8 Instinct rows and
v1's predictions:

| text | v1 pred (p) |
|---|---|
| غير اليوم التاني وخليه ارخص | budget (0.42) |
| Change the second day and reduce the cost | other (0.21) |
| الخطة غالية عليا، قللها | other (0.27) |
| replace day 1 with something cheaper | other (0.31) |
| ممكن تبدل اليوم التالت | budget (0.40) |
| make the trip more affordable please | other (0.21) |
| اوفر لي في تكلفة اليوم الاول | budget (0.88) |
| can you swap the last day for another one | other (0.34) |

These rows mention cost/cheaper, so they split between `budget`
(cost words fire) and `other` (low confidence). Two facts matter:
(a) the hand train set contains **zero** `follow_up` rows, so v1's
edit_plan knowledge comes only from synthetic `follow_up` rows;
(b) those synthetic rows are **not** narrow — 900 rows, 870 distinct
masked forms — so the failure is not template poverty in the synthetic
data. It is the absence of hand-style edit phrasing in training.
(The `chat()` rule override — cheaper/dayIdx on an existing plan →
`edit_plan` — does not apply here: evaluation uses fresh state per row,
as specified.)

**The prototype saw the hand train rows.** It scores 125/125 (mean-p
0.973) on `mohamed-handlabeled-train.csv`. v1 scores 125/125 in-sample
too (they were in its training at weight 20). Both memorise the train
rows; the prototype generalises better to unseen hand rows. Its exact
training recipe (data mix, epochs, optimiser) is not in the files
available here — that is an open question for the supervisor, not
something to guess at.

## 6. What improved and what did not

Improved vs the prototype baseline:
- Synthetic 3,000: 2,999/3,000 (100.0%) vs 2,995/3,000 — v1 fixes all 5
  baseline errors (4× `other`, 1× `edit_plan`) and adds none.
- Owner-41 `booking` 4/4 (baseline 3/4) and `activities` 2/4 (baseline
  1/4).
- Instinct `food`, `greet_help`, `nearby_help`, `other` match the
  baseline exactly.

Did not improve:
- Owner-41 overall (65.9% vs 75.6%): `plan_trip` 1/3, `discover` 4/7,
  `place_info` 2/4.
- Instinct-102 overall (63.7% vs 88.2%): `edit_plan` 0/8, `compare`
  4/7, `place_info` 3/8, `plan_trip` 13/16, `discover` 8/13, `budget`
  4/6, `get_there` 9/12, `weather` 3/4.
- Confidence: 16/102 Instinct rows still sit below the 0.35 threshold
  (prototype: 1/102).

## 7. Method and files

- Model: `../training/model-v1.json` (+ 7 chunks), trained by
  `../training/train_intent.js` (full method, counts, tuning in
  `../training/README.md` and `../training/sweep.json`).
- Hyperparameters: lr=4, L2=1e-5, epochs=100, batch=256, seed=7,
  handW=20, genN=300/class. Selected on train/ data only (5-fold hand-CV
  for handW/genN; synthetic-validation sweep for lr/L2/epochs).
  Heldout was never used for training or tuning — evaluation only.
- Harness: `eval/harness.js` (Worker A). Reconciled with Worker B's
  spare `eval_model.js`: identical headline and per-intent numbers.
- Per-row results: `model-v1-owner41.json`, `model-v1-instinct102.json`,
  `model-v1-synthetic3000.json` (+ `.md` tables).

## 8. Suggested next steps (not done — for the supervisor to decide)

1. **Hand-labelled `edit_plan` rows first.** The hand train set has
   zero `follow_up` examples; that is the cheapest, most targeted fix
   for the 0/8 hole. ~20–30 owner-written edits ("غيّر اليوم التاني",
   "خليها ارخص", "بدّل …") would likely move this intent more than any
   hyperparameter change.
2. **Generate grammar rows for all 12 intents**, not just the 3 missing
   ones, and test on the hand-CV. The prototype's edge may come from
   broader grammar coverage; this is testable without touching heldout.
3. **Ask the supervisor for the prototype's training recipe** (data mix,
   epochs, optimiser, any hand-row weighting). Its bias/weight scale is
   the clearest remaining unexplained difference.
4. **Do not ship v1 as a replacement for the prototype on hand-written
   traffic yet.** It wins only on synthetic. If it ships anywhere, ship
   it where synthetic-style phrasing dominates, or keep the prototype
   until (1) lands.
