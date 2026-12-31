import assert from "node:assert/strict";
import test from "node:test";
import { shares, tidySplit } from "@/features/shared/shared";

test("shares add up to the whole amount", () => {
  const parts = shares(1000, ["A", "B", "C"]);
  assert.deepEqual(parts.map((p) => p.owes), [333.34, 333.33, 333.33]);
  assert.equal(Math.round(parts.reduce((n, p) => n + p.owes * 100, 0)), 100_000);
});

test("a split needs a real UPI ID, an amount and two different people", () => {
  const good = { payee: "Asha", vpa: "asha@okaxis", total: 900, people: ["Asha", " Ravi ", "Ravi"] };
  assert.deepEqual(tidySplit(good)?.people, ["Asha", "Ravi"]);
  assert.equal(tidySplit({ ...good, vpa: "asha" }), null);
  assert.equal(tidySplit({ ...good, total: -5 }), null);
  assert.equal(tidySplit({ ...good, people: ["Asha"] }), null);
  assert.equal(tidySplit(null), null);
});
