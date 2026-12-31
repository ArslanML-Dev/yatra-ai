// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { answer } from "@/lib/bot/answer";
import { MAX_WORDS } from "@/lib/bot/trip";
import { isDeviceId } from "@/lib/db/preferences-db";
import { site, whoIs } from "@/lib/db/site-db";
import { guardApiRequest } from "@/lib/security/api-guard";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * POST { words, device, mode?, again? } -> a trip, or what to say instead.
 * POST { forget: true, device } deletes everything kept about this device.
 */
export const POST = api("bot", async (request: Request) => {
  const blocked = await guardApiRequest(request, { own: { scope: "bot", max: 10 }, maxBodyBytes: 4096 });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || !isDeviceId(body.device)) return Response.json({ error: "Bad request" }, { status: 400, headers: NO_STORE });
  if (body.forget === true) {
    try {
      await site("bot_forget", { p_who: whoIs("web", body.device) });
      return Response.json({ ok: true }, { headers: NO_STORE });
    } catch {
      return Response.json({ error: "That couldn't be deleted right now. Try again in a minute." }, { status: 503, headers: NO_STORE });
    }
  }
  if (typeof body.words !== "string" || body.words.length > MAX_WORDS) return Response.json({ error: `Keep it under ${MAX_WORDS} letters.` }, { status: 400, headers: NO_STORE });
  const reply = await answer({ words: body.words, channel: "web", id: body.device, mode: body.mode === "inbound" ? "inbound" : undefined, again: body.again === true });
  return Response.json(reply, { headers: NO_STORE });
});
