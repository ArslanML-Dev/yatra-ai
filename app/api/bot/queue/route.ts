// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { hasWhatsApp } from "@/lib/whatsapp/send";
import { runQueue } from "@/lib/whatsapp/bot";

export const maxDuration = 60;

/** The database asks for this while trips are waiting. It takes no input, and each trip is handed out once. */
export const POST = api("bot/queue", async () => {
  if (!hasWhatsApp()) return Response.json({ tried: 0 });
  const tried = await runQueue().catch(() => null);
  return Response.json({ tried }, { status: tried === null ? 503 : 200, headers: { "Cache-Control": "no-store" } });
});
