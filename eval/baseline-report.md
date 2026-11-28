# MIE baseline — reproduction report (Worker A, 2026-11-28)

## Headline: baseline REPRODUCED exactly with the current (n) model

| Held-out set | README baseline | Reproduced (n model) | Match |
|---|---|---|---|
| Owner 41 (`mohamed-handlabeled-HELDOUT.csv`) | 75.6% all classes; 82% on the 33 that map | **31/41 = 75.6%**; **27/33 = 81.8% ≈ 82%** on the 33 | ✅ exact |
| Instinct 102 (`instinct-handtest-102-HELDOUT.csv`) | 90/102 | **90/102 = 88.2%** | ✅ exact |
| Synthetic 3,000 (`synthetic_augmented-15600-test.csv`) | 99.8% | **2995/3000 = 99.8%** | ✅ exact |

No baseline number failed to reproduce. All three were reproduced with the
**n model** (14 classes) using the harness method below — the old m model was
not needed, and (see §4) the on-disk m model cannot reproduce anything.

## Method

- Harness: `eval/harness.js` — `node harness.js --model <chunk-prefix|model.json>
  --csv <heldout.csv> --out <prefix>` (see its header for all flags; Worker B
  reuses it by passing a different `--model`).
- Loads `prototype/mie.js` (`Engine`, `norm`, `toks`, `featurize`, `DIM`, `hash`,
  `CAT_NAMES`, `hav`) and the data chunks `prototype/d.00–d.08` exactly as
  `prototype/index.html` does (fetch each chunk, strip trailing newline,
  concatenate, `JSON.parse`). Data verified: **617 places, 27 governorates**.
- Per row, fresh state: `E.extract(text)` → `E.classify(ent.masked)`, then the
  `chat()` rule `cl.p < 0.35 → 'other'`. No plan state, no follow-up override.
- Gold labels: owner CSVs mapped via FACTS.md (`trip_planning→plan_trip`,
  `directions→get_there`, `recommend_places`+`search_places→discover`,
  `compare_places→compare`, `greeting→greet_help`, `out_of_scope→other`,
  `follow_up→edit_plan`, `place_info→place_info`, `weather→weather`,
  `booking→booking`, `activities→activities`); Instinct 102 labels are already
  MIE intents. CSVs are parsed with a real quoted-field parser (18 synthetic
  rows and 1 Instinct row contain quoted commas; naive `cut -d,` miscounts them).
- Held-out files were read only, never trained/tuned on. No paid APIs/keys.
  Nothing touched in `masrguide/` or `masrguide-admin/`.

## 1. Owner 41 — n model: 31/41 = 75.6%

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| activities | 4 | 1 | 100.0% | 25.0% | 40.0% |
| booking | 4 | 3 | 100.0% | 75.0% | 85.7% |
| compare | 4 | 2 | 100.0% | 50.0% | 66.7% |
| discover | 7 | 6 | 66.7% | 85.7% | 75.0% |
| get_there | 4 | 4 | 66.7% | 100.0% | 80.0% |
| greet_help | 3 | 3 | 75.0% | 100.0% | 85.7% |
| other | 4 | 3 | 60.0% | 75.0% | 66.7% |
| place_info | 4 | 3 | 100.0% | 75.0% | 85.7% |
| plan_trip | 3 | 3 | 100.0% | 100.0% | 100.0% |
| weather | 4 | 3 | 75.0% | 75.0% | 75.0% |

Confusion (gold → predicted): activities → discover 2, weather 1; booking →
other 1; compare → edit_plan 1, get_there 1; discover → get_there 1; other →
greet_help 1; place_info → discover 1; weather → other 1.

All 10 errors (n model): «فين ممكن أروح أغير جو؟» discover→get_there (0.77);
«هو فيه باركينج عند المكان؟» place_info→discover (0.50); «احجزلي طاولة في مطعم
بكرة» booking→other (0.58); «فيه غطس في شرم الشيخ؟» activities→weather (0.43);
«إيه اللي ممكن أعمله في الأقصر؟» activities→discover (0.75); «فيه أماكن
للتسلق؟» activities→discover (0.96); «أختار ده ولا المكان التاني؟»
compare→edit_plan (0.60); «أروح أنهي واحد لو معايا أطفال؟» compare→get_there
(0.70); «هتمطر النهارده ولا لأ؟» weather→other (0.44); «هو إنت مين؟»
other→greet_help (0.96).

Weakest: **activities recall 25% (1/4)** and **compare recall 50% (2/4)** —
the two smallest, most confusable intents on this set. Note «هو إنت مين؟»
(gold other) is confidently greet_help (0.96) — a genuine label-boundary case,
not a model bug.

