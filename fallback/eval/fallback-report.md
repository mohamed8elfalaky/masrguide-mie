# Fallback evaluation report — Worker C (2026-11-28)

## Setup

- **Model evaluated:** prototype n-model (14 classes), loaded from
  `prototype/n.00–n.10` — Worker B's retrained `training/model-v1.json`
  did not exist yet, so the prototype model is the baseline throughout.
  (Checked: no `~/workspace/mie-training/training/` directory.)
- **Protocol (FACTS):** fresh state per row, `ent = extract(text)`,
  `cl = classify(ent.masked)`, pred = `cl.p < T ? 'other' : cl.intent`.
  Heldout is evaluation only — thresholds were fixed on calibration data
  (validation 1,650 in-domain + 3,500 OOS) before any heldout run, and no
  threshold was re-picked after seeing heldout results.
- **Arms:**
  - **A — baseline:** T=0.35 (the `chat()` default), no gate.
  - **B — plain-threshold control:** T=0.70 (best plain threshold on
    calibration), no gate.
  - **C — gate (the implemented fallback):** gate + grey zone
    (lo=0.3, hi=0.6, grey threshold 0.5), base T=0.35.
- **Reproduction:** `eval-baseline.js`, `eval-with-gate.js`;
  raw JSON: `eval/baseline.json`, `eval/with-gate.json`,
  `eval/instinct102-phrasing.json`, `eval/gate-diagnostics.json`.

## Headline numbers

| set | n | A baseline acc | B T=0.70 acc | C gate acc |
|---|---:|---:|---:|---:|
| Owner 41 | 41 | 75.6% (31/41) | 61.0% (25/41) | **78.0% (32/41)** |
| Instinct 102 | 102 | **88.2% (90/102)** | 87.3% (89/102) | 75.5% (77/102) |
| Synthetic 3,000 | 3,000 | 99.83% (2,995) | 99.90% (2,997) | **99.97% (2,999)** |

| set | `other` acc: A → B → C | in-domain acc: A → B → C |
|---|---|---|
| Owner 41 (other n=4, in-domain n=37) | 75.0% → 75.0% → **100%** | 75.7% → 59.5% → **75.7%** |
| Instinct 102 (other n=9, in-domain n=93) | 66.7% → 88.9% → **88.9%** | 90.3% → 87.1% → **74.2%** |
| Synthetic 3,000 (other n=250, in-domain n=2,750) | 98.4% → 99.6% → **100%** | 99.96% → 99.93% → **99.96%** |

**Verdict: the acceptance criterion is NOT met.** `other` accuracy
improves on all three sets, but in-domain accuracy drops sharply on the
hand-written Instinct set (90.3% → 74.2%). The gate must not ship in
this form. Baseline A also reproduces the README baselines exactly
(owner 41: 75.6%; Instinct 102: 90/102; synthetic: 99.8%), which
validates the harness — including that booking/activities DO map under
the 14-class n-model (booking 3/4, activities 1/4 on owner 41), so the
"8 rows don't map" hypothesis in FACTS.md is not the explanation for
the 75.6%.

## Per-intent accuracy (correct / n)

### Owner 41

| intent | A baseline | B T=0.70 | C gate |
|---|---:|---:|---:|
| activities | 1/4 | 1/4 | 1/4 |
| booking | 3/4 | 2/4 | 3/4 |
| compare | 2/4 | 2/4 | 2/4 |
| discover | 6/7 | 4/7 | 6/7 |
| get_there | 4/4 | 3/4 | 4/4 |
| greet_help | 3/3 | 3/3 | 3/3 |
| other | 3/4 | 3/4 | 4/4 |
| place_info | 3/4 | 2/4 | 3/4 |
| plan_trip | 3/3 | 2/3 | 3/3 |
| weather | 3/4 | 3/4 | 3/4 |

### Instinct 102

| intent | A baseline | B T=0.70 | C gate |
|---|---:|---:|---:|
| budget | 6/6 | 6/6 | **2/6** |
| compare | 7/7 | 7/7 | 7/7 |
| discover | 11/13 | 10/13 | 11/13 |
| edit_plan | 8/8 | 7/8 | **4/8** |
| food | 6/8 | 6/8 | 5/8 |
| get_there | 11/12 | 11/12 | 11/12 |
| greet_help | 5/6 | 4/6 | 4/6 |
| nearby_help | 4/5 | 4/5 | 3/5 |
| other | 6/9 | 8/9 | 8/9 |
| place_info | 6/8 | 6/8 | **4/8** |
| plan_trip | 16/16 | 16/16 | 14/16 |
| weather | 4/4 | 4/4 | 4/4 |

