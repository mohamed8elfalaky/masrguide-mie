# MIE intent classifier — model v1 (training README)

Softmax-regression intent classifier with **exactly the prototype
architecture**, so `model-v1.json` is drop-in compatible with `mie.js`
`classify()` and `index.html` (same chunk loading: strip trailing newline
per chunk, concatenate, `JSON.parse`).

- Input at inference: `Engine.extract(text).masked` — training featurises
  the **masked** text too, so train/inference match (governorates →
  `<gov>`, places → `<place>`, money → `<money>`, days → `<days>`,
  people → `<people>`, cuisine → `<cuisine>`, origin → `<origin>`).
- Features: `mie.js` `featurize()` — hashed `w:` unigrams, `b:` bigrams,
  `c3:`/`c4:` char 3–4 grams, `DIM 1<<15`, L2-normalised.
- Model: `{intent:{classes, b, W}, name, stop}`, classes in prototype order:
  `plan_trip, edit_plan, discover, compare, get_there, food, budget,
  place_info, nearby_help, weather, greet_help, other, booking, activities`.
- `name` (ranker weights) and `stop` are **INHERITED** from the prototype
  n-model, byte-identical: there is no ranker training data in `train/`,
  so no ranker retraining was attempted (no invented ranker data).
- Weights are rounded to 2 decimals and pruned at `|w| < 0.05` (the
  prototype's minimum `|w|`), biases to 3 decimals — same convention as the
  prototype model.

## Files

| file | what |
|---|---|
| `train_intent.js` | the pipeline. Runnable: `node train_intent.js` (see below). |
| `model-v1.json` | the model (968,984 bytes on disk). |
| `model-v1.00.txt` … `model-v1.06.txt` | 7 chunks of ~150,000 chars each (prototype pattern, trailing `\n` per file). Chunk reassembly is verified byte-identical to `model-v1.json` by the pipeline. |
| `sweep.json` | chosen hyperparameters + full Stage A (hand-CV) and Stage B (validation sweep) tables. |
| `README.md` | this file. |

Evaluation lives in `../eval/`: `model-v1-report.md` (per-intent tables vs
baseline), `model-v1-{owner41,instinct102,synthetic3000}.{json,md}` (Worker A
harness outputs), `harness.js` (Worker A's canonical harness).

## Training data (train/ ONLY — heldout/ never read by training or tuning)

Final fit: **13,625 rows**.

| intent | hand (125) | synthetic train (10,800) | validation, folded in (1,800) | grammar-generated | total |
|---|---:|---:|---:|---:|---:|
| plan_trip | 12 | 900 | 150 | – | 1,062 |
| edit_plan | 0 | 900 | 150 | – | 1,050 |
| discover | 23 (12 recommend + 11 search) | 1,800 (900 + 900) | 300 (150 + 150) | – | 2,123 |
| compare | 11 | 900 | 150 | – | 1,061 |
| get_there | 11 | 900 | 150 | – | 1,061 |
| food | – | – | – | 300 | 300 |
| budget | – | – | – | 300 | 300 |
| place_info | 12 | 900 | 150 | – | 1,062 |
| nearby_help | – | – | – | 300 | 300 |
| weather | 11 | 900 | 150 | – | 1,061 |
| greet_help | 12 | 900 | 150 | – | 1,062 |
| other | 11 | 900 | 150 | – | 1,061 |
| booking | 11 | 900 | 150 | – | 1,061 |
| activities | 11 | 900 | 150 | – | 1,061 |

Sources:
- `training-data/train/mohamed-handlabeled-train.csv` — 125 rows, 11 owner
  labels (recommend_places 12, search_places 11, place_info 12, directions
  11, booking 11, trip_planning 12, activities 11, compare_places 11,
  weather 11, greeting 12, out_of_scope 11). **No `follow_up` rows** —
  the hand set has zero edit_plan examples (see Limitations).
- `training-data/train/synthetic_augmented-15600-train.csv` — 10,800 rows,
  12 owner labels × 900, mapped to MIE intents per `../FACTS.md`
  (`trip_planning→plan_trip`, `directions→get_there`,
  `recommend_places`+`search_places→discover`,
  `compare_places→compare`, `greeting→greet_help`,
  `out_of_scope→other`, `follow_up→edit_plan`, `booking`/`activities`
  kept as own classes).
- `training-data/train/synthetic_augmented-15600-validation.csv` — 1,800
  rows (12 × 150). Used for tuning (Stage B), then **folded into the
  final fit**.
- `training-data/train/mie-phrase-grammar-patterns.js` — food / budget /
  nearby_help have **no CSV rows**, so their training examples are
  generated from these grammars (see below).

## Grammar-generated rows (food / budget / nearby_help)

**Caveat (read first):** these three intents' training examples come from
the supervisor's grammar file (`mie-phrase-grammar-patterns.js`), not from
hand labels or the synthetic CSVs. Their held-out accuracy is reported
**separately** in `../eval/model-v1-report.md` (Instinct 102: food 6/8,
budget 4/6, nearby_help 4/5) so any template-overlap effect is visible and
not hidden in the average. The synthetic test set has no rows for these
intents (owner schema), so only the Instinct set measures them.

- Method: each grammar template is filled round-robin with real slot values
  from the prototype data — `{G}` governorate/city names (ar + en, 27 govs),
  `{P}` place names (ar + en, 617 places), `{F}` cuisine names (ar + en),
  `{C}` category words, `{O}` origins (= governorates), `{D}` day
  expressions, `{M}` money amounts, `{N}` group sizes. Seeded RNG
  (`mulberry32(20261128)`), deduplicated on normalised text.
- Generated **900 unique rows per class** (26 food / 24 budget /
  19 nearby_help templates); **300 per class used** in the final fit (see
  tuning: 900/class hurt both hand-CV and validation).
- Why 300/class and not 900: the choice was tuned, not assumed. 900/class
  scored worse than 300/class on the hand-CV (73.6% vs 72.8% at handW=20;
  72.0% vs 71.2% at handW=10) and on synthetic validation (76.1% vs 80.9%
  at the early lr=1/L2=1e-3 setting). The reason is visible in the data:
  after `extract()` masking, the 900 raw rows collapse to far fewer
  distinct forms — **food 790, budget 45, nearby_help 888 distinct masked
  forms** — so 900/class is mostly repetition of a few patterns
  (budget especially: 45 forms × 20 copies), which swamps the other classes.
  300/class keeps the classes present without that distortion.
- The generated rows go through the same `extract() → masked → featurize`
  path as every other row.

## Hyperparameters (chosen) and how they were tuned

Final: **`lr=4, L2=1e-5, epochs=100, batch=256, seed=7, handW=20,
genN=300/class`**. Model: 968,769 chars, `W` nnz 72,993 (prototype:
1,525,955 chars, nnz 115,283).

Two tuning stages, both on **train/ data only** (heldout never touched):

**Stage A — 5-fold CV on the 125 hand rows → handW + genN.**
Synthetic validation cannot measure hand-written phrasing: upweighting the
hand rows *hurts* synthetic validation while *helping* hand-written text,
so the hand rows themselves (train/ data) are the tuning signal here.
Base config lr=2, L2=1e-5, ep=100; folds are a seeded shuffle, fold = i % 5.

| handW | genN/class | hand-CV acc | hand-CV mean-p(truth) | fold accs |
|---:|---:|---:|---:|---|
| 1 | 300 | 68.0% | 0.540 | 64, 72, 68, 60, 76 |
| 5 | 300 | 70.4% | 0.571 | 68, 76, 64, 64, 80 |
| 10 | 300 | 72.0% | 0.583 | 68, 80, 64, 68, 80 |
| 20 | 300 | **73.6%** | 0.590 | 72, 80, 68, 68, 80 |
| 40 | 300 | 73.6% | 0.593 | 68, 80, 68, 68, 84 |
| 10 | 900 | 71.2% | 0.577 | 68, 80, 64, 68, 76 |
| 20 | 900 | 72.8% | 0.585 | 72, 80, 68, 68, 76 |
| 20 | 300 | **76.0%** (ep=200) | 0.622 | 72, 80, 68, 72, 88 |

Chosen: **handW=20** (40 ties it at 73.6% — plateau — so the smaller weight
wins), **genN=300/class** (900 loses at both handW 10 and 20).
Justification for handW=20 over 1: the hand rows are the most realistic
phrasings, and at weight 1 they are 125/13,625 ≈ 1% of the loss — nearly
invisible. The CV says 20× is worth +5.6pp on held-out hand rows
(68.0% → 73.6%) at a negligible synthetic-validation cost (99.83% →
99.78%). Fold noise is ±8pp per fold (n=25), so treat 1–2pp differences
as noise; the 1→20 trend (+5.6pp) is the signal.

**Stage B — lr / L2 / epochs on synthetic validation** (handW=20,
genN=300). Selection: highest validation accuracy; among configs within
0.5pp of the best, highest validation mean-p(truth) — confidence is the
tie-break because `mie.js` `chat()` maps `p<0.35` to `other`, so a flat
model fails on hand-written text even when its argmax is right.

| lr | L2 | epochs | val acc | val mean-p(truth) | val p<0.35 |
|---:|---:|---:|---:|---:|---:|
| 1 | 1e-5 | 100 | 99.56% | 0.887 | 7/1800 |
| 2 | 1e-5 | 100 | 99.78% | 0.937 | 3/1800 |
| 4 | 1e-5 | 100 | **99.83%** | **0.961** | 2/1800 |
| 2 | 1e-5 | 25 | 98.94% | 0.793 | 11/1800 |
| 2 | 1e-5 | 200 | 99.83% | 0.961 | 2/1800 |
| 2 | 1e-4 | 100 | 99.72% | 0.868 | 5/1800 |
| 2 | 1e-6 | 100 | 99.83% | 0.943 | 2/1800 |

Selected **lr=4, L2=1e-5, ep=100**. Note the exact tie: lr=2/ep=200 also
scores 99.83% / mean-p 0.961; the pipeline picks the first in grid order.
The hand-CV follow-up favoured ep=200 at lr=2 (76.0% vs 73.6% at ep=100),
so lr=2/ep=200 is an equally supported alternative — recorded here, not
silently swapped in.

**Why not the first configuration tried (lr=1, L2=1e-3, ep=25, handW=1)?**
That model (the first `model-v1` written, since overwritten) scored
99.44% on validation but only 58.5% owner-41 / 49.0% Instinct-102 — its
probabilities were flat on hand-written text (mean p(truth) 0.345 on
Instinct-102, 45/102 rows below the 0.35 threshold). Longer training with
much weaker L2 sharpens the model: validation mean-p(truth) 0.776 (ep=25)
→ 0.943 (ep=100, L2=1e-5) → 0.961–0.965 (ep=100–200). The prototype sits
at 0.989 on the same validation set — still sharper than v1 (see
Limitations).

**L2 collapse, documented:** with L2=1e-2 the model collapses to ~9%
validation accuracy (≈ the `other` share). Mechanism, not a bug: strong
L2 shrinks all logits, the softmax flattens, `p(best)<0.35` almost
everywhere, and the `chat()` rule maps everything to `other`. (Early probe:
lr=0.5/L2=1e-2 → 9.11%, lr=2/L2=1e-2 → 9.17%.) The threshold itself was
**not** touched — it is `mie.js` chat logic, out of scope for training.

## How to retrain

```
cd ~/workspace/mie-training/training
node train_intent.js            # full run: ~25 min (featurise ~1 min,
                                # Stage A ~18 min, Stage B ~4 min, final ~2 min)
MIE_SKIP_CV=1 node train_intent.js       # skip Stage A (recorded handW=20, genN=300)
MIE_SKIP_SWEEP=1 node train_intent.js    # skip Stage B (recorded lr/L2/epochs)
MIE_SKIP_CV=1 MIE_SKIP_SWEEP=1 node train_intent.js   # ~3 min rerun
MIE_LR=2 MIE_L2=0.00001 MIE_EPOCHS=200 MIE_HANDW=20 MIE_GENN=300 node train_intent.js
```

Deterministic: seeded RNGs (generation seed 20261128, shuffle seed 7,
CV fold seed 42). The script prints per-stage tables and writes
`model-v1.json` + chunks + `sweep.json`, then verifies chunk reassembly is
byte-identical and the model loads in a fresh `Engine` (probe classify
included in the log). Tuning scripts and logs from this run are in
`../work/` (`cv_handw.js`, `cv_handw2.js`, `diag_final.js`,
`train_final.out`).

## Held-out results (summary — full tables in ../eval/model-v1-report.md)

Evaluated with Worker A's `../eval/harness.js` (fresh state per row,
`extract → classify`, `p<0.35 → other`); cross-checked with the spare
`../eval/eval_model.js` — identical headline numbers.

| held-out set | model-v1 | prototype baseline (n-model) |
|---|---:|---:|
| owner 41 | 27/41 = **65.9%** | 31/41 = 75.6% |
| Instinct 102 | 65/102 = **63.7%** | 90/102 = 88.2% |
| synthetic 3,000 | 2,999/3,000 = **100.0%** (99.97%) | 2,995/3,000 = 99.8% |

v1 **beats** the baseline on synthetic and **trails** it on both
hand-written sets. Read the report for the per-intent breakdown and the
diagnosis before deciding what to do next.

## Limitations (honest)

- **Hand-written generalisation still trails the prototype.** The gap is
  concentrated in `edit_plan` (Instinct 0/8 — every row goes to `other` or
  `budget`), `place_info` (3/8 vs 6/8), `compare` (4/7 vs 7/7) and
  `plan_trip` (13/16 vs 16/16). The prototype also scores 100% (125/125,
  mean-p 0.973) on the hand *train* rows while v1 scores 125/125 in-sample
  too — both memorise the train rows; the prototype generalises better to
  unseen hand rows, and its weight scale is larger (mean |w| 0.288 vs
  0.231, max 11.20 vs 9.00, nnz 115,283 vs 72,993) with much larger
  positive biases for `edit_plan` / `place_info` / `greet_help` / `other`.
  v1 closed about half the gap from the first configuration; it did not
  close it.
- **No hand-labelled `edit_plan` rows exist** in train/ (hand set has zero
  `follow_up`). v1's edit_plan knowledge comes only from synthetic
  `follow_up` rows (900, 870 distinct masked forms — diverse, not narrow).
  Instinct's hand-written edits ("change the second day", "make it
  cheaper", "غيّر اليوم التالت") split between `budget` (cost words fire)
  and `other` (low confidence). Collecting hand-labelled edit rows is the
  most direct fix.
- **Budget's 45 distinct masked forms** (of 900 generated) mean the
  budget class is effectively 45 patterns repeated — it is the least
  diverse generated class; its Instinct recall is 4/6 vs the prototype's
  6/6.
- **The 0.35 threshold was not tuned.** It is product logic in `mie.js`,
  not a training parameter. v1 still loses rows to it: on held-out, 3
  owner-41 rows and 6 Instinct-102 rows had the right argmax but `p<0.35`
  and were flipped to `other` (16/102 Instinct rows sit below 0.35 at all).
  The prototype loses exactly 1 row in 3,143 the same way. Closing that
  confidence gap is a model matter, not a threshold matter.
- **First-run bug, found and fixed:** the first version of this pipeline
  sliced the generated rows as a flat list, so `genN=300` meant "first 300
  rows" = food only — budget/nearby_help were silently untrained. It was
  caught by the per-class count log, fixed to per-class slicing, and the
  run was redone. The model on disk is from the fixed pipeline.
- **m-model note:** the on-disk 12-class m chunks do not reassemble
  (Worker A: `m.01–m.10` are byte-identical to `n.01–n.10`; the file is a
  splice, not a coherent model). All baselines here are the 14-class
  n-model; see `../eval/baseline-report.md` §4–5.
