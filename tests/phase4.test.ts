import { test } from "node:test";
import assert from "node:assert/strict";
import { SITUATIONS, SERVICES, alertMessage } from "@/features/emergency/lib/situations";
import { fareRanges, roadKm } from "@/features/transport/lib/fare";
import { buildQuery } from "@/lib/providers/overpass-essentials-provider";
import { isAllowedOverpassQuery } from "@/app/api/overpass/route";
import { ESSENTIAL_CATEGORIES } from "@/types/essentials";

test("each situation calls exactly one service", () => {
  for (const s of SITUATIONS) assert.ok(SERVICES[s.service].number);
  assert.equal(SERVICES[SITUATIONS.find((s) => s.id === "fire")!.service].number, "101");
  assert.equal(SERVICES[SITUATIONS.find((s) => s.id === "medical")!.service].number, "108");
});

test("alert names the person, reason, place, time and live link", () => {
  const msg = alertMessage({
    situation: SITUATIONS[0],
    to: "Mom",
    sender: "Arslan",
    lat: 26.85,
    lng: 80.94,
    accuracyM: 12,
    at: new Date("2026-12-18T18:00:00Z"),
    trackUrl: "https://example.test/track/x",
  });
  assert.match(msg, /^Hi Mom, 🚨 SOS from Arslan\. I'm being followed/);
  assert.match(msg, /Track me live: https:\/\/example\.test\/track\/x/);
  assert.match(msg, /26\.85000,80\.94000/);
  assert.match(msg, /11:30 pm IST/);
});

test("fare ranges grow with distance and stay ordered", () => {
  const near = fareRanges(3);
  const far = fareRanges(12);
  assert.ok(near.some((r) => r.mode.startsWith("Shared")));
  assert.ok(!far.some((r) => r.mode.startsWith("Shared")));
  for (const r of far) assert.ok(r.low < r.high);
  assert.ok(far.find((r) => r.mode.startsWith("Auto"))!.low > near.find((r) => r.mode.startsWith("Auto"))!.low);
  assert.ok(roadKm({ lat: 26.85, lng: 80.94 }, { lat: 26.85, lng: 80.94 }) === 0);
});

test("relay accepts the 5 km nearby and hotel queries", () => {
  const c = { lat: 26.8467, lng: 80.9462 };
  assert.ok(isAllowedOverpassQuery(buildQuery(c, ESSENTIAL_CATEGORIES, 5000)));
  assert.ok(isAllowedOverpassQuery(buildQuery(c, ["hotel"], 2000)));
});

test("place questions get answers from stored facts when AI is off", async () => {
  const { factAnswer } = await import("@/lib/ai/place-fact-answer");
  const { getPlaceProvider } = await import("@/lib/providers/provider-registry");
  const place = await getPlaceProvider("lucknow").getPlaceById("lucknow-zoo");
  assert.ok(place);
  const kids = factAnswer(place, "Is it good for kids?");
  assert.equal(kids.inData, true);
  assert.match(kids.answer, /family/i);
  const unknown = factAnswer(place, "zzz");
  assert.equal(unknown.inData, false);
  assert.ok(unknown.answer.includes(place.whyVisit));
});
