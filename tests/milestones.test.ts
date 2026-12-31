import assert from "node:assert/strict";
import test from "node:test";
import { milestones } from "@/features/usage/milestones";

test("goals fill up only when every part is done", () => {
  const none = { people: 0, went: 0, verified: {}, vendorPaid: 0, proPaid: 0, loops: 0 };
  assert.deepEqual(milestones(none).map((m) => m.percent), [0, 0, 0, 0, 0]);
  assert.equal(milestones({ ...none, people: 500 })[0].percent, 50);
  const some = milestones({ ...none, people: 12, went: 3, verified: { lucknow: 40, agra: 10, delhi: 2 } });
  assert.equal(some[0].percent, 100);
  assert.equal(some[1].percent, 100);
  assert.equal(some[4].now, "10 of 50, in agra");
});
