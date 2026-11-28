# Corpus

Versioned JSON corpus for the MasrGuide Intelligence Engine.

## Layout

- `schema.json` — the record schema (source URL, license, fetched date,
  record id, verified flag on every record).
- `sources.yaml` — the source registry: what may be fetched, under which
  license, and the robots.txt / terms check per source.
- `verified-core/` — our own 617 places + 464 services, `verified: true`.
  Built by `../tools/convert-verified-core.py` from the live `data-v2.json`.
- `sources/` — one fetcher per public source (none yet in v0.1).
- `corpus.json` — the built corpus (generated; do not edit by hand).

## Build

```bash
python3 ../tools/build-corpus.py --out corpus.json
```

The build prints the corpus size **by source** and **by verified flag**.
Rebuilds drop records a source no longer returns.

## Current size (v0.1)

- masrguide-core: 617 places + 464 services = 1,081 records, all verified.
- Scraped sources: 0 (fetchers planned, not built yet).
