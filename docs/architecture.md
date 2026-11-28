# MIE architecture (v0.1 — scaffold)

## Pipeline

```
public sources ──► corpus/ ──► index/ ──► training/ ──► eval/
(Wikipedia,        versioned      keyword +      intent,       held-out
 Wikidata,        JSON + build    geo index      entity,       test set,
 OSM, ministry)   script          (+ free        ranker        per-intent
                                  embeddings                   accuracy
                                  if offline)
```

## 1. Corpus (`corpus/`)

- `verified-core/` — our own 617 places + 464 services, `verified: true`.
  Built by `tools/convert-verified-core.py` from the live `data-v2.json`.
- `sources/` — one fetcher per public source (none yet; see `sources.yaml`).
  Each fetcher records source URL, license, fetched date per record and
  marks scraped records `verified: false` until cross-checked.
- `build-corpus.py` — merges core + fetchers, dedupes by stable id,
  **drops records a source no longer returns** on rebuild, writes a
  versioned `corpus.json` + per-source report.

## 2. Index (`index/`)

- Structured fields (governorate, category, price, hours, coordinates).
- Keyword index (Arabic + English, normalised: diacritics, hamzas, ة/ه, ي/ى,
  Franco-Arabic, typos).
- Geo index (haversine, governorate + radius queries).
- Embeddings **only if they run free in the browser or offline**
  (e.g. a small local model or TF-IDF baseline first). No paid embedding API.

## 3. Training (`training/`)

- Intent classifier (plan / search / compare / edit / costs / ...).
- Entity / constraint extractor (budget, days, governorate, group type,
  interests, dates).
- Retrieval ranker (name-lookup + keyword + geo + price signals).
- Training data: broad paraphrases — Egyptian, MSA, English, Franco-Arabic,
  typos. Built on the supervisor's prototype (see `prototype/README.md`).

## 4. Evaluation (`eval/`)

- Independent hand-made test set, written by the supervisor.
- Held-out: phrasings and templates **not seen in training**.
- Accuracy reported honestly **per intent**; failures listed, not hidden.

## 5. App integration — NOT in this repo, NOT now

Nothing from MIE goes into the MasrGuide app until the owner says so.
When it does, it will be a separate, reviewed step — never a silent merge.
