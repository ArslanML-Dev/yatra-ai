# Author: ArslanML-Dev
# Project: Yatranama
"""Builds public/data/lucknow-hotels.json: Lucknow hotels missing from OpenStreetMap.

Same open source as city-places.py (Overture Maps). Only the surest records are kept.

    pip install pyarrow requests
    python scripts/city-hotels.py 2026-12-16.0
"""
import importlib.util
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).parent
spec = importlib.util.spec_from_file_location("city_places", HERE / "city-places.py")
places = importlib.util.module_from_spec(spec)
spec.loader.exec_module(places)

OUT = HERE.parent / "public/data/lucknow-hotels.json"
SURE = 0.93
# Well-known hotels whose best record is a little less sure.
KNOWN = r"^lebua$"
KINDS = {"hotel": "hotel", "resort": "hotel", "inn": "hotel", "lodging": "hotel", "bed_and_breakfast": "guest_house"}
NOT_HOTEL = r"lawn|banquet|marriage|party|hall\b|\bpg\b|paying guest|girls|boys|flat|apartment|restaurant|hospital|office|\bspa\b|booking|travel|tour\b|tours|\bcafe\b|dharamshala|student|housing|electronics|innovations|^nirala nagar$"
# Closed after the September 2022 fire, though the open record is still there.
CLOSED = r"levana"
# clean_name drops the city, which these names need.
FULL_NAME = {"Taj Mahal": "Taj Mahal Lucknow", "Hyatt Regency": "Hyatt Regency Lucknow", "Ginger": "Ginger Lucknow", "Lebua": "Lebua Lucknow"}
# Budget listings by booking brands: the same small hotel under several names.
RELISTED = r"\boyo\b|spot on|collection o|capital o|super townhouse|palette|fabhotel|hotel o\b|treebo|goroomgo"
FILLER = r"\b(the|hotels?|lucknow|by|and|in|an|ihg)\b"


def key_of(name):
    return re.sub(r"[^a-z]", "", re.sub(FILLER, "", name.lower()))


def main(release):
    hotels, seen = [], {}
    for row in sorted(places.rows_near_lucknow(release), key=lambda r: -r["confidence"]):
        kind = KINDS.get(row["basic_category"])
        name = places.clean_name((row["names"] or {}).get("primary") or "")
        if not kind or row["operating_status"] == "permanently_closed" or not places.usable(name):
            continue
        if row["confidence"] < SURE and not re.search(KNOWN, name, re.I):
            continue
        if re.search("|".join((NOT_HOTEL, RELISTED, CLOSED)), name, re.I):
            continue
        lat, lng, key = round(row["bbox"]["ymin"], 5), round(row["bbox"]["xmin"], 5), key_of(name)
        if len(key) < 4 or any(abs(lat - a) + abs(lng - b) < 0.02 for a, b in seen.get(key, [])):
            continue
        seen.setdefault(key, []).append((lat, lng))
        slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
        hotels.append([f"ov-{slug}-{len(seen[key])}", FULL_NAME.get(name, name), lat, lng, places.short_address(row), kind, ""])
    OUT.write_text(json.dumps({"source": "Overture Maps Foundation", "release": release, "hotels": hotels}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(hotels), "hotels")


if __name__ == "__main__":
    main(sys.argv[1])
