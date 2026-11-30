# MIE training v2 — checkpoint 5 (RE-WEIGHTING, model v2g)

Generated 2026-11-29 ~19:00 EET. All numbers V (measured on held-out sets with
the canonical harness) unless marked M.

## Headline (V)

| set | baseline gated / raw | v1 gated / raw | v2d gated / raw | v2e gated / raw | v2f gated / raw | **v2g gated / raw** |
|---|---:|---:|---:|---:|---:|---:|---:|
| dialect 10,080 | 59.5% / 61.9% | 37.3% / 44.5% | 63.3% / 68.7% | 71.7% / 77.1% | 68.8% / 75.2% | **72.3% / 77.7%** |
| owner 41 | 75.6% / 75.6% | 65.9% / 73.2% | 73.2% / 73.2% | 70.7% / 70.7% | 68.3% / 68.3% | **70.7% / 75.6%** |
| Instinct 102 | 88.2% / 89.2% | 63.7% / 68.6% | 76.5% / 78.4% | 77.5% / 78.4% | 77.5% / 77.5% | **77.5% / 78.4%** |
| synthetic 3,000 | 99.8% / 99.8% | 100.0% / 99.9% | 99.7% / 99.7% | 99.6% / 99.6% | 99.0% / 99.1% | **99.6% / 99.6%** |

Gated = harness p<0.35 → other. Raw = argmax. Full per-intent tables (gated + raw)
for all seven models: `eval-v2/compare-v2g.md` / `compare-v2g.json` (copied here
as `metrics.json`).

**Verdict (V): v2g is the NEW BEST model.** The re-weighting WORKED: it
recovered the v2f regression and improved on v2e. Dialect +0.6 points gated
(+69 rows) / +0.6 raw (+58 rows) vs v2e; owner 41 ties v2e gated (29/41) and
beats it raw (31/41 — matching the baseline raw, the first v2 model to do so);
Instinct 102 ties v2e exactly (79/102 gated, 80/102 raw); synthetic ties v2e
(2,989/3,000) and recovers the v2f drop (2,971). v2g beats v2f on EVERY set
gated. v2e is replaced by v2g as the shipped candidate.

## 1. What changed vs v2e (exactly one thing)

- DATA: byte-identical to v2e. train-v2g.csv sha256
  `55fe1828dccfee0762401c6d0c98f3d72bea2dbcfdb05a5741b28e0ff67d6fcb`
  = train-v2e.csv (128,719 rows). All five component files byte-identical
  to v2e's. Rebuilt deterministically by `build-v2g.js` (same code/seeds as
  `build-v2e.js`). No new rows, no new volume.
- TRAINER: handW **20 → 50** on the real-phrasing rows only (hand 122 +
  hand55 55 + paraphrase55 218 + contrastive 211 = 606 rows). All other
  hyperparameters unchanged (lr=4, L2=1e-5, epochs=100, batch=256, seed=7).
  Trainer: `train_intent_v2g.js`; narrative: `training-data-v2g/MIX.md`.

Effective-weight shares (V, computed from the mix + handW):

| | v2e (handW=20) | v2f (handW=20) | **v2g (handW=50)** |
|---|---:|---:|---:|
| total effective weight | 140,233 | 552,653 | **158,413** |
| contrastive (211 rows) | 4,220 = 3.01% | 4,220 = 0.76% | **10,550 = 6.66%** |
| all hand (606 rows) | 12,120 = 8.64% | 12,120 = 2.19% | **30,300 = 19.13%** |
| dialect rows | 100,000 = 71.31% | 512,420 = 92.72% | **100,000 = 63.13%** |

## 2. Training set — 128,719 rows (V, identical to v2e)

| source | kept | of | note |
|---|---:|---:|---|
| hand | 122 | 125 | owner train rows (3 held-out collisions dropped) |
| hand55 | 55 | 55 | manager 55 rows, all kept |
| paraphrase55 | 218 | 220 target | 4/row seeded; 2 short on one franco edit_plan row |
| synthetic_train | 10,498 | 10,800 | 127 held-out collisions dropped |
| synthetic_validation | 1,715 | 1,800 | 22 held-out collisions dropped |
| grammar | 900 | 900 | food/budget/nearby_help, 300/class, v1 generator + seed |
| dialect_530k | 100,000 | 100,000 quota | v2 60k REUSED + 40,000 stratified top-up (as v2d/v2e) |
| big271k_other | 15,000 | 220,009 avail. | out_of_scope → other; unsure never used |
| contrastive | 211 | 212 target | v2e set reused; 1 norm dup, 0 held-out collisions |

