#!/usr/bin/env python3
"""Fetch Egypt tourism articles from Wikipedia (en + ar) via the Action API
and write MIE-schema records to records.json (same directory).

Rules (do not weaken):
- No login, no keys, no paid services. Public Action API only.
- Descriptive User-Agent, ~1 request/second, maxlag=5, small batches (50).
- Intro extract only, trimmed to ~2000 chars. Never store the whole article.
- Hours / ticket prices ONLY where the infobox states them; otherwise null.
  Never guess. Governorate / city ONLY where the article states a location
  matching a known Egyptian city; otherwise null.
- Scraped records are verified:false by default. verified:true ONLY on a
  strong cross-check against the verified core: same name (ar or en) AND
  coordinates within 300 m, OR the core record's source is the same
  Wikipedia article URL. The core files are read-only here.
- One record per place: en + ar pages merge into ONE record (id from en page).

Robots.txt note (checked 2026-11-28): en.wikipedia.org/robots.txt and
ar.wikipedia.org/robots.txt (near-identical) have a `User-agent: *` block
that Disallows /w/ and /api/ with Allow only for
/w/api.php?action=mobileview&, /w/load.php?, /api/rest_v1/?doc and the
sitemap. Read literally, that disallows generic Action API crawling.
However, the Action API is Wikimedia's officially documented programmatic
access route, governed by the API Etiquette (descriptive User-Agent,
rate limits, maxlag) rather than robots.txt, which targets search-engine
crawlers; the API answered normally. The coordinator records the verdict
in corpus/sources.yaml — this script does not edit sources.yaml.

Usage: python3 fetch-wikipedia.py [--out records.json]
"""
import json
import math
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
MIE_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(ROOT)))
# MIE_ROOT = ~/workspace/masrguide-mie ; ROOT = .../corpus/sources/wikipedia
CORE_DIR = os.path.join(MIE_ROOT, "corpus", "verified-core")
FETCHED_AT = "2026-11-28"
UA = "MasrGuide-MIE/0.1 (corpus collection; https://github.com/mohamed8elfalaky/masrguide-mie)"
EN_API = "https://en.wikipedia.org/w/api.php"
AR_API = "https://ar.wikipedia.org/w/api.php"
LICENSE = "CC BY-SA 4.0"
ORIGIN = "wikipedia"
SLEEP = 1.0          # seconds between requests
BATCH = 20           # pages per detail request — MUST stay <= 20: the
                     # TextExtracts module caps exlimit at 20 per query and
                     # coordinates at colimit 10 by default, so larger
                     # batches silently drop extracts/coords for later pages
                     # (caught 2026-11-28: 50-page batches returned only 20
                     # extracts and 10 coordinate sets).
MAX_PAGES_EN = 2500
MAX_PAGES_AR = 1500

# (category title, MIE cat) — en.wikipedia.org
EN_CATEGORIES = [
    ("Tourist attractions in Egypt", "cultural"),
    ("Museums in Egypt", "cultural"),
    ("Mosques in Egypt", "religious"),
    ("Churches in Egypt", "religious"),
    ("Monasteries in Egypt", "religious"),
    ("Synagogues in Egypt", "religious"),
    ("Castles in Egypt", "cultural"),
    ("Palaces in Egypt", "cultural"),
    ("Archaeological sites in Egypt", "cultural"),
    ("Pyramids in Egypt", "cultural"),
    ("Parks in Egypt", "entertainment"),
    ("Tourist attractions in Cairo", "cultural"),
    ("Tourist attractions in Alexandria", "cultural"),
    ("Oases of Egypt", "safari"),
    ("Lighthouses in Egypt", "cultural"),
]
# (category title, MIE cat) — ar.wikipedia.org
AR_CATEGORIES = [
    ("متاحف مصر", "cultural"),
    ("مساجد في مصر", "religious"),
    ("كنائس في مصر", "religious"),
    ("أديرة في مصر", "religious"),
    ("قلاع في مصر", "cultural"),
    ("مواقع أثرية في مصر", "cultural"),
    ("شواطئ مصر", "entertainment"),
    ("حدائق في مصر", "entertainment"),
    ("واحات مصر", "safari"),
]

