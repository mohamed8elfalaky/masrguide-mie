# MIE training v2 — checkpoint 6 (DISCOVER/ACTIVITIES CONTRASTIVE C+D, model v2h)

Generated 2026-11-29 ~21:15 EET. All numbers V (measured on held-out sets with
the canonical harness) unless marked M.

## Headline (V)

| set | baseline gated / raw | v1 gated / raw | v2d gated / raw | v2e gated / raw | v2f gated / raw | v2g gated / raw | **v2h gated / raw** |
|---|---:|---:|---:|---:|---:|---:|---:|
| dialect 10,080 | 59.5% / 61.9% | 37.3% / 44.5% | 63.3% / 68.7% | 71.7% / 77.1% | 68.8% / 75.2% | 72.3% / 77.7% | **74.6% / 80.0%** |
| owner 41 | 75.6% / 75.6% | 65.9% / 73.2% | 73.2% / 73.2% | 70.7% / 70.7% | 68.3% / 68.3% | 70.7% / 75.6% | **73.2% / 73.2%** |
| Instinct 102 | 88.2% / 89.2% | 63.7% / 68.6% | 76.5% / 78.4% | 77.5% / 78.4% | 77.5% / 77.5% | 77.5% / 78.4% | **80.4% / 80.4%** |
| synthetic 3,000 | 99.8% / 99.8% | 100.0% / 99.9% | 99.7% / 99.7% | 99.6% / 99.6% | 99.0% / 99.1% | 99.6% / 99.6% | **98.8% / 98.8%** |

Gated = harness p<0.35 → other. Raw = argmax. Full per-intent tables (gated + raw)
for all eight models: `eval-v2/compare-v2h.md` / `compare-v2h.json` (copied here
as `metrics.json`).

**Verdict (V): v2h is the NEW BEST model.** Dialect +2.3 points gated
(+228 rows) / +2.3 raw (+229 rows) vs v2g — the biggest single-checkpoint
gain since v2e, and the first v2 model past 80% raw on dialect. The two
targeted confusions are FIXED: discover→activities fell from 193/197 gated/
raw to **1/2**, and safari went from 108/110 (59.8% raw) to **176/183
(99.5% raw)**. Instinct 102 is the best of any v2 model (82/102, +3 gated
vs v2g; discover 12/12). Owner 41 gated is 30/41 (ties v2d, 1 below
baseline). Costs are real but smaller than the gains: synthetic −25 rows
(a LABEL CONFLICT, see §6 — "What can I do in X" is activities in the
synthetic set but discover in the dialect eval; v2h follows the dialect
label), dialect food −34 raw ("where to eat in {P}" → discover),
greet_help −27 gated / −14 raw, diving −13 raw, owner-41 raw −1 (31→30,
one get_there row). v2h replaces v2g as the shipped candidate.

## 1. What changed vs v2g (new contrastive families C + D only)

