# MIE training — synthesis report (coordinator, 2026-11-28)

All three workers are done. This is the synthesis of their work: what was
trained, on what, and the per-intent held-out numbers — plus the honest
statement of what improved vs the baseline and what did not.

## 0. Bottom line

- **Baseline reproduced exactly** (Worker A, prototype n-model): owner 41
  75.6%, Instinct 102 88.2%, synthetic 3,000 99.8%.
- **Model v1 (Worker B) beats the baseline on synthetic text only.**
  Owner 41 65.9% (−4 rows), Instinct 102 63.7% (−25 rows),
  synthetic 3,000 100.0% (+4 rows). **Do not ship v1 as a replacement for
  the prototype on hand-written traffic.**
- **Fallback gate (Worker C) is not shippable either.** It improves `other`
  on all three sets but regresses in-domain accuracy on hand-written
  Instinct rows (90.3% → 74.2%). **Do not ship the gate as-is.**
- The prototype n-model remains the model to beat. The cheapest next step
  is ~20–30 owner-written `edit_plan` (follow-up) rows — the hand train
  set has zero of them — plus grammar rows for all 12 intents.

## 1. Headline table — all three held-out sets

| held-out set | prototype baseline (A) | model v1 (B) | gate on baseline (C) |
|---|---:|---:|---:|
| owner 41 | 31/41 = **75.6%** | 27/41 = 65.9% | 32/41 = 78.0% |
| Instinct 102 | 90/102 = **88.2%** | 65/102 = 63.7% | 77/102 = 75.5% |
| synthetic 3,000 | 2,995/3,000 = 99.8% | 2,999/3,000 = **100.0%** | 2,999/3,000 = 99.97% |

Notes:
- The gate (C) was evaluated against the **prototype** n-model only.
  Gate + v1 was never measured — that combination does not exist.
- The plain-threshold control (T=0.70, no gate) fails the same way on
  owner 41 (75.6% → 61.0%): the 0.35 default is well chosen for
  hand-written text.

## 2. What was trained

**Model v1** (`training/model-v1.json` + 7 chunks `model-v1.00–06.txt`,
~150k chars each; chunk reassembly verified byte-identical):
softmax regression, exactly the prototype architecture — drop-in
compatible with `mie.js` `classify()`; input `extract(text).masked`;
features `mie.js` `featurize()` (hashed w:/b:/c3:/c4:, DIM 1<<15);
14 classes in prototype order. `name` (ranker) and `stop` inherited
byte-identical from the prototype n-model — no ranker training data
exists in `train/`, so none was invented. Weights rounded to 2 decimals,
pruned at |w|<0.05 (prototype convention).

**Training data — final fit 13,625 rows, train/ only; heldout never
touched for training or tuning:**

| intent | hand | synth train | validation (folded in) | grammar-gen | total |
|---|---:|---:|---:|---:|---:|
| plan_trip | 12 | 900 | 150 | – | 1,062 |
| edit_plan | 0 | 900 | 150 | – | 1,050 |
| discover | 23 | 1,800 | 300 | – | 2,123 |
| compare / get_there / place_info / weather / greet_help / other / booking / activities | 11–12 each | 900 each | 150 each | – | 1,061–1,062 each |
| food / budget / nearby_help | – | – | – | 300 each | 300 each |

Hyperparameters (chosen on train/ data only): lr=4, L2=1e-5, epochs=100,
batch=256, seed=7, handW=20, genN=300/class. Selected in two train-only
stages: 5-fold CV on the 125 hand rows (handW 1→68.0%, 20→73.6%,
40→73.6% plateau; genN 900 < 300) and a synthetic-validation sweep
(lr=4/ep=100 and lr=2/ep=200 tie at 99.83% / mean-p 0.961).
Strong L2 (1e-2) collapses the model to ~9% — flat logits fall below
the 0.35 threshold and everything becomes `other` (mechanism
documented, threshold untouched).

