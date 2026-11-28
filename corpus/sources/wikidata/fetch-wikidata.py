#!/usr/bin/env python3
"""Fetch Egypt tourism places from Wikidata SPARQL into MIE-schema records.

Source: Wikidata Query Service (https://query.wikidata.org/sparql).
Data license: CC0 (Wikidata). No key, no account, no login.
Usage policy followed: descriptive User-Agent, one query at a time,
2.5 s pause between queries, bounded queries (LIMIT 200 + OFFSET
pagination per class), retries with backoff on 429/5xx/timeout.

Robots note (2026-11-28): https://query.wikidata.org/robots.txt says
  User-agent: *
  Disallow: /sparql
  Disallow: /bigdata
That file governs web crawlers (indexing); the SPARQL endpoint itself is
Wikidata's public, documented query API for exactly this kind of use, and
the data is CC0. www.wikidata.org/robots.txt does not cover the
query.wikidata.org host. We use the API per its own etiquette
(descriptive UA, low rate) and never crawl wiki pages.

Query lessons (2026-11-28, learned the hard way):
- No GROUP BY / GROUP_CONCAT / second P31 join with a P31/P279* path:
  Blazegraph throws StackOverflowError. Plain rows, dedupe in Python.
- No wdt:P131* transitive path: WDQS times out (>120 s).
- No OFFSET pagination on big classes: each page re-sorts the whole
  result (O(n^2)); mosque hit offset 30800 and was still on full pages
  when the first run was killed. Keyset pagination on the numeric QID
  (FILTER ?qidNum > last, ORDER BY ?qidNum) instead.
- Mosques in Egypt on Wikidata: 65,588 items with coordinates — every
  neighbourhood mosque, not tourism places. Mosque class therefore
  requires an en/ar Wikipedia article (sitelink filter) -> 167 items.
- Several class QIDs from memory were WRONG (verified by label lookup
  2026-11-28): pyramid is Q12516 (Q12518 = tower), synagogue Q34627
  (Q40256 = a tank), garden Q1107656 (Q43598 = a person), aquarium
  Q45782 (Q641380 = an EU directive), fort Q178507 = "Lunas" (use
  fortress Q57831 + citadel Q88291 instead).

Checkpointing: after each class, progress is saved to checkpoint.json
(records + raw + done classes); a re-run resumes from it, and the
checkpoint is removed on successful completion.

Output:
  records.json  MIE-schema records, one per Q-id, verified:false unless
                cross-checked against the verified core (see crosscheck()).
  raw.json      Raw SPARQL rows per Q-id (website, all instance-of types,
                admin chain) for audit.
Run from anywhere: paths are resolved relative to this script's repo root.
"""
import json
import math
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent            # corpus/sources/wikidata
REPO = HERE.parents[2]                            # masrguide-mie/
CORE_PLACES = REPO / "corpus" / "verified-core" / "places.json"
CORE_SERVICES = REPO / "corpus" / "verified-core" / "services.json"
OUT_RECORDS = HERE / "records.json"
OUT_RAW = HERE / "raw.json"
CHECKPOINT = HERE / "checkpoint.json"

ENDPOINT = "https://query.wikidata.org/sparql"
UA = "MasrGuide-MIE/0.1 (corpus collection; https://github.com/mohamed8elfalaky/masrguide-mie)"
FETCHED_AT = "2026-11-28"
PAUSE_S = 2.5
PAGE_SIZE = 200
MAX_RETRIES = 3
TIMEOUT_S = 120