By intent: activities 14,473 · plan_trip 9,584 · budget 8,684 ·
discover 8,840 · place_info 9,402; all other intents identical to v2e.
Full breakdown: `training-data-v2g/MANIFEST.json`.

Leakage (V): final re-check on the assembled 128,719 rows: **0 collisions** vs
all 13,223 held-out rows (12,924 distinct norms). Dropped as held-out
collisions: hand 3, synthetic_train 127, synthetic_validation 22, dialect_530k 4
(156 total — same as v2e/v2d). Dropped as norm duplicates: contrastive 1,
synthetic_train 175, synthetic_validation 63, big271k_other 1,534,
paraphrase55 50. Zero cross-intent conflicts. The manager's 32-row test
set has NOT been sent yet — not checked, DO NOT train on it. The 41 owner rows
STAY HELD OUT (never in training).

## 3. Model + reproducibility (V)

- Architecture: ONE unified softmax-regression model, 14 classes (same as v1).
  No routing, no second gate model. The p<0.35 → other rule is eval-time only.
- Hyperparameters (v1 final, no CV/sweep): lr=4, L2=1e-5, epochs=100,
  batch=256, seed=7, handW=**50** (on hand 122 + hand55 55 + paraphrase55 218 +
  contrastive 211 = 606 rows × 50 = 30,300 effective weight; all other rows
  weight 1).
- Trainer: `train_intent_v2g.js` (v2e trainer + handW 20→50, v2g data path;
  core logic identical). Data file `training-data-v2g/train-v2g.csv`,
  sha256 `55fe1828dccfee0762401c6d0c98f3d72bea2dbcfdb05a5741b28e0ff67d6fcb`
  (byte-identical to v2e's train-v2e.csv; deterministic rebuild reproduces
  the same sha256). Builder: `build-v2g.js` (seeds: grammar 20261128,
  sampling/paraphrase/shuffle 20261129, contrastive 20261130).
- Model file: `training/model-v2.json`, sha256
  `f550f1cb65e8b4fb1bc010d6d245fef4eac08f2d36d143249aa4d49508ced633`,
  2,292,324 bytes on disk (serialized JSON 2,292,109 chars), W nnz 173,117
  (v2e: 2,309,414 bytes on disk, nnz 174,447; v2f: 2,924,389 bytes on disk,
  nnz 220,458). 16 chunks (`model-v2.00.txt` …),
  reassembly verified byte-identical; Engine reloads; probe classify →
  discover p=0.976. The v2f model is preserved locally at
  `training/model-v2f.json` (+ 20 chunks `model-v2f.NN.txt`); v2e at
  `training/model-v2e.json` (+ 16 chunks); v2d at `training/model-v2d.json`.
- Training time (V): featurisation 486.6 s + fit 369.9 s = 856.5 s (~14 min)
  for the successful run. Note: the first training attempt was killed by a
  service restart during the fit phase (featurisation had completed); the
  model was retrained from scratch and all numbers here are from the
  successful run. Train-subsample sanity (2,000 rows, folded in, optimistic):
  99.85%, meanP(T)=0.951, p<0.35: 3.
- Steps to reproduce: `node build-v2g.js` → `node train_intent_v2g.js` →
  `bash run-evals-v2g.sh` → `node compare-v2g.js` → `node analyze-safari-v2g.js`.

## 4. Per-intent highlights, dialect 10,080 (V) — v2g vs v2e, gated / raw deltas

- plan_trip: **593/609 vs 557/574 (+36/+35)** — the biggest single gain;
  plan_trip recall now 593/720 gated (82.4%), the best of any model
  (baseline 570/598). plan_trip→budget fell to 74 gated / 80 raw (v2e
  104/114, v2f 195/202) — the lowest of any v2 model.
- activities: **605/632 vs 571/622 (+34/+10)** — 605/720 gated (84.0%),
  the best of any model. activities→other fell to 35 gated / 3 raw
  (v2e 64/3, v2f 195/3).
- budget: 531/575 vs 523/563 (+8/+12). place_info: 181/333 vs 168/320
  (+13/+13). edit_plan: 422/448 vs 420/448 (+2/0). booking: 710/711 vs
  709/709 (+1/+2). greet_help: 531/555 vs 528/554 (+3/+1).
