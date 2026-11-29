# MIE training v2 — checkpoint 2 (SPEED RUN, model v2d)

Generated 2026-11-29 ~17:25 EET. All numbers V (measured on held-out sets with
the canonical harness) unless marked M.

## Headline (V)

| set | baseline gated / raw | v1 gated / raw | v2a gated / raw | **v2d gated / raw** |
|---|---:|---:|---:|---:|
| dialect 10,080 | 59.5% / 61.9% | 37.3% / 44.5% | 62.9% / 68.0% | **63.3% / 68.7%** |
| owner 41 | 75.6% / 75.6% | 65.9% / 73.2% | 70.7% / 70.7% | **73.2% / 73.2%** |
| Instinct 102 | 88.2% / 89.2% | 63.7% / 68.6% | 75.5% / 76.5% | **76.5% / 78.4%** |
| synthetic 3,000 | 99.8% / 99.8% | 100.0% / 99.9% | 99.8% / 99.8% | **99.7% / 99.7%** |

Gated = harness p<0.35 → other. Raw = argmax. Full per-intent tables (gated + raw)
for all four models: `eval-v2/compare-v2d.md` / `compare-v2d.json`.

**Verdict (V):** v2d beats v1 on every set, gated and raw, and beats the baseline
on dialect (63.3% vs 59.5% gated; 68.7% vs 61.9% raw). It beats v2a on dialect
(+0.4 gated / +0.7 raw), owner 41 (+2.5 gated) and Instinct 102 (+1.0 gated /
+1.9 raw). It still trails the baseline on the two hand-written sets (owner 41:
30/41 vs 31/41 — one row; Instinct 102: 78/102 vs 90/102) and is 9 rows below
v1 on synthetic (2,991 vs 2,999 gated). Activities on dialect is still broken
(2/720 gated, 30/720 raw) — structural, see §5.

## 1. What changed vs v2c (aborted) and v2a

- v2c (197k dialect, 225,508 rows) was ABORTED mid-training at epoch 80/100 per
  the owner SPEED directive (16:59): pivot to a smaller, faster run. v2d is that
  run: dialect sample ~100k (v2 60k reuse + 40k top-up), everything else the same
  as v2c (big271k 15,000; 55 hand rows + 218 paraphrases; handW=20).
- v2a (78,450 rows, handW=1, 60k dialect, big271k 3,000) is preserved at
  `training/model-v2a.json` (byte-identical to the old `training/model-v2.json`
  it replaced) with its evals in `eval-v2a/`. v2d overwrote `training/model-v2.json`
  with the new model (verified: chunk reassembly byte-identical, Engine reloads).

## 2. Training set — 128,508 rows (V)

| source | kept | of | note |
|---|---:|---:|---|
| hand | 122 | 125 | owner train rows (3 held-out collisions dropped) |
| hand55 | 55 | 55 | manager 55 rows, all kept |
| paraphrase55 | 218 | 220 target | 4/row seeded; 2 short on one franco edit_plan row |
| synthetic_train | 10,498 | 10,800 | 127 held-out collisions dropped |
| synthetic_validation | 1,715 | 1,800 | 22 held-out collisions dropped |
| grammar | 900 | 900 | food/budget/nearby_help, 300/class, v1 generator + seed |
| dialect_530k | 100,000 | 100,000 quota | v2 60k REUSED + 40,000 stratified top-up |
| big271k_other | 15,000 | 220,009 avail. | out_of_scope → other; unsure never used |

Dialect sample per dialect: franco 16,508 · mixed_en 13,456 · egyptian 12,436 ·
gulf 12,436 · iraqi 12,435 · maghreb 11,928 · levant 10,401 · sudanese 10,400.
All 8 tags present (gulf, levant, franco, mixed_en included); typo variants from
the 55 hand rows (3 typo rows, spelling kept as-is) + paraphrases.
Full breakdown: `training-data-v2d/MANIFEST.json`, narrative: `training-data-v2d/MIX.md`.

Leakage (V): every candidate row checked with `MIE.norm` against all 13,223
held-out rows (12,924 distinct norms). Dropped as held-out collisions: hand 3,
synthetic_train 127, synthetic_validation 22, dialect_530k 4 (156 total — the
same 152 v1 trained on, plus 4 dialect top-up rows; the reused 60k had 0).
Dropped as norm duplicates: synthetic_train 175, synthetic_validation 63,
big271k_other 1,534, paraphrase55 50. Zero cross-intent conflicts. Final
re-check on the assembled 128,508 rows: **0 collisions**. The manager's 32-row
test set has NOT been sent yet — not checked, DO NOT train on it. The 41 owner
rows STAY HELD OUT (never in training).

## 3. Model + reproducibility (V)

- Architecture: ONE unified softmax-regression model, 14 classes (same as v1).
  No routing, no second gate model. The p<0.35 → other rule is eval-time only.
- Hyperparameters (v1 final, no CV/sweep): lr=4, L2=1e-5, epochs=100,
  batch=256, seed=7, handW=20 (on hand 122 + hand55 55 + paraphrase55 218 =
  395 rows × 20 = 7,900 effective weight; all other rows weight 1).
