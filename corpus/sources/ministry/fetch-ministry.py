#!/usr/bin/env python3
"""
fetch-ministry.py — Ministry / government-pages fetcher for the MIE corpus.

Fetches the Ministry of Tourism and Antiquities ticket-price PDF
(mota.gov.eg) and the Grand Egyptian Museum public hours page
(tickets.gem.eg), and writes one MIE-schema record per site to
records.json in this directory.

Robots / terms verdicts (checked 2026-11-28, recorded in the final
report to the coordinator — this script does NOT edit sources.yaml):
  * https://mota.gov.eg/robots.txt            -> 404 (no robots.txt file,
    nothing disallowed). No terms-of-use page found; the sister site
    egymonuments.gov.eg footer reads "Copyrights Ministry of
    Antiquities - Egypt 2019, All rights reserved", so records use
    "Facts only, cited — page terms unclear".
  * https://www.mot.gov.eg (old domain)       -> UNREACHABLE from this VM
    (DNS/connection refused) and from the browser fetcher. The live
    ministry domain is mota.gov.eg; the live PDF is
    ticket-english-5-11-2024-1.pdf (the task's ticket-english-1.pdf
    on mot.gov.eg no longer resolves).
  * https://egymonuments.com                 -> WAF "Request Rejected"
    from this VM; homepage loads via the browser fetcher but is only an
    app-download landing page (no prices/hours). No records taken.
  * https://tickets.gem.eg                    -> WAF "Request Rejected"
    from this VM; homepage loads via the browser fetcher and states
    official hours (no prices outside the booking flow, which is never
    entered). Hours are embedded below as a manually-verified fallback
    (browser fetch 2026-11-28); the script tries a live fetch first.
  * https://www.gem.eg                        -> loads, homepage only,
    no prices/hours. No records taken.
  * alazharpark.com / cairotower.net          -> NEVER cited (expired /
    hijacked / parked). Not used.

Rules enforced here (per docs/data-scope.md):
  * Prices/hours ONLY where the source states them, else null.
  * Scraped records are verified:false unless a STRONG name match
    against the verified core (see cross_check()).
  * No login-gated fetching, no paid API, no keys.
  * One record per site, deduped by stable id "ministry-<slug>".

PDF parsing notes (ticket-english-5-11-2024-1.pdf, 19 pages):
  * pdftotext -bbox gives exact word boxes (entities unescaped).
    Name words start x=78. Price columns are centred near x=347
    (Egyptian), 430 (Egyptian student), 507 (Foreign), 587 (Foreign
    student); hours start x=640.
  * A data line needs >=1 digit price token, or >=2 "-" tokens, or
    "Within ... Ticket" / "Dollars", or a name part plus hours words
    (the Sphinx row, which has hours but no prices). A lone "-" (the
    title line's hyphen) is not a data line.
  * A price token whose centre is >20 units from the nearest column
    centre is a MERGED cell spanning the adult+student columns
    (e.g. Tomb of Sety I "2000" centred between Foreign/Foreign
    student; Dendara "Panorama of the Roof" 50/100 centred between
    the Egyptian and between the foreign columns): it is the ADULT
    price and the student price stays null — never guessed.
  * "-" means no ticket charged -> 0 (core convention for free sites).
  * "5 Dollars" rows (airport museums) are USD, not EGP -> null.
  * "Within <X> Ticket" rows (included in another ticket) -> null.
  * Skipped, not sites: "Audio guide (...)" rows, "Parking Tickets"
    rows, "Ticket for all Saqqara Tombs" (a bundle), "Celebrating the
    Sun Alignment ..." (an event), the "Sphinx Avenue" note.
  * "The Sphinx" has no standard ticket (private visits only + site
    opening fee 200 EGP, column ambiguous) -> prices null, fee kept
    in the hours string.
  * Names wrap across lines. A name-only line is a TRAILING fragment
    of the previous row when that row's name is incomplete (ends with
    a dangling word like "Abu"/"Egyptian"/"Southern"/"Kingdom" or an
    open paren) — e.g. "al-Dahab", "Civilization", "Entrance",
    "Tombs in the Horemheb in Bubasteum", "Tutankhamun" — otherwise
    it is the LEADING name of the next row. A numbers-only data line
    takes a pending name only if it is exactly one non-junk item.
  * The "(Includes ...)" description under "Saqqara Area" is skipped
    as a chained parenthetical (comma-continued lines).
  * Category is derived from the site name (mosque/church/monastery/
    synagogue/madrasa/takiyya/deir/zawyet/sabil/... -> religious,
    everything else -> cultural): the PDF's Aswan section repeats the
    Islamic header and never prints the Egyptian/Greek/Roman header,
    so a section-based rule would wrongly tag Philae/Edfu/Kom Ombo
    as religious.
  * Name clean-ups (documented, no invention): "AI-Mu'izz" -> "Al-Mu'izz"
    (PDF glyph), "Madrasa- Mosque" -> "Madrasa-Mosque", "Vistor" ->
    "Visitor", "Temple of Sety l" -> "Temple of Sety I",
    "Cairo International Airport Museums (2(" -> "... (Terminal 2)"
    (the older official PDF writes "Terminal (2"), "&New" -> "& New",
    curly quotes/primes -> straight apostrophes.

Usage:
    python3 fetch-ministry.py [--no-download] [--pdf PATH] [--out PATH]
"""

