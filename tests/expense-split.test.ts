import { test } from "node:test";
import assert from "node:assert/strict";
import { balancesInPaise, isUpiId, settleUp, settlementText, totalSpent, upiPayLink, type Expense } from "@/features/itinerary/trip/expense-split";

const members = ["Arslan", "Riya", "Kabir"];
const e = (id: string, amount: number, paidBy: string, splitAmong: string[] = []): Expense => ({ id, label: id, amount, paidBy, splitAmong });

test("balances always sum to zero, even when ₹100 splits three ways", () => {
  const b = balancesInPaise(members, [e("auto", 100, "Arslan")]);
  assert.equal([...b.values()].reduce((a, v) => a + v, 0), 0);
  assert.equal(b.get("Arslan"), 6666);
});

test("settle-up needs at most n-1 transfers and clears every balance", () => {
  const expenses = [e("hotel", 3000, "Arslan"), e("tunday", 900, "Riya"), e("cab", 450, "Kabir", ["Kabir", "Riya"])];
  const transfers = settleUp(members, expenses);
  assert.ok(transfers.length <= members.length - 1);
  const left = balancesInPaise(members, expenses);
  for (const t of transfers) {
    left.set(t.from, left.get(t.from)! + Math.round(t.amount * 100));
    left.set(t.to, left.get(t.to)! - Math.round(t.amount * 100));
  }
  assert.deepEqual([...left.values()], [0, 0, 0]);
  assert.equal(totalSpent(expenses), 4350);
});

test("ignores bad rows: unknown payer, zero or negative amounts", () => {
  assert.deepEqual(settleUp(members, [e("x", 50, "Stranger"), e("y", 0, "Riya"), e("z", -20, "Kabir")]), []);
  assert.match(settlementText([], 0), /settled up/);
});

test("UPI link is a valid NPCI upi://pay URL, and refuses bad IDs", () => {
  const link = upiPayLink("riya.k@okaxis", "Riya", 333.33, "Lucknow trip")!;
  const url = new URL(link);
  assert.equal(url.protocol, "upi:");
  assert.equal(url.searchParams.get("pa"), "riya.k@okaxis");
  assert.equal(url.searchParams.get("am"), "333.33");
  assert.equal(url.searchParams.get("cu"), "INR");
  assert.equal(upiPayLink("not-an-id", "Riya", 10, ""), null);
  assert.equal(isUpiId("9876543210@ybl"), true);
  assert.equal(isUpiId("a@b@c"), false);
});
