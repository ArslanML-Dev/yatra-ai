// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { site } from "@/lib/db/site-db";
import { rupeeReached } from "@/lib/db/vendors-db";
import { hasPayouts, payoutMeans, rupeeArrived, signedByRazorpay, type Payout, type Validation } from "@/lib/pay/razorpay";
import { settleDue } from "@/lib/pay/settle";

export const maxDuration = 60;

interface Event {
  event: string;
  payload: { payment?: { entity: { id: string; amount: number } }; payment_link?: { entity: { id: string } }; payout?: { entity: Payout }; "fund_account.validation"?: { entity: Validation } };
}

/** Razorpay tells us about money here. A failure answers 500, and Razorpay sends it again. */
export const POST = api("webhook/razorpay", async (request: Request) => {
  const raw = await request.text();
  if (!signedByRazorpay(raw, request.headers.get("x-razorpay-signature"))) return new Response(null, { status: 401 });
  const { event, payload } = JSON.parse(raw) as Event;
  if (event === "payment_link.paid" && payload.payment_link && payload.payment) {
    const { id, amount } = payload.payment.entity;
    await site("pay_paid", { p_order: payload.payment_link.entity.id, p_payment: id, p_amount: amount });
    if (hasPayouts()) await settleDue().catch(() => {});
  } else if (event.startsWith("payout.") && payload.payout) {
    const { id, status, reference_id } = payload.payout.entity;
    const means = payoutMeans(status);
    if (isId(reference_id) && means !== "sent") await site("pay_mark", { p_id: reference_id, p_what: means, p_transfer: id });
  } else if (event === "fund_account.validation.completed") {
    const v = payload["fund_account.validation"]?.entity;
    if (v && rupeeArrived(v) && isId(v.notes?.vendor)) await rupeeReached(v.notes.vendor);
  }
  return Response.json({ ok: true });
});