**Grammar generation:** 900 unique rows/class generated from
`mie-phrase-grammar-patterns.js` with real slot values (617 places,
27 govs, cuisines); **300/class used** — 900/class measurably hurt both
hand-CV and validation. After masking, the 900 rows collapse to food
790 / **budget 45** / nearby_help 888 distinct forms, so 900/class is
mostly repetition. These 3 intents' training templates come from the
supervisor's grammar file; their held-out accuracy is reported
separately (Instinct: food 6/8, budget 4/6, nearby_help 4/5).

**Fallback gate** (`fallback/gate-model.json`, 22,855 weights): binary
OOS gate — logistic regression over the same hashed features, trained
on dialect-balanced cleaned big271k `out_of_scope` 14,000 vs train/
in-domain 10,014; train/ `other` rows excluded; `unsure` never trained
on (diagnostic only, median gate score 0.95). Rule: g≥0.6 → `other`,
g≤0.3 → classifier rule T=0.35, else classifier with stricter T=0.5.
Thresholds picked on calibration data only, no threshold re-picked
after seeing heldout.

**Cleaning** (`fallback/big271k-clean.jsonl`): **271,502 rows** (dropped
97; re-verified with mie.js `norm()` itself; 0 remaining collisions;
composition out_of_scope 220,009 / unsure 51,493). Correction to the
brief: after normalisation, **3** big271k rows collide with the heldout
dollar row ('سعر الدولار انهاردة كام' — part00 raw exact, part01/part02
with '؟') and **94** collide with train, collapsing to **5 distinct
phrases** ('ازيك عامل ايه', 'tell me a joke', 'احكيلي نكته', 'عايز وصفه
كيك', 'عايز وصفه مكرونه') — label conflicts (e.g. 'ازيك عامل ايه' is
`greeting` in train but `out_of_scope` in big271k). Drop rule: 97 rows
total → 271,502 usable. (The 33.6 MB cleaned file stays local — it is
over the push snapshot limit and belongs on the `data` branch pattern,
not main.)

## 3. Per-intent accuracy — v1 vs baseline

### Owner 41 (v1 27/41, baseline 31/41)

| intent | n | v1 | baseline |
|---|---:|---:|---:|
| activities | 4 | 2 (50%) | 1 (25%) |
| booking | 4 | **4 (100%)** | 3 (75%) |
| compare | 4 | 2 (50%) | 2 (50%) |
| discover | 7 | 4 (57%) | 6 (86%) |
| get_there | 4 | 3 (75%) | 4 (100%) |
| greet_help | 3 | 3 (100%) | 3 (100%) |
| other | 4 | 3 (75%) | 3 (75%) |
| place_info | 4 | 2 (50%) | 3 (75%) |
| plan_trip | 3 | 1 (33%) | 3 (100%) |
| weather | 4 | 3 (75%) | 3 (75%) |

v1 wins on activities and booking; loses on discover, plan_trip,
place_info, get_there. Small-n set: each row is ~2.4pp.

### Instinct 102 (v1 65/102, baseline 90/102)

| intent | n | v1 | baseline |
|---|---:|---:|---:|
| budget | 6 | 4 (67%) | 6 (100%) |
| compare | 7 | 4 (57%) | 7 (100%) |
| discover | 13 | 8 (62%) | 11 (85%) |
| edit_plan | 8 | **0 (0%)** | 8 (100%) |
| food | 8 | 6 (75%) | 6 (75%) |
| get_there | 12 | 9 (75%) | 11 (92%) |
| greet_help | 6 | 5 (83%) | 5 (83%) |
| nearby_help | 5 | 4 (80%) | 4 (80%) |
| other | 9 | 6 (67%) | 6 (67%) |
| place_info | 8 | 3 (38%) | 6 (75%) |
| plan_trip | 16 | 13 (81%) | 16 (100%) |
| weather | 4 | 3 (75%) | 4 (100%) |

