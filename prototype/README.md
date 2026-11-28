# Prototype hand-off (supervisor's working Node prototype)

The supervisor already has a working prototype in Node. It lives here once he
hands it over. **Nothing in this folder is "done" until he has run it.**

## What the prototype contains (his words)

- normaliser (Egyptian Arabic / MSA / English, diacritics, hamzas, typos)
- gazetteer built from the data
- intent classifier training
- name-lookup ranker
- tools: search, compare, access/costs, restaurants, budget, planner, edit
- Arabic/English answer templates with verified / estimate / unknown labels

## How to hand it over

Drop the prototype into `prototype/src/` (or a subfolder named by version),
keeping its own README. Do **not** reformat it — it is his code, verified by
him. Add a one-line entry in `prototype/HANDOFF.md` with the date, the
version, and what changed.

## Rules for this folder

- No paid API, no keys, no paid services. If the prototype ever needs a key,
  stop and tell the supervisor — the prototype must run free, offline.
- The prototype reads the corpus from `../corpus/corpus.json` (built by
  `tools/build-corpus.py`). It never reads the live app's files directly.
- The prototype's answers must keep the verified / estimate / unknown labels
  on every fact, with source URL + record id on every verified fact.
- The independent hand-made test set lives in `../eval/` and is written by
  the supervisor — the prototype must never train on it.