## 2. Instinct 102 — n model: 90/102 = 88.2%

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| budget | 6 | 6 | 100.0% | 100.0% | 100.0% |
| compare | 7 | 7 | 100.0% | 100.0% | 100.0% |
| discover | 13 | 11 | 73.3% | 84.6% | 78.6% |
| edit_plan | 8 | 8 | 100.0% | 100.0% | 100.0% |
| food | 8 | 6 | 66.7% | 75.0% | 70.6% |
| get_there | 12 | 11 | 100.0% | 91.7% | 95.7% |
| greet_help | 6 | 5 | 100.0% | 83.3% | 90.9% |
| nearby_help | 5 | 4 | 100.0% | 80.0% | 88.9% |
| other | 9 | 6 | 75.0% | 66.7% | 70.6% |
| place_info | 8 | 6 | 85.7% | 75.0% | 80.0% |
| plan_trip | 16 | 16 | 100.0% | 100.0% | 100.0% |
| weather | 4 | 4 | 80.0% | 100.0% | 88.9% |

Confusion: discover → activities 1, weather 1; food → discover 2; get_there →
food 1; greet_help → other 1; nearby_help → food 1; other → place_info 1,
discover 1, food 1; place_info → discover 1, other 1.

All 12 errors: «وريني حاجات مجانية اعملها في اسوان» discover→activities
(0.92); «فين اركن عربيتي جنب المتحف المصري» get_there→food (0.55); «any good
seafood restaurants in Alexandria» food→discover (0.83); «مطاعم كويسة في
الاقصر» food→discover (0.91); «ايه اللي يتشاف في دير سانت كاترين»
place_info→discover (0.71); «how long does the pyramids visit take»
place_info→other — raw place_info p=0.327, flipped to other by the p<0.35
rule (the only row in any set where the threshold rule changes the outcome);
«محتاج دكتور جنب المتحف المصري» nearby_help→food (0.49); «what can you help
me with» greet_help→other (0.94); «who is the best football player»
other→place_info (0.39); «احجزلي فندق في الغردقة وادفع» other→discover (0.35);
«ازاي اعمل كشري في البيت» other→food (0.70); «ya3ni a3mel eh fi aswan»
discover→weather (0.55).

Pattern: **food ↔ discover** is the main confusion (4 of 12 errors), plus
other/greet_help boundary cases. plan_trip, budget, compare, edit_plan are
perfect (16/16, 6/6, 7/7, 8/8).

## 3. Synthetic 3,000 — n model: 2995/3000 = 99.8%

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| activities | 250 | 250 | 100.0% | 100.0% | 100.0% |
| booking | 250 | 250 | 100.0% | 100.0% | 100.0% |
| compare | 250 | 250 | 100.0% | 100.0% | 100.0% |
| discover | 500 | 500 | 99.8% | 100.0% | 99.9% |
| edit_plan | 250 | 249 | 100.0% | 99.6% | 99.8% |
| get_there | 250 | 250 | 100.0% | 100.0% | 100.0% |
| greet_help | 250 | 250 | 99.6% | 100.0% | 99.8% |
| other | 250 | 246 | 100.0% | 98.4% | 99.2% |
| place_info | 250 | 250 | 99.2% | 100.0% | 99.6% |
| plan_trip | 250 | 250 | 99.6% | 100.0% | 99.8% |
| weather | 250 | 250 | 100.0% | 100.0% | 100.0% |

All 5 errors: «Create a workout plan» other→plan_trip (0.65); «What's the
price of gold?» other→place_info (0.45); «والأماكن الهادية؟»
edit_plan→discover (0.94); «إيه معنى كلمة opportunity؟» other→place_info
(0.50); «Help me prepare for an exam» other→greet_help (0.76). As the README
says, this is synthetic and optimistic — 4 of the 5 errors are gold `other`
(out-of-scope phrasings the synthetic generator barely covers).

## 4. The "33 that map" question — ANSWERED

**The 8 rows are exactly the 4 `booking` + 4 `activities` rows** — the two
owner-schema labels that the 12-class m model has no class for. The other 33
rows are the 10 remaining owner labels, which map onto the m model's 12
classes.

The exact 8 rows (CSV lines 17–20 and 24–27 of
`training-data/heldout/mohamed-handlabeled-HELDOUT.csv`):

| line | text | gold (owner) | n-model prediction (p) | correct? |
|---|---|---|---|---|
| 17 | احجزلي طاولة في مطعم بكرة | booking | other (0.58) | ✗ |
| 18 | عايز أحجز تذاكر دخول للمتحف | booking | booking (0.99) | ✓ |
| 19 | عايز ألغي الحجز اللي عملته | booking | booking (0.99) | ✓ |
| 20 | الحجز بيكون من الموقع ولا من هناك؟ | booking | booking (0.53) | ✓ |
| 24 | إيه الأنشطة اللي ممكن نعملها في دهب؟ | activities | activities (1.00) | ✓ |
| 25 | فيه غطس في شرم الشيخ؟ | activities | weather (0.43) | ✗ |
| 26 | إيه اللي ممكن أعمله في الأقصر؟ | activities | discover (0.75) | ✗ |
| 27 | فيه أماكن للتسلق؟ | activities | discover (0.96) | ✗ |