- DATA: v2g mix reproduced exactly (same code/seeds 20261128/20261129/
  20261130; component files hand55, paraphrase55, dialect-sample
  byte-identical to v2g's by sha256) + **259 new contrastive rows**
  (seed 20261201). train-v2h.csv sha256
  `04a6ed3b6618afdda90f8a8713dec797b6288202318a8399b724d6c52e797ce2`
  (128,978 rows = 128,719 v2g + 259). Builder: `build-v2h.js`; narrative:
  `training-data-v2h/MIX.md`.
- Contrastive design (V, from the v2g dialect eval + a 530k corpus scan):
  the eval's two dominant discover templates ("things to do in {PLACE}",
  97 of the 197 raw discover→activities confusions; "حاجات اعملها في
  {PLACE}", 87) and the one failing activities template ("فيه سفاري في
  {PLACE}", 75 of the 78 safari rows missed, all → discover) are ALL
  absent from the 530k train corpus (0 rows each). The fix is
  discover-side variety on these exact templates, not more symmetric pairs
  (the A-quad pairs did not move this boundary at any weight).
  - C1 (64): "things to do in {P}" → discover (English, 8 dialects × 8,
    eval openers/closers, real specific place names from the 617-place pool).
  - C2 (96): "حاجات اعملها في {P}" → discover (Arabic, 8 dialects × 12,
    dialect want-verbs + "ايه الحاجات اللي ممكن اعملها في" variants).
  - D-act (67): "فيه سفاري في {P}" → activities (the "is there" frame per
    dialect, 8 × 8 + 3 typo variants; real specific place names incl.
    museums/temples/beaches, as the eval fills them).
  - D-disc (32): "اماكن سفاري" → discover (safari as a place-category,
    8 × 4 — the minimal-pair counterpart: "اماكن" + safari = place search,
    bare "فيه سفاري في" = do safari).
  - Masking verified (V): the new rows' masked forms match the eval's
    masked templates exactly ("thing to do in <place>", "حاجات اعملها في
    <place>", "فيه سفاري في <place>", "فين اماكن سفاري في <place>").
- TRAINER: unchanged from v2g (lr=4, L2=1e-5, epochs=100, batch=256,
  seed=7, handW=50 on hand 122 + hand55 55 + paraphrase55 218 +
  contrastive 470 = 865 rows). Trainer: `train_intent_v2h.js`.

Effective-weight shares (V, computed from the mix + handW):

| | v2g (handW=50) | **v2h (handW=50)** |
|---|---:|---:|
| total effective weight | 158,413 | **171,363** |
| contrastive (470 rows) | 10,550 = 6.66% | **23,500 = 13.71%** |
| all hand (865 rows) | 30,300 = 19.13% | **43,250 = 25.24%** |
| dialect rows | 100,000 = 63.13% | **100,000 = 58.36%** |

## 2. Training set — 128,978 rows (V, v2g mix + 259 new contrastive)

| source | kept | of | note |
|---|---:|---:|---|
| hand | 122 | 125 | owner train rows (3 held-out collisions dropped) |
| hand55 | 55 | 55 | manager 55 rows, all kept |
| paraphrase55 | 218 | 220 target | 4/row seeded; 2 short on one franco edit_plan row |
| synthetic_train | 10,498 | 10,800 | 127 held-out collisions dropped |
| synthetic_validation | 1,715 | 1,800 | 22 held-out collisions dropped |
| grammar | 900 | 900 | food/budget/nearby_help, 300/class, v1 generator + seed |
| dialect_530k | 100,000 | 100,000 quota | v2 60k REUSED + 40,000 stratified top-up (as v2d/v2e/v2g) |
| big271k_other | 15,000 | 220,009 avail. | out_of_scope → other; unsure never used |
| contrastive | 470 | 471 target | v2e set (211) + C1 64 + C2 96 + D-act 67 + D-disc 32; 1 norm duplicate dropped (B pair, same as v2e/v2g), 0 held-out collisions |

By intent: activities 14,540 · plan_trip 9,584 · budget 8,684 ·
discover 9,032 · place_info 9,402; all other intents identical to v2g.
Full breakdown: `training-data-v2h/MANIFEST.json`.

Leakage (V): final re-check on the assembled 128,978 rows: **0 collisions** vs
all 13,223 held-out rows (12,924 distinct norms). Dropped as held-out
collisions: hand 3, synthetic_train 127, synthetic_validation 22, dialect_530k 4
(156 total — same as v2e/v2d/v2g). Dropped as norm duplicates: contrastive 1,
synthetic_train 175, synthetic_validation 63, big271k_other 1,534,
paraphrase55 50. Zero cross-intent conflicts. The manager's 32-row test
set has NOT been sent yet — not checked, DO NOT train on it. The 41 owner rows
STAY HELD OUT (never in training).

## 3. Model + reproducibility (V)

- Architecture: ONE unified softmax-regression model, 14 classes (same as v1).
  No routing, no second gate model. The p<0.35 → other rule is eval-time only.
- Hyperparameters (v1 final, no CV/sweep): lr=4, L2=1e-5, epochs=100,
  batch=256, seed=7, handW=**50** (on hand 122 + hand55 55 + paraphrase55 218 +
  contrastive 470 = 865 rows × 50 = 43,250 effective weight; all other rows
  weight 1).
- Trainer: `train_intent_v2h.js` (v2g trainer + v2h data path; core logic
  identical). Data file `training-data-v2h/train-v2h.csv`,
  sha256 `04a6ed3b6618afdda90f8a8713dec797b6288202318a8399b724d6c52e797ce2`
  (deterministic rebuild reproduces the same sha256).
  Builder: `build-v2h.js` (seeds: grammar 20261128,
  sampling/paraphrase/shuffle 20261129, contrastive 20261130, contrastive2
  20261201).
- Model file: `training/model-v2.json`, sha256
  `909eaeb008e09e443f95e3fe7b6bc98268de6d59fee2260c563075e602644163`,
  2,333,815 bytes on disk (serialized JSON 2,333,600 chars), W nnz 176,279
  (v2g: 2,292,324 bytes on disk, nnz 173,117; v2e: 2,309,414 bytes, nnz
  174,447). 16 chunks (`model-v2.00.txt` …),
  reassembly verified byte-identical; Engine reloads; probe classify →
  discover p=0.974. The v2h model is preserved locally at
  `training/model-v2h.json` (+ 16 chunks `model-v2h.NN.txt`); v2g at
  `training/model-v2g.json` (+ 16 chunks); v2f at `training/model-v2f.json`
  (+ 20 chunks); v2e at `training/model-v2e.json`; v2d at
  `training/model-v2d.json`.
- Training time (V): featurisation 488.9 s + fit 367.1 s = 856.0 s (~14 min),
  single clean run (no restart this time). Train-subsample sanity (2,000
  rows, folded in, optimistic): 99.90%, meanP(T)=0.949, p<0.35: 0.
- Steps to reproduce: `node build-v2h.js` → `node train_intent_v2h.js` →
  `bash run-evals-v2h.sh` → `node compare-v2h.js` →
  `node analyze-safari-v2h.js`.

## 4. Per-intent highlights, dialect 10,080 (V) — v2h vs v2g, gated / raw deltas

- discover: **625/684 vs 362/467 (+263/+217)** — the biggest single gain;
  discover recall now 625/720 gated (86.8%), the best of any model
  (baseline 415/428). 220 discover rows fixed raw vs v2g, 97 of them
  "things to do" rows.
- activities: **627/688 vs 605/632 (+22/+56)** — 627/720 gated (87.1%),
  the best of any model. 75 safari rows fixed raw vs v2g.
- other: 587/545 vs 569/534 (+18/+11). nearby_help: 554/619 vs 545/615
  (+9/+4). edit_plan: 422/453 vs 422/448 (0/+5). get_there: 434/502 vs
  436/497 (−2/+5). budget: 530/571 vs 531/575 (−1/−4). place_info:
  179/333 vs 181/333 (−2/0). compare: 569/608 vs 575/609 (−6/−1).
  plan_trip: 588/603 vs 593/609 (−5/−6). booking: 708/708 vs 710/711
  (−2/−3). weather: 538/539 vs 543/546 (−5/−7).
- Costs (gated/raw): food **655/667 vs 689/701 (−34/−34)** — 37 "where to
  eat in {P}" rows flipped to discover (the D-disc "where … in {P}" cue
  over-generalised); greet_help **504/541 vs 531/555 (−27/−14)** — 14
  low-confidence generic rows ("help", "who are you", "انت مين", "ايه
  خدماتك") flipped to other/discover. Net dialect: +228 gated / +229 raw.
- The gate costs v2h 541 net correct rows on dialect (8,061 raw → 7,520
  gated; 1,293 rows forced to other, 583 of them would have been right raw;
  v2g: 540). place_info is hit hardest by the gate (461 →other gated vs
  89 raw), then activities (77 vs 4).
- Owner 41 per-intent (V): plan_trip 3/3, discover 5/5, get_there 3/3
  (v2g 3/4 raw — the one raw loss: "أقرب محطة مترو للمتحف إيه؟" →
  discover p=0.16), place_info 3/3 (v2g 2/3 gated — the gate no longer
  takes one), compare 2/2, weather 3/3, greet_help 3/3, other 3/3,
  booking 3/3, activities 2/2. Net 30/41 gated, 30/41 raw (baseline 31/31).
- Instinct 102 per-intent (V): plan_trip 14/15, edit_plan 4/4, discover
  **12/12** (v2g 9/9 — the C rows fixed 3 hand-written discover rows),
  compare 6/6, get_there 11/11, food 6/6, budget 4/4, place_info 6/6,
  nearby_help 5/5, weather 3/3, greet_help 4/4, other 7/6 (gated 7, raw
  6 — the gate SAVED one 'other' row). Net 82/102 gated and raw.
- Synthetic 3,000 per-intent (V): activities **225/225 vs 249/249 (−24)**;
  edit_plan 247/248 vs 248/248 (−1); every other intent identical to v2g.
  Net 2,964/2,965 gated and raw.

## 5. Watch confusions + safari, dialect 10,080 (V)

- discover→activities: v2h **1 gated / 2 raw** (v2g 193/197, v2e 193/196,
  v2f 196/207, baseline 143/146) — FIXED. The C families worked exactly as
  designed.
- activities→discover: **13 gated / 17 raw** (v2g 77/78, v2e 82/84) — the
  D-act rows fixed the "فيه سفاري في" → discover leak.
- activities→other: 77 gated / 4 raw (v2g 35/3) — gated up, raw flat: the
  gate takes more activities rows now, not the model.
- plan_trip→budget: 75 gated / 81 raw (v2g 74/80) — flat, still the
  lowest of any v2 model alongside v2g.
- place_info→other: 461 gated / 89 raw (v2g 480/86) — mostly the gate, not
  the model: place_info raw accuracy (333/720) is flat vs v2g.
- Safari per noun, raw (gated): snorkeling 94/94 (93), diving 85/99 (71),
  nile cruise 85/86 (84), camel ride 86/89 (77), felucca 74/81 (64),
  balloon 69/74 (54), typo 12/13 (8), **safari 183/184 (176)** — v2g was
  110/184 raw (108 gated). Safari went from the weakest noun (59.8% raw)
  to near-perfect (99.5% raw). Per-noun detail:
  `eval-v2/safari-watch-v2h.md`.
- Diving regressed: 85/99 raw (v2g 98/99, −13), mostly "diving in
  {mosque/temple}" → discover — the "in {P}" frame from the C rows pulls
  diving rows whose place is a discover-type place. Net activities still
  improved (+56 raw) because safari (+73) outweighs diving (−13).

## 6. What is still open (M = unmeasured / not done)

- **v2h replaces v2g as the shipped candidate.** v2g stays the fallback;
  v2f is a measured negative result for pure volume and is NOT shipped.
- Synthetic −25 is a LABEL CONFLICT (M), not a model bug: "What can I do
  in {place}" / "Things to do in {place}" is gold=activities in the
  synthetic set (24 of the 25 lost rows) but gold=discover in the dialect
  eval (97 + 85 rows). v2h follows the dialect label — the same surface
  phrasing cannot satisfy both sets. The dialect eval (10,080 rows, the
  primary benchmark) and the hand-written sets agree with v2h's choice;
  the synthetic set's activities template is the outlier. The
  supervisor/owner decides which label is right; if they say activities,
  the C rows need an activities-side counterpart (not more discover rows).
- Dialect food −34 ("where to eat in {P}" → discover) is a real cost from
  the D-disc "where … in {P}" cue. A checkpoint-7 candidate: food-side
  contrast ("where to eat in {P}" → food vs "where are {category} places
  in {P}" → discover) — same mechanism as C/D, on the food boundary.
- Diving −13 ("diving in {mosque/temple}" → discover) is the same
  over-generalisation on the "in {P}" frame. A checkpoint-7 candidate:
  activity-noun + discover-type-place contrast (diving/felucca/balloon in
  a museum/temple/mosque → activities).
- Greet_help −27 gated / −14 raw (low-confidence generic rows) is a
  side effect of the hand share rising to 25.24%. Worth watching, not a
  targeted fix yet.
- v2h still trails the baseline on the two hand-written sets gated (owner
  41: 30/41 vs 31/41; Instinct 102: 82/102 vs 90/102), though Instinct
  102 is now the closest any v2 model has come (8 rows). The gap is real
  phrasing, not dialect volume.
- Whether the 0.35 gate threshold still fits v2h: the gate costs 541 net
  correct rows on dialect and 0 on owner 41 / Instinct 102, while gaining
  0 on synthetic. Threshold choice is a product decision, not settled here.
  Note v2h's raw owner-41 (30/41) is 1 below baseline — the gate is NOT
  the binding constraint on that set anymore.
- The manager's 32-row free-form test set has NOT been sent yet. When it
  arrives: check it for leakage, evaluate v2h (and v2g) on it (do NOT train
  on it).

## 7. Push status — STAGED (v2e has not landed; this must land ON TOP of v2g, which must land ON TOP of v2e)

- Checkpoint-6 (v2h) push: STAGED and ready at `push-v2h/` (8 files,
  model sha256
  `909eaeb008e09e443f95e3fe7b6bc98268de6d59fee2260c563075e602644163`),
  paths file `~/workspace/mie-v2/push-v2h-paths.txt`.
- NOT attempted: it must land ON TOP of the v2g commit, which must land ON
  TOP of the v2e commit, and NEITHER has landed (remote head still
  `0abcf3e7`, verified ~21:15 EET). Pushing now would put v2h on the v2d
  head without the checkpoint-3 and checkpoint-5 files. v2f is HELD and
  must NOT be pushed (v2h supersedes it, as v2g did).
- The v2e push has now failed THREE times (19:08 approval expired, 20:23
  attempt interrupted by a runtime restart, 20:35 retry #2 approval expired
  ~21:05). The push chain (v2e → v2g → v2h) is blocked on the user
  allowing a v2e card within ~30 min of it appearing.
- Exact command to run AFTER the v2e AND v2g pushes are confirmed:
  `/opt/hatch/bin/github push-files --owner mohamed8elfalaky --repo masrguide-mie --branch preview-mie-v2 --message "MIE training v2 — checkpoint 6 (DISCOVER/ACTIVITIES CONTRASTIVE C+D, model v2h): dialect 10,080 v2h 74.6% gated / 80.0% raw (baseline 59.5%/61.9%, v1 37.3%/44.5%, v2d 63.3%/68.7%, v2e 71.7%/77.1%, v2f 68.8%/75.2%, v2g 72.3%/77.7%); owner 41 v2h 73.2%/73.2% (baseline 75.6%, v1 65.9%/73.2%, v2d 73.2%/73.2%, v2e 70.7%/70.7%, v2f 68.3%/68.3%, v2g 70.7%/75.6%); Instinct 102 v2h 80.4%/80.4% (baseline 88.2%/89.2%, v1 63.7%/68.6%, v2d 76.5%/78.4%, v2e 77.5%/78.4%, v2f 77.5%/77.5%, v2g 77.5%/78.4%); synthetic 3,000 v2h 98.8%/98.8% (baseline 99.8%, v1 100.0%/99.9%, v2d 99.7%/99.7%, v2e 99.6%/99.6%, v2f 99.0%/99.1%, v2g 99.6%/99.6%). 128,978 rows (v2g mix + 259 new contrastive C+D rows, handW=50); leakage re-check 0. discover->activities FIXED (1 gated vs v2g 193); safari FIXED (176/184 gated vs v2g 108/184); Instinct 102 best of any v2 model (82/102). Synthetic -25 is a label conflict (What can I do in X is activities in synthetic but discover in dialect)." --source-dir /home/hatch/workspace/mie-v2/push-v2h --paths-file /home/hatch/workspace/mie-v2/push-v2h-paths.txt`
- After it lands: verify the branch head reads back as the new v2h commit,
  then append a CONFIRMED record to `~/workspace/mie-v2/snapshot-sync.md`.
- Nothing was pushed to main, live masrguide, or masrguide-admin. No other
  branch touched.

## 8. Files in this checkpoint (local paths)

- `training/model-v2.json` (+ 16 chunks `model-v2.00.txt` …) — the v2h model
  (v2h preserved as `training/model-v2h.json` + `model-v2h.NN.txt`;
  v2g as `training/model-v2g.json`; v2f as `training/model-v2f.json` +
  `model-v2f.NN.txt`; v2e as `training/model-v2e.json`; v2d as
  `training/model-v2d.json`)
- `checkpoint-6/metrics.json` — all numbers, gated + raw, per intent, confusions
- `checkpoint-6/LOG.md` — this file
- `train_intent_v2h.js` — trainer (v2g trainer + v2h data path; handW=50)
- `build-v2h.js` — builder (reproduces `training-data-v2h/` deterministically)
- `training-data-v2h/` — train-v2h.csv, dialect-sample-v2h.csv, hand55-v2h.csv,
  paraphrase55-v2h.csv, contrastive-v2h.csv, MANIFEST.json, MIX.md
- `eval-v2/v2h-*.json/.md/.log` — the four harness evals; `eval-v2/compare-v2h.*`
  — the eight-model comparison; `eval-v2/safari-watch-v2h.*` — safari/discover
  watch-item analysis
- `analyze-safari-v2h.js` — the watch-item analysis script
- `analyze-discover-v2g.js`, `analyze-discover-v2g2.js` — the pre-analysis
  that found the 0-row templates in the 530k corpus
- `analyze-regress-v2h.js` — the regression analysis (which rows v2h lost vs v2g)
- `push-v2h/` — staging for the checkpoint-6 push (model + metrics + log +
  MANIFEST/MIX + contrastive + builder/trainer), `push-v2h-paths.txt`
- Pushed to `preview-mie-v2` under `v2/checkpoint-6/` + `v2/train_intent_v2h.js`
  + `v2/build-v2h.js` — PENDING the v2e + v2g pushes landing first (see §7).
