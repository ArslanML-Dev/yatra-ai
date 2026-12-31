import { test } from "node:test";
import assert from "node:assert/strict";
import { allLucknowPlaces } from "@/lib/data";
import { fallbackStory, placeFacts } from "@/lib/ai/place-guide";

const tunday = allLucknowPlaces.find((p) => p.id === "tunday-kababi")!;

test("placeFacts marks missing hours and unknown price as not verified", () => {
  assert.equal(placeFacts({ ...tunday, openingHours: undefined }).openingHours, "not verified");
  const facts = placeFacts(tunday);
  assert.equal(facts.openingHours, "1 PM to 11:30 PM");
  assert.equal(facts.price, "not verified");
});

test("placeFacts carries the stored history and never coordinates or images", () => {
  const facts = placeFacts(tunday);
  assert.equal(facts.history, tunday.historicalContext);
  assert.ok(!("coordinates" in facts) && !("images" in facts));
});

test("fallbackStory uses stored history in English and has no Hindi", () => {
  assert.deepEqual(fallbackStory(tunday), { en: tunday.historicalContext, hi: null, fallback: true });
});

test("fallbackStory falls back to the description when there is no history", () => {
  const noHistory = { ...tunday, historicalContext: undefined };
  assert.equal(fallbackStory(noHistory).en, tunday.description);
});
