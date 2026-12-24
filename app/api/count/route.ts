// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { guardApiRequest } from "@/lib/security/api-guard";
import { isBrowserEvent } from "@/lib/usage/allowed";
import { MAX_EVENTS } from "@/lib/usage/events";
import { recordUsage } from "@/lib/usage/record";

/**
 * POST { events: [{ kind, label }] } -> 204. Adds to today's anonymous totals.
 * Labels must be on the lists in lib/usage/allowed.ts; anything else is dropped.
 */
export async function POST(request: Request): Promise<Response> {
  const blocked = await guardApiRequest(request, { maxBodyBytes: 4096, own: { scope: "count", max: 60 } });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { events?: unknown } | null;
  if (!Array.isArray(body?.events) || body.events.length > MAX_EVENTS) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  await recordUsage(body.events.filter(isBrowserEvent));
  return new Response(null, { status: 204 });
}
