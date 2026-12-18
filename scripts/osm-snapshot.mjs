// Author: ArslanML-Dev
// Project: Yatra AI
// Builds public/data/lucknow-osm.json: every hotel, hospital, pharmacy,
// mall, shop, grocery, gym, ATM, police station, toilet and eatery that
// OpenStreetMap knows inside Lucknow. The app reads this file first, so
// Nearby and Hotels answer instantly instead of waiting on a live
// Overpass query. Run by .github/workflows/osm-snapshot.yml (monthly).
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
};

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
const out = { source: "© OpenStreetMap contributors (ODbL)", generatedAt: new Date().toISOString(), bbox: BBOX, cats: {} };
for (const [cat, [key, values]] of Object.entries(CATEGORIES)) {
  const re = `^(${values.join("|")})$`;
  const query = `[out:json][timeout:90];(node["${key}"~"${re}"](${BBOX});way["${key}"~"${re}"](${BBOX}););out center tags;`;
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
    if (!name && ["shop", "food", "grocery", "mall", "gym", "hotel"].includes(cat)) continue;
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
    rows.push(row);
  }
  out.cats[cat] = rows;
  console.log(cat, rows.length);
}
mkdirSync("public/data", { recursive: true });
writeFileSync("public/data/lucknow-osm.json", JSON.stringify(out));
