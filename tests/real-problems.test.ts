import { test } from "node:test";
import assert from "node:assert/strict";
import { tripPlaces } from "@/lib/data";
import { QUIETER_PAIRS } from "@/lib/data/quieter-places";
import { flightHelp, trainHelp } from "@/features/transport/plan-b/rights";

const text = (h: { first: string; owed: string[] }) => [h.first, ...h.owed].join(" ");

test("cancelled flight: cash depends on flight length, and only when told late", () => {
  assert.match(text(flightHelp("cancelled", "1", false)), /₹5,000/);
  assert.match(text(flightHelp("cancelled", "2", false)), /₹7,500/);
  assert.match(text(flightHelp("cancelled", "long", false)), /₹10,000/);
  assert.doesNotMatch(text(flightHelp("cancelled", "long", true)), /₹/);
});

test("delayed flight: meals start after 2, 3 or 4 hours, and no cash is promised", () => {
  assert.match(text(flightHelp("delayed", "2.5", false)), /delay is 2 hours/);
  assert.match(text(flightHelp("delayed", "5", false)), /delay is 3 hours/);
  assert.match(text(flightHelp("delayed", "long", false)), /delay is 4 hours/);
  assert.doesNotMatch(text(flightHelp("delayed", "1", false)), /₹/);
});

test("late train: the claim must be made before it leaves", () => {
  assert.match(trainHelp("late").first, /3 hours.*before the train leaves/);
});

test("a quieter place exists, is the same kind of place, and is never itself a busy one", () => {
  const byId = new Map(tripPlaces.map((p) => [p.id, p]));
  const busy = new Set(QUIETER_PAIRS.map((p) => p.from));
  for (const { from, to } of QUIETER_PAIRS) {
    assert.ok(byId.get(from) && byId.get(to), `${from} -> ${to}`);
    assert.equal(byId.get(from)!.category, byId.get(to)!.category, from);
    assert.ok(!busy.has(to), to);
  }
});
