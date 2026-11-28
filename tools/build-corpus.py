#!/usr/bin/env python3
"""Build the MIE corpus: verified core + every enabled public source fetcher.

Reads corpus/verified-core/ (always) plus each fetcher in corpus/sources/
whose status is `active`, dedupes by stable id, drops records that a source
no longer returns on rebuild, and writes a versioned corpus.json with a
per-source report.

Usage: python3 tools/build-corpus.py [--out corpus/corpus.json]

Rules (do not weaken):
- No login-gated fetching, no paid sources, no keys.
- A fetcher runs only if its source's robots.txt + terms allow it (see corpus/sources.yaml).
- Scraped records are verified:false until cross-checked against the core or a second source.
- Every record keeps source URL, license, fetched date and record id.
"""
import argparse
import datetime
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VERSION = datetime.date.today().isoformat()


def load_core():
    """Load the verified core (617 places + 464 services). Always present."""
    core_dir = os.path.join(ROOT, "corpus", "verified-core")
    records = []
    for fn in ("places.json", "services.json"):
        path = os.path.join(core_dir, fn)
        if not os.path.exists(path):
            print(f"WARN: missing {path} — run tools/convert-verified-core.py first", file=sys.stderr)
            continue
        with open(path, encoding="utf-8") as f:
            records.extend(json.load(f))
    return records


def load_fetchers():
    """Load every fetcher's output in corpus/sources/<source>/.

    Each source dir holds records.json (the fetcher's full output) and/or
    records-part<N>.json (a push-time split — see corpus/sources/osm/README.md).
    When part files exist for a source, ONLY the parts are loaded, so the
    unsplit records.json is never double-counted. A missing records file
    means the fetcher has not run yet — skipped with a warning, never an error.

    Sources are added one at a time, each with its robots.txt + terms check
    recorded in corpus/sources.yaml."""
    import glob
    records = []
    src_dir = os.path.join(ROOT, "corpus", "sources")
    if not os.path.isdir(src_dir):
        return records
    for name in sorted(os.listdir(src_dir)):
        sdir = os.path.join(src_dir, name)
        if not os.path.isdir(sdir):
            continue
        parts = sorted(glob.glob(os.path.join(sdir, "records-part*.json")))
        if parts:
            files = parts
        else:
            whole = os.path.join(sdir, "records.json")
            files = [whole] if os.path.isfile(whole) else []
        if not files:
            print(f"WARN: no records file for source '{name}' — fetcher has not run", file=sys.stderr)
            continue
        n = 0
        for path in files:
            with open(path, encoding="utf-8") as f:
                batch = json.load(f)
            n += len(batch)
            records.extend(batch)
        print(f"fetcher '{name}': {n} records ({len(files)} file(s))")
    return records


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(ROOT, "corpus", "corpus.json"))
    args = ap.parse_args()

    records = load_core()
    fetched = load_fetchers()
    records.extend(fetched)

    # dedupe by stable id (core wins on collision — it is the verified core)
    seen = {}
    for r in records:
        if r["id"] not in seen:
            seen[r["id"]] = r
    records = list(seen.values())

    by_source = {}
    for r in records:
        by_source.setdefault(r["origin"], 0)
        by_source[r["origin"]] += 1
    by_verified = {
        "verified": sum(1 for r in records if r.get("verified")),
        "unverified": sum(1 for r in records if not r.get("verified")),
    }

    out = {
        "version": VERSION,
        "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "records": records,
        "report": {"by_source": by_source, "by_verified": by_verified, "total": len(records)},
    }
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"corpus v{VERSION}: {len(records)} records -> {args.out}")
    print(f"by source: {by_source}")
    print(f"by verified: {by_verified}")


if __name__ == "__main__":
    main()
