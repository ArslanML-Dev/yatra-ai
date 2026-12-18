import { test } from "node:test";
import assert from "node:assert/strict";
import type { Trip } from "@/types/trip";
import { tripReducer } from "@/features/itinerary/trip/trip-reducer";
import { simulateTrip } from "@/features/itinerary/trip/trip-actions";

function makeTrip(): Trip {
  return {
    id: "t1", lockedPlaceIds: [], createdAt: "", updatedAt: "",
    itinerary: {
      destinationId: "lucknow", generatedAt: "", disclaimer: "",
      preferences: { destinationId: "lucknow", days: 1, group: "family", interests: [], pace: "moderate", budget: null, confidence: "high", unresolvedFields: [] },
      days: [{ dayNumber: 1, clusterId: "c", slots: [
        { id: "a", placeId: "bara-imambara", timeOfDay: "morning" },
        { id: "b", placeId: "rumi-darwaza", timeOfDay: "afternoon" },
        { id: "c", placeId: "chhota-imambara", timeOfDay: "evening" },
      ] }],
    },
  };
}

test("SET_DAY_ORDER reorders a day's slots and relabels times by position", () => {
  const next = tripReducer(makeTrip(), { type: "SET_DAY_ORDER", dayNumber: 1, slotIds: ["c", "a", "b"] })!;
  const slots = next.itinerary.days[0].slots;
  assert.deepEqual(slots.map((s) => s.id), ["c", "a", "b"]);
  assert.deepEqual(slots.map((s) => s.timeOfDay), ["morning", "afternoon", "evening"]);
});

test("SET_DAY_ORDER ignores an order that doesn't cover exactly the day's slots", () => {
  const trip = makeTrip();
  assert.equal(tripReducer(trip, { type: "SET_DAY_ORDER", dayNumber: 1, slotIds: ["c", "a"] }), trip);
  assert.equal(tripReducer(trip, { type: "SET_DAY_ORDER", dayNumber: 1, slotIds: ["c", "a", "zz"] }), trip);
});

test("simulateTrip applies actions in order on a copy and returns the result", () => {
  const trip = makeTrip();
  const result = simulateTrip(trip, (a) => {
    a.setDayOrder(1, ["b", "c", "a"]);
    a.setStartDate("2026-12-07");
  });
  assert.deepEqual(result.itinerary.days[0].slots.map((s) => s.id), ["b", "c", "a"]);
  assert.equal(result.startDate, "2026-12-07");
  assert.deepEqual(trip.itinerary.days[0].slots.map((s) => s.id), ["a", "b", "c"]);
});

test("simulateTrip returns the same object when nothing changes", () => {
  const trip = makeTrip();
  assert.equal(simulateTrip(trip, () => {}), trip);
});