# (Wikidata class QID, MIE cat, class label, needs Wikipedia article?)
# All QIDs verified against their English labels on 2026-11-28 (see header).
# Mosque needs an en/ar article: 65,588 geotagged mosques exist, almost all
# tiny neighbourhood mosques with no tourism value; the filter leaves 167.
# ORDER MATTERS: first matching class wins the record's cat. Specific
# classes come before generic ones — e.g. church/monastery/synagogue/
# mosque before temple (77+ churches are instances of both temple and
# church in Wikidata's ontology; religious must win), national park
# before park (safari must win), tourist attraction last (generic).
CLASSES = [
    ("Q33506", "cultural", "museum", False),
    ("Q32815", "religious", "mosque", True),
    ("Q16970", "religious", "church", False),
    ("Q44613", "religious", "monastery", False),
    ("Q34627", "religious", "synagogue", False),
    ("Q12516", "cultural", "pyramid", False),
    ("Q23413", "cultural", "castle", False),
    ("Q57831", "cultural", "fortress", False),
    ("Q88291", "cultural", "citadel", False),
    ("Q16560", "cultural", "palace", False),
    ("Q44539", "cultural", "temple", False),
    ("Q839954", "cultural", "archaeological site", False),
    ("Q39715", "cultural", "lighthouse", False),
    ("Q7075", "cultural", "library", False),
    ("Q46169", "safari", "national park", False),
    ("Q473972", "safari", "protected area", False),
    ("Q35509", "safari", "cave", False),
    ("Q22698", "entertainment", "park", False),
    ("Q40080", "entertainment", "beach", False),
    ("Q1107656", "entertainment", "garden", False),
    ("Q43501", "entertainment", "zoo", False),
    ("Q45782", "entertainment", "aquarium", False),
    ("Q24354", "entertainment", "theatre", False),
    ("Q570116", "cultural", "tourist attraction", False),
]

# The 27 governorates of Egypt (en/ar), as used by the verified core.
GOVERNORATES = [
    ("Cairo", "القاهرة"), ("Giza", "الجيزة"), ("Alexandria", "الإسكندرية"),
    ("Luxor", "الأقصر"), ("Aswan", "أسوان"), ("Gharbia", "الغربية"),
    ("Dakahlia", "الدقهلية"), ("Sharqia", "الشرقية"),
    ("Qalyubia", "القليوبية"), ("Beheira", "البحيرة"),
    ("Kafr El Sheikh", "كفر الشيخ"), ("Damietta", "دمياط"),
    ("Port Said", "بورسعيد"), ("Ismailia", "الإسماعيلية"),
    ("Suez", "السويس"), ("Fayoum", "الفيوم"), ("Beni Suef", "بني سويف"),
    ("Minya", "المنيا"), ("Asyut", "أسيوط"), ("Sohag", "سوهاج"),
    ("Qena", "قنا"), ("Red Sea", "البحر الأحمر"),
    ("New Valley", "الوادي الجديد"), ("Matrouh", "مطروح"),
    ("North Sinai", "شمال سيناء"), ("South Sinai", "جنوب سيناء"),
    ("Monufia", "المنوفية"),
]
GOV_BY_EN = {en.lower(): (en, ar) for en, ar in GOVERNORATES}
GOV_BY_AR = {ar: (en, ar) for en, ar in GOVERNORATES}


def sparql_query(query):
    """One SPARQL query with retries. Returns parsed JSON or raises."""
    params = urllib.parse.urlencode({"query": query, "format": "json"})
    url = ENDPOINT + "?" + params
    req = urllib.request.Request(url, headers={
        "User-Agent": UA, "Accept": "application/sparql-results+json"})
    last_err = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT_S) as resp:
                return json.load(resp)
        except urllib.error.HTTPError as e:
            last_err = f"HTTP {e.code}"
            if e.code in (429, 500, 502, 503, 504) and attempt < MAX_RETRIES:
                time.sleep(PAUSE_S * 4 * attempt)
                continue
            raise
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            last_err = str(e)
            if attempt < MAX_RETRIES:
                time.sleep(PAUSE_S * 4 * attempt)
                continue
            raise
    raise RuntimeError(f"SPARQL failed after {MAX_RETRIES} tries: {last_err}")