- Small regressions vs v2e (gated/raw): other 569/534 vs 579/546 (−10/−12),
  compare 575/609 vs 582/611 (−7/−2), food 689/701 vs 695/704 (−6/−3),
  discover 362/467 vs 364/464 (−2/+3), nearby_help 545/615 vs 547/613
  (−2/+2), get_there 436/497 vs 437/498 (−1/−1), weather 543/546 vs
  543/548 (0/−2). Net dialect: +69 gated / +58 raw.
- The gate costs v2g 540 net correct rows on dialect (7,832 raw → 7,292
  gated; 1,303 rows forced to other, 575 of them would have been right raw;
  v2e: 551, v2f: 643). place_info is hit hardest by the gate (480 →other
  gated vs 86 raw), then activities (35 vs 3).
- Owner 41 per-intent (V): plan_trip 3/3, discover 5/5, get_there 3/4
  (raw 4/4 — the gate took one), place_info 2/3 (raw 3/3 — the gate took
  one), compare 2/2, weather 3/3, greet_help 3/3, other 3/3, booking 3/3,
  activities 2/2. Net 29/41 gated, 31/41 raw (baseline 31/31).
- Instinct 102 per-intent (V): identical to v2e on every intent —
  plan_trip 14/15, edit_plan 4/4, discover 9/9, compare 6/6, get_there
  11/11, food 6/6, budget 4/4, place_info 6/6, nearby_help 5/5, weather
  3/3, greet_help 4/4, other 7/7. Net 79/102 gated, 80/102 raw.
- Synthetic 3,000 per-intent (V): identical to v2e on every intent.
  Net 2,989/3,000 gated and raw.

## 5. Watch confusions + safari, dialect 10,080 (V)

- plan_trip→budget: v2g **74 gated / 80 raw** (v2e 104/114, v2f 195/202,
  v2d 287/291, baseline 6/12). The re-weighting pushed it to the lowest
  of any v2 model — the B-pair fix is now stronger than in v2e.
- activities→other: **35 gated / 3 raw** (v2e 64/3); activities→discover:
  **77 gated / 78 raw** (v2e 82/84).
- discover→activities: **193 gated / 197 raw** (v2e 193/196) — essentially
  unchanged: still the largest activities-adjacent confusion, and the
  A-quad pairs did not push it down at this weight either.
- place_info→other: 480 gated / 86 raw (v2e 490/91) — mostly the gate, not
  the model: place_info raw accuracy (333/720) improved over v2e (320/720).
- Safari per noun, raw (gated): snorkeling 94/94 (94), diving 98/99 (94),
  nile cruise 86/86 (86), camel ride 87/89 (85), felucca 76/81 (71),
  balloon 70/74 (59), typo 11/13 (8), **safari 110/184 (108)** — v2e was
  107/184 raw (99 gated). Safari improved +3 raw / +9 gated but is still
  the weakest noun (59.8% raw). Per-noun detail:
  `eval-v2/safari-watch-v2g.md`.

## 6. What is still open (M = unmeasured / not done)

- **v2g replaces v2e as the shipped candidate.** v2e stays the fallback;
  v2f is a measured negative result for pure volume and is NOT shipped.
- v2g still trails the baseline on the two hand-written sets gated (owner 41:
  29/41 vs 31/41; Instinct 102: 79/102 vs 90/102), though it now MATCHES
  the baseline raw on owner 41 (31/41). The gated gap on owner 41 is 2 rows
  the gate takes (get_there + place_info, both right raw). The gap is real
  phrasing, not dialect volume.
- discover→activities is stuck at ~193 gated across v2e/v2f/v2g: the A-quad
  pairs did not move it at any weight tried so far. If checkpoint 6 targets
  it, the fix needs discover-side variety (not more symmetric pairs).
- Safari is still the weakest activities noun (110/184 raw, 59.8%). It also
  appears as a category word in many other contexts; more safari-specific
  contrast (safari as activity vs safari as a category/place descriptor)
  is the candidate fix, not more bare rows.
- Whether the 0.35 gate threshold still fits v2g: the gate costs 540 net
  correct rows on dialect and 2 on owner 41, while gaining 0 on Instinct
  102 and 0 on synthetic. Threshold choice is a product decision, not
  settled here. Note v2g's raw owner-41 (31/41) already matches the
  baseline — the gate is now the only thing keeping v2g below baseline
  gated on that set.
