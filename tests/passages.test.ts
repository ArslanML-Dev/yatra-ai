import assert from "node:assert/strict";
import test from "node:test";
import { SECTIONS } from "@/lib/nav/sections";
import { passageTo } from "@/lib/nav/passages";

test("SOS never has a transition in its way", () => {
  assert.equal(passageTo("/sos"), "none");
});

test("each side of the city has its own passage, not Explore's", () => {
  const categories = ["heritage", "food", "shopping", "parks", "riverfront_evening", "culture", "transport"];
  const passages = categories.map((c) => passageTo(`/explore/${c}`));
  assert.equal(new Set(passages).size, categories.length);
  assert.ok(!passages.includes("gate"));
  assert.equal(passageTo("/explore"), "gate");
});

test("a path that only starts the same way is a different page", () => {
  assert.equal(passageTo("/planet"), undefined);
  assert.equal(passageTo("/plan/itinerary"), "shutters");
});

test("every section's first page is covered", () => {
  for (const s of SECTIONS) assert.ok(passageTo(s.pages[0].href), s.id);
});
