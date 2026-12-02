import { test } from "node:test";
import assert from "node:assert/strict";
import { applyRanking } from "@/lib/ai/rank-nearby";

const candidates = ["a", "b", "c"];

test("applyRanking follows Gemini's order and keeps its reasons", () => {
  assert.deepEqual(applyRanking(candidates, [{ placeId: "c", reason: "rc" }, { placeId: "a", reason: "ra" }, { placeId: "b", reason: "rb" }]), [
    { placeId: "c", reason: "rc" },
    { placeId: "a", reason: "ra" },
    { placeId: "b", reason: "rb" },
  ]);
});

test("applyRanking drops ids that were not candidates and duplicates", () => {
  const ranked = applyRanking(candidates, [{ placeId: "zzz", reason: "x" }, { placeId: "b", reason: "1" }, { placeId: "b", reason: "2" }]);
  assert.deepEqual(ranked.map((r) => r.placeId), ["b", "a", "c"]);
  assert.equal(ranked[0].reason, "1");
});

test("applyRanking appends missing candidates in their original order, without a reason", () => {
  assert.deepEqual(applyRanking(candidates, [{ placeId: "b", reason: "rb" }]), [
    { placeId: "b", reason: "rb" },
    { placeId: "a" },
    { placeId: "c" },
  ]);
});
