import { test } from "node:test";
import assert from "node:assert/strict";
import type { Trip } from "@/types/trip";
import type { AgentIntent } from "@/types/conversation";
import { allLucknowPlaces } from "@/lib/data";
import { runIntentsInSequence } from "@/features/planner/agent/run-intents";

const slot = (id: string, placeId: string, timeOfDay: "morning" | "afternoon" | "evening" = "morning") => ({ id, placeId, timeOfDay });

function makeTrip(): Trip {
  return {
    id: "t1", lockedPlaceIds: [], createdAt: "", updatedAt: "",
    itinerary: {
      destinationId: "lucknow", generatedAt: "", disclaimer: "",
      preferences: { destinationId: "lucknow", days: 2, group: "family", interests: ["heritage", "food"], pace: "packed", budget: null, confidence: "high", unresolvedFields: [] },
      days: [
        { dayNumber: 1, clusterId: "c", slots: [
          slot("a1", "bara-imambara"), slot("a2", "rumi-darwaza"), slot("a3", "chhota-imambara", "afternoon"),
          slot("a4", "husainabad-clock-tower", "afternoon"), slot("a5", "british-residency", "evening"), slot("a6", "qaiserbagh", "evening"),
        ] },
        { dayNumber: 2, clusterId: "c", slots: [
          slot("b1", "hazratganj-market"), slot("b2", "tunday-kababi", "afternoon"), slot("b3", "aminabad-market", "evening"),
        ] },
      ],
    },
  };
}

const swapLunchForVeg: AgentIntent = {
  kind: "replace-place", placeId: "tunday-kababi", placeName: "Tunday Kababi", newPlaceId: "prakash-kulfi", newPlaceName: "Prakash Kulfi",
};
const placesOn = (trip: Trip, day: number) => trip.itinerary.days[day - 1].slots.map((s) => s.placeId);

test('"swap day 2 lunch for something veg and make day 1 lighter" applies both edits in order', () => {
  const { messages, trip } = runIntentsInSequence(
    [swapLunchForVeg, { kind: "day-pace", dayNumber: 1, pace: "relaxed" }],
    makeTrip(),
    allLucknowPlaces,
  );
  assert.match(messages[0], /Swapped Tunday Kababi for Prakash Kulfi on Day 2/);
  assert.match(messages[1], /Made Day 1 more relaxed/);
  // The swap kept day 2's lunch slot and replaced the place in it.
  assert.equal(trip!.itinerary.days[1].slots[1].id, "b2");
  assert.equal(trip!.itinerary.days[1].slots[1].placeId, "prakash-kulfi");
  // Rebuilding day 1 saw the swap: the new veg stop is not duplicated there.
  assert.ok(!placesOn(trip!, 1).includes("prakash-kulfi"));
  assert.ok(!placesOn(trip!, 1).concat(placesOn(trip!, 2)).includes("tunday-kababi"));
});

test("a later edit sees the result of an earlier one in the same message", () => {
  const { messages, trip } = runIntentsInSequence(
    [swapLunchForVeg, { kind: "move-place", placeId: "prakash-kulfi", placeName: "Prakash Kulfi", toDayNumber: 1 }],
    makeTrip(),
    allLucknowPlaces,
  );
  assert.match(messages[1], /Moved Prakash Kulfi to Day 1/);
  assert.ok(placesOn(trip!, 1).includes("prakash-kulfi"));
  assert.ok(!placesOn(trip!, 2).includes("prakash-kulfi"));
});

test("intents that change nothing return the same trip object", () => {
  const original = makeTrip();
  const { messages, trip } = runIntentsInSequence([{ kind: "whats-next" }], original, allLucknowPlaces);
  assert.equal(trip, original);
  assert.equal(messages.length, 1);
});
