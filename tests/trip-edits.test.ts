import { test } from "node:test";
import assert from "node:assert/strict";
import type { Trip } from "@/types/trip";
import type { TripContextValue } from "@/features/itinerary/trip/trip-store";
import { allLucknowPlaces } from "@/lib/data";
import { tripReducer } from "@/features/itinerary/trip/trip-reducer";
import { executeAgentIntent } from "@/features/planner/agent/execute-agent-intent";

const place = (id: string) => allLucknowPlaces.find((p) => p.id === id)!;

function makeTrip(): Trip {
  return {
    id: "t1",
    lockedPlaceIds: ["rumi-darwaza"],
    createdAt: "",
    updatedAt: "",
    itinerary: {
      destinationId: "lucknow",
      generatedAt: "",
      disclaimer: "",
      preferences: {
        destinationId: "lucknow", days: 2, group: "family", interests: ["food"], pace: "moderate",
        budget: null, confidence: "high", unresolvedFields: [],
      },
      days: [
        { dayNumber: 1, clusterId: "c", slots: [
          { id: "s1", placeId: "bara-imambara", timeOfDay: "morning" },
          { id: "s2", placeId: "rumi-darwaza", timeOfDay: "afternoon", locked: true },
          { id: "s3", placeId: "tunday-kababi", timeOfDay: "evening" },
        ] },
        { dayNumber: 2, clusterId: "c", slots: [{ id: "s4", placeId: "hazratganj-market", timeOfDay: "morning" }] },
      ],
    },
  };
}

/** Records which trip actions were called, with their arguments. */
function recorder() {
  const calls: { name: string; args: unknown[] }[] = [];
  const actions = new Proxy({}, {
    get: (_t, name) => (...args: unknown[]) => calls.push({ name: String(name), args }),
  }) as unknown as TripContextValue;
  return { calls, actions };
}

test("REPLACE_STOP swaps the place but keeps the slot id", () => {
  const next = tripReducer(makeTrip(), { type: "REPLACE_STOP", slotId: "s3", place: place("idrees-biryani") })!;
  const slot = next.itinerary.days[0].slots[2];
  assert.equal(slot.id, "s3");
  assert.equal(slot.placeId, "idrees-biryani");
});

test("REPLACE_STOP leaves a locked slot untouched", () => {
  const trip = makeTrip();
  const next = tripReducer(trip, { type: "REPLACE_STOP", slotId: "s2", place: place("idrees-biryani") });
  assert.equal(next, trip);
});

test("ADD_STOP with index 0 inserts at the start of the day", () => {
  const next = tripReducer(makeTrip(), { type: "ADD_STOP", dayNumber: 2, place: place("qaiserbagh"), index: 0 })!;
  assert.deepEqual(next.itinerary.days[1].slots.map((s) => s.placeId), ["qaiserbagh", "hazratganj-market"]);
});

test("SET_START_DATE stores the trip start date", () => {
  const next = tripReducer(makeTrip(), { type: "SET_START_DATE", startDate: "2026-12-05" })!;
  assert.equal(next.startDate, "2026-12-05");
});

test("replace-place refuses a new place that is already in the trip", () => {
  const { calls, actions } = recorder();
  const result = executeAgentIntent(
    { kind: "replace-place", placeId: "tunday-kababi", placeName: "Tunday Kababi", newPlaceId: "hazratganj-market", newPlaceName: "Hazratganj Market" },
    makeTrip(), allLucknowPlaces, actions,
  );
  assert.match(result.message, /already in your trip/);
  assert.equal(calls.length, 0);
});

test("replace-place swaps an unlocked stop", () => {
  const { calls, actions } = recorder();
  executeAgentIntent(
    { kind: "replace-place", placeId: "tunday-kababi", placeName: "Tunday Kababi", newPlaceId: "idrees-biryani", newPlaceName: "Idrees Biryani" },
    makeTrip(), allLucknowPlaces, actions,
  );
  assert.deepEqual(calls.map((c) => c.name), ["replaceStop"]);
  assert.equal(calls[0].args[0], "s3");
});

test("add-place on a day the trip doesn't have says so", () => {
  const { calls, actions } = recorder();
  const result = executeAgentIntent(
    { kind: "add-place", placeId: "qaiserbagh", placeName: "Qaiserbagh", dayNumber: 5 },
    makeTrip(), allLucknowPlaces, actions,
  );
  assert.match(result.message, /doesn't have a Day 5/);
  assert.equal(calls.length, 0);
});

test("add-place in the morning inserts at the start of the day", () => {
  const { calls, actions } = recorder();
  executeAgentIntent(
    { kind: "add-place", placeId: "qaiserbagh", placeName: "Qaiserbagh", dayNumber: 2, timeOfDay: "morning" },
    makeTrip(), allLucknowPlaces, actions,
  );
  assert.equal(calls[0].name, "addStop");
  assert.deepEqual([calls[0].args[0], calls[0].args[2]], [2, 0]);
});
