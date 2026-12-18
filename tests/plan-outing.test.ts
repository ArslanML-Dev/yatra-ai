import { test } from "node:test";
import assert from "node:assert/strict";
import { allLucknowPlaces } from "@/lib/data";
import { planOuting, openAt } from "@/features/itinerary/engine/plan-outing";

const byId = new Map(allLucknowPlaces.map((p) => [p.id, p]));

function minutesUsed(plan: ReturnType<typeof planOuting>, startHour: number): number {
  const slots = plan.days[0].slots;
  const last = byId.get(slots[slots.length - 1].placeId)!;
  const m = slots[slots.length - 1].note!.match(/^(\d+):(\d+) (AM|PM)/)!;
  let h = Number(m[1]) % 12;
  if (m[3] === "PM") h += 12;
  return (h + Number(m[2]) / 60 - startHour) * 60 + Math.min(last.estimatedVisitMinutes, last.category === "food" ? 60 : 999);
}

test("a 2-hour heritage outing fits in about 2 hours and has a food stop", () => {
  const plan = planOuting(allLucknowPlaces, { minutes: 120, startHour: 10, focus: "both", moods: ["heritage"] });
  const slots = plan.days[0].slots;
  assert.ok(slots.length >= 2, "at least two stops");
  assert.ok(minutesUsed(plan, 10) <= 126, "fits the time");
  assert.ok(slots.some((s) => byId.get(s.placeId)!.category === "food"));
  assert.ok(slots.some((s) => byId.get(s.placeId)!.category === "heritage"));
});

test("veg, vegan and Jain plans never include a non-veg place", () => {
  for (const dietary of ["veg", "vegan", "jain"] as const) {
    const plan = planOuting(allLucknowPlaces, { minutes: 600, startHour: 9, focus: "food", moods: [], dietary });
    for (const s of plan.days[0].slots) assert.ok(["vegetarian", "both"].includes(byId.get(s.placeId)!.dietary ?? ""));
  }
});

test("places-only plans have no food and every stop is open on arrival", () => {
  const plan = planOuting(allLucknowPlaces, { minutes: 300, startHour: 14, focus: "places", moods: ["parks", "riverfront_evening"] });
  assert.ok(plan.days[0].slots.length > 0);
  for (const s of plan.days[0].slots) {
    const p = byId.get(s.placeId)!;
    assert.notEqual(p.category, "food");
    const m = s.note!.match(/^(\d+):(\d+) (AM|PM)/)!;
    const h = (Number(m[1]) % 12) + (m[3] === "PM" ? 12 : 0) + Number(m[2]) / 60;
    assert.ok(openAt(p, h), `${p.id} open at ${h}`);
  }
});

test("budget tier keeps pricier places out", () => {
  const plan = planOuting(allLucknowPlaces, { minutes: 600, startHour: 9, focus: "both", moods: [], budgetTier: "₹" });
  for (const s of plan.days[0].slots) assert.ok(!["₹₹", "₹₹₹"].includes(byId.get(s.placeId)!.priceRange ?? ""));
});