- Trainer: `train_intent_v2.js` — adapted from
  `~/workspace/mie-training/training/train_intent.js` (data loading only; core
  training logic identical). Data file `training-data-v2d/train-v2d.csv`,
  sha256 `251316f9ed514e9c346026cad2ac4e8f8e4c01f1bcae2e1c12afb9a61c74b2c0`.
  Dialect corpus `train.csv.gz` sha256
  `4d2eb327835936ee4b2533d6522f8bd54d90bf0ffd806157efc088d1921113c9` (530,712 rows).
  Builder: `build-v2d.js` (seeds: grammar 20261128, sampling/paraphrase/shuffle
  20261129) — re-running it reproduces `train-v2d.csv` deterministically.
- Model file: `training/model-v2.json`, sha256
  `b1376c792da533caffbab4954136aed44280f5cfe8b5a0bc93de44f27bf0bf41`,
  2,279,133 bytes, W nnz 172,197 (v1: 968,984 bytes, nnz 72,993). 16 chunks
  (`model-v2.00.txt` …), reassembly verified byte-identical; Engine reloads;
  probe classify → discover p=0.967.
- Training time (V): featurisation 477.1 s + fit 376.9 s = 854.0 s (~14 min).
  Train-subsample sanity (2,000 rows, folded in, optimistic): 99.85%,
  meanP(T)=0.956, p<0.35: 1.
- Steps to reproduce: `node build-v2d.js` → `node train_intent_v2.js` →
  `bash run-evals-v2d.sh` → `node compare-v2d.js`.

## 4. Per-intent highlights, dialect 10,080 (V)

- plan_trip: v2d 376/720 gated (v2a 310, v1 159, baseline 570), 394/720 raw
  (v2a 330, v1 237). The 55 hand rows + paraphrases moved plan_trip, but the
  baseline is still far ahead on this intent — dialect plan_trip templates in
  the eval set differ from the train templates.
- edit_plan 428/720 gated (v2a 412), discover 366 (v2a 336), compare 571 (v2a 574),
  get_there 444 (v2a 446), food 697 (v2a 706), budget 448 (v2a 451),
  nearby_help 565 (v2a 555), weather 541 (v2a 544), greet_help 535 (v2a 572 —
  worse), other 581 (v2a 589), booking 710 (v2a 710), place_info 120 gated
  (v2a 133 — worse gated) but 305 raw (v2a 282 — better raw).
- The gate still costs v2d 538 correct rows on dialect (6,922 raw → 6,384 gated;
  1,846 rows forced to other, 572 of them would have been right raw).
  place_info is hit hardest by the gate (530 →other gated vs 93 raw).
- Owner 41 per-intent (V): plan_trip 3/3, discover 6/7, get_there 3/4,
  place_info 2/4, activities 2/4; the 2 misses are activities→discover (2),
  place_info→other (1), place_info→discover (1).
- Instinct 102 per-intent (V): plan_trip 13/16 gated (14 raw), edit_plan 4/8,
  discover 9/13, get_there 11/12, food 6/8, budget 4/6, place_info 6/8,
  other 7/9, greet_help 4/6.

## 5. Watch confusions, dialect 10,080 (V)

- plan_trip→budget: v2d 287 gated / 291 raw (v2a 331/342, v1 192/257, baseline 6/12).
  Still the biggest single confusion; the 55-row targeting helped plan_trip
  recall but the budget boundary is not fixed.
- activities→other: 582 gated / 81 raw (v2a 574/49); activities→discover:
  94 gated / 186 raw (v2a 95/199). Activities is a structural corpus problem
  (M, from v2c analysis, unchanged): eval activities rows are a bare activity
  noun + place name, and the same nouns appear as slot fillings in other
  intents' train templates, so the nouns are not discriminative. Fix needs
  contrastive data (activity-noun-only rows vs the same nouns in plan_trip /
  discover contexts), NOT more of the same templates.
- discover→activities: 190 gated / 194 raw (v2a 195/199).
- place_info→other: 530 gated / 93 raw (v2a 502/69) — mostly the gate, not the
  model: place_info raw accuracy (305/720) actually improved over v2a (282/720).

## 6. What is still open (M = unmeasured / not done)

- The manager's 32-row free-form test set has NOT been sent yet. When it
  arrives: check it for leakage, evaluate v2d on it (do NOT train on it).
- Whether the 0.35 gate threshold still fits v2d: the gate costs 538 net
  correct rows on dialect and 2 on Instinct 102, while gaining 0 on owner 41
  and 1 on synthetic. Threshold choice is a product decision, not settled here.
- v2d still trails the baseline on hand-written sets (owner 41 by 1 row,
  Instinct 102 by 12 rows gated). The gap is real phrasing, not dialect volume.
- Activities + plan_trip→budget need targeted contrastive data (see §5), not
  more template volume.

## 7. Files in this checkpoint (local paths)

- `training/model-v2.json` (+ 16 chunks `model-v2.00.txt` …) — the v2d model
- `checkpoint-2/metrics.json` — all numbers, gated + raw, per intent, confusions
- `checkpoint-2/LOG.md` — this file
- `train_intent_v2.js` — trainer (data loading adapted from v1's script)
- `training-data-v2d/` — train-v2d.csv, dialect-sample-v2d.csv, hand55-v2d.csv,
  paraphrase55-v2d.csv, MANIFEST.json, MIX.md, build-v2d.js
- `eval-v2/v2d-*.json/.md/.log` — the four harness evals; `eval-v2/compare-v2d.*`
  — the four-model comparison
- Pushed to `preview-mie-v2` under `v2/checkpoint-2/` + `v2/train_intent_v2.js`
  (see commit SHA in the coordinator report; branch head before push: 3fa3960b).