The gate's damage concentrates in budget (6/6 → 2/6), edit_plan
(8/8 → 4/8) and place_info (6/8 → 4/8) — the intents whose
hand-written phrasing is shortest and most generic.

### Synthetic 3,000

| intent | A baseline | B T=0.70 | C gate |
|---|---:|---:|---:|
| activities / booking / compare / discover / get_there / greet_help / place_info / plan_trip / weather | 250/250 each (discover 500/500) | same, except greet_help 249/250 | 250/250 each (discover 500/500) |
| edit_plan | 249/250 | 249/250 | 249/250 |
| other | 246/250 | 249/250 | **250/250** |

The single remaining gate error is a pre-existing classifier error
("والأماكن الهادية؟" edit_plan → discover, p=0.94).

## Instinct 102 phrasing-type breakdown

Heuristic tagger (see `eval/instinct102-phrasing.json`): Arabic text
with Egyptian markers → egyptian; Arabic without → msa; Latin with
Franco markers (3/7 digits, ya3ni/a3mel/3ayez…) → franco; other Latin →
english; both scripts → mixed (none in this set).

| phrasing | n | A baseline | B T=0.70 | C gate | C gate in-domain only |
|---|---:|---:|---:|---:|---:|
| egyptian | 38 | 32/38 (other 3/5) | 32/38 (other 4/5) | 30/38 (other 4/5) | 26/33 |
| english | 33 | 30/33 (other 3/4) | 29/33 (other 4/4) | 23/33 (other 4/4) | **19/29** |
| franco | 10 | 8/10 | 8/10 | 6/10 | 6/10 |
| msa | 21 | 20/21 | 20/21 | 18/21 | 18/21 |

The gate's in-domain damage is worst on English hand-written rows
(27/29 → 19/29) — short generic English questions are exactly the
shape big271k's synthetic OOS rows take. Dialect robustness, as
implemented, does not transfer: the gate was balanced across big271k's
7 dialects, but the failure is hand-written vs synthetic, not
dialect vs dialect.

## What the gate fixed vs broke (Instinct 102)

Fixed (baseline wrong → gate right): 2 of the 3 `other` misses —
"who is the best football player" (classifier: place_info, p=0.39) and
"ازاي اعمل كشري في البيت" (classifier: food, p=0.70). Not fixed:
"احجزلي فندق في الغردقة وادفع" (gate score 0.00 — no OOS signal).

Broke (baseline right → gate wrong): 16 in-domain rows forced to
`other` with gate ≥ 0.6, including classifier confidence 0.90–1.00:
"I have 3000 EGP and two days. Plan a trip for me and my friends."
(g=0.99, p=1.00), "estimate the total expenses please" (g=1.00),
"is the Citadel worth visiting" (g=0.92), "i need a pharmacy near the
Citadel" (g=0.97), "how long does the pyramids visit take" (g=0.99),
"Change the second day and reduce the cost" (g=0.99).

Gate-score diagnostics on heldout (`eval/gate-diagnostics.json`):
in-domain rows with gate ≥ 0.6 — owner 41: 1/37; Instinct 102: 16/93;
synthetic: 0/2,750. `other` rows with gate ≥ 0.6 — owner 4: 2/4;
Instinct 9: 8/9; synthetic 250: 71/250 (the rest are caught by the
classifier itself). The gate is a reliable OOS detector on synthetic
text and an unreliable one on hand-written text.

## Calibration (for context — not heldout)

On calibration (validation 1,650 in-domain + 3,500 OOS, disjoint from
gate training): no-gate baseline 81.0% total (in-domain 99.9%, OOS
72.1%); plain T=0.70: 95.5% (OOS 93.4%); gate: **99.98%** (in-domain
99.9%, OOS 100%). The calibration numbers are the trap: synthetic
in-domain and synthetic OOS separate almost perfectly (gate score
in-domain p90 = 0.004, OOS p10 = 0.995), so any threshold chosen there
looks excellent and transfers badly to hand-written text. The 0.35
default, by contrast, is well chosen for hand-written rows — owner-41
in-domain accuracy collapses to 59.5% at T=0.70 because correct
hand-written predictions often carry p in 0.35–0.70.

## Conclusion

- Cleaning: verified, stands (271,502 rows, 97 dropped, 0 residual
  collisions).
- Fallback gate: implemented and measured; improves `other` everywhere
  but regresses in-domain accuracy on hand-written heldout — **do not
  ship**. Next step is in `fallback-design.md`: retrain/recalibrate on
  hand-written data, or fold big271k into the main retrain as `other`
  examples, or a near-duplicate retrieval check.