def class_query(class_qid, limit, after_qid, sitelink=False):
    # NOTE: no transitive wdt:P131* path here — it makes WDQS time out.
    # Governorate resolution is done afterwards in resolve_gov_city(),
    # walking the P131 chain with cheap batched VALUES queries.
    # NOTE 2: no GROUP BY / GROUP_CONCAT / second P31 join: combined with
    # the P31/P279* path those make Blazegraph throw StackOverflowError.
    # Rows are plain (one per item x direct-admin) and deduped in Python.
    # NOTE 3: keyset pagination on the numeric QID (FILTER + ORDER BY),
    # never OFFSET — OFFSET re-sorts the whole result on every page.
    sitelink_block = ""
    if sitelink:
        sitelink_block = """
  ?article schema:about ?item .
  ?article schema:isPartOf ?wiki .
  FILTER(?wiki IN (<https://en.wikipedia.org/>, <https://ar.wikipedia.org/>))"""
    return f"""
SELECT ?item ?labelEn ?labelAr ?coord ?website ?direct ?directEn ?directAr
WHERE {{
  ?item wdt:P31/wdt:P279* wd:{class_qid} .
  ?item wdt:P17 wd:Q79 .
  ?item wdt:P625 ?coord .{sitelink_block}
  BIND(xsd:integer(STRAFTER(STR(?item), "entity/Q")) AS ?qidNum)
  FILTER(?qidNum > {after_qid})
  OPTIONAL {{ ?item rdfs:label ?labelEn . FILTER(LANG(?labelEn) = "en") }}
  OPTIONAL {{ ?item rdfs:label ?labelAr . FILTER(LANG(?labelAr) = "ar") }}
  OPTIONAL {{ ?item wdt:P856 ?website }}
  OPTIONAL {{ ?item wdt:P131 ?direct .
             OPTIONAL {{ ?direct rdfs:label ?directEn . FILTER(LANG(?directEn) = "en") }}
             OPTIONAL {{ ?direct rdfs:label ?directAr . FILTER(LANG(?directAr) = "ar") }} }}
}}
ORDER BY ?qidNum
LIMIT {limit}
"""


def admin_chain_query(qids):
    """One batched query: P131 parent + labels for a list of entity QIDs."""
    values = " ".join(f"wd:{q}" for q in qids)
    return f"""
SELECT ?admin ?parent ?parentEn ?parentAr
WHERE {{
  VALUES ?admin {{ {values} }}
  OPTIONAL {{ ?admin wdt:P131 ?parent .
             OPTIONAL {{ ?parent rdfs:label ?parentEn . FILTER(LANG(?parentEn) = "en") }}
             OPTIONAL {{ ?parent rdfs:label ?parentAr . FILTER(LANG(?parentAr) = "ar") }} }}
}}
"""


def parse_point(wkt):
    m = re.match(r"Point\((-?[0-9.]+) (-?[0-9.]+)\)", wkt.strip())
    if not m:
        return None, None
    return float(m.group(2)), float(m.group(1))  # lat, lng


def split_concat(v):
    return [x for x in (v or "").split("|") if x]


