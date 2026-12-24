// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Builds the train and flight reference files in public/rail and public/flights.
 *
 *   node scripts/build-travel-data.mjs <folder>
 *
 * <folder> holds the downloaded sources, all public domain:
 *   stations.json, trains.json, schedules.json   github.com/datameet/railways (CC0)
 *   airports.csv                                 github.com/davidmegginson/ourairports-data
 *   routes/<ICAO>-all.csv                        github.com/vradarserver/standing-data (CC0)
 *
 * The railway data is from 2016. Routes and station positions are still useful,
 * but many timings have moved since, so the site never prints them as a
 * timetable: minutes are kept only to order stops and to say "morning" or "night".
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const src = process.argv[2];
if (!src) throw new Error("Give the folder with the downloaded sources");
const read = (f) => readFileSync(path.join(src, f), "utf8").replace(/^\uFEFF/, "");
const out = path.resolve("public");
const write = (f, data) => writeFileSync(path.join(out, f), JSON.stringify(data));

const rad = Math.PI / 180;
const km = (a, b) => {
  const h = Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

/* ---------- Trains ---------- */

// Express services only: most passenger trains have been renumbered since 2016, and
// numbers starting with 0 were one-season specials.
const KEEP = new Set(["Exp", "SF", "Mail", "Raj", "Drnt", "GR", "Shtb", "JShtb", "SKr"]);
// Stations renamed since the data was collected: old code -> [code, name].
const RENAMED = {
  CSTM: ["CSMT", "Mumbai CSMT"],
  ALD: ["PRYJ", "Prayagraj Jn"],
  MGS: ["DDU", "Pt Deen Dayal Upadhyaya Jn"],
  HBJ: ["RKMP", "Rani Kamlapati"],
  JHS: ["VGLJ", "Virangana Lakshmibai Jhansi"],
  FD: ["AYC", "Ayodhya Cantt"],
  AY: ["AY", "Ayodhya Dham Jn"],
  MUV: ["BSBS", "Banaras"],
  SBC: ["SBC", "KSR Bengaluru"],
  MAS: ["MAS", "Chennai Central"],
  LKO: ["LKO", "Lucknow Charbagh"],
  GTNR: ["GTNR", "Gomti Nagar"],
};
const title = (s) =>
  s.trim().replace(/\s+/g, " ").toLowerCase().replace(/(^|[\s.(-])([a-z])/g, (_, a, b) => a + b.toUpperCase());

const stations = new Map();
for (const f of JSON.parse(read("stations.json")).features) {
  if (!f.geometry) continue;
  const [lng, lat] = f.geometry.coordinates;
  if (lat < 6 || lat > 38 || lng < 68 || lng > 98) continue;
  const { code, name } = f.properties;
  const [newCode, newName] = RENAMED[code] ?? [code, title(name)];
  stations.set(code, { code: newCode, name: newName, at: [+lat.toFixed(4), +lng.toFixed(4)], trains: 0 });
}

const kept = JSON.parse(read("trains.json")).features.map((f) => f.properties).filter((p) => KEEP.has(p.type) && /^[1-9]\d{4}$/.test(p.number));
const stops = new Map(kept.map((p) => [p.number, []]));
for (const s of JSON.parse(read("schedules.json"))) stops.get(s.train_number)?.push(s);

const clock = (t) => (t && t !== "None" ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null);
const index = [];
const routes = {};
const boards = {};
const used = new Set();
for (const p of kept) {
  const rows = stops.get(p.number).sort((a, b) => a.id - b.id);
  let last = 0;
  let line = rows
    .map((r, i) => {
      const arr = clock(r.arrival);
      const dep = clock(r.departure);
      const halt = i === 0 || i === rows.length - 1 || arr !== dep;
      let min = dep ?? arr;
      if (min !== null) {
        while (min < last) min += 1440;
        last = min;
      }
      return { s: stations.get(r.station_code), halt, min };
    })
    .filter((r) => r.s && r.min !== null);
  // A wrongly placed station would send the route on a detour: leave it out.
  line = line.filter((r, i) => {
    const a = line[i - 1];
    const b = line[i + 1];
    return !a || !b || km(a.s.at, r.s.at) + km(r.s.at, b.s.at) <= 3 * km(a.s.at, b.s.at) + 40;
  });
  if (line.length < 2 || last > 6 * 1440) continue;
  line[0].halt = line[line.length - 1].halt = true;
  const name = p.name.trim().replace("NewDelh-Lucknowi", "New Delhi-Lucknow").replace(/\s+/g, " ");
  index.push([p.number, name, line[0].s.code, line[line.length - 1].s.code]);
  (routes[p.number.slice(0, 3)] ??= {})[p.number] = line.map((r) => (r.halt ? `${r.s.code}*${r.min}` : r.s.code)).join(",");
  for (const r of line) {
    used.add(r.s);
    if (!r.halt) continue;
    r.s.trains++;
    ((boards[r.s.code[0]] ??= {})[r.s.code] ??= []).push([p.number, r.min]);
  }
}

for (const dir of ["rail", "flights"]) rmSync(path.join(out, dir), { recursive: true, force: true });
for (const dir of ["rail/routes", "rail/boards", "flights/routes"]) mkdirSync(path.join(out, dir), { recursive: true });
write("rail/trains.json", index.sort((a, b) => a[0].localeCompare(b[0])));
write("rail/stations.json", [...used].map((s) => [s.code, s.name, ...s.at, s.trains]).sort((a, b) => b[4] - a[4]));
for (const [k, v] of Object.entries(routes)) write(`rail/routes/${k}.json`, v);
for (const [k, v] of Object.entries(boards)) write(`rail/boards/${k}.json`, v);

/* ---------- Flights ---------- */

const csv = (text) =>
  text.trim().split(/\r?\n/).map((l) => [...l.matchAll(/("([^"]|"")*"|[^,]*)(,|$)/g)].slice(0, -1).map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"')));
const [head, ...rows] = csv(read("airports.csv"));
const col = Object.fromEntries(head.map((h, i) => [h, i]));
const airports = new Map(
  rows
    .filter((r) => r[col.iata_code] && r[col.scheduled_service] === "yes" && r[col.icao_code])
    .map((r) => [r[col.icao_code], [r[col.iata_code], r[col.municipality] || r[col.name], r[col.name], +(+r[col.latitude_deg]).toFixed(3), +(+r[col.longitude_deg]).toFixed(3), r[col.iso_country]]]),
);
const seen = new Set([...airports.keys()].filter((k) => airports.get(k)[5] === "IN"));
for (const file of readdirSync(path.join(src, "routes"))) {
  const flights = {};
  for (const [, , number, , codes] of csv(read(`routes/${file}`)).slice(1)) {
    const via = codes?.split("-") ?? [];
    if (via.length < 2 || !via.every((c) => airports.has(c)) || !via.some((c) => airports.get(c)[5] === "IN")) continue;
    flights[number] = via.map((c) => airports.get(c)[0]).join("-");
    via.forEach((c) => seen.add(c));
  }
  write(`flights/routes/${file.slice(0, 3)}.json`, flights);
}
write("flights/airports.json", [...seen].map((c) => airports.get(c)).sort((a, b) => a[0].localeCompare(b[0])));
await import("./lucknow-flights.mjs");
console.log(`${index.length} trains, ${used.size} stations, ${seen.size} airports`);
