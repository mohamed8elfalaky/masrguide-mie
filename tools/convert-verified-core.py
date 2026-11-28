#!/usr/bin/env python3
"""Convert the MasrGuide verified core (live data-v2.json) into MIE corpus records.

Reads ~/workspace/masrguide-v2/data-v2.json (source of truth, 617 places + 464 services)
and writes corpus/verified-core/places.json + services.json in the MIE corpus schema
(see corpus/schema.json). The core is verified:true — it is our own compilation from
cited public sources, and every record keeps its source URL.

Usage: python3 tools/convert-verified-core.py [--data PATH] [--out DIR]
"""
import argparse
import json
import os
import sys

CORE_LICENSE = "MasrGuide verified core — compiled from cited public sources (see source URL per record)"
EXPORT_DATE = "2026-11-28"


def to_text(v):
    """Normalise a {ar,en} dict or plain string into {ar,en} with nulls."""
    if isinstance(v, dict):
        return {"ar": v.get("ar"), "en": v.get("en")}
    if isinstance(v, str):
        return {"ar": v, "en": v}
    return {"ar": None, "en": None}


def convert_place(p):
    return {
        "id": "mg-" + p["id"],
        "type": "place",
        "name": to_text(p.get("name")),
        "desc": to_text(p.get("desc")),
        "gov": to_text(p.get("gov")),
        "city": to_text(p.get("city")),
        "cat": p.get("cat"),
        "lat": p.get("lat"),
        "lng": p.get("lng"),
        "coordsVerified": p.get("coordsVerified") or "unknown",
        "coordsSource": p.get("coordsSource"),
        "hours": to_text(p.get("hours")) if p.get("hours") else {"ar": None, "en": None},
        "priceEg": p.get("priceEg"),
        "priceForeign": p.get("priceForeign"),
        "priceStudent": p.get("priceStudent"),
        "priceChild": p.get("priceChild"),
        "rating": p.get("rating"),
        "reviews": p.get("reviews"),
        "phone": p.get("phone"),
        "phoneSource": p.get("phoneSource"),
        "address": p.get("address"),
        "transport": p.get("transport"),
        "duration": to_text(p.get("duration")) if p.get("duration") else {"ar": None, "en": None},
        "source": p.get("source") or "",
        "license": CORE_LICENSE,
        "fetchedAt": EXPORT_DATE,
        "verified": True,
        "origin": "masrguide-core",
    }


def convert_service(s):
    return {
        "id": "mg-" + s["id"],
        "type": s.get("type") or "service",
        "name": to_text(s.get("name")),
        "desc": {"ar": None, "en": None},
        "gov": to_text(s.get("gov")) if s.get("gov") else {"ar": None, "en": None},
        "city": to_text(s.get("city")) if s.get("city") else {"ar": None, "en": None},
        "cat": s.get("type"),
        "lat": s.get("lat"),
        "lng": s.get("lng"),
        "coordsVerified": s.get("coordsVerified") or "unknown",
        "coordsSource": s.get("coordsSource"),
        "hours": to_text(s.get("hours")) if s.get("hours") else {"ar": None, "en": None},
        "priceEg": None,
        "priceForeign": None,
        "priceStudent": None,
        "priceChild": None,
        "rating": s.get("rating"),
        "reviews": s.get("reviews"),
        "phone": s.get("phone"),
        "phoneSource": s.get("phoneSource"),
        "address": s.get("address"),
        "transport": None,
        "duration": {"ar": None, "en": None},
        "source": s.get("source") or "",
        "license": CORE_LICENSE,
        "fetchedAt": EXPORT_DATE,
        "verified": True,
        "origin": "masrguide-core",
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=os.path.expanduser("~/workspace/masrguide-v2/data-v2.json"))
    ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "corpus", "verified-core"))
    args = ap.parse_args()
    with open(args.data, encoding="utf-8") as f:
        data = json.load(f)
    places = [convert_place(p) for p in data.get("places", [])]
    services = [convert_service(s) for s in data.get("services", [])]
    os.makedirs(args.out, exist_ok=True)
    with open(os.path.join(args.out, "places.json"), "w", encoding="utf-8") as f:
        json.dump(places, f, ensure_ascii=False, indent=1)
    with open(os.path.join(args.out, "services.json"), "w", encoding="utf-8") as f:
        json.dump(services, f, ensure_ascii=False, indent=1)
    print(f"places: {len(places)} -> {os.path.join(args.out, 'places.json')}")
    print(f"services: {len(services)} -> {os.path.join(args.out, 'services.json')}")
    # quick honesty check: how many core places have a URL source?
    url_src = sum(1 for p in places if p["source"].startswith("http"))
    print(f"places with a URL source: {url_src}/{len(places)}; the rest keep their prose source as stored")


if __name__ == "__main__":
    main()
