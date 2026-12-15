import { test } from "node:test";
import assert from "node:assert/strict";
import { isBoundedItinerary } from "@/lib/ai/request-guards";

const day = (n: number, slots = 3) => ({ dayNumber: n, clusterId: "c", slots: Array.from({ length: slots }, (_, i) => ({ id: `s${i}`, placeId: "bara-imambara", timeOfDay: "morning" })) });
const itinerary = (days: unknown[]) => ({ preferences: {}, days });

test("accepts a normal itinerary", () => {
  assert.equal(isBoundedItinerary(itinerary([day(1), day(2)])), true);
});

test("rejects more days than a trip can have", () => {
  assert.equal(isBoundedItinerary(itinerary(Array.from({ length: 16 }, (_, i) => day(i + 1)))), false);
});

test("rejects an oversized day", () => {
  assert.equal(isBoundedItinerary(itinerary([day(1, 50)])), false);
});

test("rejects slots without a string place id", () => {
  assert.equal(isBoundedItinerary(itinerary([{ dayNumber: 1, slots: [{ placeId: 42 }] }])), false);
});
