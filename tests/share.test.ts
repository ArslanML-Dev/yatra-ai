import { test } from "node:test";
import assert from "node:assert/strict";
import type { Itinerary } from "@/types/itinerary";
import { allLucknowPlaces } from "@/lib/data";
import { formatTripAsText } from "@/features/itinerary/trip/share-formatter";

const placesById = new Map(allLucknowPlaces.map((p) => [p.id, p]));
const itinerary: Itinerary = {
  destinationId: "lucknow", generatedAt: "", disclaimer: "Timings are approximate.",
  preferences: { destinationId: "lucknow", days: 1, group: "family", interests: [], pace: "moderate", budget: null, confidence: "high", unresolvedFields: [] },
  days: [{ dayNumber: 1, theme: "Old Lucknow", clusterId: "c", slots: [{ id: "s1", placeId: "bara-imambara", timeOfDay: "morning" }] }],
};

test("uses WhatsApp bold for the title and day headers", () => {
  const text = formatTripAsText(itinerary, placesById);
  assert.match(text, /^\*1-Day Lucknow Trip\*/m);
  assert.match(text, /^\*Day 1 — Old Lucknow\*$/m);
});

test("place names always come from our data", () => {
  assert.match(formatTripAsText(itinerary, placesById), /Morning: Bara Imambara/);
});

test("includes the AI intro and day line, ignoring lines for days that don't exist", () => {
  const text = formatTripAsText(itinerary, placesById, {
    intro: "Two calm heritage mornings.",
    days: [{ dayNumber: 1, line: "Nawabi grandeur first." }, { dayNumber: 7, line: "Should not appear." }],
  });
  assert.match(text, /Two calm heritage mornings\./);
  assert.match(text, /_Nawabi grandeur first\._/);
  assert.doesNotMatch(text, /Should not appear/);
});
