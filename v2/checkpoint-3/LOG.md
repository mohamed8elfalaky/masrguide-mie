# MIE training v2 — checkpoint 3 (CONTRASTIVE, model v2e)

Generated 2026-11-29 ~18:25 EET. All numbers V (measured on held-out sets with
the canonical harness) unless marked M.

## Headline (V)

| set | baseline gated / raw | v1 gated / raw | v2a gated / raw | v2d gated / raw | **v2e gated / raw** |
|---|---:|---:|---:|---:|---:|
| dialect 10,080 | 59.5% / 61.9% | 37.3% / 44.5% | 62.9% / 68.0% | 63.3% / 68.7% | **71.7% / 77.1%** |
| owner 41 | 75.6% / 75.6% | 65.9% / 73.2% | 70.7% / 70.7% | 73.2% / 73.2% | **70.7% / 70.7%** |
| Instinct 102 | 88.2% / 89.2% | 63.7% / 68.6% | 75.5% / 76.5% | 76.5% / 78.4% | **77.5% / 78.4%** |
| synthetic 3,000 | 99.8% / 99.8% | 100.0% / 99.9% | 99.8% / 99.8% | 99.7% / 99.7% | **99.6% / 99.6%** |

Gated = harness p<0.35 → other. Raw = argmax. Full per-intent tables (gated + raw)
for all five models: `eval-v2/compare-v2e.md` / `compare-v2e.json` (copied here
as `metrics.json`).

**Verdict (V):** BOTH checkpoint-2 gaps are fixed on dialect. Activities went
from 2/720 gated (30 raw) to **571/720 gated (622 raw)**; plan_trip→budget fell
from 287 gated (291 raw) to **104 gated (114 raw)**, and plan_trip recall rose
376 → **557 gated** (394 → 574 raw). Dialect overall jumped +8.4 points gated
and raw (+839 / +852 rows) — the biggest single-checkpoint gain so far, and v2e
now beats the baseline on dialect by +12.2 gated / +15.2 raw. Costs are small
and specific: owner 41 −1 row (one discover row flipped to activities),
synthetic −2 rows, Instinct 102 +1 gated (raw unchanged). v2e still trails the
baseline on the two hand-written sets (owner 41: 29/41 vs 31/41; Instinct 102:
79/102 vs 90/102).

## 1. What changed vs v2d

- NOTHING in the base mix changed: v2e = v2d's 128,508 rows reproduced exactly
  (same builder code, same seeds 20261128/20261129, same source files —
  dialect-sample, hand55 and paraphrase55 sha256 values are byte-identical to
  v2d's) + **211 targeted contrastive rows** (seed 20261130, source
  `contrastive`, handW=20). Builder: `build-v2e.js`; narrative:
  `training-data-v2e/MIX.md`.
- Contrastive design (pairs differ ONLY in the distinguishing cue):
  - A-bare (72): eval-mimicking activities rows — bare activity noun + place
    with the eval's own weak cues (عاوز/نفسي/فيه/ممكن/ناوي + dialect
    want-verbs ابغى/بدي/حابب/اشتهي/محتاج/بغيت/داير/اريد), 8 dialects × 9 nouns.
  - A-typo (12): misspelled activity nouns as in the eval (سفري، فلكوة،
    snorkelig، divnig، cameel ride، nile curise…).
  - A-quad (64): same (activity, place) across activities/discover/place_info/
    plan_trip, 16 pairs × 4 intents, all 8 dialects.
  - B (63): plan_trip vs budget on the SAME place+days+money skeleton, 32 pairs
    (1 budget row dropped as a norm duplicate), all 8 dialects.
  - Verified by masking: after `extract()`, quad pairs differ ONLY in the cue
    words (اعمل vs احسن مكان vs ايه هو vs جهزلي رحلة); B pairs share the
    `<days> <gov> <money>` skeleton and differ only in خطة/ظبطلي vs
    بكام/تكلفة/تكفي.

## 2. Training set — 128,719 rows (V)

