# Fallback design — Worker C (2026-11-28)

## What was built

One concrete approach, implemented end to end: **a separate binary
out-of-scope gate in front of the prototype n-model classifier**, with a
grey zone. The main classifier is untouched; big271k is used ONLY for the
gate (fallback + dialect robustness), never for any in-domain intent.

## The gate

- **Model:** logistic regression, P(out-of-scope), over the SAME hashed
  features the intent classifier sees — `MIE.featurize` on
  `extract(text).masked` (unigrams, bigrams, char 3–4-grams, DIM 1<<15,
  L2-normalised). Same input, same feature space, so the gate judges
  exactly what the classifier judges.
- **Training data (train/ + cleaned big271k only):**
  - Positive (y=1): dialect-balanced sample of cleaned big271k
    `out_of_scope` rows — **2,000 per dialect × 7 dialects = 14,000**
    (egy/en/gulf/levant/maghreb/iraqi/sudanese). Dialect balance is the
    point: the raw file is 44% Egyptian, so an unstratified sample would
    teach the gate mostly Egyptian OOS phrasing.
  - Negative (y=0): all train/ rows whose MIE intent ≠ `other` —
    synthetic train 9,900 + owner train 114 = **10,014**.
  - train/ `other` rows are EXCLUDED from gate training: they are already
    handled by the classifier's own `other` class, and labelling them
    in-domain would teach the gate that OOS-looking text is in-domain.
  - `unsure` rows (51,493) are NEVER trained on: the label is ambiguous
    (many read as short in-domain requests, e.g. levant "بدي غير جو").
    They are used only as a calibration diagnostic.
- **Training:** plain SGD, 10 epochs, lr 0.8, L2 1e-5, seed 20261128.
  Final train loss 0.0026, 22,855 non-zero weights. Saved as
  `gate-model.json` (`{b, W}` + thresholds + calibration summary).
- **Inference rule (two thresholds + grey zone):**
  - gate g ≥ 0.6 → `other` (gate confident: out of scope)
  - gate g ≤ 0.3 → classifier rule (gate confident: in domain)
  - else → classifier rule with stricter threshold 0.5 instead of 0.35
  - Base classifier threshold stays 0.35 (the `chat()` default).

## How the thresholds were chosen (calibration only, never heldout)

Calibration sets, disjoint from gate training:
- in-domain: validation 1,650 rows (MIE intent ≠ `other`)
- OOS: 500/dialect cleaned big271k `out_of_scope` rows = 3,500

On calibration the two synthetic distributions separate almost perfectly
(gate score: in-domain p90 = 0.004, OOS p10 = 0.995). Every grid point
lo ∈ {0.2, 0.3, 0.4} × hi = 0.6 × grey-threshold ∈ {0.45, 0.5, 0.6}
tied at total accuracy 0.9998 (in-domain 0.9994, OOS 1.0000), vs 0.8103
for the no-gate baseline at T=0.35. The shipped thresholds
(lo=0.3, hi=0.6, grey=0.5) are the **centre of that tied plateau**
(max-margin choice), not the grid-sort first entry.

`unsure` diagnostic (700 rows, 100/dialect): gate scores p10 0.36 /
median 0.95 / p90 1.00, mean 0.83 — most `unsure` rows score as OOS, i.e.
the gate treats ambiguous short prompts as fallback material, which is
the safe direction for a fallback (ask a clarifying question rather than
act on a guess). This was checked, not optimised.

A plain-threshold control was also calibrated: raising the classifier
threshold alone (no gate) to 0.70 lifts calibration total to 0.9548
(OOS 0.934, in-domain 0.9988). The gate beats that on calibration
(0.9998) — which is why the gate, not the threshold raise, was the
implemented approach.

## Reproduce

```
node clean-big271k.js     # -> big271k-clean.jsonl (271,502), drop-report.json
node train-gate.js        # -> gate-model.json (trains gate, calibrates thresholds)
node eval-baseline.js     # -> eval/baseline.json (prototype n-model, T=0.35)
node eval-with-gate.js    # -> eval/with-gate.json, eval/instinct102-phrasing.json,
                          #    eval/gate-diagnostics.json (heldout evaluation only)
```

All scripts live in `~/workspace/mie-training/fallback/`. No paid API,
no keys, nothing written to heldout/, masrguide/, or the live app.

## What the heldout measurement showed — DO NOT SHIP AS-IS

The gate passes on synthetic heldout but **fails its acceptance
criterion on hand-written heldout** (full numbers in
`eval/fallback-report.md`):

- Instinct 102: overall 88.2% → **75.5%**; in-domain 90.3% → **74.2%**
  (other improves 66.7% → 88.9%, but 16 in-domain rows are wrongly
  forced to `other`, many with classifier confidence 0.90–1.00).
- Owner 41: 75.6% → 78.0% (other 3/4 → 4/4, in-domain unchanged).
- Synthetic 3,000: 99.83% → 99.97% (other 246/250 → 250/250).

**Root cause (diagnosed, not guessed):** the gate separates the two
*synthetic* distributions, not OOS semantics. big271k OOS rows and
synthetic train rows are both template-generated and trivially separable
(calibration: in-domain p90 0.004 vs OOS p10 0.995). The gate learned
synthetic artefacts — short generic phrasing, "please" fillers, absence
of template domain tokens — so short generic hand-written in-domain
queries score as OOS: "I have 3000 EGP and two days. Plan a trip for me
and my friends." (g=0.99, classifier p=1.00 plan_trip), "is the Citadel
worth visiting" (g=0.92), "i need a pharmacy near the Citadel" (g=0.97),
"estimate the total expenses please" (g=1.00). Worst hit: English
in-domain rows (27/29 → 19/29); Franco 8/10 → 6/10; Egyptian 29/33 →
26/33; MSA 20/21 → 18/21.

The plain-threshold control fails the same way on hand-written data
(owner 41: 75.6% → 61.0% at T=0.70 — hand-written in-domain rows often
carry classifier confidence 0.35–0.70 while still being right). The
0.35 default is well chosen for hand-written text.

## Recommended next step (for the coordinator / Worker B)

Do not ship this gate. The mechanism works (it fixes `other` on all
three sets); the training distribution and the operating point are
wrong. Fix path, in order:

1. **Retrain the gate with hand-written negatives.** The 114 owner-train
   in-domain rows are too few for a 32k-dim model — collect (or have the
   supervisor write) a hand-written in-domain calibration/training set,
   and re-calibrate thresholds on hand-written data, not synthetic
   calibration. Synthetic calibration cannot see this failure mode.
2. **Or fold big271k into the main retrain instead:** add a
   dialect-balanced big271k sample to the classifier's `other` class
   (Worker B's lane) with class balancing, so the OOS boundary is learned
   jointly with the in-domain classes rather than by a second model
   trained on a different distribution.
3. **Or constrain the gate to near-duplicates:** a retrieval check
   (e.g. trigram-Jaccard vs cleaned big271k OOS rows, high threshold)
   only fires on near-duplicates of known OOS phrases and by
   construction cannot kill "is the Citadel worth visiting". Untested
   here; needs its own calibration + heldout run.
4. Keep the cleaned file and drop report — the cleaning is verified and
   stands regardless of which fallback design is adopted.
