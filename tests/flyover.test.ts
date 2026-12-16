import { test } from "node:test";
import assert from "node:assert/strict";
import { arcBetween, bearingDeg, boundsOf } from "@/lib/geo/flyover";

test("bearing points the right way", () => {
  assert.ok(Math.abs(bearingDeg([80.9, 26.8], [80.9, 26.9]) - 0) < 0.01);
  assert.ok(Math.abs(bearingDeg([80.9, 26.8], [81.0, 26.8]) - 90) < 0.1);
  assert.ok(Math.abs(bearingDeg([80.9, 26.8], [80.8, 26.8]) - 270) < 0.1);
});

test("arc starts and ends on the stops and bows to one side", () => {
  const arc = arcBetween([80.9, 26.8], [81.0, 26.8], 10);
  assert.equal(arc.length, 11);
  assert.deepEqual(arc[0], [80.9, 26.8]);
  assert.ok(Math.abs(arc[10][0] - 81.0) < 1e-12 && Math.abs(arc[10][1] - 26.8) < 1e-12);
  assert.ok(arc[5][1] > 26.8);
});

test("bounds wrap all points and never collapse to zero", () => {
  const [[w, s], [e, n]] = boundsOf([[80.9, 26.8], [80.95, 26.86], [80.92, 26.83]]);
  assert.deepEqual([w, s, e, n], [80.9, 26.8, 80.95, 26.86]);
  const [[w1], [e1]] = boundsOf([[80.9, 26.8]]);
  assert.ok(e1 - w1 > 0);
});
