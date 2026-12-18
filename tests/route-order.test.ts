import { test } from "node:test";
import assert from "node:assert/strict";
import type { Place } from "@/types/place";
import type { ItinerarySlot } from "@/types/itinerary";
import { bestDayOrder } from "@/features/itinerary/trip/route-order";

// Stops on a north-south line, ~2.2 km apart: p0 < p1 < p2 < p3.
const place = (id: string, lat: number, category: Place["category"] = "heritage") =>
  ({ id, name: id, category, coordinates: { lat, lng: 80.95 } }) as Place;
const placesById = new Map(
  [place("p0", 26.8), place("p1", 26.82), place("p2", 26.84), place("p3", 26.86), place("food", 26.84, "food")].map((p) => [p.id, p]),
);
const slots = (...ids: string[]): ItinerarySlot[] => ids.map((placeId) => ({ id: `s-${placeId}`, placeId, timeOfDay: "morning", locked: false }));

test("reorders a zig-zag day into the shortest order, keeping the first stop", () => {
  const result = bestDayOrder(slots("p0", "p3", "p1", "p2"), placesById)!;
  assert.deepEqual(result.slotIds, ["s-p0", "s-p1", "s-p2", "s-p3"]);
  assert.ok(result.beforeKm > result.afterKm + 5, `${result.beforeKm} -> ${result.afterKm}`);
});

test("food and locked stops keep their position", () => {
  const day = slots("p0", "p3", "food", "p1", "p2");
  day[4] = { ...day[4], locked: true };
  const result = bestDayOrder(day, placesById)!;
  assert.equal(result.slotIds[2], "s-food");
  assert.equal(result.slotIds[4], "s-p2");
});

test("returns null when the day is already in a good order", () => {
  assert.equal(bestDayOrder(slots("p0", "p1", "p2", "p3"), placesById), null);
});
