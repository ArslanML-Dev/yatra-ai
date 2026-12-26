// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { isBrowserEvent } from "@/lib/usage/allowed";
import { MAX_EVENTS } from "@/lib/usage/events";
import { after } from "next/server";
import { isDeviceId } from "@/lib/db/preferences-db";
import { sendToPostHog } from "@/lib/usage/posthog";
import { recordUsage } from "@/lib/usage/record";

/**
 * POST { events: [{ kind, label }], tab } -> 204. Adds to today's anonymous totals.
 * Labels must be on the lists in lib/usage/allowed.ts; anything else is dropped.
 */
export const POST = api("count", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: 4096, own: { scope: "count", max: 60 } });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { events?: unknown; tab?: unknown } | null;
  if (!Array.isArray(body?.events) || body.events.length > MAX_EVENTS) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const events = body.events.filter(isBrowserEvent);
  const tab = body.tab;
  after(() => Promise.all([recordUsage(events), isDeviceId(tab) ? sendToPostHog(events, tab) : undefined]));
  return new Response(null, { status: 204 });
});
