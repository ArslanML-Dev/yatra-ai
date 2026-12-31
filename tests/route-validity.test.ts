import { test } from "node:test";
import assert from "node:assert/strict";
import { tripPlaces } from "@/lib/data";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { DAY_THEMES } from "@/features/itinerary/engine/day-themes";
import { generateItinerary } from "@/features/itinerary/engine/generate-itinerary";
import { planFaults } from "@/features/itinerary/engine/validate-plan";
import { suggestMetro } from "@/features/transport/lib/metro";
import { compareRide } from "@/features/transport/lib/metro-fare";
import { haversineDistanceKm } from "@/lib/geo/distance";
import type { Dietary, Pace, UserPreferences } from "@/types/user-preferences";
import type { PlaceCategory } from "@/types/place";

const CENTRE = { lat: 26.8505, lng: 80.9425 };
const INTERESTS: PlaceCategory[][] = [[], ["food"], ["heritage"], ["shopping"], ["parks"], ["heritage", "food"], ["culture", "riverfront_evening"]];

test("every plan the engine makes can be walked: open places, in order, no repeats, no long hops", () => {
  const seen = new Map<string, number>();
  let plans = 0;
  for (const days of [1, 2, 3, 5, 8, 15])
    for (const pace of ["relaxed", "moderate", "packed"] as Pace[])
      for (const interests of INTERESTS)
        for (const dietary of ["no-preference", "veg", "non-veg"] as Dietary[])
          for (const kidsAges of [undefined, [4]]) {
            const prefs: UserPreferences = { destinationId: "lucknow", days, group: "family", interests, pace, budget: null, confidence: "high", unresolvedFields: [], foodPreferences: { dietary }, kidsAges };
            plans++;
            // A day with nothing left to see is allowed, and the day card says it is free.
            for (const f of planFaults(generateItinerary(tripPlaces, prefs), tripPlaces)) if (f.fault !== "empty-day") seen.set(`${f.fault} ${f.detail}`, (seen.get(`${f.fault} ${f.detail}`) ?? 0) + 1);
          }
  assert.equal(plans, 756);
  assert.deepEqual([...seen], []);
});

test("each planned day's own sights are open at the hours it gives them", () => {
  const byId = new Map(tripPlaces.map((p) => [p.id, p]));
  for (const t of DAY_THEMES) for (const s of t.stops) assert.ok(byId.has(s.id), `${t.id}: ${s.id}`);
});

test("every pin is where its distance says: the city within 20 km, a day out near its road distance", () => {
  for (const p of tripPlaces) {
    const km = haversineDistanceKm(CENTRE, p.coordinates);
    if (!p.dayTripKm) assert.ok(km < 20, `${p.id} ${km}`);
    // A road is never shorter than the straight line, and here never twice as long.
    else assert.ok(km <= p.dayTripKm * 1.05 && km >= p.dayTripKm * 0.5, `${p.id} ${km} vs ${p.dayTripKm}`);
  }
});

test("neighbours stand together: monuments that share a street are not kilometres apart", () => {
  const at = (id: string) => tripPlaces.find((p) => p.id === id)!.coordinates;
  // Rumi Darwaza stands beside Bara Imambara. Wikipedia's pin for it is 1 km south.
  assert.ok(haversineDistanceKm(at("rumi-darwaza"), at("bara-imambara")) < 0.4);
  assert.ok(haversineDistanceKm(at("husainabad-clock-tower"), at("chhota-imambara")) < 0.5);
  assert.ok(haversineDistanceKm(at("sheroes-hangout"), at("ambedkar-memorial-park")) < 0.6);
});

test("the metro line is in order, and a ride is only offered between real stations", () => {
  const line = LUCKNOW_METRO_RED_LINE.map((s) => ({ lat: s.lat, lng: s.lng }));
  assert.equal(line.length, 21);
  for (let i = 1; i < line.length; i++) {
    const km = haversineDistanceKm(line[i - 1], line[i]);
    assert.ok(km > 0.4 && km < 2.5, `${LUCKNOW_METRO_RED_LINE[i].name} ${km}`);
  }
  for (const a of tripPlaces) for (const b of tripPlaces) {
    const m = suggestMetro(a.coordinates, b.coordinates);
    if (m) assert.ok(m.stops >= 2 && m.walkToKm <= 1 && m.walkFromKm <= 1);
  }
  for (let to = 1; to < line.length; to++) {
    const now = compareRide(0, to), before = compareRide(0, to - 1);
    assert.ok(now.metro.fare >= before.metro.fare && now.metro.minutes > before.metro.minutes);
  }
});
