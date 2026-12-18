import { test } from "node:test";
import assert from "node:assert/strict";
import type { Itinerary } from "@/types/itinerary";
import { allLucknowPlaces } from "@/lib/data";
import { itineraryToIcs } from "@/features/itinerary/trip/calendar-export";

const placesById = new Map(allLucknowPlaces.map((p) => [p.id, p]));
const itinerary: Itinerary = {
  destinationId: "lucknow", generatedAt: "", disclaimer: "",
  preferences: { destinationId: "lucknow", days: 2, group: "family", interests: [], pace: "moderate", budget: null, confidence: "high", unresolvedFields: [] },
  days: [
    { dayNumber: 1, theme: "Old Lucknow", clusterId: "c", slots: [{ id: "s1", placeId: "bara-imambara", timeOfDay: "morning", phase: "morning" }] },
    { dayNumber: 2, clusterId: "d", slots: [{ id: "s2", placeId: "bara-imambara", timeOfDay: "afternoon", skipped: true }] },
  ],
};

test("one VEVENT per kept stop, at the phase hour in IST", () => {
  const ics = itineraryToIcs(itinerary, placesById, "2026-12-20", new Date("2026-12-16T00:00:00Z"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 1, "skipped stop is left out");
  // 10:30 IST = 05:00 UTC
  assert.match(ics, /DTSTART:20261220T050000Z/);
  assert.match(ics, /SUMMARY:Bara Imambara/);
  assert.match(ics, /TRIGGER:-PT30M/);
});

test("every line is folded to 75 octets and escapes commas", () => {
  const ics = itineraryToIcs(itinerary, placesById, "2026-12-20");
  for (const line of ics.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, line);
  assert.doesNotMatch(ics.replace(/\r\n /g, ""), /LOCATION:[^\r]*[^\\],/);
});