import argparse
import html as html_mod
import json
import re
import subprocess
import sys
import unicodedata
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
PDF_URL = "https://mota.gov.eg/media/5a2ja2iu/ticket-english-5-11-2024-1.pdf"
PDF_PATH = HERE / "ticket-prices.pdf"
GEM_URL = "https://tickets.gem.eg/"
GEM_SOURCE_URL = "https://tickets.gem.eg/"
CORE_PLACES = HERE.parent.parent / "verified-core" / "places.json"
FETCHED_AT = "2026-11-28"
LICENSE = "Facts only, cited — page terms unclear"
UA = {"User-Agent": "MasrGuide-MIE-CorpusBot/1.0 (research; corpus build)"}

# Hours as stated on the tickets.gem.eg homepage, verified by a browser
# fetch on 2026-11-28 (the VM's direct requests are WAF-blocked, so this
# is the fallback when the live fetch below fails). Prices are NOT stated
# on any public GEM page outside the booking flow, so they stay null.
GEM_HOURS_FALLBACK = (
    "Sun, Mon, Tue, Thu, Fri: GEM Complex 8:30 AM - 7:00 PM, "
    "Galleries 9:00 AM - 6:00 PM; "
    "Sat, Wed: GEM Complex 8:30 AM - 10:00 PM, "
    "Galleries 9:00 AM - 9:00 PM; "
    "last entry 1 hour before galleries close"
)

# ---------------------------------------------------------------- PDF fetch