The gap concentrates in `edit_plan` 0/8 (all → `other` 5 / `budget` 3),
`compare` 4/7, `place_info` 3/8, `plan_trip` 13/16, `discover` 8/13,
`budget` 4/6. `food`, `greet_help`, `nearby_help`, `other` match the
baseline exactly.

### Synthetic 3,000 (v1 2,999/3,000, baseline 2,995/3,000)

v1 is 100% on every intent except `edit_plan` 249/250 (one row →
`discover`). v1 fixes all 5 baseline errors (4× `other`, 1×
`edit_plan`) and adds none. Synthetic is optimistic by construction
(README says so) — but the direction matters: v1 did not trade
synthetic accuracy for anything.

### Gate on baseline (Worker C, per-intent)

Owner 41: `other` 75% → **100%**, in-domain unchanged (75.7%).
Instinct 102: `other` 66.7% → **88.9%**, in-domain 90.3% → **74.2%**
— damage concentrates in budget (6/6 → 2/6), edit_plan (8/8 → 4/8),
place_info (6/8 → 4/8): the intents whose hand-written phrasing is
shortest and most generic. Synthetic 3,000: `other` 98.4% → **100%**,
in-domain unchanged (99.96%).

## 4. Paraphrase-coverage verification

Required: training data must include the broad paraphrases (Egyptian,
MSA, English, Franco-Arabic, typos). Verified by tagging train/ rows
with the same heuristic Worker C used on heldout (Arabic + Egyptian
markers → egyptian; Arabic without → msa; Latin + Franco markers →
franco; Latin otherwise → english; both scripts → mixed).

**Training-data coverage (coordinator check, 2026-11-28):**

| phrasing | hand train (125) | synthetic train (10,800) | validation (1,800) |
|---|---:|---:|---:|
| egyptian | 51 | 2,895 | 454 |
| msa | 73 | 2,191 | 365 |
| mixed (Arabic template + Latin slot word, e.g. "أقرب historic sites في أسوان") | 1 | 5,667 | 970 |
| english (pure) | 0 | 47 | 11 |
| franco | 0 | 0 | 0 |

**Coverage verdict — mixed, stated plainly:**
- Egyptian and MSA are well covered (hand 51/73; synthetic ~5,100
  combined). Mixed-script rows are heavily present (5,667 synthetic),
  but they are Arabic templates with an English slot word, not
  Franco-Arabic sentences.
- **Pure English is thin: 47/10,800 synthetic + 0 hand.** The grammar
  file has no English sentence patterns.
- **Franco-Arabic is absent from training: 0 rows.** The grammar file
  has no Franco patterns (0 mentions of franco/typo/egyptian in the
  file — it is template patterns, not labelled by dialect).
- **Typos: no deliberate typo variants anywhere in training.** The
  grammar file has no typo handling; robustness to typos comes only
  from the prototype's trigram features, not from training data.

**Held-out phrasing breakdown (Instinct 102, coordinator check with
the fixed tagger — Franco needs a digit 3/7 adjacent to a Latin letter
or a Franco word, so bare numbers like "3000" do not count; category
boundaries differ from Worker C's tagger, totals reconcile: 90 and
65):**

| phrasing | n | v1 | baseline |
|---|---:|---:|---:|
| egyptian | 32 | 24 (75.0%) | 29 (90.6%) |
| english | 38 | 19 (50.0%) | 34 (89.5%) |
| msa | 27 | 20 (74.1%) | 23 (85.2%) |
| franco | 5 | 2 (40.0%) | 4 (80.0%) |

v1 trails the baseline in **every** phrasing type, worst on English
and Franco — exactly the two phrasings thinnest/absent in training.
Worker C's tagger on the same set gives the same direction for the
baseline (egyptian 32/38, franco 8/10, english 30/33, msa 20/21) and
for the gate's in-domain damage (worst on English hand-written rows,
19/29 in-domain). The training-data gap and the eval gap agree.

## 5. Diagnosis — why v1 trails, why the gate fails

