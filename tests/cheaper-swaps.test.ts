import { test } from "node:test";
import assert from "node:assert/strict";
import type { Itinerary } from "@/types/itinerary";
import { allLucknowPlaces } from "@/lib/data";
import { cheaperSwapsByRules, isValidSwap } from "@/features/itinerary/trip/cheaper-swaps";

const placesById = new Map(allLucknowPlaces.map((p) => [p.id, p]));

function itinerary(slots: { placeId: string; locked?: boolean }[]): Itinerary {
  return {
    destinationId: "lucknow", generatedAt: "", disclaimer: "",
    preferences: { destinationId: "lucknow", days: 1, group: "family", interests: [], pace: "moderate", budget: null, confidence: "high", unresolvedFields: [] },
    days: [{ dayNumber: 1, clusterId: "c", slots: slots.map((s, i) => ({ id: `s${i}`, timeOfDay: "morning", ...s })) }],
  };
}

test("swaps an unverified-price stop for a verified cheap place of the same category", () => {
  const swaps = cheaperSwapsByRules(itinerary([{ placeId: "tunday-kababi" }]), allLucknowPlaces);
  assert.equal(swaps.length, 1);
  assert.equal(swaps[0].fromPlaceId, "tunday-kababi");
  const to = placesById.get(swaps[0].toPlaceId)!;
  assert.equal(to.category, "food");
  assert.ok(to.priceRange === "free" || to.priceRange === "₹");
});

test("never swaps a locked stop", () => {
  assert.deepEqual(cheaperSwapsByRules(itinerary([{ placeId: "tunday-kababi", locked: true }]), allLucknowPlaces), []);
});

test("never suggests a place already in the trip", () => {
  const trip = itinerary([{ placeId: "bara-imambara" }, { placeId: "rumi-darwaza" }]);
  const swaps = cheaperSwapsByRules(trip, allLucknowPlaces);
  assert.ok(swaps.every((s) => s.toPlaceId !== "rumi-darwaza"));
  assert.equal(swaps[0]?.toPlaceId, "husainabad-clock-tower");
});

test("isValidSwap rejects a swap to a place whose price isn't verified", () => {
  const trip = itinerary([{ placeId: "tunday-kababi" }]);
  assert.equal(isValidSwap({ fromPlaceId: "tunday-kababi", toPlaceId: "raheems-nihari", reason: "" }, trip, placesById), false);
});

test("isValidSwap rejects a swap across categories", () => {
  const trip = itinerary([{ placeId: "tunday-kababi" }]);
  assert.equal(isValidSwap({ fromPlaceId: "tunday-kababi", toPlaceId: "rumi-darwaza", reason: "" }, trip, placesById), false);
});