def norm_gov_label(label):
    """'Cairo Governorate' -> ('Cairo', 'القاهرة'); None when not a gov.
    Normalises hyphens/underscores/spacing and known transliteration
    variants (Wikidata writes 'Matruh Governorate' and
    'Kafr el-Sheikh Governorate', which the plain core names miss)."""
    if not label:
        return None
    s = label.strip().lower()
    s = re.sub(r"\s+governorate$", "", s)
    s = re.sub(r"\s+محافظة$", "", s)
    s = re.sub(r"[-_]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    if s in GOV_BY_EN:
        return GOV_BY_EN[s]
    if s in GOV_ALIASES:
        return GOV_ALIASES[s]
    return None


# Transliteration variants of governorate names (keys normalised as above).
GOV_ALIASES = {
    "matruh": ("Matrouh", "مطروح"),
    "marsa matruh": ("Matrouh", "مطروح"),
    "kafr el sheikh": ("Kafr El Sheikh", "كفر الشيخ"),
    "kafr elsheikh": ("Kafr El Sheikh", "كفر الشيخ"),
    "el minya": ("Minya", "المنيا"),
    "al minya": ("Minya", "المنيا"),
    "el giza": ("Giza", "الجيزة"),
    "al giza": ("Giza", "الجيزة"),
    "el fayoum": ("Fayoum", "الفيوم"),
    "al fayyum": ("Fayoum", "الفيوم"),
    "el qahira": ("Cairo", "القاهرة"),
    "al qahira": ("Cairo", "القاهرة"),
    "al iskandariyah": ("Alexandria", "الإسكندرية"),
    "el iskandariya": ("Alexandria", "الإسكندرية"),
    "al bahr al ahmar": ("Red Sea", "البحر الأحمر"),
    "al wadi al jadid": ("New Valley", "الوادي الجديد"),
    "shamal sina": ("North Sinai", "شمال سيناء"),
    "janub sina": ("South Sinai", "جنوب سيناء"),
}


def resolve_admins(direct_qids):
    """Walk P131 chains (batched VALUES queries, max 4 levels) and return
    {qid: {'labelsEn': [...], 'labelsAr': [...], 'parents': [...]}} for
    every admin entity reached, so gov/city can be resolved locally."""
    info = {}
    frontier = list(direct_qids)
    seen = set()
    for _level in range(4):
        todo = [q for q in frontier if q not in seen]
        if not todo:
            break
        seen.update(todo)
        try:
            data = sparql_query(admin_chain_query(todo))
        except Exception as e:
            print(f"  WARN admin-chain query failed: {e}", flush=True)
            break
        time.sleep(PAUSE_S)
        nxt = []
        for b in data["results"]["bindings"]:
            q = b["admin"]["value"].rsplit("/", 1)[-1]
            ent = info.setdefault(q, {"labelsEn": [], "labelsAr": [],
                                      "parents": []})
            if "parent" in b:
                p = b["parent"]["value"].rsplit("/", 1)[-1]
                if p not in ent["parents"]:
                    ent["parents"].append(p)
                    nxt.append(p)
                if b.get("parentEn", {}).get("value"):
                    ent.setdefault("parentLabelsEn", []).append(
                        b["parentEn"]["value"])
                if b.get("parentAr", {}).get("value"):
                    ent.setdefault("parentLabelsAr", []).append(
                        b["parentAr"]["value"])
        frontier = nxt
    return info


def resolve_gov_city(direct_qids, direct_en, direct_ar, admin_info):
    """gov = first ancestor (incl. direct) whose label is a governorate;
    city = direct P131 label unless it IS the governorate."""
    chain_en, chain_ar = list(direct_en), list(direct_ar)
    queue = list(direct_qids)
    seen = set()
    while queue:
        q = queue.pop(0)
        if q in seen:
            continue
        seen.add(q)
        ent = admin_info.get(q, {})
        chain_en.extend(ent.get("parentLabelsEn", []))
        chain_ar.extend(ent.get("parentLabelsAr", []))
        queue.extend(ent.get("parents", []))
    gov = None
    for lab in chain_en:
        gov = norm_gov_label(lab)
        if gov:
            break
    if not gov:
        for lab in chain_ar:
            if lab in GOV_BY_AR:
                gov = GOV_BY_AR[lab]
                break
    city = None
    if direct_en:
        d = direct_en[0]
        if not (gov and norm_gov_label(d) == gov):
            city = {"ar": direct_ar[0] if direct_ar else None, "en": d}
    elif direct_ar:
        city = {"ar": direct_ar[0], "en": None}
    gov_obj = {"ar": gov[1], "en": gov[0]} if gov else {"ar": None, "en": None}
    city_obj = city if city else {"ar": None, "en": None}
    return gov_obj, city_obj


def save_checkpoint(by_qid, raw, done):
    CHECKPOINT.write_text(json.dumps(
        {"done": sorted(done),
         "records": [by_qid[k] for k in sorted(by_qid)],
         "raw": [raw[k] for k in sorted(raw)]},
        ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def load_checkpoint():
    if not CHECKPOINT.exists():
        return {}, {}, set()
    data = json.loads(CHECKPOINT.read_text(encoding="utf-8"))
    by_qid = {r["id"].removeprefix("wikidata-"): r for r in data["records"]}
    raw = {r["qid"]: r for r in data["raw"]}
    print(f"Resuming from checkpoint: {len(by_qid)} records, "
          f"done classes: {data['done']}", flush=True)
    return by_qid, raw, set(data["done"])


def fetch_all(by_qid=None, raw=None, done=None):
    """Returns (records_by_qid, raw_by_qid, errors list).
    Resumable: pass the checkpoint contents to continue after a kill."""
    by_qid = by_qid if by_qid is not None else {}
    raw = raw if raw is not None else {}
    done = done if done is not None else set()
    errors = []
    # Generous Egypt bounding box. Some items carry P17=Q79 (Egypt) yet
    # physically sit abroad (e.g. Temple of Debod, Madrid — Egyptian
    # origin, Spanish location); they are not visitable in Egypt, so
    # out-of-box coordinates are dropped, never re-located.
    BBOX = (21.5, 32.0, 24.5, 37.0)  # lat_min, lat_max, lng_min, lng_max
    dropped_outside_egypt = []
    for class_qid, cat, class_label, sitelink in CLASSES:
        if class_label in done:
            print(f"  {class_label}: skipped (checkpoint)", flush=True)
            continue
        after_qid = 0
        seen_this_class = set()
        while True:
            try:
                data = sparql_query(class_query(class_qid, PAGE_SIZE,
                                                after_qid, sitelink))
            except Exception as e:
                errors.append(f"{class_label} ({class_qid}) after Q{after_qid}: {e}")
                print(f"  ERROR {class_label} after Q{after_qid}: {e}", flush=True)
                break
            rows = data["results"]["bindings"]
            print(f"  {class_label}: after Q{after_qid} -> {len(rows)} rows",
                  flush=True)
            if not rows:
                break
            max_qid = after_qid
            for b in rows:
                qid = b["item"]["value"].rsplit("/", 1)[-1]
                try:
                    max_qid = max(max_qid, int(qid[1:]))
                except ValueError:
                    pass
                seen_this_class.add(qid)
                lat, lng = parse_point(b["coord"]["value"])
                if lat is None:
                    continue
                if not (BBOX[0] <= lat <= BBOX[1]
                        and BBOX[2] <= lng <= BBOX[3]):
                    dropped_outside_egypt.append(qid)
                    continue
                name_en = b.get("labelEn", {}).get("value")
                name_ar = b.get("labelAr", {}).get("value")
                direct_qid = (b.get("direct", {}).get("value") or ""
                              ).rsplit("/", 1)[-1] or None
                d_en = b.get("directEn", {}).get("value")
                d_ar = b.get("directAr", {}).get("value")
                if qid in by_qid:
                    # Extra row for the same item (another P131 value, or a
                    # page-boundary repeat): merge its admin info, keep the
                    # first record/cat. (Also covers cross-class dupes.)
                    r = raw[qid]
                    if direct_qid and direct_qid not in r["directQids"]:
                        r["directQids"].append(direct_qid)
                    if d_en and d_en not in r["directEn"]:
                        r["directEn"].append(d_en)
                    if d_ar and d_ar not in r["directAr"]:
                        r["directAr"].append(d_ar)
                    if class_label not in r["classesMatched"]:
                        r["classesMatched"].append(class_label)
                    continue
                if not name_en and not name_ar:
                    continue  # a record with no name is useless
                rec = {
                    "id": f"wikidata-{qid}",
                    "type": "place",
                    "name": {"ar": name_ar, "en": name_en},
                    "desc": {"ar": None, "en": None},
                    "gov": {"ar": None, "en": None},   # resolved below
                    "city": {"ar": None, "en": None},  # resolved below
                    "cat": cat,
                    "lat": lat,
                    "lng": lng,
                    "coordsVerified": "unknown",
                    "coordsSource": f"Wikidata {qid} P625",
                    "hours": {"ar": None, "en": None},
                    "priceEg": None, "priceForeign": None,
                    "priceStudent": None, "priceChild": None,
                    "rating": None, "reviews": None,
                    "phone": None, "phoneSource": None,
                    "address": None, "transport": None,
                    "duration": {"ar": None, "en": None},
                    "source": f"https://www.wikidata.org/wiki/{qid}",
                    "license": "CC0",
                    "fetchedAt": FETCHED_AT,
                    "verified": False,
                    "origin": "wikidata",
                }
                raw[qid] = {
                    "qid": qid,
                    "website": b.get("website", {}).get("value"),
                    "instanceOfSample": None,  # class known from query
                    "queriedClass": f"{class_qid} ({class_label})",
                    "directQids": [direct_qid] if direct_qid else [],
                    "directEn": [d_en] if d_en else [],
                    "directAr": [d_ar] if d_ar else [],
                    "classesMatched": [class_label],
                }
                by_qid[qid] = rec
            if len(rows) < PAGE_SIZE:
                break
            if max_qid <= after_qid:
                # Safety: no forward progress (should not happen with
                # ORDER BY ?qidNum); avoid an infinite loop.
                errors.append(f"{class_label}: no keyset progress at "
                              f"Q{after_qid}")
                break
            after_qid = max_qid
            time.sleep(PAUSE_S)
        done.add(class_label)
        save_checkpoint(by_qid, raw, done)
        print(f"  {class_label}: done, {len(seen_this_class)} distinct "
              f"Q-ids this class, {len(by_qid)} records total "
              f"(checkpoint saved)", flush=True)
        time.sleep(PAUSE_S)
    # Resolve gov/city by walking P131 chains (batched, cheap queries).
    all_directs = set()
    for r in raw.values():
        all_directs.update(r["directQids"])
    print(f"Resolving admin chains for {len(all_directs)} direct P131 "
          f"entities...", flush=True)
    if dropped_outside_egypt:
        n_drop = len(set(dropped_outside_egypt))
        print(f"Dropped {n_drop} Q-ids with P17=Egypt but coordinates "
              f"outside the Egypt bounding box "
              f"(e.g. {sorted(set(dropped_outside_egypt))[:5]})", flush=True)
    admin_info = resolve_admins(all_directs)
    for qid, rec in by_qid.items():
        r = raw[qid]
        gov, city = resolve_gov_city(r["directQids"], r["directEn"],
                                     r["directAr"], admin_info)
        rec["gov"], rec["city"] = gov, city
    return by_qid, raw, errors


def norm_name(s):
    if not s:
        return ""
    s = s.lower()
    s = re.sub(r"[^\w\s\u0600-\u06ff]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def haversine_m(lat1, lng1, lat2, lng2):
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lng2 - lng1)
    a = (math.sin(dphi / 2) ** 2
         + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2)
    return 2 * r * math.asin(math.sqrt(a))


def crosscheck(by_qid):
    """Mark verified:true on a strong core match. Returns (n_verified, detail)."""
    core = []
    for path in (CORE_PLACES, CORE_SERVICES):
        if path.exists():
            core.extend(json.loads(path.read_text(encoding="utf-8")))
    qid_re = re.compile(r"Q\d+")
    core_qids = {}   # qid -> core id
    core_by_name = {}
    for c in core:
        text = json.dumps([c.get("coordsSource"), c.get("source")])
        for q in qid_re.findall(text):
            core_qids.setdefault(q, c["id"])
        for lang in ("ar", "en"):
            n = norm_name((c.get("name") or {}).get(lang))
            if n:
                core_by_name.setdefault(n, []).append(c)
    verified = 0
    detail = {"by_qid": 0, "by_name_coords": 0}
    for qid, rec in by_qid.items():
        matched = None
        if qid in core_qids:
            matched = core_qids[qid]
            detail["by_qid"] += 1
        else:
            names = {norm_name(rec["name"]["ar"]), norm_name(rec["name"]["en"])}
            names.discard("")
            for n in names:
                for c in core_by_name.get(n, []):
                    if c.get("lat") is None or c.get("lng") is None:
                        continue
                    if haversine_m(rec["lat"], rec["lng"],
                                   c["lat"], c["lng"]) <= 300:
                        matched = c["id"]
                        break
                if matched:
                    break
            if matched:
                detail["by_name_coords"] += 1
        if matched:
            rec["verified"] = True
            rec["coordsVerified"] = "verified"
            verified += 1
    return verified, detail, len(core)


def main():
    print("Fetching Wikidata Egypt tourism places...", flush=True)
    by_qid0, raw0, done0 = load_checkpoint()
    by_qid, raw, errors = fetch_all(by_qid0, raw0, done0)
    print(f"Fetched {len(by_qid)} unique Q-ids", flush=True)
    verified, detail, n_core = crosscheck(by_qid)
    print(f"Cross-checked vs {n_core} core records: "
          f"verified {verified} (by Q-id {detail['by_qid']}, "
          f"by name+coords {detail['by_name_coords']}), "
          f"unverified {len(by_qid) - verified}", flush=True)
    govs = {r["gov"]["en"] for r in by_qid.values() if r["gov"]["en"]}
    print(f"Governorates covered: {len(govs)}/27: {sorted(govs)}", flush=True)
    records = [by_qid[k] for k in sorted(by_qid)]
    OUT_RECORDS.write_text(json.dumps(records, ensure_ascii=False, indent=1)
                           + "\n", encoding="utf-8")
    OUT_RAW.write_text(json.dumps([raw[k] for k in sorted(raw)],
                                  ensure_ascii=False, indent=1) + "\n",
                       encoding="utf-8")
    print(f"Wrote {OUT_RECORDS} ({len(records)} records)", flush=True)
    print(f"Wrote {OUT_RAW} ({len(raw)} raw rows)", flush=True)
    if not errors and CHECKPOINT.exists():
        CHECKPOINT.unlink()
        print("Checkpoint removed (run complete)", flush=True)
    if errors:
        print(f"ERRORS ({len(errors)}):", flush=True)
        for e in errors:
            print("  " + e, flush=True)
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