**v1: mostly a ranking gap, not a threshold gap.** Raw-argmax scores
are 30/41 and 70/102 — still below baseline (31/41, 91/102). The
`p<0.35 → other` rule costs v1 a net 3 owner rows and 5 Instinct rows;
rows below threshold at all: v1 6/41, 16/102, 5/3000 vs prototype
0/41, 1/102, 0/3000. Weight scale is smaller (mean |w| 0.231 vs
0.288, max 9.00 vs 11.20, nnz 72,993 vs 115,283); the prototype's large
positive biases act as strong priors on short ambiguous rows
(`edit_plan` bias 2.48 vs 1.23, `place_info` 1.94 vs 0.34, `other`
2.92 vs 1.61). The prototype scores 100% (125/125, mean-p 0.973) on
the hand train rows — it saw them in training; v1 does too in-sample
(125/125) but generalises worse. Its exact training recipe (data mix,
epochs, optimiser) is not in the files available here — an open
question for the supervisor, not something to guess at.

**`edit_plan` 0/8 is the single biggest hole.** The hand train set has
**zero** `follow_up` rows, so v1's edit_plan knowledge comes only from
synthetic `follow_up` rows — which are not narrow (900 rows, 870
distinct masked forms). The failure is the absence of hand-style edit
phrasing in training, not template poverty. (The `chat()` rule
override — cheaper/dayIdx on an existing plan → `edit_plan` — does
not apply in evaluation: fresh state per row.)

**Gate: synthetic-vs-handwritten distribution gap, not a dialect gap.**
On calibration (validation 1,650 in-domain + 3,500 OOS) the gate looks
perfect: 99.98% (in-domain 99.9%, OOS 100%; in-domain gate-score p90 =
0.004, OOS p10 = 0.995). On hand-written heldout it forces 16
in-domain Instinct rows to `other`, many at classifier p=0.90–1.00
("I have 3000 EGP and two days. Plan a trip…" g=0.99, p=1.00;
"estimate the total expenses please" g=1.00). Short generic
hand-written queries score as OOS because the gate learned template
artefacts of the two synthetic distributions. The plain-threshold
control fails the same way, confirming 0.35 is well chosen for
hand-written text.

## 6. "33 that map" — answered (Worker A)

The 8 rows are exactly the 4 `booking` + 4 `activities` rows (CSV lines
17–20 and 24–27 of mohamed-handlabeled-HELDOUT.csv). The m-model
hypothesis is NOT needed — the n model alone explains both README
numbers (75.6% all classes, 82% on the 33 that map), and 4 of the 8
are actually correct under the n model.

**m-model forensics: the on-disk m chunks do NOT load as shipped**
(JSON.parse fails at the m.00/m.01 seam); m.01–m.10 are byte-identical
to n.01–n.10 — a splice, not a coherent 12-class model. The repaired
m runs 5/41, 26/102, 328/3000 with whole classes shifted by one.
**There is no usable on-disk copy of the original 12-class model;
`m-repaired.json` must not be used as a real model** (kept local only,
not pushed). Flag to the supervisor: the m chunks in the preview repo
are corrupt.

## 7. What improved vs what did not

Improved vs the prototype baseline:
- Synthetic 3,000: v1 100.0% (fixes all 5 baseline errors, adds none).
- Owner-41 `booking` 4/4 (baseline 3/4) and `activities` 2/4 (1/4).
- Instinct `food`, `greet_help`, `nearby_help`, `other` match the
  baseline exactly.
- Gate: `other` accuracy improves on all three sets (owner 75%→100%,
  Instinct 66.7%→88.9%, synthetic 98.4%→100%).

Did not improve:
- Owner-41 overall (65.9% vs 75.6%): `plan_trip` 1/3, `discover` 4/7,
  `place_info` 2/4.
- Instinct-102 overall (63.7% vs 88.2%): `edit_plan` 0/8, `compare`
  4/7, `place_info` 3/8, `plan_trip` 13/16, `discover` 8/13, `budget`
  4/6, `get_there` 9/12, `weather` 3/4.