# City name (as it appears in an infobox location / lead) -> (gov en, gov ar, city en, city ar)
# Only used when the article itself states the place; never guessed.
CITY_MAP = [
    ("Cairo", "Cairo", "القاهرة", "Cairo", "القاهرة"),
    ("Giza", "Giza", "الجيزة", "Giza", "الجيزة"),
    ("Alexandria", "Alexandria", "الإسكندرية", "Alexandria", "الإسكندرية"),
    ("Luxor", "Luxor", "الأقصر", "Luxor", "الأقصر"),
    ("Aswan", "Aswan", "أسوان", "Aswan", "أسوان"),
    ("Hurghada", "Red Sea", "البحر الأحمر", "Hurghada", "الغردقة"),
    ("Sharm El Sheikh", "South Sinai", "جنوب سيناء", "Sharm El Sheikh", "شرم الشيخ"),
    ("Dahab", "South Sinai", "جنوب سيناء", "Dahab", "دهب"),
    ("Minya", "Minya", "المنيا", "Minya", "المنيا"),
    ("Mallawi", "Minya", "المنيا", "Mallawi", "ملوي"),
    ("Sohag", "Sohag", "سوهاج", "Sohag", "سوهاج"),
    ("Qena", "Qena", "قنا", "Qena", "قنا"),
    ("Assiut", "Assiut", "أسيوط", "Assiut", "أسيوط"),
    ("Asyut", "Assiut", "أسيوط", "Asyut", "أسيوط"),
    ("Faiyum", "Faiyum", "الفيوم", "Faiyum", "الفيوم"),
    ("Port Said", "Port Said", "بورسعيد", "Port Said", "بورسعيد"),
    ("Suez", "Suez", "السويس", "Suez", "السويس"),
    ("Ismailia", "Ismailia", "الإسماعيلية", "Ismailia", "الإسماعيلية"),
    ("Tanta", "Gharbia", "الغربية", "Tanta", "طنطا"),
    ("Mansoura", "Dakahlia", "الدقهلية", "Mansoura", "المنصورة"),
    ("Zagazig", "Sharqia", "الشرقية", "Zagazig", "الزقازيق"),
    ("Damietta", "Damietta", "دمياط", "Damietta", "دمياط"),
    ("Helwan", "Cairo", "القاهرة", "Helwan", "حلوان"),
    ("6th of October City", "Giza", "الجيزة", "6th of October City", "مدينة 6 أكتوبر"),
    ("New Cairo", "Cairo", "القاهرة", "New Cairo", "القاهرة الجديدة"),
    ("Siwa", "Matrouh", "مطروح", "Siwa", "سيوة"),
    ("Marsa Matruh", "Matrouh", "مطروح", "Marsa Matruh", "مرسى مطروح"),
    ("Bahariya", "Giza", "الجيزة", "Bahariya Oasis", "الواحات البحرية"),
    ("Kharga", "New Valley", "الوادي الجديد", "Kharga", "الخارجة"),
    ("Dakhla", "New Valley", "الوادي الجديد", "Dakhla", "الداخلة"),
    ("Beni Suef", "Beni Suef", "بني سويف", "Beni Suef", "بني سويف"),
    ("Qalyubia", "Qalyubia", "القليوبية", "Qalyubia", "القليوبية"),
    ("Kafr El Sheikh", "Kafr El Sheikh", "كفر الشيخ", "Kafr El Sheikh", "كفر الشيخ"),
    ("Beheira", "Beheira", "البحيرة", "Beheira", "البحيرة"),
    ("Monufia", "Monufia", "المنوفية", "Monufia", "المنوفية"),
    ("Red Sea", "Red Sea", "البحر الأحمر", "Red Sea", "البحر الأحمر"),
    ("North Sinai", "North Sinai", "شمال سيناء", "North Sinai", "شمال سيناء"),
    ("South Sinai", "South Sinai", "جنوب سيناء", "South Sinai", "جنوب سيناء"),
]

