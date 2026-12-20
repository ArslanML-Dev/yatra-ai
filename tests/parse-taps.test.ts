import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTapHints } from "../features/planner/nlu/parse-taps";
import { fitsDietary } from "../types/user-preferences";

test("a homepage sentence prefills time, diet and luggage", () => {
  const h = parseTapHints("3 hours free, pure veg food, I have heavy luggage");
  assert.equal(h.length, "3h");
  assert.equal(h.dietary, "veg");
  assert.equal(h.luggage, "heavy");
});

test("veg means pure-veg only: mixed kitchens are out", () => {
  assert.equal(fitsDietary({ category: "food", dietary: "both" }, "veg"), false);
  assert.equal(fitsDietary({ category: "food", dietary: "vegetarian" }, "veg"), true);
  assert.equal(fitsDietary({ category: "food", dietary: "both" }, "non-veg"), true);
});