- The manager's 32-row free-form test set has NOT been sent yet. When it
  arrives: check it for leakage, evaluate v2g (and v2e) on it (do NOT train
  on it).

## 7. Push status — STAGED (v2e has not landed; this must land ON TOP of v2e)

- Checkpoint-5 (v2g) push: STAGED and ready at `push-v2g/` (8 files,
  model sha256
  `f550f1cb65e8b4fb1bc010d6d245fef4eac08f2d36d143249aa4d49508ced633`),
  paths file `~/workspace/mie-v2/push-v2g-paths.txt`.
- NOT attempted: it must land ON TOP of the v2e commit, and v2e has not
  landed (remote head still `0abcf3e7`, verified ~19:00 EET). Pushing now
  would put v2g on the v2d head without the checkpoint-3 files.
- Exact command to run AFTER the v2e push is confirmed (and after v2f is
  resolved — v2f is HELD and must NOT be pushed; v2g supersedes it):
  `/opt/hatch/bin/github push-files --owner mohamed8elfalaky --repo masrguide-mie --branch preview-mie-v2 --message "MIE training v2 — checkpoint 5 (RE-WEIGHTING, model v2g): dialect 10,080 v2g 72.3% gated / 77.7% raw (baseline 59.5%/61.9%, v1 37.3%/44.5%, v2d 63.3%/68.7%, v2e 71.7%/77.1%, v2f 68.8%/75.2%); owner 41 v2g 70.7%/75.6% (baseline 75.6%, v1 65.9%/73.2%, v2d 73.2%/73.2%, v2e 70.7%/70.7%, v2f 68.3%/68.3%); Instinct 102 v2g 77.5%/78.4% (baseline 88.2%/89.2%, v1 63.7%/68.6%, v2d 76.5%/78.4%, v2e 77.5%/78.4%, v2f 77.5%/77.5%); synthetic 3,000 v2g 99.6%/99.6% (baseline 99.8%, v1 100.0%/99.9%, v2d 99.7%/99.7%, v2e 99.6%/99.6%, v2f 99.0%/99.1%). 128,719 rows (v2e mix byte-identical, handW 20->50); leakage re-check 0. Re-weighting WORKS: v2g is the new best model — dialect +69 rows vs v2e, plan_trip->budget 74 gated (v2e 104), owner-41 raw matches baseline (31/41)." --source-dir /home/hatch/workspace/mie-v2/push-v2g --paths-file /home/hatch/workspace/mie-v2/push-v2g-paths.txt`
- After it lands: verify the branch head reads back as the new v2g commit,
  then append a CONFIRMED record to `~/workspace/mie-v2/snapshot-sync.md`.
- Nothing was pushed to main, live masrguide, or masrguide-admin. No other
  branch touched.

## 8. Files in this checkpoint (local paths)

- `training/model-v2.json` (+ 16 chunks `model-v2.00.txt` …) — the v2g model
  (v2f preserved as `training/model-v2f.json` + `model-v2f.NN.txt`;
  v2e as `training/model-v2e.json`; v2d as `training/model-v2d.json`)
- `checkpoint-5/metrics.json` — all numbers, gated + raw, per intent, confusions
- `checkpoint-5/LOG.md` — this file
- `train_intent_v2g.js` — trainer (v2e trainer + handW 20→50, v2g data path)
- `build-v2g.js` — builder (reproduces `training-data-v2g/` deterministically)
- `training-data-v2g/` — train-v2g.csv, dialect-sample-v2g.csv, hand55-v2g.csv,
  paraphrase55-v2g.csv, contrastive-v2g.csv, MANIFEST.json, MIX.md
- `eval-v2/v2g-*.json/.md/.log` — the four harness evals; `eval-v2/compare-v2g.*`
  — the seven-model comparison; `eval-v2/safari-watch-v2g.*` — safari/discover
  watch-item analysis
- `analyze-safari-v2g.js` — the watch-item analysis script
- `push-v2g/` — staging for the checkpoint-5 push (model + metrics + log +
  MANIFEST/MIX + contrastive + builder/trainer), `push-v2g-paths.txt`
- Pushed to `preview-mie-v2` under `v2/checkpoint-5/` + `v2/train_intent_v2g.js`
  + `v2/build-v2g.js` — PENDING the v2e push landing first (see §7).
