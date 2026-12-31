// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

// Checks every pin and day trip against real roads (OSRM on OpenStreetMap data) and writes what it found.
// Run: node --import ./tests/setup.mjs scripts/check-routes.ts
import { writeFileSync } from "node:fs";
import { tripPlaces } from "@/lib/data";
import { generateItinerary } from "@/features/itinerary/engine/generate-itinerary";
import { haversineDistanceKm } from "@/lib/geo/distance";

const CENTRE = { id: "centre", coordinates: { lat: 26.8505, lng: 80.9425 } };
const OUT = "docs/engineering/route-check.json";
type Stop = { id: string; coordinates: { lat: number; lng: number } };

async function road(a: Stop, b: Stop) {
  const at = (s: Stop) => `${s.coordinates.lng},${s.coordinates.lat}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${at(a)};${at(b)}?overview=false`, { signal: AbortSignal.timeout(15000) });
      const j = await res.json();
      if (j.code === "Ok") return { km: j.routes[0].distance / 1000, minutes: j.routes[0].duration / 60, snapM: Math.max(j.waypoints[0].distance, j.waypoints[1].distance) };
    } catch {}
    await new Promise((r) => setTimeout(r, 1500));
  }
  return null;
}

const byId = new Map(tripPlaces.map((p) => [p.id, p]));
const legs = new Map<string, [Stop, Stop]>();
for (const p of tripPlaces) legs.set(`centre>${p.id}`, [CENTRE, p]);
for (const days of [1, 2, 3, 5])
  for (const day of generateItinerary(tripPlaces, { destinationId: "lucknow", days, group: "family", interests: [], pace: "moderate", budget: null, confidence: "high", unresolvedFields: [] }).days)
    for (let i = 1; i < day.slots.length; i++) {
      const [a, b] = [byId.get(day.slots[i - 1].placeId)!, byId.get(day.slots[i].placeId)!];
      legs.set(`${a.id}>${b.id}`, [a, b]);
    }

const rows = [];
const problems: string[] = [];
for (const [leg, [a, b]] of legs) {
  const r = await road(a, b);
  const straight = haversineDistanceKm(a.coordinates, b.coordinates);
  if (!r) { problems.push(`${leg}: no road found or no answer`); continue; }
  const place = byId.get(b.id)!;
  rows.push({ leg, straightKm: +straight.toFixed(1), roadKm: +r.km.toFixed(1), minutes: Math.round(r.minutes), snapM: Math.round(r.snapM) });
  if (r.snapM > 300) problems.push(`${leg}: nearest road is ${Math.round(r.snapM)} m from the pin`);
  if (r.km > Math.max(3, straight * 2.2)) problems.push(`${leg}: the road is ${r.km.toFixed(1)} km for ${straight.toFixed(1)} km in a straight line`);
  if (a.id === "centre" && place.dayTripKm && Math.abs(r.km - place.dayTripKm) > place.dayTripKm * 0.15) problems.push(`${b.id}: the app says ${place.dayTripKm} km, the road is ${r.km.toFixed(0)} km`);
}
writeFileSync(OUT, JSON.stringify({ checkedOn: new Date().toISOString().slice(0, 10), router: "OSRM, routing.openstreetmap.de, car", legs: rows.length, problems, rows }, null, 1) + "\n");
console.log(`${rows.length} of ${legs.size} legs answered, ${problems.length} to look at`);
for (const p of problems) console.log("-", p);
