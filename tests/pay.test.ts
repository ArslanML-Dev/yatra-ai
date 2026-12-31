import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { payoutMeans, rupeeArrived, signedByRazorpay } from "@/lib/pay/razorpay";

test("only Razorpay's own signature is accepted", () => {
  const raw = '{"event":"payment_link.paid"}';
  const good = createHmac("sha256", "s").update(raw).digest("hex");
  assert.ok(signedByRazorpay(raw, good, "s"));
  assert.ok(!signedByRazorpay(raw + " ", good, "s"));
  assert.ok(!signedByRazorpay(raw, null, "s"));
  assert.ok(!signedByRazorpay(raw, good, undefined));
});

test("a payout that is not finished is neither paid nor lost", () => {
  assert.equal(payoutMeans("processed"), "settled");
  assert.equal(payoutMeans("reversed"), "bounced");
  for (const s of ["queued", "pending", "processing"]) assert.equal(payoutMeans(s), "sent");
  assert.ok(rupeeArrived({ status: "completed", validation_results: { account_status: "active" } }));
  assert.ok(!rupeeArrived({ status: "completed", validation_results: { account_status: "invalid" } }));
});
