import { test } from "node:test";
import assert from "node:assert/strict";
import { allLucknowPlaces } from "@/lib/data";
import type { UserPreferences } from "@/types/user-preferences";
import { planSchema, validateDays } from "@/lib/ai/plan-trip";

const prefs = (days: number, extra: Partial<UserPreferences> = {}): UserPreferences => ({
  destinationId: "lucknow", days, group: "family", interests: ["food"], pace: "relaxed",
  budget: null, confidence: "high", unresolvedFields: [], ...extra,
});
const slot = (placeId: string, timeOfDay: "morning" | "afternoon" | "evening" = "morning") => ({ placeId, timeOfDay, reason: "r" });

test("understoodAs is the first field, so Gemini normalises before it plans", () => {
  assert.equal(Object.keys(planSchema().properties!)[0], "understoodAs");
});

test("validateDays drops unknown and repeated place ids", () => {
  const days = validateDays(
    [{ theme: "a", slots: [slot("bara-imambara"), slot("fake-palace"), slot("bara-imambara")] }],
    prefs(1), allLucknowPlaces, [],
  )!;
  assert.deepEqual(days[0].slots.map((s) => s.placeId), ["bara-imambara"]);
});

test("validateDays adds a place the user named that Gemini left out", () => {
  const days = validateDays([{ theme: "a", slots: [slot("bara-imambara")] }], prefs(1), allLucknowPlaces, ["rumi-darwaza"])!;
  assert.ok(days[0].slots.some((s) => s.placeId === "rumi-darwaza" && s.locked));
});

test("validateDays rejects a plan with fewer days than requested", () => {
  assert.equal(validateDays([{ theme: "a", slots: [slot("bara-imambara")] }], prefs(2), allLucknowPlaces, []), null);
});

test("validateDays drops the non-veg place for a veg traveller", () => {
  const nonVeg = allLucknowPlaces.find((p) => p.dietary === "non-veg")!;
  const days = validateDays(
    [{ theme: "a", slots: [slot(nonVeg.id), slot("bara-imambara")] }],
    prefs(1, { foodPreferences: { dietary: "veg" } }), allLucknowPlaces, [],
  )!;
  assert.deepEqual(days[0].slots.map((s) => s.placeId), ["bara-imambara"]);
});