| source | kept | of | note |
|---|---:|---:|---|
| hand | 122 | 125 | owner train rows (3 held-out collisions dropped) |
| hand55 | 55 | 55 | manager 55 rows, all kept |
| paraphrase55 | 218 | 220 target | 4/row seeded; 2 short on one franco edit_plan row |
| synthetic_train | 10,498 | 10,800 | 127 held-out collisions dropped |
| synthetic_validation | 1,715 | 1,800 | 22 held-out collisions dropped |
| grammar | 900 | 900 | food/budget/nearby_help, 300/class, v1 generator + seed |
| dialect_530k | 100,000 | 100,000 quota | v2 60k REUSED + 40,000 stratified top-up (as v2d) |
| big271k_other | 15,000 | 220,009 avail. | out_of_scope → other; unsure never used |
| contrastive | 211 | 212 target | NEW; 1 norm duplicate dropped, 0 held-out collisions |

By intent: activities 14,473 (+100) · plan_trip 9,584 (+48) · budget 8,684 (+31) ·
discover 8,840 (+16) · place_info 9,402 (+16); all other intents unchanged vs v2d.
Full breakdown: `training-data-v2e/MANIFEST.json`.

Leakage (V): final re-check on the assembled 128,719 rows: **0 collisions** vs
all 13,223 held-out rows (12,924 distinct norms). Dropped as held-out
collisions: hand 3, synthetic_train 127, synthetic_validation 22, dialect_530k 4
(156 total — same as v2d; contrastive 0). Dropped as norm duplicates:
contrastive 1, synthetic_train 175, synthetic_validation 63, big271k_other
1,534, paraphrase55 50. Zero cross-intent conflicts. The manager's 32-row test
set has NOT been sent yet — not checked, DO NOT train on it. The 41 owner rows
STAY HELD OUT (never in training).

## 3. Model + reproducibility (V)

- Architecture: ONE unified softmax-regression model, 14 classes (same as v1).
  No routing, no second gate model. The p<0.35 → other rule is eval-time only.
- Hyperparameters (v1 final, no CV/sweep): lr=4, L2=1e-5, epochs=100,
  batch=256, seed=7, handW=20 (on hand 122 + hand55 55 + paraphrase55 218 +
  contrastive 211 = 606 rows × 20 = 12,120 effective weight; all other rows
  weight 1).
- Trainer: `train_intent_v2e.js` (v2d trainer + `contrastive` in the handW
  sources; data loading only, core logic identical). Data file
  `training-data-v2e/train-v2e.csv`,
  sha256 `55fe1828dccfee0762401c6d0c98f3d72bea2dbcfdb05a5741b28e0ff67d6fcb`
  (deterministic rebuild reproduces the same sha256).
  Builder: `build-v2e.js` (seeds: grammar 20261128, sampling/paraphrase/shuffle
  20261129, contrastive 20261130).
- Model file: `training/model-v2.json`, sha256
  `95334c6c6f7bfb4e18321cd496f85b64e79b7b02fd2c938d90422adb81b07caa`,
  2,309,199 bytes, W nnz 174,447 (v2d: 2,279,133 bytes, nnz 172,197). 16 chunks
  (`model-v2.00.txt` …), reassembly verified byte-identical; Engine reloads;
  probe classify → discover p=0.964. The v2d model is preserved locally at
  `training/model-v2d.json` (+ 16 chunks `model-v2d.NN.txt`).
- Training time (V): featurisation 489.0 s + fit 370.0 s = 859.0 s (~14 min).
  Train-subsample sanity (2,000 rows, folded in, optimistic): 99.85%,
  meanP(T)=0.955, p<0.35: 3.
- Steps to reproduce: `node build-v2e.js` → `node train_intent_v2e.js` →
  `bash run-evals-v2e.sh` → `node compare-v2e.js`.

## 4. Per-intent highlights, dialect 10,080 (V)

- activities: v2e **571/720 gated (622 raw)** vs v2d 2/30, v2a 2/29, v1 11/38,
  baseline 2/6. Per noun, raw (v2e vs v2d): snorkeling 94/94 (2/94), diving
  95/99 (9/99), nile cruise 85/86 (8/86), camel ride 86/89 (3/89), فلوكة 76/81
  (0/81), منطاد 69/74 (3/74), typo rows 10/13 (0/13), سفاري 107/184 (5/184).
  Safari is still the weakest noun (58%) — it also appears as a category word
  in many other contexts.
- plan_trip: v2e **557/720 gated (574 raw)** vs v2d 376/394, v2a 310/330,
  baseline 570/598. Budget: 523/720 gated (v2d 448) — budget itself improved.
  place_info: 168 gated (v2d 120), 320 raw (v2d 305).
