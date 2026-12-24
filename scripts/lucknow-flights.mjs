// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

// Lists the direct flights to and from Lucknow out of public/flights/routes:
//   node scripts/lucknow-flights.mjs
// build-travel-data.mjs runs it after refreshing the routes.
// Output, by city: { "DEL": [[flights to Lucknow], [flights from Lucknow]] }, radio names such as "IGO2026".

import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const dir = new URL("../public/flights/", import.meta.url);
const HOME = "LKO";
const cities = {};
const add = (city, way, flight) => (cities[city] ??= [new Set(), new Set()])[way].add(flight);

for (const file of readdirSync(new URL("routes/", dir))) {
  for (const [number, route] of Object.entries(JSON.parse(readFileSync(new URL(`routes/${file}`, dir), "utf8")))) {
    // A radio name with letters at the end ("IGO23LA") isn't the number on a ticket.
    if (!/^\d+$/.test(number)) continue;
    const stops = route.split("-");
    for (let i = 1; i < stops.length; i++) {
      if (stops[i] === HOME) add(stops[i - 1], 0, file.slice(0, 3) + number);
      if (stops[i - 1] === HOME) add(stops[i], 1, file.slice(0, 3) + number);
    }
  }
}

// One lone record is often a diversion or a flight that stopped, so a city needs a flight each way.
const kept = Object.entries(cities).filter(([, [to, from]]) => to.size > 0 && from.size > 0);
const byNumber = (a, b) => a.slice(0, 3).localeCompare(b.slice(0, 3)) || a.slice(3) - b.slice(3);
const out = Object.fromEntries(kept.sort(([a], [b]) => a.localeCompare(b)).map(([city, ways]) => [city, ways.map((w) => [...w].sort(byNumber))]));
writeFileSync(new URL("lucknow.json", dir), JSON.stringify(out));
console.log(`${kept.length} cities with direct flights to and from Lucknow`);