- Confidence: 16/102 Instinct rows still sit below the 0.35 threshold
  (prototype: 1/102).
- Gate: in-domain accuracy on hand-written Instinct rows 90.3% →
  74.2% — the `other` gains do not outweigh it.
- Trajectory within the run: the first v1 config scored 24/41 /
  50/102 / 2,989/3,000; the stronger final config recovered +3 owner
  and +15 Instinct rows. The tuning worked; it did not close the gap.

## 8. Files delivered

- `training/train_intent.js` — runnable pipeline (`node
  train_intent.js`; full run ~25 min; skips via `MIE_SKIP_CV` /
  `MIE_SKIP_SWEEP`); the full run reproduced all tuning numbers
  exactly.
- `training/model-v1.json` + `model-v1.00–06.txt` (7 chunks, ~150k
  chars each) + `training/sweep.json` + `training/README.md`.
- `training/` tuning evidence in `work/` (cv_handw logs,
  diag_final, train_final.out) — local only.
- `eval/harness.js` — reusable harness (`--model <chunk-prefix|
  model.json> --csv <heldout.csv> --out <prefix>`; per-intent P/R/F1
  + confusion as JSON and Markdown).
- `eval/baseline-report.md` + `baseline-{owner41,instinct102,
  synthetic3000}.{json,md}` (+ `-m` variants for the m-model
  forensics).
- `eval/model-v1-report.md` + `model-v1-{owner41,instinct102,
  synthetic3000}.{json,md}`.
- `eval/synthesis-report.md` — this file.
- `fallback/` — `fallback-design.md`, `train-gate.js`,
  `gate-model.json`, `clean-big271k.js`, `drop-report.md` (+
  `drop-report.json`), `eval/fallback-report.md` (+ `baseline.json`,
  `with-gate.json`, `instinct102-phrasing.json`,
  `gate-diagnostics.json`, `eval-harness.js`, `eval-baseline.js`,
  `eval-with-gate.js`). `big271k-clean.jsonl` (33.6 MB) stays local.

## 9. Next steps (ordered, cheapest first)

1. **~20–30 owner-written `edit_plan` (follow-up) rows.** The hand set
   has none; this is the cheapest, most targeted fix for the 0/8 hole.
   Testable on the hand-CV without touching heldout.
2. **Grammar-generated rows for all 12 intents**, not just the 3
   missing ones; test on the hand-CV. The prototype's edge may come
   from broader grammar coverage.
3. **Ask the supervisor for the prototype's training recipe** (data
   mix, epochs, optimiser, any hand-row weighting). Its bias/weight
   scale is the clearest remaining unexplained difference.
4. **English + Franco training rows.** Pure English is 47/10,800
   synthetic + 0 hand; Franco is 0. v1's worst phrasing is English
   (50.0% vs baseline 89.5%) and Franco (40.0% vs 80.0%).
5. **Typo variants in training.** None exist; add deliberate typo
   variants (or verify the trigram features carry it alone).
6. **Re-evaluate the gate against v1** when a v2 lands (gate numbers
   here are vs the prototype only); or fold big271k into the main
   retrain as `other` examples, or a near-duplicate retrieval check.
7. **Do not ship v1 or the gate yet.** Keep the prototype until (1)
   lands and the hand-written numbers move.

## 10. Rules honoured

- Trained ONLY from `training-data/train/`. Heldout used for
  evaluation only — never trained on, tuned on, or deduped into.
  Thresholds were fixed on calibration data before any heldout run.
- big271k used ONLY for fallback/dialect work; 97 leaked/conflicting
  rows dropped, 0 residual collisions (verified with mie.js `norm()`).
- No paid API, no keys, no paid services. No Firestore rules or
  payments touched. Nothing pushed to masrguide or masrguide-admin.
- Nothing goes into the live app until the owner says so.