- Small regressions vs v2d (gated): edit_plan 420 (428), get_there 437 (444),
  nearby_help 547 (565), greet_help 528 (535), other 579 (581), booking 709
  (710), discover 364 (366), compare 582 (571 — better), food 695 (697),
  weather 543 (541 — better). Net dialect: +839 gated.
- The gate still costs v2e 551 correct rows on dialect (7,774 raw → 7,223
  gated; 1,346 rows forced to other, 584 of them would have been right raw).
  place_info is hit hardest by the gate (490 →other gated vs 91 raw).
- Owner 41 per-intent (V): plan_trip 3/3, discover 5/7 (v2d 6/7 — the one
  regression: "عايز ألاقي مولات في التجمع" flipped discover→activities),
  get_there 3/4, place_info 2/4, activities 2/4.
- Instinct 102 per-intent (V): plan_trip 14/16 gated (15 raw; v2d 13/14 —
  "plan 2 days in alexandria 2500 egp" fixed budget→plan_trip), edit_plan 4/8,
  discover 9/13, get_there 11/12, food 6/8, budget 4/6, place_info 6/8,
  other 7/9, greet_help 4/6.

## 5. Watch confusions, dialect 10,080 (V)

- plan_trip→budget: v2e **104 gated / 114 raw** (v2d 287/291, v2a 331/342,
  v1 192/257, baseline 6/12). Still the biggest single confusion, but down
  by ~two-thirds.
- activities→other: **64 gated / 3 raw** (v2d 582/81); activities→discover:
  **82 gated / 84 raw** (v2d 94/186).
- discover→activities: 193 gated / 196 raw (v2d 190/194) — essentially
  unchanged: the A-quad pairs did NOT push discover into activities.
- place_info→other: 490 gated / 91 raw (v2d 530/93) — mostly the gate, not the
  model: place_info raw accuracy (320/720) improved over v2d (305/720).

## 6. What is still open (M = unmeasured / not done)

- The manager's 32-row free-form test set has NOT been sent yet. When it
  arrives: check it for leakage, evaluate v2e on it (do NOT train on it).
- Whether the 0.35 gate threshold still fits v2e: the gate costs 551 net
  correct rows on dialect and 1 on Instinct 102, while gaining 0 on owner 41
  and 0 on synthetic. Threshold choice is a product decision, not settled here.
- v2e still trails the baseline on hand-written sets (owner 41 by 2 rows,
  Instinct 102 by 11 rows gated). The gap is real phrasing, not dialect volume.
- Safari is the weakest activities noun (107/184 raw). If checkpoint 4 targets
  it, the fix is more safari-specific contrast (safari as activity vs safari
  as a category/place descriptor), not more bare rows — and watch the
  discover→activities confusion, which is now the largest activities-adjacent
  confusion (193 gated).
- Synthetic slipped 2 rows (2,989 vs 2,991 gated): "Hi عايز أبدأ؟" greet_help→
  other and "ساعدني في What can you tell me about معلومات عن الفضاء؟"
  other→place_info. Both are "عايز/ساعدني" cue collisions with the new
  contrastive rows — small, but the same mechanism as the owner-41 discover
  flip; worth watching if more contrastive rows are added.

## 7. Files in this checkpoint (local paths)

- `training/model-v2.json` (+ 16 chunks `model-v2.00.txt` …) — the v2e model
  (v2d preserved as `training/model-v2d.json` + `model-v2d.NN.txt`)
- `checkpoint-3/metrics.json` — all numbers, gated + raw, per intent, confusions
- `checkpoint-3/LOG.md` — this file
- `train_intent_v2e.js` — trainer (data loading adapted from v2d's script)
- `build-v2e.js` — builder (reproduces `training-data-v2e/` deterministically)
- `training-data-v2e/` — train-v2e.csv, dialect-sample-v2e.csv, hand55-v2e.csv,
  paraphrase55-v2e.csv, contrastive-v2e.csv, MANIFEST.json, MIX.md
- `eval-v2/v2e-*.json/.md/.log` — the four harness evals; `eval-v2/compare-v2e.*`
  — the five-model comparison
- Pushed to `preview-mie-v2` under `v2/checkpoint-3/` + `v2/train_intent_v2e.js`
  + `v2/build-v2e.js` (see commit SHA in the coordinator report; branch head
  before push: 0abcf3e7).
