# OSM source — notes

- `fetch-osm.py` — the fetcher (Overpass API, per-governorate bboxes).
  Re-running it writes `records.json` (the full 13,986-record output).
- `records-part1.json`, `records-part2.json`, `records-part3.json` — the
  same 13,986 records split into 3 equal parts (4,662 each). The split
  exists ONLY because a single 11 MB file exceeds the GitHub push request
  limit (HTTP 413); the parts are pushed one per commit.
- `records.json` is the unsplit local copy. `tools/build-corpus.py` loads
  ONLY the parts when they exist, so the full file is never double-counted.
  After re-running the fetcher, re-split with:
  `python3 -c "import json; r=json.load(open('records.json')); n=len(r); s=(n+2)//3; [json.dump(r[i*s:(i+1)*s], open(f'records-part{i+1}.json','w',encoding='utf-8'), ensure_ascii=False, indent=1) for i in range(3)]"`
- `raw/` — the 28 raw Overpass responses, one per query (audit/rebuild,
  local only, not pushed).
