# Author: ArslanML-Dev
# Project: Yatranama
"""Builds public/data/lucknow-places.json: local eateries and craft shops in Lucknow.

The source is the open Overture Maps places set (CDLA-Permissive-2.0, Apache-2.0 and CC0
records). Every record carries a confidence that the place exists; we keep the surer ones,
leave out national chains, and drop names that are adverts, malls or flats.

    pip install pyarrow requests
    python scripts/city-places.py 2026-12-16.0
"""
import io
import json
import re
import sys

import pyarrow.parquet as pq
import requests

BUCKET = "https://overturemaps-us-west-2.s3.amazonaws.com/"
SOUTH, WEST, NORTH, EAST = 26.70, 80.78, 27.02, 81.12
SURE_FOOD, SURE_SHOP = 0.75, 0.6
OUT = "public/data/lucknow-places.json"

CHAINS = r"kfc|mc ?donald|macdonald|domino|pizza hut|subway|starbucks|coffee day|barista|costa coffee|baskin|burger king|burger singh|wow!? ?momo|haldiram|bikanervala|bikanerwala|third wave|blue tokai|chaayos|chai point|chai sutta|theobroma|barbeque nation|absolute barbe|la pino|papa john|taco bell|popeyes|faasos|behrouz|oven ?story|natural.? ice|havmor|amul|keventers|giani|mamagoto|punjab grill|biryani by kilo|box8|eatfit|rebel foods|wat.a.burger|cream stone|nothing before coffee|biryani blues|goli vada|wow china|cafe delhi heights|chili'?s|nando"
NOT_FOOD = r"\bmall\b|apartment|developer|enterprise|hospital|limited|\bltd\b|pvt|uttar pradesh|\bcity\b|school|classes|college|\bclub\b|hookah|\bbar\b|lounge|brew|\bpub\b|\bwine|hotel(?!.*(alamgir|charminar|jehangir|jahangir))|resort|oyo|\blawn|banquet|party|event|cater|delivery|customi|medan?ta|apollo|gym|studio|salon|temple|mandir|marriage|nagar$|sector|canteen|police|\bopd\b|fellow|love garden|headquarter|admiral|\bgroup\b|industr|tiffin serv|cloud kitchen|online|\.com|near |lucknow,| (of|at|in)$|treat|counter|juice box"

# First match wins, so the most telling word comes first.
KINDS = [
    ("kebab", r"kebab|kabab|kababi|tunda[yi]|seekh|galou?ti"),
    ("biryani", r"bir[iy]y?ani|pulao"),
    ("nihari", r"nihari|kulch[ae]|paya\b"),
    ("chaat", r"chaa?t\b|golgapp|pani ?puri|tikki|batashe|bhel"),
    ("kachori", r"khasta|kachau?ri|kachori|samosa|poori|\bpuri\b|vada"),
    ("lassi", r"\blassi|thandai|juice|shake|sharbat"),
    ("kulfi", r"kulfi|ice ?cream|faluda|gelato"),
    ("tea", r"chai|tea\b|chuski|bun makkhan|bun maska"),
    ("sweets", r"sweet|mithai|misthan|mishthan|misth?ann|laddoo|laddu|halwai|rabri|petha|bhog\b|ram asr?ey|radhey"),
    ("south", r"dosa|idli|udipi|udupi|south ind|sagar ratna|madras"),
    ("bakery", r"baker|bakes|cake|bakehouse|patiss"),
    ("awadhi", r"dastarkhwan|awadh|nawab|lucknowi|mughal|mughlai|zaika|korma|tehri"),
    ("dhaba", r"dhaba|bhojnalay|bhojanalay|rasoi|thali|baati|bati chokha"),
    ("coffee", r"caf[eé]|coffee"),
]
BY_CATEGORY = {"bakery": "bakery", "dessert_shop": "sweets", "ice_cream_shop": "kulfi", "cafe": "coffee", "coffee_shop": "coffee", "tea_room": "tea", "candy_store": "sweets", "patisserie_cake_shop": "bakery", "vegetarian_restaurant": "veg", "food_truck_stand": "street"}
CRAFT = [
    ("chikan", r"chikan"),
    ("zari", r"zard?o?[sz]i|zari\b"),
    ("attar", r"perfumer|\bit+ar|\battar\b"),
    ("handloom", r"handloom|khadi (emporium|gram)|gandhi ashram|handi?craft|shilp"),
    ("books", r"book ?sell|danish mahal|universal book"),
]


