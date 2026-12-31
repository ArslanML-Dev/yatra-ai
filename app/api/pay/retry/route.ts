// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { hasPayouts } from "@/lib/pay/razorpay";
import { settleDue } from "@/lib/pay/settle";

export const maxDuration = 60;

/** The database asks for this when money is waiting. It takes no input, and each payment is handed out once, so anyone may call it. */
export const POST = api("pay/retry", async () => {
  if (!hasPayouts()) return Response.json({ tried: 0 });
  const tried = await settleDue().catch(() => null);
  return Response.json({ tried }, { status: tried === null ? 503 : 200, headers: { "Cache-Control": "no-store" } });
});