# Infobox fields we accept for hours / prices (value must be stated in the article).
HOURS_KEYS = ("hours", "opening_hours", "opening", "open_hours", "hours_of_operation")
PRICE_KEYS = ("admission", "ticket_price", "ticket", "price", "entrance_fee", "entry_fee", "fees")

stats = {"requests": 0, "errors": 0, "rate_limited": 0, "retries": 0, "missing_categories": []}


def api(base, params, tries=4):
    """One Action API call with maxlag, backoff on 429/5xx/maxlag errors."""
    params = dict(params)
    params.update({"format": "json", "formatversion": "2", "maxlag": "5"})
    url = base + "?" + urllib.parse.urlencode(params)
    for attempt in range(tries):
        stats["requests"] += 1
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = json.load(r)
            if "error" in data and data["error"].get("code") == "maxlag":
                stats["rate_limited"] += 1
                wait = int(data["error"].get("lag", 5)) + 2
                print(f"  maxlag hit, waiting {wait}s", file=sys.stderr)
                time.sleep(wait)
                stats["retries"] += 1
                continue
            if "error" in data:
                # Fail loudly: a bad parameter must never silently yield an
                # empty dataset (caught 2026-11-28: rvlimit is invalid with
                # multiple titles and emptied a whole run).
                raise RuntimeError(f"API error {data['error'].get('code')}: "
                                   f"{data['error'].get('info')}")
            time.sleep(SLEEP)
            return data
        except urllib.error.HTTPError as e:
            stats["errors"] += 1
            if e.code in (429, 500, 502, 503) and attempt < tries - 1:
                wait = int(e.headers.get("Retry-After", "5")) if e.headers else 5
                wait = min(wait, 60)
                stats["rate_limited"] += 1
                print(f"  HTTP {e.code}, retrying in {wait}s (attempt {attempt+1})", file=sys.stderr)
                time.sleep(wait)
                stats["retries"] += 1
                continue
            raise
        except urllib.error.URLError as e:
            stats["errors"] += 1
            if attempt < tries - 1:
                print(f"  URLError {e}, retrying in 10s", file=sys.stderr)
                time.sleep(10)
                stats["retries"] += 1
                continue
            raise
    raise RuntimeError(f"API call failed after {tries} tries: {url}")


def enum_category(base, cat_title, depth=0):
    """Return (page_titles, subcat_titles) for one category (members only)."""
    ns = "Category:" if base == EN_API else "تصنيف:"
    data = api(base, {
        "action": "query", "list": "categorymembers",
        "cmtitle": ns + cat_title, "cmtype": "page|subcat",
        "cmlimit": "500",
    })
    members = data.get("query", {}).get("categorymembers", [])
    pages, subcats = [], []
    for m in members:
        if m.get("ns") == 0:
            pages.append(m["title"])
        elif m.get("ns") == 14:
            subcats.append(m["title"])
    # pagination
    while "continue" in data:
        data = api(base, {
            "action": "query", "list": "categorymembers",
            "cmtitle": ns + cat_title, "cmtype": "page|subcat",
            "cmlimit": "500", "cmcontinue": data["continue"]["cmcontinue"],
        })
        for m in data.get("query", {}).get("categorymembers", []):
            if m.get("ns") == 0:
                pages.append(m["title"])
            elif m.get("ns") == 14:
                subcats.append(m["title"])
    if not members and depth == 0:
        stats["missing_categories"].append(cat_title)
    return pages, subcats