class Remote(io.RawIOBase):
    """A file on the web, read a piece at a time, so only the rows around Lucknow are downloaded."""

    def __init__(self, key, size):
        self.key, self.size, self.at, self.http = key, size, 0, requests.Session()

    def seekable(self):
        return True

    def readable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, offset, whence=0):
        self.at = (0, self.at, self.size)[whence] + offset
        return self.at

    def readinto(self, buffer):
        end = min(self.at + len(buffer), self.size) - 1
        if end < self.at:
            return 0
        res = self.http.get(BUCKET + self.key, headers={"Range": f"bytes={self.at}-{end}"}, timeout=90)
        res.raise_for_status()
        buffer[: len(res.content)] = res.content
        self.at += len(res.content)
        return len(res.content)


def rows_near_lucknow(release):
    listing = requests.get(BUCKET, params={"list-type": 2, "prefix": f"release/{release}/theme=places/type=place/"}, timeout=60).text
    files = zip(re.findall(r"<Key>([^<]+)</Key>", listing), map(int, re.findall(r"<Size>(\d+)</Size>", listing)))
    for key, size in files:
        parquet = pq.ParquetFile(io.BufferedReader(Remote(key, size), buffer_size=1 << 16))
        meta = parquet.metadata
        column = {meta.schema.column(i).path: i for i in range(meta.num_columns)}
        for group in range(meta.num_row_groups):
            edge = {c: meta.row_group(group).column(column[f"bbox.{c}"]).statistics for c in ("xmin", "xmax", "ymin", "ymax")}
            if edge["xmin"].min > EAST or edge["xmax"].max < WEST or edge["ymin"].min > NORTH or edge["ymax"].max < SOUTH:
                continue
            for row in parquet.read_row_group(group, columns=["names", "taxonomy", "basic_category", "confidence", "addresses", "bbox", "operating_status"]).to_pylist():
                if WEST <= row["bbox"]["xmin"] <= EAST and SOUTH <= row["bbox"]["ymin"] <= NORTH:
                    yield row


def clean_name(name):
    name = re.sub(r"\s+", " ", re.split(r"\s[-–]\s|[|(,:]", name)[0]).strip(" .,-")
    name = re.sub(r",? (in )?lucknow$", "", name, flags=re.I)
    return name.title() if name.islower() or name.isupper() else name


def usable(name):
    return 3 < len(name) <= 38 and re.search(r"[A-Za-z]{3}", name) and not re.search(r"[#@!?\u0900-\uffff]|\d{3}", name)


def kind_of(name, table):
    return next((kind for kind, words in table if re.search(words, name, re.I)), None)


def short_address(row):
    text = ((row["addresses"] or [{}])[0].get("freeform") or "").strip()
    text = re.sub(r",? *(lucknow|uttar pradesh|up|india|\d{6})\b.*$", "", text, flags=re.I).strip(" ,.-")
    return text if 4 < len(text) <= 60 and not re.search(r"[\u0900-\uffff]", text) else ""


def main(release):
    eat, shops, seen = [], [], {}
    rows = sorted(rows_near_lucknow(release), key=lambda r: -r["confidence"])
    for row in rows:
        family = ((row["taxonomy"] or {}).get("hierarchy") or [""])[0]
        name = clean_name(row["names"]["primary"] or "")
        if row["operating_status"] == "permanently_closed" or not usable(name):
            continue
        craft = kind_of(name, CRAFT) if family == "shopping" and row["confidence"] >= SURE_SHOP else None
        food = family == "food_and_drink" and row["confidence"] >= SURE_FOOD and not re.search(CHAINS + "|" + NOT_FOOD, name, re.I)
        if not craft and not food:
            continue
        lat, lng = round(row["bbox"]["ymin"], 5), round(row["bbox"]["xmin"], 5)
        key = re.sub(r"[^a-z]", "", name.lower())
        if any(abs(lat - a) + abs(lng - b) < 0.006 for a, b in seen.get(key, [])):
            continue
        seen.setdefault(key, []).append((lat, lng))
        kind = craft or kind_of(name, KINDS) or BY_CATEGORY.get(row["basic_category"]) or "restaurant"
        entry = [name, lat, lng, kind]
        address = short_address(row)
        if address:
            entry.append(address)
        (shops if craft else eat).append(entry)
    # What the city is known for comes first; inside a kind, the surest record comes first.
    first = ["kebab", "biryani", "awadhi", "nihari", "chaat", "kachori", "lassi", "kulfi", "street", "sweets", "tea", "dhaba"]
    eat.sort(key=lambda r: first.index(r[3]) if r[3] in first else len(first))
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"source": "Overture Maps Foundation", "release": release, "eat": eat, "shops": shops}, f, ensure_ascii=False, separators=(",", ":"))
    print(len(eat), "eateries,", len(shops), "craft shops")


if __name__ == "__main__":
    main(sys.argv[1])
