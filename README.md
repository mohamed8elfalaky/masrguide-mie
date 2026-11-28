# MasrGuide Intelligence Engine (MIE) — V4

A real AI core for MasrGuide, trained by us on Egypt tourism data, running **free**:
no paid API, no keys in the frontend, no paid services, no account needed at any point.

> **Hard rules**
> - Nothing from this repo goes into the MasrGuide app until the owner says so.
>   Nothing goes live without his OK.
> - Never change Firestore rules or payments from here.
> - The engine **never invents** coordinates, prices, hours, routes or travel times.
>   Every fact is labelled **verified** (from a cited source), **estimate**, or **unknown**.
> - Every record keeps its **source URL, license, fetched date and record id**.
> - If a step needs an account or a key, stop and tell the supervisor — do not proceed.

## Goal

Understand any phrasing — Egyptian Arabic, MSA, English, mixed, typos — and plan
trips from **real data**. Examples:

- "I have 3000 EGP and two days, plan a trip for me and my friends"
- "historical places in Alexandria"
- "compare Siwa and Fayoum for 3 days"
- "family trip with restaurants and transportation"
- "change day 2 and make it cheaper"

The engine must: extract intent and constraints, search real data, compare,
compute cost, optimise the route, build an itinerary, explain it, and let the
user edit it.

## Architecture

```
corpus/      versioned JSON corpus + build script (tools/build-corpus.py)
  verified-core/   our own 617 places + 464 services — the verified core
  sources/         one file per public source (wikipedia, wikidata, osm, ministry)
index/       knowledge index: structured fields, keyword index, geo index
             (embeddings only if they run free in the browser or offline)
training/    training pipeline + trained models:
             intent classifier, entity/constraint extractor, retrieval ranker
eval/        held-out test set (phrasings/templates NOT seen in training)
             + measured accuracy, reported honestly per intent
prototype/   the supervisor's working Node prototype (hand-off point, see its README)
```

## Data scope (owner's correction)

Train on **all public Egypt tourism data we may legally use**:

- Wikipedia and Wikidata
- OpenStreetMap (ODbL)
- Government and ministry open pages
- Other sites **only where robots.txt and terms allow**

No login-gated scraping, no paid sources. Our own 617 places (live `data-v2.js`
in repo `masrguide`) are the **verified core**. Everything scraped is marked
`verified: false` until cross-checked. Per record: source URL, license,
fetched date. Corpus size is reported **by source** (see `corpus/README.md`).

## Roles

- **Muse:** corpus collection pipeline (all 27 governorates), knowledge index
  build, training pipeline + trained models, held-out evaluation.
- **Supervisor:** the working Node prototype (normaliser, gazetteer, intent
  classifier training, name-lookup ranker, tools, answer templates) and the
  independent hand-made test set; runs the evaluation himself. **Nothing is
  "done" until he has run it.**

## Training data

Must include broad paraphrases: Egyptian Arabic, MSA, English, Franco-Arabic,
typos. Held-out evaluation uses phrasings and templates **not seen in
training**; accuracy is reported honestly per intent. Do not claim anything
without running it.

## Status

- **v0.1 (this commit):** repo scaffold + verified core seeded (617 places,
  464 services, `verified: true`) + corpus schema + sources registry +
  build-script skeleton + prototype hand-off point.
- Next: corpus fetchers (Wikipedia/Wikidata/OSM/ministry), then the index,
  then training on the supervisor's prototype, then held-out evaluation.

## Build the corpus

```bash
python3 tools/build-corpus.py --out corpus/corpus.json
```

Reads `corpus/verified-core/` (always) plus every enabled fetcher in
`corpus/sources/`, dedupes by stable id, drops records deleted from a source
on rebuild, and writes a versioned `corpus.json` with a per-source report.

## License of this repo

Code: MIT. Data: per-record license (see each record's `license` field).
The verified core is our own compilation from cited public sources.
