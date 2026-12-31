// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { randomUUID } from "node:crypto";
import { site } from "@/lib/db/site-db";
import { SITE_URL } from "@/lib/geo/directions-url";
import { payOut, payoutMeans, paymentLink, Refused, refund } from "./razorpay";

export const PRO_PAISE = 4900;

/** A page to pay ₹49 for one more trip, or a business through us. Null when the business can't take money. */
export async function startPayment(p: { kind: "pro"; who: string } | { kind: "vendor"; vendor: string; name: string; paise: number }): Promise<string | null> {
  const id = randomUUID();
  const paise = p.kind === "pro" ? PRO_PAISE : p.paise;
  const link = await paymentLink({
    id, paise,
    what: p.kind === "pro" ? "One Yatranama trip" : `${p.name}, through Yatranama`,
    back: p.kind === "pro" ? `${SITE_URL}/ask?paid=1` : `${SITE_URL}/vendor/${p.vendor}?paid=${id}`,
  });
  const ok = await site<boolean>("pay_new", { p_id: id, p_kind: p.kind, p_vendor: p.kind === "vendor" ? p.vendor : null, p_who: p.kind === "pro" ? p.who : null, p_amount: paise, p_order: link.id });
  return ok ? link.short_url : null;
}

interface Due { id: string; payment: string; send: number; tries: number; refund: boolean; vpa: string; name: string; phone: string }
/** Sends on whatever is waiting. Safe to call at any time: the database hands each payment out once. */
export async function settleDue(): Promise<number> {
  const due = await site<Due[]>("pay_due");
  await Promise.all(due.map(async (d) => {
    const mark = (what: string, transfer: string | null = null) => site("pay_mark", { p_id: d.id, p_what: what, p_transfer: transfer });
    try {
      if (d.refund) {
        await refund(d.payment);
        return await mark("refunded");
      }
      const out = await payOut(d, d.send, d.tries);
      const means = payoutMeans(out.status);
      await mark("sent", out.id);
      if (means !== "sent") await mark(means, out.id);
    } catch (e) {
      // Razorpay itself is down: the same payment comes round again in five minutes.
      if (e instanceof Refused && !d.refund) await mark("bounced").catch(() => {});
      else console.error("settle", (e as Error).message);
    }
  }));
  return due.length;
}
