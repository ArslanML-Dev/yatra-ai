import { test } from "node:test";
import assert from "node:assert/strict";
import { tripPlaces } from "@/lib/data";
import { findsAt, judgePrice, LUCKNOW_FINDS } from "@/lib/data/lucknow-finds";
import { generateItinerary } from "@/features/itinerary/engine/generate-itinerary";
import { clockLabel, onYourWay } from "@/features/itinerary/trip/on-your-way";
import { dayBreaks } from "@/features/itinerary/trip/day-breaks";
import { tripReducer } from "@/features/itinerary/trip/trip-reducer";
import { wrapItineraryAsTrip } from "@/features/itinerary/trip/wrap-itinerary";
import { factAnswer } from "@/lib/ai/place-fact-answer";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { fitsDietary, type UserPreferences } from "@/types/user-preferences";

const byId = new Map(tripPlaces.map((p) => [p.id, p]));
const prefs = (over: Partial<UserPreferences> = {}): UserPreferences => ({
  destinationId: "lucknow", days: 3, group: "solo", interests: [], pace: "moderate", budget: null, confidence: "high", unresolvedFields: [], ...over,
});
const noDate = () => undefined;

test("every find names real markets, a source, and a sensible range", () => {
  for (const f of LUCKNOW_FINDS) {
    assert.ok(f.source.url.startsWith("https://"), f.id);
    for (const id of f.markets) assert.equal(byId.get(id)?.category, "shopping", id);
    if (f.price) assert.ok(f.price.low < f.price.high, f.id);
  }
});

test("a price is judged against its range, and never without one", () => {
  const kurta = LUCKNOW_FINDS.find((f) => f.id === "chikankari")!;
  assert.equal(judgePrice(kurta, 900), "below");
  assert.equal(judgePrice(kurta, 1500), "typical");
  assert.equal(judgePrice(kurta, 9000), "above");
  assert.equal(judgePrice(kurta, 0), null);
  assert.equal(judgePrice(LUCKNOW_FINDS.find((f) => !f.price)!, 500), null);
});

test("the way offers each place once, walkable, not already in the trip, and fitting the diet", () => {
  let markets = 0;
  for (const pace of ["relaxed", "moderate", "packed"] as const) {
    for (let days = 1; days <= 6; days++) {
      const p = prefs({ days, pace, interests: ["heritage", "food"], foodPreferences: { dietary: "veg" }, walkingTolerance: "moderate" });
      const trip = generateItinerary(tripPlaces, p);
      const inTrip = new Set(trip.days.flatMap((d) => d.slots.map((s) => s.placeId)));
      const all = [...onYourWay(trip, tripPlaces, noDate).values()];
      const ids = all.flat().map((f) => f.place.id);
      assert.equal(new Set(ids).size, ids.length);
      for (const today of all) {
        assert.ok(today.filter((f) => f.kind === "market").length <= 1);
        assert.ok(today.filter((f) => f.kind === "snack").length <= 1);
      }
      for (const f of all.flat()) {
        assert.ok(!inTrip.has(f.place.id));
        assert.ok(f.walkKm <= 1.5);
        if (f.kind === "snack") assert.ok(fitsDietary(f.place, "veg"));
        else markets++;
      }
    }
  }
  assert.ok(markets > 0);
});

test("a market is not offered on a day it is reported closed", () => {
  const trip = generateItinerary(tripPlaces, prefs({ days: 4, interests: ["heritage"] }));
  const thursday = [...onYourWay(trip, tripPlaces, () => "2026-12-24").values()].flat().map((f) => f.place.id);
  assert.ok(!thursday.includes("chowk-chikankari-market") && !thursday.includes("aminabad-market"));
});

test("adding a market puts it after its stop, at a clock time between its neighbours", () => {
  const trip = wrapItineraryAsTrip(generateItinerary(tripPlaces, prefs({ days: 3, interests: ["heritage", "food"] })));
  const entry = [...onYourWay(trip.itinerary, tripPlaces, noDate)].flatMap(([day, f]) => f.map((x) => ({ day, ...x }))).find((f) => f.startHour !== null);
  assert.ok(entry);
  const next = tripReducer(trip, { type: "ADD_STOP", dayNumber: entry.day, place: entry.place, index: entry.afterSlot + 1, clock: clockLabel(entry.startHour!) })!;
  const slots = next.itinerary.days.find((d) => d.dayNumber === entry.day)!.slots;
  assert.equal(slots[entry.afterSlot + 1].placeId, entry.place.id);
  assert.match(slots[entry.afterSlot + 1].note!, /^\d{1,2}:\d{2} [AP]M$/);
  assert.equal(clockLabel(14.5), "2:30 PM");
  if (/^[23]:/.test(slots[entry.afterSlot + 1].note!)) {
    const day = next.itinerary.days.find((d) => d.dayNumber === entry.day)!;
    assert.ok(!dayBreaks(day, byId, next.itinerary.preferences).some((b) => b.label.startsWith("Rest")));
  }
});

test("market pins sit in their own market, and the guide answers price questions without AI", () => {
  const aminabad = byId.get("aminabad-market")!;
  assert.ok(haversineDistanceKm(aminabad.coordinates, { lat: 26.8487, lng: 80.927 }) < 0.3);
  assert.match(factAnswer(aminabad, "What is a fair price for a kurta?").answer, /₹1500 to ₹4000/);
  assert.equal(findsAt("lulu-mall-lucknow").length, 0);
});
