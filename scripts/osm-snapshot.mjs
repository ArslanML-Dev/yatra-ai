// Author: ArslanML-Dev
// Project: Yatranama
// Builds public/data/lucknow-osm.json: every hotel, hospital, pharmacy,
// mall, shop, grocery, gym, ATM, police station, toilet and eatery that
// OpenStreetMap knows inside Lucknow. The app reads this file first, so
// Nearby and Hotels answer instantly instead of waiting on a live
// Overpass query. Run by .github/workflows/osm-snapshot.yml (monthly).
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

const BBOX = "26.70,80.78,27.02,81.12"; // south,west,north,east
const MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
// Same tag values as lib/providers/overpass-essentials-provider.ts.
const CATEGORIES = {
  hospital: ["amenity", ["hospital"]],
  pharmacy: ["amenity", ["pharmacy"]],
  atm: ["amenity", ["atm"]],
  police: ["amenity", ["police"]],
  grocery: ["shop", ["supermarket", "convenience", "grocery"]],
  food: ["amenity", ["restaurant", "cafe", "fast_food"]],
  mall: ["shop", ["mall", "department_store"]],
  shop: ["shop", ["clothes", "shoes", "electronics", "mobile_phone", "gift", "jewelry", "books", "cosmetics", "bakery", "sweets"]],
  gym: ["leisure", ["fitness_centre", "sports_centre"]],
  hotel: ["tourism", ["hotel", "guest_house", "hostel"]],
  toilet: ["amenity", ["toilets"]],
  // Family outings: several keys, so it is a list of [key, values] pairs.
  kids: [
    ["leisure", ["water_park", "swimming_pool", "amusement_arcade", "trampoline_park", "playground", "miniature_golf"]],
    ["tourism", ["theme_park", "zoo", "aquarium"]],
    ["amenity", ["planetarium"]],
  ],
};

/** A Wikimedia Commons file name -> its 480px thumbnail URL (the md5 path Commons uses). */
function commonsThumb(file) {
  const name = file.replace(/^File:/i, "").trim().replace(/ /g, "_");
  if (!name || /\.(svg|pdf|tiff?)$/i.test(name)) return "";
  const md5 = createHash("md5").update(name).digest("hex");
  const enc = encodeURIComponent(name);
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${md5[0]}/${md5.slice(0, 2)}/${enc}/480px-${enc}`;
}

/** A real photo of the place when OSM links one on Wikimedia; otherwise "". */
function photoOf(t) {
  if (t.wikimedia_commons?.startsWith("File:")) return commonsThumb(t.wikimedia_commons);
  if (/^https:\/\/upload\.wikimedia\.org\//.test(t.image ?? "")) return t.image;
  const m = /commons\.wikimedia\.org\/wiki\/(File:[^?#]+)/.exec(t.image ?? "");
  return m ? commonsThumb(decodeURIComponent(m[1])) : "";
}

async function ask(query) {
  for (let round = 0; round < 3; round++) {
    for (const mirror of MIRRORS) {
      try {
        const res = await fetch(mirror, {
          method: "POST",
          body: `data=${encodeURIComponent(query)}`,
          headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json", "User-Agent": "YatraAI-snapshot/1.0" },
          signal: AbortSignal.timeout(120000),
        });
        if (res.ok) return (await res.json()).elements;
        console.warn(mirror, res.status);
      } catch (err) {
        console.warn(mirror, String(err));
      }
    }
    await new Promise((r) => setTimeout(r, 15000));
  }
  throw new Error("every mirror failed");
}

const round5 = (n) => Math.round(n * 1e5) / 1e5;
const out = { source: "© OpenStreetMap contributors (ODbL)", generatedAt: new Date().toISOString(), bbox: BBOX, cats: {}, photos: {} };
for (const [cat, spec] of Object.entries(CATEGORIES)) {
  const pairs = Array.isArray(spec[0]) ? spec : [spec];
  const clauses = pairs
    .map(([key, values]) => {
      const re = `^(${values.join("|")})$`;
      return `node["${key}"~"${re}"](${BBOX});way["${key}"~"${re}"](${BBOX});`;
    })
    .join("");
  const query = `[out:json][timeout:90];(${clauses});out center tags;`;
  const elements = await ask(query);
  const seen = new Set();
  const rows = [];
  for (const el of elements) {
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    const t = el.tags ?? {};
    if (lat == null || lon == null) continue;
    const name = (t.name ?? t["name:en"] ?? "").trim();
    // Unnamed shops and eateries aren't useful to a visitor; keep unnamed
    // essentials such as toilets, ATMs and pharmacies.
    if (!name && ["shop", "food", "grocery", "mall", "gym", "hotel", "kids"].includes(cat)) continue;
    // Private pools (hotels, housing societies) aren't open to visitors.
    if (cat === "kids" && ["private", "customers", "no"].includes(t.access ?? "")) continue;
    const id = `${el.type[0]}${el.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const addr = t["addr:full"] ?? [t["addr:housenumber"], t["addr:street"], t["addr:suburb"]].filter(Boolean).join(", ");
    const row = [id, name, round5(lat), round5(lon)];
    if (addr) row.push(addr);
    if (cat === "hotel") {
      while (row.length < 5) row.push("");
      row.push(t.tourism ?? "", t.stars ?? "", t.website ?? t["contact:website"] ?? "", t.phone ?? t["contact:phone"] ?? "");
    }
    if (cat === "kids") {
      while (row.length < 5) row.push("");
      row.push(t.leisure ?? t.tourism ?? t.amenity ?? "");
    }
    const photo = photoOf(t);
    if (photo) out.photos[id] = photo;
    rows.push(row);
  }
  out.cats[cat] = rows;
  console.log(cat, rows.length);
}
mkdirSync("public/data", { recursive: true });
writeFileSync("public/data/lucknow-osm.json", JSON.stringify(out));
