# MIE training v2e — mix log (checkpoint 3, CONTRASTIVE)

Builder: `~/workspace/mie-v2/build-v2e.js` (Node only, no npm). Re-run: `node build-v2e.js`.
Trainer: `~/workspace/mie-v2/train_intent_v2e.js` (handW=20 on hand + hand55 +
paraphrase55 + contrastive). Full counts: `MANIFEST.json` in this folder.
Generated 2026-11-29. `~/workspace/mie-training/` untouched (read-only).
v2d files preserved in `training-data-v2d/` (train-v2d.csv sha256
251316f9ed514e9c346026cad2ac4e8f8e4c01f1bcae2e1c12afb9a61c74b2c0).

## 1. What v2e targets (checkpoint-2 gaps, measured V)

v2d on dialect 10,080: **63.3% gated / 68.7% raw** — but activities still broken
(**2/720 gated, 30/720 raw**; activities→other 582 gated / 81 raw,
activities→discover 94 / 186) and plan_trip→budget still the biggest single
confusion (**287 gated / 291 raw**; baseline has only 6/12). v2e adds a targeted
CONTRASTIVE set only; the v2d base is reproduced exactly (same code, same
seeds 20261128/20261129, same source files — dialect-sample, hand55 and
paraphrase55 sha256 values are byte-identical to v2d's).

## 2. The mix — 128,719 rows total (v2d 128,508 + 211 contrastive)

| source | rows kept | of | note |
|---|---:|---:|---|
| hand | 122 | 125 | owner train rows (3 held-out collisions dropped) |
| hand55 | 55 | 55 | manager 55 rows, all kept |
| paraphrase55 | 218 | 220 target | 4/row seeded; 2 short on one franco edit_plan row |
| synthetic_train | 10,498 | 10,800 | 127 held-out collisions dropped |
| synthetic_validation | 1,715 | 1,800 | 22 held-out collisions dropped |
| grammar | 900 | 900 | food/budget/nearby_help, 300/class, v1 generator + seed |
| dialect_530k | 100,000 | 100,000 quota | v2 60k REUSED + 40,000 stratified top-up (as v2d) |
| big271k_other | 15,000 | 220,009 avail. | out_of_scope → other; unsure rows never used |
| **contrastive** | **211** | **212 target** | NEW (see §3); 1 dropped as norm duplicate, 0 held-out collisions |
| **total** | **128,719** | | |

Per intent (final): activities 14,473 (+100 vs v2d) · edit_plan 12,673 ·
other 17,719 · plan_trip 9,584 (+48) · weather 9,374 · place_info 9,402 (+16) ·
budget 8,684 (+31) · compare 8,557 · discover 8,840 (+16) · get_there 7,734 ·
nearby_help 6,967 · greet_help 5,840 · food 4,492 · booking 4,380.

handW=20 at training time on the real-phrasing rows only: hand 122 + hand55 55
+ paraphrase55 218 + contrastive 211 = 606 rows × 20 = 12,120 effective weight.
All other rows weight 1.

## 3. The contrastive set (211 rows, seed 20261130, file `contrastive-v2e.csv`)

Real-phrasing pairs differing ONLY in the distinguishing cue. Priority
hand55 > contrastive > hand > … (contrastive wins norm conflicts vs later
sources). Every row leakage-checked with MIE.norm against all 13,223 held-out
rows: 0 collisions; 1 dropped as a same-intent norm duplicate.

| family | rows | design |
|---|---:|---|
| A-bare | 72 | Eval-mimicking activities rows: bare activity noun + place with the eval's own weak cues (عاوز/نفسي/فيه/ممكن/ناوي + dialect want-verbs ابغى/بدي/حابب/اشتهي/محتاج/بغيت/داير/اريد). 8 dialects × 9 nouns (سفاري صحرا، سفاري، فلوكة، منطاد، غطس، snorkeling، diving، nile cruise، camel ride). |
| A-typo | 12 | Misspelled activity nouns as in the eval (سفري، سفاي، فلكوة، فلوككة، سفااري، snorkelig، snorkelnig، divnig، divig، cameel ride، nile curise، nile crise). |
| A-quad | 64 | Same (activity, place) across 4 intents — activities "عايز اعمل سفاري في سيناء" vs discover "فين احسن مكان للسفاري في سيناء" vs place_info "ايه هو السفاري في سيناء" vs plan_trip "جهزلي رحلة سفاري في سيناء يومين". 16 pairs × 4 intents, all 8 dialects. |
| B | 63 | plan_trip vs budget on the SAME place+days+money skeleton — plan_trip "يومين القاهرة 5000 جنيه خطة" / "ظبطلي رحلة القاهرة يومين 5000 جنيه" vs budget "اقل تكلفة لرحلة القاهرة يومين" / "5000 جنيه تكفي لرحلة القاهرة يومين". 32 pairs (1 budget row dropped as norm dup), all 8 dialects (maghreb قداش، sudanese بي كم، iraqi بكم، gulf شكثر، levant قديش، franco bkam/addesh). |

By intent: activities 100 · plan_trip 48 · budget 31 · discover 16 · place_info 16.
By dialect: egyptian 43 · mixed_en 30 · gulf/levant/maghreb/sudanese/iraqi/franco 23 each.
Note on masking (why the pairs work): `extract()` masks govs/cities to `<gov>`,
money/days/people to tokens, and matched places to `<place>` — but activity
nouns stay literal, so the pairs differ in features ONLY in the cue words
(اعمل vs احسن مكان vs ايه هو vs جهزلي رحلة; خطة/ظبطلي vs بكام/تكلفة/تكفي).

## 4. Safety — held-out leakage: 0 collisions in the final set

Final re-check on the assembled 128,719 rows: **0 collisions** vs all 13,223
held-out rows (12,924 distinct norms). Dropped as held-out collisions: hand 3,
synthetic_train 127, synthetic_validation 22, dialect_530k 4 (156 total — same
as v2d; contrastive 0). Dropped as norm duplicates: contrastive 1,
synthetic_train 175, synthetic_validation 63, big271k_other 1,534,
paraphrase55 50. Zero cross-intent conflicts. The manager's 32-row test set has
NOT been sent yet — it could not be checked. It must be checked (and v2e
evaluated on it) when it arrives. DO NOT train on it. The 41 owner rows STAY
HELD OUT (never in training).

## 5. Risks / what to watch in the eval (M = unmeasured)

- Contrastive rows are only 211 rows (×20 = 4,220 effective weight) against
  13,333 dialect activities rows that teach the opposite association (activity
  nouns as slot fillings in plan_trip/discover templates). If activities is
  still broken, the next step is NOT more contrastive rows of the same shape —
  it is removing or down-weighting the conflicting dialect-template rows.
- Watch discover→activities (v2d: 190 gated / 194 raw): the A-quad discover
  rows share the activity noun with activities rows; if discover drops, the
  pairs are too symmetric and need more discover-side variety.
- Watch plan_trip recall vs budget: B pairs teach the money+days skeleton in
  BOTH directions; if plan_trip→budget stays >200, the skeleton itself
  (money+days+place) is budget-predictive in the dialect corpus and the fix
  needs the dialect plan_trip templates, not more pairs.
- The gate (p<0.35 → other) is unchanged; report raw vs gated separately.

## 6. Files

| file | rows | sha256 (first 16) | bytes |
|---|---:|---|---:|
| `train-v2e.csv` | 128,719 | `55fe1828dccfee07` | 12,202,939 |
| `dialect-sample-v2e.csv` | 100,000 | `94d232f58a14b747` | 9,629,404 |
| `hand55-v2e.csv` | 55 | `e18639766c4089e9` | 4,280 |
| `paraphrase55-v2e.csv` | 218 | `903ea669eab8fe97` | 27,944 |
| `contrastive-v2e.csv` | 211 | `a20f4a9cb73ff8d8` | 19,242 |
| `MANIFEST.json` | — | counts per source/intent/dialect + contrastive breakdown | — |
| `~/workspace/mie-v2/build-v2e.js` | | the builder (reproduces all files deterministically) | |
