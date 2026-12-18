import { test } from "node:test";
import assert from "node:assert/strict";
import type { Itinerary } from "@/types/itinerary";
import { allLucknowPlaces } from "@/lib/data";
import { posterContent, wrapText } from "@/features/itinerary/trip/trip-poster";

const placesById = new Map(allLucknowPlaces.map((p) => [p.id, p]));
const day = (n: number) => ({ dayNumber: n, theme: `Theme ${n}`, clusterId: "c", slots: [{ id: `s${n}`, placeId: "bara-imambara", timeOfDay: "morning" as const }] });
const itinerary = (days: number): Itinerary => ({
  destinationId: "lucknow", generatedAt: "", disclaimer: "",
  preferences: { destinationId: "lucknow", days, group: "family", interests: [], pace: "moderate", budget: null, confidence: "high", unresolvedFields: [] },
  days: Array.from({ length: days }, (_, i) => day(i + 1)),
});

test("poster uses Gemini's intro when present, a plain line otherwise", () => {
  assert.equal(posterContent(itinerary(2), placesById, { intro: "Kebabs and arches.", days: [] }).tagline, "Kebabs and arches.");
  assert.match(posterContent(itinerary(2), placesById, null).tagline, /neighbourhood/);
  assert.equal(posterContent(itinerary(1), placesById).title, "1 day in Lucknow");
});

test("long trips show five days and count the rest", () => {
  const c = posterContent(itinerary(7), placesById);
  assert.equal(c.days.length, 5);
  assert.equal(c.more, 2);
  assert.deepEqual(c.days[0].stops, ["Bara Imambara"]);
});

test("wrapText respects width and adds an ellipsis when cut", () => {
  const measure = (s: string) => s.length;
  assert.deepEqual(wrapText(measure, "one two three four", 9, 3), ["one two", "three", "four"]);
  const cut = wrapText(measure, "one two three four five six", 9, 2);
  assert.equal(cut.length, 2);
  assert.ok(cut[1].endsWith("…"));
});
