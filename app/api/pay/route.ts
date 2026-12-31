// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { site, whoIs } from "@/lib/db/site-db";
import { readVendor } from "@/lib/db/vendors-db";
import { hasPayments, hasPayouts } from "@/lib/pay/razorpay";
import { startPayment } from "@/lib/pay/settle";
import { guardApiRequest } from "@/lib/security/api-guard";

const NO_STORE = { "Cache-Control": "no-store" };
const say = (status: number, error: string) => Response.json({ error }, { status, headers: NO_STORE });

/**
 * POST { what: "pro", device } or { what: "vendor", id, rupees } -> { url } of Razorpay's payment page.
 * POST { what: "rate", id, stars }: `id` is the payment's, which only the payer has.
 */
export const POST = api("pay", async (request: Request) => {
  const blocked = await guardApiRequest(request, { own: { scope: "pay", max: 10 }, maxBodyBytes: 2048 });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  try {
    if (body?.what === "rate" && isId(body.id)) {
      return Response.json({ ok: await site<boolean>("pay_rate", { p_id: body.id, p_stars: Number(body.stars) || 0 }) }, { headers: NO_STORE });
    }
    if (body?.what === "pro" && isId(body.device) && hasPayments()) {
      return Response.json({ url: await startPayment({ kind: "pro", who: whoIs("web", body.device) }) }, { headers: NO_STORE });
    }
    if (body?.what === "vendor" && isId(body.id) && hasPayouts()) {
      const paise = Math.round(Number(body.rupees) * 100);
      if (!(paise >= 1000 && paise <= 2_000_000)) return say(400, "Enter an amount from ₹10 to ₹20,000.");
      const vendor = await readVendor(body.id);
      const url = vendor && (await startPayment({ kind: "vendor", vendor: vendor.id, name: vendor.name, paise }));
      return url ? Response.json({ url }, { headers: NO_STORE }) : say(409, "This business can't take payments here right now. Pay them in person.");
    }
    return say(400, "Bad request");
  } catch {
    return say(503, "Payments aren't answering right now. Try again in 5 minutes; nothing was taken.");
  }
});