def subcat_ok(title):
    """Recurse only into plausible place subcategories (depth 1)."""
    t = title.lower()
    bad = ("list", "lists", "people", "history of", "tourism in", "wikipedia",
           "articles", "stubs", "images", "photos", "maps", "geography of",
           "governorates", "cities in", "towns in", "villages in", "hotels in",
           "restaurants in", "companies", "transport", "sports", "education")
    if any(b in t for b in bad):
        return False
    good = ("museum", "mosque", "church", "monaster", "synagogue", "castle",
            "palace", "archaeological", "temple", "tomb", "pyramid", "beach",
            "park", "garden", "attraction", "site", "oasis", "lighthouse",
            "fort", "citadel", "monument", "ruins", "cathedral", "abbey",
            "متحف", "مسجد", "مساجد", "كنيسة", "كنائس", "دير", "أديرة",
            "قلعة", "قلاع", "قصر", "قصور", "أثري", "شاطئ", "شواطئ",
            "حديقة", "حدائق", "معلم", "معالم", "موقع", "مواقع", "واحة",
            "واحات", "منارة", "حصن", "حصون")
    return any(g in t for g in good)


def enumerate_all(base, categories, max_pages):
    """Enumerate categories + 1 level of subcategories. Returns {title: cat}."""
    out = {}
    for cat_title, cat in categories:
        pages, subcats = enum_category(base, cat_title)
        for p in pages:
            out.setdefault(p, cat)
        kept = [s for s in subcats if subcat_ok(s)]
        for s in kept:
            sub_pages, _ = enum_category(base, s.replace("Category:", "").replace("تصنيف:", ""))
            for p in sub_pages:
                out.setdefault(p, cat)
        print(f"  {cat_title}: {len(pages)} pages + {len(kept)}/{len(subcats)} subcats "
              f"-> {len(out)} total so far", file=sys.stderr)
        if len(out) >= max_pages:
            print(f"  cap {max_pages} reached, stopping enumeration", file=sys.stderr)
            break
    return out


def fetch_pages(base, titles, other_lang):
    """Fetch details for a list of titles in batches. Returns {title: page}.

    redirects=1 resolves redirects to canonical titles (a redirect page has
    no extract/coords of its own). lllimit=max: a small limit silently drops
    the wanted language when a page has many langlinks.
    """
    out = {}
    titles = list(dict.fromkeys(titles))  # dedupe, keep order
    for i in range(0, len(titles), BATCH):
        chunk = titles[i:i + BATCH]
        data = api(base, {
            "action": "query", "prop": "extracts|coordinates|langlinks|revisions",
            "explaintext": "1", "exintro": "1", "redirects": "1",
            "exlimit": "max", "colimit": "max",
            "lllang": other_lang, "lllimit": "max",
            "rvprop": "content", "rvslots": "main", "rvsection": "0",
            "titles": "|".join(chunk),
        })
        redir = {r["to"]: r["from"] for r in data.get("query", {}).get("redirects", [])}
        for p in data.get("query", {}).get("pages", []):
            if "missing" in p:
                continue
            p["_requested_title"] = redir.get(p["title"], p["title"])
            out[p["title"]] = p
        print(f"  fetched {min(i+BATCH, len(titles))}/{len(titles)}", file=sys.stderr)
    return out


def clean_markup(s):
    """Light cleanup of wikitext/markup left in an infobox value."""
    if not s:
        return None
    s = re.sub(r"\{\{[^}]*\}\}", "", s)          # templates
    s = re.sub(r"\[\[[^\]|]*\|([^\]]+)\]\]", r"\1", s)  # piped links
    s = re.sub(r"\[\[([^\]]+)\]\]", r"\1", s)    # links
    s = re.sub(r"<[^>]+>", "", s)                # html
    s = re.sub(r"'''?", "", s)
    s = re.sub(r"&nbsp;", " ", s)
    s = re.sub(r"\s+", " ", s).strip(" ,;")
    return s or None


def infobox_field(wikitext, keys):
    """Return the first present infobox field among keys (raw, cleaned).

    Anchored to line start so a key substring inside another field cannot
    match, and validated so template fragments (e.g. '| cost =') are never
    returned as data.
    """
    if not wikitext:
        return None
    for key in keys:
        m = re.search(r"(?m)^\s*\|\s*" + re.escape(key) + r"\s*=\s*(.+)$",
                      wikitext, re.IGNORECASE)
        if m:
            val = clean_markup(m.group(1))
            if val and len(val) > 200:
                val = val[:200]
            if val and not val.startswith("|") and "=" not in val and "{{" not in val:
                return val
    return None


