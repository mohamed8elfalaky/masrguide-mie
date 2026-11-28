# Held-out evaluation

This folder holds the **independent hand-made test set**, written by the
supervisor. It is the only thing that decides whether a model is good.

## Rules

- The test set is written by hand, independent of training data.
- It uses phrasings and templates **NOT seen in training**.
- The training pipeline must **never** read this folder. The evaluation
  runner is the only thing that loads it.
- Accuracy is reported **honestly per intent**. Failures are listed with
  the exact phrasing.

## Layout (once the test set arrives)

- `test-set.json` — the cases: `{id, text, lang, intent, constraints, expected}`
- `run-eval.py` — runs a model against the set and prints per-intent accuracy
- `results/` — one dated report per run (never overwrite; append)

## Status

Empty for now (v0.1). The supervisor writes the test set and hands it over
with the prototype. Nothing is "done" until he has run it.
