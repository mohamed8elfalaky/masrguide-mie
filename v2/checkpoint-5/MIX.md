# MIE training v2g — mix log (checkpoint 5, RE-WEIGHTING)

Builder: `~/workspace/mie-v2/build-v2g.js` (Node only, no npm). Re-run: `node build-v2g.js`.
Trainer: `~/workspace/mie-v2/train_intent_v2g.js` (handW=50 on hand + hand55 +
paraphrase55 + contrastive). Full counts: `MANIFEST.json` in this folder.
Generated 2026-11-29. `~/workspace/mie-training/` untouched (read-only).
v2e files preserved in `training-data-v2e/`; v2f in `training-data-v2f/`.

## 1. What v2g tests (checkpoint-4 finding, measured V)

v2f (full 530k, 541,139 rows) REGRESSED vs v2e on every set gated
(dialect 68.8% vs 71.7%, owner 41 28/41 vs 29/41, synthetic 99.0% vs 99.6%).
Diagnosis (M): the contrastive rows' effective-weight share fell from ~3.0%
in v2e (4,220 of ~140,233) to ~0.76% in v2f (4,220 of ~552,653) — the same
211 rows competing against 512k dialect rows. Checkpoint 5 tests
RE-WEIGHTING, not more volume: raise handW so the contrastive/hand signal
is not drowned out, keeping the v2e mix otherwise unchanged.

## 2. The change vs v2e (exactly one thing)

- DATA: byte-identical to v2e. train-v2g.csv sha256
  `55fe1828dccfee0762401c6d0c98f3d72bea2dbcfdb05a5741b28e0ff67d6fcb`
  = train-v2e.csv. All five component files byte-identical to v2e's
  (dialect-sample 94d232f5…, hand55 e1863976…, paraphrase55 903ea669…,
  contrastive a20f4a9c…). Rebuilt deterministically by `build-v2g.js`
  (same code/seeds as `build-v2e.js`: grammar 20261128,
  sampling/paraphrase/shuffle 20261129, contrastive 20261130).
- TRAINER: handW 20 → **50** on the real-phrasing rows only (hand 122 +
  hand55 55 + paraphrase55 218 + contrastive 211 = 606 rows). All other
  hyperparameters unchanged (lr=4, L2=1e-5, epochs=100, batch=256, seed=7).
  All other rows weight 1.

Effective-weight shares (V, computed from the mix + handW):

| | v2e (handW=20) | v2f (handW=20) | **v2g (handW=50)** |
|---|---:|---:|---:|
| total effective weight | 140,233 | 552,653 | **158,413** |
| contrastive (211 rows) | 4,220 = 3.01% | 4,220 = 0.76% | **10,550 = 6.66%** |
| all hand (606 rows) | 12,120 = 8.64% | 12,120 = 2.19% | **30,300 = 19.13%** |
| dialect rows | 100,000 = 71.31% | 512,420 = 92.72% | **100,000 = 63.13%** |

## 3. The mix — 128,719 rows total (identical to v2e)

| source | rows kept | of | note |
|---|---:|---:|---|
| hand | 122 | 125 | owner train rows (3 held-out collisions dropped) |
| hand55 | 55 | 55 | manager 55 rows, all kept |
| paraphrase55 | 218 | 220 target | 4/row seeded; 2 short on one franco edit_plan row |
| synthetic_train | 10,498 | 10,800 | 127 held-out collisions dropped |
| synthetic_validation | 1,715 | 1,800 | 22 held-out collisions dropped |
| grammar | 900 | 900 | food/budget/nearby_help, 300/class, v1 generator + seed |
| dialect_530k | 100,000 | 100,000 quota | v2 60k REUSED + 40,000 stratified top-up (as v2d/v2e) |
| big271k_other | 15,000 | 220,009 avail. | out_of_scope → other; unsure rows never used |
| contrastive | 211 | 212 target | v2e set reused; 1 dropped as norm duplicate, 0 held-out collisions |
| **total** | **128,719** | | |

Per intent (final, identical to v2e): activities 14,473 · edit_plan 12,673 ·
other 17,719 · plan_trip 9,584 · weather 9,374 · place_info 9,402 ·
budget 8,684 · compare 8,557 · discover 8,840 · get_there 7,734 ·
nearby_help 6,967 · greet_help 5,840 · food 4,492 · booking 4,380.

## 4. Safety — held-out leakage: 0 collisions in the final set

Final re-check on the assembled 128,719 rows (run by `build-v2g.js`):
**0 collisions** vs all 13,223 held-out rows (12,924 distinct norms).
Dropped as held-out collisions: hand 3, synthetic_train 127,
synthetic_validation 22, dialect_530k 4 (156 total — same as v2e/v2d).
Dropped as norm duplicates: contrastive 1, synthetic_train 175,
synthetic_validation 63, big271k_other 1,534, paraphrase55 50.
Zero cross-intent conflicts. The manager's 32-row test set has NOT been
sent yet — not checked, DO NOT train on it. The 41 owner rows STAY
HELD OUT (never in training).

## 5. Risks / what to watch in the eval (M = unmeasured)

- handW=50 makes the 606 hand rows 19.1% of effective weight (v2e 8.6%).
  If the hand rows are overfit, dialect could drop even as the hand-written
  sets rise — the four-set comparison (dialect + owner 41 + Instinct 102 +
  synthetic) is the verdict, not any single set.
- Watch plan_trip→budget (v2e 104 gated / 114 raw; v2f 195/202): if v2g
  does not bring it back toward ~100, the B-pair signal needs more than
  weight — it needs the dialect plan_trip templates.
- Watch activities (v2e 571/720 gated, 622 raw; v2f 435/597): if v2g
  activities gated does not recover toward ~570, the gate (not the model)
  is the binding constraint — confidence on activities rows is too low.
- Watch discover→activities (v2e 193 gated / 196 raw): more contrastive
  weight could push discover rows into activities; if discover drops
  materially, the A-quad pairs are too symmetric at this weight.
- Watch synthetic (v2e 99.6%, v2f 99.0%): a further drop would mean the
  hand rows are distorting the synthetic distribution.
- The gate (p<0.35 → other) is unchanged; report raw vs gated separately.

## 6. Files

| file | rows | sha256 (first 16) | bytes |
|---|---:|---|---:|
| `train-v2g.csv` | 128,719 | `55fe1828dccfee07` | 12,202,939 |
| `dialect-sample-v2g.csv` | 100,000 | `94d232f58a14b747` | 9,629,404 |
| `hand55-v2g.csv` | 55 | `e18639766c4089e9` | 4,280 |
| `paraphrase55-v2g.csv` | 218 | `903ea669eab8fe97` | 27,944 |
| `contrastive-v2g.csv` | 211 | `a20f4a9cb73ff8d8` | 19,242 |
| `MANIFEST.json` | — | counts per source/intent/dialect + contrastive breakdown | — |
| `~/workspace/mie-v2/build-v2g.js` | | the builder (reproduces all files deterministically) | |
| `~/workspace/mie-v2/train_intent_v2g.js` | | the trainer (handW=50) | |