def download_pdf(path: Path) -> Path:
    req = urllib.request.Request(PDF_URL, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = resp.read()
        if not data.startswith(b"%PDF"):
            raise ValueError("downloaded file is not a PDF")
        path.write_bytes(data)
        print(f"[fetch] downloaded {PDF_URL} ({len(data)} bytes)")
        return path
    except Exception as exc:  # noqa: BLE001 - report and fall back
        print(f"[fetch] WARNING: PDF download failed ({exc})", file=sys.stderr)
        if path.exists() and path.stat().st_size > 0:
            print(f"[fetch] reusing local copy {path}", file=sys.stderr)
            return path
        raise SystemExit(f"[fetch] ERROR: no PDF available: {exc}")


def extract_bbox(pdf: Path) -> str:
    out = HERE / "ticket-prices-bbox.html"
    try:
        subprocess.run(
            ["pdftotext", "-bbox", str(pdf), str(out)],
            check=True, capture_output=True, text=True,
        )
    except FileNotFoundError:
        raise SystemExit("[parse] ERROR: pdftotext not found (poppler-utils)")
    except subprocess.CalledProcessError as exc:
        raise SystemExit(f"[parse] ERROR: pdftotext failed: {exc.stderr}")
    return out.read_text(encoding="utf-8", errors="replace")


# ---------------------------------------------------------------- PDF parse

GOVERNORATES = {
    "cairo governorate": "Cairo",
    "giza governorate": "Giza",
    "alexandria": "Alexandria",
    "suez": "Suez",
    "ismailia": "Ismailia",
    "marsa matrouh": "Marsa Matrouh",
    "al beheira": "Beheira",
    "kafr al-sheikh": "Kafr El Sheikh",
    "gharbia": "Gharbia",
    "al-sharqiyya": "Sharqia",
    "fayoum": "Fayoum",
    "beni suef": "Beni Suef",
    "el minya": "Minya",
    "asyut": "Asyut",
    "new valley": "New Valley",
    "sohag": "Sohag",
    "qena": "Qena",
    "luxor": "Luxor",
    "aswan": "Aswan",
    "the red sea": "Red Sea",
    "south sinai": "South Sinai",
}

CATEGORIES = {
    "the islamic, coptic, jewish antiquities": "religious",
    "the egyptian, greek and roman antiquities": "cultural",
    "museums": "cultural",
}

HEADER_WORDS = ("ticket prices", "visiting times", "egyptian",
                "student", "foreign")

# Sub-section labels that are not sites (exact line text, lowercase).
SUBHEADERS = {"dakhla oasis", "kharga oasis", "saqqara & dahshur sites"}

# Rows that are not sites (checked against the cleaned name, lowercase).
SKIP_NAME_SUBSTRINGS = (
    "audio guide",
    "parking tickets",
    "ticket for all saqqara tombs",
    "celebrating the sun alignment",
)

DAY_WORDS = (
    "friday", "saturday", "sunday", "monday", "tuesday", "wednesday",
    "thursday", "summer", "winter", "closed",
)

# A name ending with one of these (or an open paren) is incomplete: the
# following name-only line is its trailing fragment, not a new site.
DANGLING_LAST_WORDS = {
    "abu", "egyptian", "southern", "kingdom", "the", "of", "al", "ibn",
    "new", "prince", "sultan",
}

JUNK_NAME_RES = (
    re.compile(r"\b(january|february|march|april|may|june|july|august|"
               r"september|october|november|december)\b"),
    re.compile(r"plus alignment"),
    re.compile(r"\b\d{1,2} (october|february)\b"),
)
JUNK_SINGLE_WORDS = {"temples", "temple", "ombo", "museums", "museum",
                     "sites", "tombs"}

# Markers of a place of worship / monastic site (name-based category).
RELIGIOUS_MARKERS = (
    "mosque", "church", "monastery", "synagogue", "madrasa", "takiyya",
    "deir", "zawye", "sabil", "mary tree", "gabal al-tayr",
    "ben ezra", "hanging church", "abu serga",
)

WORD_RE = re.compile(
    r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>'
)


def clean_name(raw: str) -> str:
    name = raw.replace("\u2019", "'").replace("\u02bc", "'").replace("\u2032", "'")
    name = re.sub(r"\s+", " ", name).strip()
    name = name.replace("AI-Mu'izz", "Al-Mu'izz")
    name = name.replace("Madrasa- Mosque", "Madrasa-Mosque")
    name = name.replace("Vistor", "Visitor")
    name = re.sub(r"Temple of Sety l\b", "Temple of Sety I", name)
    name = name.replace("Museums (2(", "Museums (Terminal 2)")
    name = name.replace("Museums (3)", "Museums (Terminal 3)")
    name = re.sub(r"&(\S)", r"& \1", name)
    return name


def categorize(name_en: str) -> str:
    low = name_en.lower()
    return "religious" if any(m in low for m in RELIGIOUS_MARKERS) else "cultural"


def group_lines(page_html: str):
    """Group bbox words into lines: [(y, [(x_min, x_max, text), ...]), ...]."""
    words = [
        (float(m.group(1)), float(m.group(2)), float(m.group(3)),
         html_mod.unescape(m.group(5)))
        for m in WORD_RE.finditer(page_html)
    ]
    words.sort(key=lambda w: (round(w[1] / 4), w[0]))
    lines = []
    for x_min, y, x_max, text in words:
        if lines and abs(y - lines[-1][0]) <= 4:
            lines[-1][1].append((x_min, x_max, text))
        else:
            lines.append([y, [(x_min, x_max, text)]])
    return [(y, sorted(ts)) for y, ts in lines]


def column_centers(pages_lines):
    """Estimate the 4 price-column centres from numeric tokens."""
    seeds = [347.0, 430.0, 507.0, 587.0]
    xs = []
    for lines in pages_lines:
        for _y, ts in lines:
            for x_min, x_max, t in ts:
                if re.fullmatch(r"\d+|-", t) and 300 < (x_min + x_max) / 2 < 630:
                    xs.append((x_min + x_max) / 2)
    centers = list(seeds)
    for _ in range(10):
        groups = [[] for _ in centers]
        for x in xs:
            j = min(range(4), key=lambda i: abs(centers[i] - x))
            groups[j].append(x)
        new = [sum(g) / len(g) if g else c for g, c in zip(groups, centers)]
        if max(abs(a - b) for a, b in zip(new, centers)) < 0.5:
            centers = new
            break
        centers = new
    return centers


def assign_columns(tokens, centers):
    """tokens: [(centre, value)] in the price zone. Returns dict col->value.

    A token >20 units from its nearest column centre is a merged cell
    spanning the adult+student columns: it is the ADULT price.
    """
    out = {}
    for centre, value in tokens:
        dists = sorted((abs(centre - c), i) for i, c in enumerate(centers))
        nearest_d, nearest_i = dists[0]
        if nearest_d <= 20:
            col = nearest_i
        else:
            pair = (0, 1) if nearest_i <= 1 else (2, 3)
            col = pair[0]
        out.setdefault(col, value)
    return out


def _is_incomplete_name(name: str) -> bool:
    if name.count("(") != name.count(")"):
        return True
    last = re.sub(r"[^a-z ]", "", name.lower()).split()
    return bool(last) and last[-1] in DANGLING_LAST_WORDS


def _is_junk_name(text: str) -> bool:
    low = text.lower().strip()
    if any(rx.search(low) for rx in JUNK_NAME_RES):
        return True
    if re.fullmatch(r"[a-z]+", low) and low in JUNK_SINGLE_WORDS:
        return True
    return False


def parse_pdf(bbox_html: str):
    pages = re.split(r"<page ", bbox_html)[1:]
    pages_lines = [group_lines(p) for p in pages]
    centers = column_centers(pages_lines)
    print(f"[parse] price-column centres: {[round(c) for c in centers]}")

    rows = []
    skipped = []
    gov = None
    pending_name = []   # name-only lines waiting to be placed
    pending_data = None  # data line waiting for its name line
    last_row = None
    in_paren = False    # inside the "(Includes ...)" description block
    prev_was_note = False  # previous line was the "Make sure ..." note

    def apply_trailing():
        """If the last finished row's name is incomplete, the pending
        fragments belong to it, not to the next row."""
        nonlocal pending_name, last_row
        pending_name = [p for p in pending_name if not _is_junk_name(p)]
        if pending_name and last_row is not None \
                and _is_incomplete_name(last_row["name"]):
            last_row["name"] = clean_name(
                last_row["name"] + " " + " ".join(pending_name))
        pending_name = []

    def finish_row(row):
        nonlocal last_row
        if row["name"].lower() == "the sphinx":
            # No standard ticket (private visits only); the "200" sits
            # between price columns, so it is kept in the hours string
            # instead of being attributed to a price column.
            row["priceEg"] = row["priceForeign"] = row["priceStudent"] = None
            row["hours"] = (
                "After official working hours "
                "(private visits only + site opening fee 200 EGP)"
            )
        lname = row["name"].lower()
        if _is_junk_name(row["name"]):
            skipped.append((row["name"], "junk name (date/event leftover)"))
            return
        if any(s in lname for s in SKIP_NAME_SUBSTRINGS):
            skipped.append((row["name"], "not a site (audio/parking/bundle/event)"))
            return
        row["gov"] = gov
        rows.append(row)
        last_row = row

    def make_row(name, prices, hours):
        def col(i):
            v = prices.get(i)
            if v is None:
                return None
            return 0 if v == "-" else int(v)
        row = {
            "name": clean_name(name),
            "priceEg": col(0),
            "priceForeign": col(2),
            "priceStudent": col(3),
            "hours": hours,
            "_egStudent": col(1),
        }
        return row

    for lines in pages_lines:
        for _y, ts in lines:
            text = " ".join(t for _x, _xm, t in ts)
            low = text.lower()
            first_x = ts[0][0]

            price_tokens = [
                ((x_min + x_max) / 2, t)
                for x_min, x_max, t in ts
                if re.fullmatch(r"\d+|-", t) and 300 < (x_min + x_max) / 2 < 630
            ]
            n_digits = sum(1 for _c, t in price_tokens if t != "-")
            n_dashes = len(price_tokens) - n_digits
            name_words = [(x_min, x_max, t) for x_min, x_max, t in ts
                          if x_max < 300]
            name_part = " ".join(t for _x, _xm, t in name_words).strip()
            hours_words = [(x_min, x_max, t) for x_min, x_max, t in ts
                           if x_min >= 630]
            hours = " ".join(t for _x, _xm, t in hours_words).strip() or None
            if hours:
                hours = re.sub(r"\s+", " ", hours)
            is_data = (
                n_digits >= 1 or n_dashes >= 2
                or "within" in low or "dollars" in low
                or (bool(name_part) and bool(hours_words))
            )

            if not is_data:
                # --- headers: governorate / category ---
                hit_gov = hit_cat = None
                for key, val in GOVERNORATES.items():
                    if key in low:
                        hit_gov = val
                        break
                for key, val in CATEGORIES.items():
                    if key in low:
                        hit_cat = val
                        break
                if hit_gov or hit_cat:
                    remainder = low
                    for key in list(GOVERNORATES) + list(CATEGORIES) + list(HEADER_WORDS):
                        remainder = remainder.replace(key, " ")
                    remainder = re.sub(r"[^a-z]", "", remainder)
                    if not remainder:
                        if hit_gov:
                            gov = hit_gov
                        apply_trailing()
                        prev_was_note = False
                        in_paren = False
                        continue
                if low.strip() in SUBHEADERS or any(
                        s in low for s in SUBHEADERS):
                    prev_was_note = False
                    continue
                if "ticket prices" in low or "visiting times" in low \
                        or ("egyptian" in low and "student" in low
                            and "foreign" in low):
                    apply_trailing()
                    prev_was_note = False
                    in_paren = False
                    continue
                if "make sure" in low:
                    prev_was_note = True
                    continue
                # hours continuation of the previous row?
                if last_row is not None and (
                    "from" in low or any(d in low for d in DAY_WORDS)
                    or "24 hours" in low
                    or re.search(r"\d{1,2}:\d{2}\s*[ap]m", low)
                ):
                    cont = re.sub(r"\s+", " ", text).strip()
                    if last_row["hours"]:
                        last_row["hours"] += "; " + cont
                    else:
                        last_row["hours"] = cont
                    prev_was_note = False
                    continue
                # name-only line (names start at x=78 in this PDF)
                if first_x < 200 and text.strip():
                    if prev_was_note:
                        # subject heading of the "Make sure ..." note
                        prev_was_note = False
                        continue
                    if in_paren:
                        if "," in text:
                            continue  # description list continuation
                        in_paren = False  # a real name line ends the block
                    if text.strip().startswith("(") and len(text.strip()) > 35:
                        in_paren = True  # "(Includes ...)" description
                        continue
                    if pending_data is not None:
                        flush_name = " ".join(
                            [p for p in pending_name if not _is_junk_name(p)]
                            + [text])
                        pending_name = []
                        pending_data["name"] = clean_name(flush_name)
                        finish_row(pending_data)
                        pending_data = None
                    else:
                        pending_name.append(text.strip())
                    continue
                # orphan line (e.g. "two Temples"): ignore
                prev_was_note = False
                continue

            # --- data line ---
            prev_was_note = False
            in_paren = False
            if "car" in low and "egy" in low:
                skipped.append((text, "parking-ticket line"))
                continue
            if text.strip().startswith(")"):
                # continuation of the previous row (the Sphinx
                # "(Private visits only + Site opening fee) 200" line)
                skipped.append((text, "name continuation of previous row"))
                continue
            if "dollars" in low or "within" in low:
                prices = {}
            else:
                prices = assign_columns(price_tokens, centers)
            row = make_row("", prices, hours)
            if pending_data is not None and (name_part or pending_name):
                skipped.append((str(pending_data),
                                "data line orphaned (name line eaten)"))
                pending_data = None
            if name_part:
                # named data line: pending fragments are either the
                # trailing completion of the previous row (its name is
                # incomplete) or this row's leading name. Junk fragments
                # (parking-wrap orphans like "Ombo") are dropped.
                dropped = [p for p in pending_name if _is_junk_name(p)]
                if dropped:
                    skipped.append((" / ".join(dropped),
                                    "junk pending fragment dropped"))
                pending_name = [p for p in pending_name
                                if not _is_junk_name(p)]
                if pending_name:
                    if last_row is not None and _is_incomplete_name(last_row["name"]):
                        apply_trailing()
                        row["name"] = clean_name(name_part)
                    else:
                        row["name"] = clean_name(
                            " ".join(pending_name + [name_part]))
                        pending_name = []
                else:
                    row["name"] = clean_name(name_part)
                finish_row(row)
            elif pending_name:
                # numbers-only line: pending is this row's leading name
                # ONLY if it is exactly one non-junk item; otherwise the
                # pending text is junk (event/parking leftovers) and the
                # real name follows on the next line. Exception: when the
                # previous row's name is incomplete, the leading pending
                # items complete it and only the last item names this row
                # (e.g. "al-Dahab" + "The Mawlawiyya Takiyya").
                if last_row is not None and _is_incomplete_name(last_row["name"]):
                    if len(pending_name) >= 2:
                        trailing = pending_name[:-1]
                        last_row["name"] = clean_name(
                            last_row["name"] + " " + " ".join(trailing))
                        row["name"] = clean_name(pending_name[-1])
                        pending_name = []
                        finish_row(row)
                    else:
                        apply_trailing()
                        if pending_data is not None:
                            skipped.append((str(pending_data),
                                            "data line with no name"))
                        pending_data = row
                    continue
                good = [p for p in pending_name if not _is_junk_name(p)]
                if len(pending_name) == 1 and len(good) == 1:
                    row["name"] = clean_name(pending_name[0])
                    pending_name = []
                    finish_row(row)
                else:
                    skipped.append((" / ".join(pending_name),
                                    "pending name dropped (junk/multi-item)"))
                    pending_name = []
                    if pending_data is not None:
                        skipped.append((str(pending_data),
                                        "data line with no name"))
                    pending_data = row
            else:
                # numbers line first, name on the following line(s)
                if pending_data is not None:
                    skipped.append((str(pending_data), "data line with no name"))
                pending_data = row
    apply_trailing()
    if pending_data is not None:
        skipped.append((str(pending_data), "trailing data line with no name"))
    return rows, skipped


# ---------------------------------------------------------------- GEM hours

def fetch_gem_hours():
    """Try the live tickets.gem.eg homepage; fall back to the copy
    verified by a browser fetch on 2026-11-28 (see GEM_HOURS_FALLBACK)."""
    try:
        req = urllib.request.Request(GEM_URL, headers=UA)
        with urllib.request.urlopen(req, timeout=20) as resp:
            html = resp.read().decode("utf-8", errors="replace")
        m = re.search(
            r"(Sunday, Monday.*?last entry is one hour before galleries closing time)",
            html, re.IGNORECASE | re.DOTALL,
        )
        if m:
            hours = re.sub(r"<[^>]+>", " ", m.group(1))
            hours = re.sub(r"\s+", " ", hours).strip()
            # restore the separators the tag-strip collapses
            hours = re.sub(r"\s+(Saturday, Wednesday:)", r"; \1", hours)
            hours = re.sub(r"\s+(Last entry is)", r"; \1", hours)
            hours = re.sub(r"(PM|AM)\s+(Galleries)", r"\1, \2", hours)
            print("[fetch] GEM hours from live page")
            return hours
        print("[fetch] WARNING: GEM live page has no hours block; using "
              "verified fallback", file=sys.stderr)
    except Exception as exc:  # noqa: BLE001 - WAF blocks direct VM requests
        print(f"[fetch] WARNING: GEM live fetch failed ({exc}); using "
              "verified fallback", file=sys.stderr)
    print("[fetch] GEM hours from verified fallback (browser fetch 2026-11-28)")
    return GEM_HOURS_FALLBACK


# ---------------------------------------------------------------- records

def slugify(name: str) -> str:
    s = unicodedata.normalize("NFKD", name)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.lower()
    s = re.sub(r"^the\s+", "", s)
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def gov_slug(gov):
    return re.sub(r"[^a-z0-9]+", "-", (gov or "unknown").lower()).strip("-")


def build_records(rows):
    seen = {}
    records = []
    for row in rows:
        base = "ministry-" + slugify(row["name"])
        rid = base
        if rid in seen:
            rid = f"{base}-{gov_slug(row['gov'])}"
        if rid in seen:  # pragma: no cover - safety net
            n = 2
            while f"{rid}-{n}" in seen:
                n += 1
            rid = f"{rid}-{n}"
        seen[rid] = True
        hours = {"ar": None, "en": row["hours"]} if row["hours"] else {"ar": None, "en": None}
        records.append({
            "id": rid,
            "type": "attraction",
            "name": {"ar": None, "en": row["name"]},
            "desc": {"ar": None, "en": None},
            "gov": {"ar": None, "en": row["gov"]},
            "city": {"ar": None, "en": None},
            "cat": categorize(row["name"]),
            "lat": None,
            "lng": None,
            "coordsVerified": "none",
            "coordsSource": None,
            "hours": hours,
            "priceEg": row["priceEg"],
            "priceForeign": row["priceForeign"],
            "priceStudent": row["priceStudent"],
            "priceChild": None,
            "rating": None,
            "reviews": None,
            "phone": None,
            "phoneSource": None,
            "address": None,
            "transport": None,
            "duration": None,
            "source": PDF_URL,
            "license": LICENSE,
            "fetchedAt": FETCHED_AT,
            "verified": False,
            "origin": "ministry",
        })
    return records


def gem_record():
    return {
        "id": "ministry-grand-egyptian-museum",
        "type": "attraction",
        "name": {"ar": None, "en": "Grand Egyptian Museum"},
        "desc": {"ar": None, "en": None},
        "gov": {"ar": None, "en": "Giza"},
        "city": {"ar": None, "en": None},
        "cat": "cultural",
        "lat": None,
        "lng": None,
        "coordsVerified": "none",
        "coordsSource": None,
        "hours": {"ar": None, "en": fetch_gem_hours()},
        "priceEg": None,
        "priceForeign": None,
        "priceStudent": None,
        "priceChild": None,
        "rating": None,
        "reviews": None,
        "phone": None,
        "phoneSource": None,
        "address": None,
        "transport": None,
        "duration": None,
        "source": GEM_SOURCE_URL,
        "license": LICENSE,
        "fetchedAt": FETCHED_AT,
        "verified": False,
        "origin": "ministry",
    }


# ---------------------------------------------------------------- cross-check

STOPWORDS = {
    "the", "of", "at", "in", "and", "a", "an", "el", "al", "es", "as",
    "for", "to", "on",
}
# Generic type words: dropped only in the reduced tiers.
TYPE_WORDS = {
    "temple", "museum", "palace", "mosque", "church", "monastery",
    "tomb", "citadel", "fort", "site", "area", "necropolis", "city",
    "garden", "park", "house", "complex", "route", "island", "lake",
    "mountain", "amphitheatre", "amphitheater", "catacombs", "catacomb",
    "archaeological", "antiquities", "national", "village",
}
SPELLING = {
    "saint": "st", "graeco": "greco", "jewellery": "jewelry",
    "sety": "seti", "muizz": "moez", "hassan": "hasan", "nubian": "nubia",
    "dendera": "dendara", "bahariyya": "bahariya", "gabal": "jabal",
    "gebel": "jabal", "tayr": "tair", "ghuweita": "ghweita",
    "ebn": "ibn", "shuqafa": "shoqafa", "dekka": "dikka",
    "rameses": "ramesses", "wikalat": "wikala",
}

# Curated strong-match aliases, keyed by the PDF record's normalised
# full name (lowercase, non-alphanumerics -> single spaces). Each is a
# well-established identity (same site, different published name).
ALIASES = {
    "temple of dendara": "mg-dendera-temple",        # Dendara = Hathor temple
    "temple of esna": "mg-esna-temple-khnum",        # Esna = Khnum temple
    "temple of edfu": "mg-edfu-temple",              # Edfu = Horus temple
    "temple of tod": "mg-temple-of-montu-tod",       # Tod = Montu temple
    "temple of sety i": "mg-seti-i-temple-qurna",    # Qurna Seti temple
    "monastery of st paul": "mg-st-paul-monastery",  # + "the Anchorite"
    "al qasr": "mg-al-qasr-village-dakhla",          # Dakhla Islamic village
    "temple of aghurmi": "mg-oracle-temple-siwa",    # Oracle temple, Aghurmi
    "tombs of gabal al mawta": "mg-gebel-el-mawta",  # Mountain of the Dead
    "rommel s cave museum": "mg-rommel-museum",      # Rommel's cave, Matrouh
    "gabal al tayr": "mg-jabal-el-tair-monastery",   # monastery at Jabal el-Tair
    "salah al din al ayyubi citadel": "mg-saladin-citadel",
    "the egyptian museum in cairo": "mg-egyptian-museum",
    "giza necropolis": "mg-giza-pyramids",           # Giza plateau + Sphinx
    "nilometer": "mg-nilometer-roda",                # Rhoda Island Nilometer
    "monastery of st pshoi": "mg-monastery-saint-bishoy",  # Pshoi = Bishoy
}


def _norm_tokens(text: str):
    text = text.replace("\u2019", "'").replace("\u02bc", "'")
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.lower()
    # drop apostrophes BEFORE splitting, so "Mu'izz" stays one token
    text = text.replace("'", "")
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    out = []
    for tok in text.split():
        if tok in STOPWORDS or len(tok) == 1:
            continue
        tok = re.sub(r"^(al|el|es|as)-", "", tok)
        tok = SPELLING.get(tok, tok)
        if tok.endswith("s") and not tok.endswith(("ss", "us", "is", "ses")) \
                and len(tok) > 3:
            tok = tok[:-1]
        out.append(tok)
    return out


def _name_keys(name_en: str):
    """(full_tokens, part_tokens_list) for a name.

    Parts: pre-paren text, paren contents, em-dash / slash parts (only
    the first part, or parts with >=2 tokens — a bare location suffix
    such as "— Tanta" must not become a standalone key).
    """
    full = _norm_tokens(name_en)
    parts = []
    pre_paren = name_en.split("(")[0].strip()
    if pre_paren and pre_paren != name_en:
        parts.append(_norm_tokens(pre_paren))
    parts.extend(_norm_tokens(p) for p in re.findall(r"\(([^)]*)\)", name_en))
    for sep in ("—", "/"):
        chunks = [c.strip() for c in name_en.split(sep)]
        for i, c in enumerate(chunks):
            if c and (i == 0 or len(_norm_tokens(c)) >= 2):
                parts.append(_norm_tokens(c))
    parts = [p for p in parts if p and p != full]
    return full, parts


def _reduced(tokens):
    return frozenset(t for t in tokens if t not in TYPE_WORDS)


def _norm_gov(gov):
    if not gov:
        return None
    g = gov.lower().strip()
    g = re.sub(r"\bgovernorate\b", "", g).strip()
    g = {"marsa matrouh": "matrouh", "al-sharqiyya": "sharqia",
         "el minya": "minya", "al beheira": "beheira",
         "kafr al-sheikh": "kafr el sheikh"}.get(g, g)
    return re.sub(r"\s+", " ", g)


def cross_check(records):
    """Mark verified:true ONLY on a strong name match against the core.

    Tiers, in order (first unique governorate-compatible match wins):
      alias:  curated ALIASES (documented identities).
      tier 1: full-name token-set equality (type words kept).
      tier 2: full/parts token-set equality (paren/dash/slash parts).
      tier 3: tier 1 with type words dropped.
      tier 4: tier 2 with type words dropped.
    If a tier yields more than one candidate, the record stays
    verified:false (ambiguous). Returns (n_verified, match_log,
    ambiguous_list).
    """
    core = json.loads(CORE_PLACES.read_text(encoding="utf-8"))
    by_id = {c["id"]: c for c in core}

    def gov_of(c):
        return _norm_gov((c.get("gov") or {}).get("en"))

    # indexes: key -> [(core_id, core_gov)]
    full_idx, parts_idx, full_red_idx, parts_red_idx = {}, {}, {}, {}
    for c in core:
        cg = gov_of(c)
        full, parts = _name_keys(c["name"]["en"])
        full_idx.setdefault(frozenset(full), []).append((c["id"], cg))
        for p in parts:
            parts_idx.setdefault(frozenset(p), []).append((c["id"], cg))
        rf = _reduced(full)
        if rf:
            full_red_idx.setdefault(rf, []).append((c["id"], cg))
        for p in parts:
            rp = _reduced(p)
            if rp:
                parts_red_idx.setdefault(rp, []).append((c["id"], cg))

    def merged(a, b):
        out = {k: list(v) for k, v in a.items()}
        for k, v in b.items():
            out.setdefault(k, []).extend(v)
        return out

    # tier 2/4 look a PDF key up against core full names AND core parts
    all_idx = merged(full_idx, parts_idx)
    all_red_idx = merged(full_red_idx, parts_red_idx)

    def lookup(index, keys, pdf_gov):
        uniq = set()
        for key in keys:
            for cid, cg in index.get(key, []):
                if cg is None or pdf_gov is None or cg == pdf_gov:
                    uniq.add(cid)
        return uniq

    log = []
    ambiguous = []
    n_verified = 0
    for rec in records:
        pdf_gov = _norm_gov(rec["gov"]["en"])
        pdf_name = rec["name"]["en"]
        matched = None
        stage = None
        alias_key = re.sub(r"[^a-z0-9]+", " ", pdf_name.lower()).strip()
        if alias_key in ALIASES:
            # Aliases are documented full-name identities, so no gov
            # check here: the PDF groups Esna and Tod under Qena while
            # the core (correctly, administratively) puts them under
            # Luxor. The full name is specific enough on its own.
            cid = ALIASES[alias_key]
            if cid in by_id:
                matched, stage = cid, "alias"
        full, parts = _name_keys(pdf_name)
        tiers = [
            ("tier1", full_idx, [frozenset(full)]),
            ("tier2", all_idx, [frozenset(p) for p in parts]
             + [frozenset(full)]),
            ("tier3", full_red_idx,
             [_reduced(full)] if _reduced(full) else []),
            ("tier4", all_red_idx,
             [_reduced(p) for p in parts] + ([_reduced(full)]
                                             if _reduced(full) else [])),
        ]
        for stage_name, index, keys in tiers:
            if matched is not None:
                break
            if not keys:
                continue
            uniq = lookup(index, keys, pdf_gov)
            if len(uniq) == 1:
                matched, stage = next(iter(uniq)), stage_name
            elif len(uniq) > 1:
                ambiguous.append((rec["id"], sorted(uniq), stage_name))
        if matched:
            rec["verified"] = True
            n_verified += 1
            log.append((rec["id"], matched, stage))
    return n_verified, log, ambiguous


# ---------------------------------------------------------------- validation

REQUIRED = ["id", "type", "name", "source", "license", "fetchedAt",
            "verified", "origin"]


def validate(records):
    ids = set()
    for rec in records:
        for f in REQUIRED:
            assert f in rec and rec[f] not in (None, ""), f"{rec.get('id')}: missing {f}"
        assert rec["id"] not in ids, f"duplicate id {rec['id']}"
        ids.add(rec["id"])
        assert rec["origin"] == "ministry"
        assert isinstance(rec["verified"], bool)
        for pf in ("priceEg", "priceForeign", "priceStudent", "priceChild"):
            v = rec[pf]
            assert v is None or (isinstance(v, (int, float)) and v >= 0), \
                f"{rec['id']}: bad {pf}={v}"
        assert rec["type"] in ("place", "attraction")
    print(f"[validate] OK: {len(records)} records, {len(ids)} unique ids")


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-download", action="store_true",
                    help="reuse the local PDF copy instead of downloading")
    ap.add_argument("--pdf", default=str(PDF_PATH))
    ap.add_argument("--out", default=str(HERE / "records.json"))
    args = ap.parse_args()

    pdf = Path(args.pdf)
    if not args.no_download:
        pdf = download_pdf(pdf)
    elif not pdf.exists():
        raise SystemExit(f"[fetch] ERROR: no local PDF at {pdf}")

    rows, skipped = parse_pdf(extract_bbox(pdf))
    print(f"[parse] {len(rows)} site rows parsed, {len(skipped)} lines skipped")
    for name, reason in skipped:
        print(f"         skip: {name} ({reason})")

    records = build_records(rows)
    records.append(gem_record())

    n_verified, match_log, ambiguous = cross_check(records)
    for rid, cid, stage in match_log:
        print(f"[match] {rid} -> {cid} ({stage})")
    for rid, cands, stage in ambiguous:
        print(f"[match] AMBIGUOUS (stays false): {rid} -> {cands} ({stage})")

    validate(records)
    out = Path(args.out)
    out.write_text(json.dumps(records, ensure_ascii=False, indent=1) + "\n",
                   encoding="utf-8")
    n_prices = sum(1 for r in records
                   if r["priceEg"] is not None or r["priceForeign"] is not None)
    n_hours = sum(1 for r in records if r["hours"]["en"])
    print(f"[done] wrote {out} ({len(records)} records)")
    print(f"[done] verified:true={n_verified}  verified:false="
          f"{len(records) - n_verified}")
    print(f"[done] with prices={n_prices}  with hours={n_hours}")


if __name__ == "__main__":
    main()
