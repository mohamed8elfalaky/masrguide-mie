# Evaluation plan (held-out, honest)

## The test set

- Written by the **supervisor**, by hand, independent of training data.
- Covers the intents the owner named: plan a trip, search places, compare
  places, family trip with restaurants + transport, edit a day ("change day 2
  and make it cheaper"), costs/budget, hours/prices.
- Phrasings span Egyptian Arabic, MSA, English, mixed, Franco-Arabic, typos.

## Held-out rule

The test set uses **phrasings and templates NOT seen in training**. The
training pipeline must never read `eval/` — the test set is loaded only by
the evaluation runner.

## What is measured

- **Per-intent accuracy** (not one blended number): intent, constraints
  (budget/days/governorate/group), retrieval (right place in top 3),
  cost computation (exact vs the corpus), and label correctness
  (verified / estimate / unknown — a guessed fact labelled "verified"
  is a failure, not a pass).
- Failures are **listed with the exact phrasing**, not hidden in an average.

## The bar

No number is claimed until the supervisor has run the evaluation himself.
A model is "done" only when he says so after running it.
