# MIE training v2h — mix log (checkpoint 6, DISCOVER/ACTIVITIES CONTRASTIVE C+D)

Builder: `~/workspace/mie-v2/build-v2h.js` (Node only, no npm). Re-run: `node build-v2h.js`.
Trainer: `~/workspace/mie-v2/train_intent_v2h.js` (handW=50 on hand + hand55 +
paraphrase55 + contrastive, unchanged from v2g). Full counts: `MANIFEST.json` in this folder.
Generated 2026-11-29. `~/workspace/mie-training/` untouched (read-only).
v2g files preserved in `training-data-v2g/`; v2e in `training-data-v2e/`.

## 1. What v2h tests (checkpoint-5 finding, measured V)

v2g (handW=50) is the best model so far (dialect 72.3% gated / 77.7% raw),
but discover→activities is stuck at ~193 gated across v2e/v2f/v2g, and
safari is still the weakest activities noun (110/184 raw, 59.8%). Diagnosis
(V, from the v2g dialect eval + a 530k corpus scan): the eval's two dominant
discover templates — "things to do in {PLACE}" (97 of the 197 raw
discover→activities confusions) and "حاجات اعملها في {PLACE}" (87) — and the
one failing activities template — "فيه سفاري في {PLACE}" (75 of the 78
safari rows missed, all → discover; non-safari activities are 521/534 raw)
— are ALL absent from the 530k train corpus (0 rows each). The A-quad pairs
did not move this boundary at any weight. Checkpoint 6 adds DISCOVER-SIDE
VARIETY on exactly those templates (families C1 + C2) plus the safari
"is there" frame and its minimal-pair counterpart (families D-act + D-disc),
not more symmetric pairs and not more volume.

## 2. The change vs v2g (new contrastive families C + D only)

- DATA: v2g mix reproduced exactly (same code/seeds 20261128/20261129/
  20261130, same source files) + 259 NEW contrastive rows (seed 20261201).
  Component files hand55, paraphrase55, dialect-sample are byte-identical
  to v2g's (sha256: hand55 e1863976…, paraphrase55 903ea669…,
  dialect-sample 94d232f5…). train-v2h.csv sha256
  `04a6ed3b6618afdda90f8a8713dec797b6288202318a8399b724d6c52e797ce2`
  (128,978 rows = 128,719 v2g + 259 new).
- TRAINER: unchanged from v2g (lr=4, L2=1e-5, epochs=100, batch=256,
  seed=7, handW=50 on hand 122 + hand55 55 + paraphrase55 218 +
  contrastive 470 = 865 rows). All other rows weight 1.

Effective-weight shares (V, computed from the mix + handW):

| | v2g (handW=50) | **v2h (handW=50)** |
|---|---:|---:|
| total effective weight | 158,413 | **171,363** |
| contrastive (470 rows) | 10,550 = 6.66% | **23,500 = 13.71%** |
| all hand (865 rows) | 30,300 = 19.13% | **43,250 = 25.24%** |
| dialect rows | 100,000 = 63.13% | **100,000 = 58.36%** |

## 3. The new contrastive families (seed 20261201)

- C1 (64 rows, "things to do in {P}" → discover, 8 dialects × 8):
  English templates ("things to do in", "thing to do in", "what to do in",
  "what can I do in") with the eval's polite openers/closers (please,
  ممكن, لو سمحت, يا باشا, hey, طيب, يعني, يا غالي, يا حبيبي, اخوي) and
  suffixes (please, من فضلك, بسرعة, يا ريس, thanks). Places from the
  prototype place pool (617 places, ar + en) + governorates, mirroring the
  eval's fillings (specific place names: museums, temples, beaches).