**The hypothesis that the baseline was computed with the m model is NOT
needed — and the n model alone explains both README numbers.** With the n
model, the 33 non-booking/activities rows score **27/33 = 81.8% ≈ 82%**, and
the full 41 score 31/41 = 75.6%. Both README figures (75.6% and 82%) are
reproduced by the current 14-class model. The "33 that map" is simply the
owner-41 subset whose gold labels exist in the 12-class schema; it says
nothing about which model produced the baseline. (4 of the 8 booking/
activities rows are in fact correct under the n model, which is why 75.6% >
27/41 = 65.9%.)

## 5. The m model: does NOT load as shipped; the on-disk file is a splice

- **Loading:** concatenating `m.00–m.10` exactly as `index.html` does fails:
  `Unexpected number in JSON at position 150001`. The seam is
  `...,"655":-0.18,"656":` + `019":-0.16,...` → `"656":019"` — invalid JSON.
  The n chunks load cleanly the same way.
- **Forensics:** `m.01–m.10` are **byte-identical** to `n.01–n.10`. Only `m.00`
  differs: it carries a genuine 12-class header (classes without
  booking/activities, `b` of 12 values) and the first ~2.5 W rows of a different
  training run. After repair, `m W[3..14] == n W[2..13]` exactly, and W[2] is
  a splice of two different rows. So the on-disk m file is **not a coherent
  12-class model** — it is a 12-class prefix grafted onto the n model's tail
  (most likely a copy/chunking error when the files were staged, not a real
  training artifact).
- **Repair:** `eval/repair-m-model.js` inserts `0,"11` at byte 150000, giving
  `...,"656":0,"11019":-0.16,"11021":...` — the only reconstruction consistent
  with the evidence (W keys strictly ascending everywhere, all hash buckets <
  32768, shared tail's next key 11021). The value of key `656` itself is
  unrecoverable and set to 0 (one weight, negligible). Output:
  `eval/m-repaired.json` (12 classes, b=12, W rows=15 — the extra rows are
  ignored by `classify()`, which only reads `W[0..11]`).
- **Repaired-m results (indicative only — the file is corrupt, see above):**
  owner 41: **5/41 = 12.2%** (5/33 = 15.2% on mappable rows); Instinct 102:
  **26/102 = 25.5%**; synthetic 3,000: **328/3000 = 10.9%** (328/2500 = 13.1%
  mappable). It does **not** reproduce the 82% figure — refuting the
  hypothesis for the on-disk file. The confusion tables prove the splice:
  whole classes shift by one (e.g. synthetic gold compare → get_there 250/250,
  gold get_there → food 250/250, gold place_info → nearby_help 250/250, gold
  greet_help → other 250/250, gold discover → compare 499/500), because
  m W[3..11] are n's W[2..10] sitting under the wrong class names. Only
  plan_trip (16/16 Instinct, 184/250 synthetic) survives, since classes 0–1
  use the genuine 12-class rows.
- **Consequence:** there is no usable on-disk copy of the original 12-class
  model. If anyone needs its true numbers, it must be retrained or recovered
  from another source — the shipped m chunks cannot supply them. Do not use
  `m-repaired.json` as a model for anything except demonstrating the corruption.

## Deliverables (all in `~/workspace/mie-training/eval/`)

- `harness.js` — reusable evaluation harness (model path + CSV path as
  arguments; `--model` accepts a chunk prefix or a single `.json` model file).
- `repair-m-model.js` — documents the m-model forensics and writes the
  repaired file; `m-repaired.json` — the repaired m model (corrupt, see §5).
- `baseline-report.md` — this file.
- `baseline-owner41.json`, `baseline-instinct102.json`,
  `baseline-synthetic3000.json` — n-model per-row results (`text`, `gold`,
  `predicted`, `p`, `correct`, plus `masked`, `rawIntent`, `rawGold`).
- `baseline-owner41-m.json`, `baseline-instinct102-m.json`,
  `baseline-synthetic3000-m.json` (+ `.md` each) — repaired-m-model runs.
- Per-set `.md` tables alongside each `.json` (same content as the tables
  above, plus the m-model's "mappable rows only" sub-tables).

## Notes for Worker B (retrained model)

- Run the same harness with `--model <your-model.json or chunk prefix>`; the
  per-intent tables are directly comparable. The bar to beat on held-out:
  owner 41: 31/41, Instinct 102: 90/102, synthetic 3,000: 2995/3000.
- Headroom is concentrated in: activities (owner recall 25%), compare (50%),
  food↔discover confusion on Instinct, and gold-`other` robustness (4 of the
  5 synthetic errors; «هو إنت مين؟» and «what can you help me with» are
  label-boundary cases worth deciding deliberately, not just by threshold).
- The p<0.35 rule changed exactly one row in 3,143 («how long does the
  pyramids visit take», place_info 0.327 → other). Tuning the threshold is a
  legitimate lever — report it if you touch it.
- Note: a second harness (`eval_model.js`, Worker B's) appeared in this
  directory during this run; it was not created or used by Worker A.