def valid_hours(val):
    """A hours value must look like opening hours, not a markup fragment."""
    if not val or len(val) < 3:
        return False
    if val.startswith("|") or "=" in val or "{{" in val or "[[" in val:
        return False
    return bool(re.search(r"\d|daily|every day|24\s*hour|open|am\b|pm\b|يوم|صباح|مساء|ساعة",
                          val, re.IGNORECASE))


def find_location(text_en, text_ar):
    """Find a known Egyptian city/governorate in the stated location text."""
    hay = (text_en or "") + " " + (text_ar or "")
    for needle, gov_en, gov_ar, city_en, city_ar in CITY_MAP:
        if re.search(r"\b" + re.escape(needle) + r"\b", hay, re.IGNORECASE):
            return ({"ar": gov_ar, "en": gov_en}, {"ar": city_ar, "en": city_en})
    return ({"ar": None, "en": None}, {"ar": None, "en": None})


def trim_desc(text, limit=2000):
    if not text:
        return None
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0]
    return cut + "…"


def norm_name(s):
    """Normalise a name for cross-check matching."""
    if not s:
        return ""
    s = s.lower()
    s = re.sub(r"[أإآ]", "ا", s)
    s = re.sub(r"ة", "ه", s)
    s = re.sub(r"ى", "ي", s)
    s = re.sub(r"[^a-z0-9\u0600-\u06ff ]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"^(the|al|el|mosque of|church of|museum of) ", "", s)
    return s


def haversine_m(lat1, lon1, lat2, lon2):
    r = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def wiki_url(base, title):
    host = "en.wikipedia.org" if base == EN_API else "ar.wikipedia.org"
    return f"https://{host}/wiki/" + urllib.parse.quote(title.replace(" ", "_"), safe="/%()")


def load_core():
    recs = []
    for fn in ("places.json", "services.json"):
        path = os.path.join(CORE_DIR, fn)
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                recs.extend(json.load(f))
    return recs


def cross_check(records, core):
    """Mark verified:true only on a strong match. Returns (n_verified, n_url, n_name_coords)."""
    # index core by wikipedia article title (from source URL)
    core_by_url = {}
    for c in core:
        src = (c.get("source") or "")
        m = re.match(r"https?://(en|ar)\.wikipedia\.org/wiki/(.+)$", src)
        if m:
            title = urllib.parse.unquote(m.group(2)).replace("_", " ")
            core_by_url[(m.group(1), title.lower())] = c
    core_names = []  # (norm ar, norm en, lat, lng, core)
    for c in core:
        lat, lng = c.get("lat"), c.get("lng")
        if lat is None or lng is None:
            continue
        core_names.append((norm_name((c.get("name") or {}).get("ar")),
                           norm_name((c.get("name") or {}).get("en")),
                           lat, lng, c))
    n_url = n_nc = 0
    for r in records:
        verified = False
        # rule 1: same Wikipedia article URL as a core record's source
        host = "en" if r["id"].startswith("wikipedia-en-") else "ar"
        title = urllib.parse.unquote(r["source"].split("/wiki/")[1]).replace("_", " ")
        if (host, title.lower()) in core_by_url:
            verified = True
            n_url += 1
        else:
            # rule 2: same name (ar or en) AND coords within 300 m
            if r.get("lat") is not None and r.get("lng") is not None:
                na = norm_name((r["name"] or {}).get("ar"))
                ne = norm_name((r["name"] or {}).get("en"))
                for ca, ce, clat, clng, _c in core_names:
                    if (na and na == ca) or (ne and ne == ce) or (na and na == ce) or (ne and ne == ca):
                        if haversine_m(r["lat"], r["lng"], clat, clng) <= 300:
                            verified = True
                            n_nc += 1
                            break
        r["verified"] = verified
    return n_url + n_nc, n_url, n_nc


def build_record(en_page, ar_page, cat, en_title, ar_title):
    """Merge en/ar pages into one MIE record. en_page/ar_page may be None."""
    if en_page is not None:
        pageid = en_page["pageid"]
        rid = f"wikipedia-en-{pageid}"
        source = wiki_url(EN_API, en_title)
    else:
        pageid = ar_page["pageid"]
        rid = f"wikipedia-ar-{pageid}"
        source = wiki_url(AR_API, ar_title)
    coords = None
    for pg in (en_page, ar_page):
        if pg and pg.get("coordinates"):
            coords = pg["coordinates"][0]
            break
    lat = coords["lat"] if coords else None
    lng = coords["lon"] if coords else None
    # wikitext (section 0) for infobox fields — prefer en, fall back to ar
    wt_en = wt_ar = ""
    for pg, slot in ((en_page, "wt_en"), (ar_page, "wt_ar")):
        if pg and pg.get("revisions"):
            try:
                txt = pg["revisions"][0]["slots"]["main"]["content"]
            except (KeyError, IndexError, TypeError):
                txt = ""
            if slot == "wt_en":
                wt_en = txt
            else:
                wt_ar = txt
    hours = infobox_field(wt_en, HOURS_KEYS) or infobox_field(wt_ar, HOURS_KEYS)
    if not valid_hours(hours):
        hours = None
    # Prices: only a stated "free" admission is safe to record as 0.
    # Anything else (mixed Egyptian/foreign amounts, ranges) stays null —
    # never guess which number is which.
    admission = infobox_field(wt_en, PRICE_KEYS) or infobox_field(wt_ar, PRICE_KEYS)
    price_eg = price_foreign = price_student = price_child = None
    if admission and re.search(r"\bfree\b|مجاني|مجانا", admission, re.IGNORECASE):
        price_eg = price_foreign = price_student = price_child = 0
    # location: infobox location field first, then lead text
    loc_en = infobox_field(wt_en, ("location", "place", "city"))
    loc_ar = infobox_field(wt_ar, ("location", "place", "city"))
    gov, city = find_location(loc_en or "", loc_ar or "")
    if gov["en"] is None:
        gov, city = find_location(
            (en_page.get("extract") or "")[:500] if en_page else "",
            (ar_page.get("extract") or "")[:500] if ar_page else "")
    rec = {
        "id": rid,
        "type": "place",
        "name": {"ar": ar_title, "en": en_title},
        "desc": {
            "ar": trim_desc(ar_page.get("extract")) if ar_page else None,
            "en": trim_desc(en_page.get("extract")) if en_page else None,
        },
        "gov": gov,
        "city": city,
        "cat": cat,
        "lat": lat,
        "lng": lng,
        "coordsVerified": "verified" if lat is not None else "none",
        "coordsSource": ("Wikipedia article coordinates" if lat is not None else None),
        "hours": {"ar": None, "en": hours},
        "priceEg": price_eg,
        "priceForeign": price_foreign,
        "priceStudent": price_student,
        "priceChild": price_child,
        "rating": None,
        "reviews": None,
        "phone": None,
        "phoneSource": None,
        "address": None,
        "transport": None,
        "duration": {"ar": None, "en": None},
        "source": source,
        "license": LICENSE,
        "fetchedAt": FETCHED_AT,
        "verified": False,
        "origin": ORIGIN,
    }
    return rec


def is_list_title(title):
    t = title.lower()
    return t.startswith("list of") or t.startswith("قائمة") or t.startswith("lists of")


def main():
    out_path = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else os.path.join(ROOT, "records.json")

    print("Enumerating EN categories…", file=sys.stderr)
    en_titles = enumerate_all(EN_API, EN_CATEGORIES, MAX_PAGES_EN)
    print("Enumerating AR categories…", file=sys.stderr)
    ar_titles = enumerate_all(AR_API, AR_CATEGORIES, MAX_PAGES_AR)
    print(f"EN titles: {len(en_titles)}, AR titles: {len(ar_titles)}", file=sys.stderr)

    print("Fetching EN pages…", file=sys.stderr)
    en_pages = fetch_pages(EN_API, [t for t in en_titles if not is_list_title(t)], "ar")
    print("Fetching AR pages…", file=sys.stderr)
    ar_pages = fetch_pages(AR_API, [t for t in ar_titles if not is_list_title(t)], "en")

    # ar pages may point (langlinks) at en articles outside our en categories:
    # fetch those en pages too so the merge has a real en pageid.
    extra_en = []
    for title, pg in ar_pages.items():
        for ll in pg.get("langlinks") or []:
            if ll.get("lang") == "en" and ll["title"] not in en_pages and ll["title"] not in extra_en:
                extra_en.append(ll["title"])
    if extra_en:
        print(f"Fetching {len(extra_en)} extra EN pages linked from AR…", file=sys.stderr)
        en_pages.update(fetch_pages(EN_API, extra_en, "ar"))

    # ---- merge into one record per place ----
    records = []
    seen_ar = set()  # ar titles already merged via an en page
    for en_title, pg in en_pages.items():
        ar_title = None
        ar_pg = None
        for ll in pg.get("langlinks") or []:
            if ll.get("lang") == "ar":
                ar_title = ll["title"]
                ar_pg = ar_pages.get(ar_title)
                break
        if ar_title:
            seen_ar.add(ar_title)
        records.append(build_record(pg, ar_pg, en_titles.get(pg.get("_requested_title", en_title), "cultural"), en_title, ar_title))
    for ar_title, pg in ar_pages.items():
        if ar_title in seen_ar:
            continue
        en_title = None
        en_pg = None
        for ll in pg.get("langlinks") or []:
            if ll.get("lang") == "en":
                en_title = ll["title"]
                en_pg = en_pages.get(en_title)
                break
        if en_pg is not None:
            # already emitted above via the en page (langlink mismatch in title case)
            continue
        records.append(build_record(en_pg, pg, ar_titles.get(pg.get("_requested_title", ar_title), "cultural"), en_title, ar_title))

    # ---- cross-check against the verified core (read-only) ----
    core = load_core()
    n_verified, n_url, n_nc = cross_check(records, core)
    print(f"Core loaded: {len(core)} records", file=sys.stderr)

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(records, f, ensure_ascii=False, indent=1)
        f.write("\n")

    n_coords = sum(1 for r in records if r["lat"] is not None)
    n_hours = sum(1 for r in records if (r["hours"] or {}).get("en"))
    n_prices = sum(1 for r in records if r["priceEg"] is not None or r["priceForeign"] is not None)
    n_gov = sum(1 for r in records if (r["gov"] or {}).get("en"))
    govs = {}
    for r in records:
        g = (r["gov"] or {}).get("en")
        if g:
            govs[g] = govs.get(g, 0) + 1
    both = sum(1 for r in records if r["name"]["en"] and r["name"]["ar"])
    summary = {
        "fetchedAt": FETCHED_AT,
        "total": len(records),
        "verified_true": n_verified,
        "verified_false": len(records) - n_verified,
        "verified_by_same_url": n_url,
        "verified_by_name_and_coords_300m": n_nc,
        "with_coordinates": n_coords,
        "with_hours": n_hours,
        "with_prices": n_prices,
        "with_governorate": n_gov,
        "governorates": govs,
        "both_languages": both,
        "en_only": sum(1 for r in records if r["name"]["en"] and not r["name"]["ar"]),
        "ar_only": sum(1 for r in records if r["name"]["ar"] and not r["name"]["en"]),
        "api_requests": stats["requests"],
        "api_errors": stats["errors"],
        "rate_limit_hits_maxlag_or_429": stats["rate_limited"],
        "retries": stats["retries"],
        "missing_categories": stats["missing_categories"],
    }
    with open(os.path.join(ROOT, "run-2026-11-28.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(json.dumps(summary, ensure_ascii=False, indent=1))
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
