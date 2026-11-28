# Data scope and legal rules (owner's correction)

Train on **all public Egypt tourism data we may legally use**.

## Allowed

| Source | License | Notes |
|---|---|---|
| Wikipedia (en + ar) | CC BY-SA 4.0 | Article text + infobox; Action API / dumps; rate limits respected |
| Wikidata | CC0 | SPARQL; P625 coordinates; cite the Q-id anyway |
| OpenStreetMap | ODbL | Overpass API, free, no key; keep osmId + tags; attribution required |
| Government / ministry open pages | Per-page | Ticket-price PDFs, official hours; check robots.txt + terms per page |
| Our own MasrGuide core | Our compilation | 617 places + 464 services, `verified: true` |

Other sites **only where robots.txt and terms allow**. Check both before
fetching; record the check in `corpus/sources.yaml`.

## Forbidden

- Login-gated scraping.
- Paid sources.
- Any source whose robots.txt or terms forbid it.
- `alazharpark.com` — domain expired / hijacked, never cite.
- `cairotower.net` — expired / parked, never cite.

## Per-record requirements

Every record stores: **source URL, license, fetched date, record id**.
Scraped records are `verified: false` until cross-checked against the core
or a second source. Prices and hours only where a source states them —
otherwise `null` (unknown, never guessed). Coordinates only where verified;
otherwise `null` or `approximate` with the reason.

## Corpus size is reported by source

`tools/build-corpus.py` prints `by_source` and `by_verified` on every build.
The report goes into the corpus file itself (`report` field).