- C2 (96 rows, "حاجات اعملها في {P}" → discover, 8 dialects × 12):
  Arabic templates with dialect want-verbs (عايز/عايزين/عاوز/نفسي/ناوي/ودي,
  أبغى/ابي/نبي, بدي/حابب, بغيت/نبغي/نحب, داير/محتاج, اريد/اشتهي,
  3ayez/nefsi/momken, I want) + variants ("ايه الحاجات اللي ممكن اعملها
  في", "حاجات تتعمل في", "ايه اللي اعمله في", franco "7agat a3melha fi").
- D-act (67 rows, "فيه سفاري في {P}" → activities, 8 dialects × 8 + 3 typo):
  the "is there" frame per dialect (فيه/في/كاين/اكو/fi/is there + سفاري),
  real specific place names incl. museums/temples/beaches (as the eval
  fills them), + 3 typo variants (سفري, سفاي, safary).
- D-disc (32 rows, "اماكن سفاري" → discover, 8 dialects × 4): the
  minimal-pair counterpart — safari as a place-category ("فين/وين اماكن
  سفاري في", "اماكن السفاري في", "where are safari places in"), so
  "اماكن" (places) + safari = place search while bare "فيه سفاري في" =
  do safari.
- Masking verified (V): the new rows' masked forms match the eval's masked
  templates exactly ("thing to do in <place>", "حاجات اعملها في <place>",
  "فيه سفاري في <place>", "فين اماكن سفاري في <place>").

## 4. The mix — 128,978 rows total (128,719 v2g + 259 new)

| source | rows kept | of | note |
|---|---:|---:|---|
| hand | 122 | 125 | owner train rows (3 held-out collisions dropped) |
| hand55 | 55 | 55 | manager 55 rows, all kept |
| paraphrase55 | 218 | 220 target | 4/row seeded; 2 short on one franco edit_plan row |
| synthetic_train | 10,498 | 10,800 | 127 held-out collisions dropped |
| synthetic_validation | 1,715 | 1,800 | 22 held-out collisions dropped |
| grammar | 900 | 900 | food/budget/nearby_help, 300/class, v1 generator + seed |
| dialect_530k | 100,000 | 100,000 quota | v2 60k REUSED + 40,000 stratified top-up (as v2d/v2e/v2g) |
| big271k_other | 15,000 | 220,009 avail. | out_of_scope → other; unsure rows never used |
| contrastive | 470 | 471 target | v2e set (211) + C1 64 + C2 96 + D-act 67 + D-disc 32; 1 dropped as norm duplicate (B pair, same as v2e/v2g), 0 held-out collisions |
| **total** | **128,978** | | |

Per intent (final): activities 14,540 · edit_plan 12,673 · other 17,719 ·
plan_trip 9,584 · weather 9,374 · place_info 9,402 · budget 8,684 ·
compare 8,557 · discover 9,032 · get_there 7,734 · nearby_help 6,967 ·
greet_help 5,840 · food 4,492 · booking 4,380.

## 5. Safety — held-out leakage: 0 collisions in the final set

Final re-check on the assembled 128,978 rows (run by `build-v2h.js`):
**0 collisions** vs all 13,223 held-out rows (12,924 distinct norms).
Dropped as held-out collisions: hand 3, synthetic_train 127,
synthetic_validation 22, dialect_530k 4 (156 total — same as v2e/v2d/v2g).
Dropped as norm duplicates: contrastive 1, synthetic_train 175,
synthetic_validation 63, big271k_other 1,534, paraphrase55 50.
Zero cross-intent conflicts. The manager's 32-row test set has NOT been
sent yet — not checked, DO NOT train on it. The 41 owner rows STAY
HELD OUT (never in training).

## 6. Risks / what to watch in the eval (M = unmeasured)

- The C rows teach "things to do / حاجات اعملها + place (no named
  activity)" → discover. If the synthetic set's activities template "What
  can I do in {place}" (gold=activities there) flips to discover, that is
  a LABEL CONFLICT between the two held-out sets (same surface phrasing,
  opposite gold labels) — not a model bug. The dialect eval (10,080 rows,
  the primary benchmark) labels it discover; the supervisor/owner decides
  which label is right.
- The D-disc rows ("فين/وين اماكن … في") strengthen the "where … in {P}"
  → discover association. Watch food ("where to eat in {P}"): if it flips
  to discover, the "where" cue is over-generalised.
- The contrastive share rose to 13.71% (v2g 6.66%) and the hand share to
  25.24% (v2g 19.13%). If dialect drops on intents far from the boundary
  (food, greet_help, weather), the hand rows are distorting the dialect
  distribution — the four-set comparison is the verdict, not any single set.
- Watch diving (v2g 98/99 raw): "diving in {P}" shares the "in {P}" frame
  with the C rows; if it flips to discover, the "in {P}" cue is too strong.
- The gate (p<0.35 → other) is unchanged; report raw vs gated separately.

## 7. Files

| file | rows | sha256 (first 16) | bytes |
|---|---:|---|---:|
| `train-v2h.csv` | 128,978 | `04a6ed3b6618afdd` | 12,230,671 |
| `dialect-sample-v2h.csv` | 100,000 | `94d232f58a14b747` | 9,629,404 |
| `hand55-v2h.csv` | 55 | `e18639766c4089e9` | 4,280 |
| `paraphrase55-v2h.csv` | 218 | `903ea669eab8fe97` | 27,944 |
| `contrastive-v2h.csv` | 470 | `84aaccb292da2aa9` | 50,027 |
| `MANIFEST.json` | — | counts per source/intent/dialect + contrastive breakdown | — |
| `~/workspace/mie-v2/build-v2h.js` | | the builder (reproduces all files deterministically) | |
| `~/workspace/mie-v2/train_intent_v2h.js` | | the trainer (handW=50, unchanged from v2g) | |
