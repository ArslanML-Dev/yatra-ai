// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import type { Place } from "@/types/place";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { userKeyFrom } from "@/lib/ai/gemini";
import { rankNearby } from "@/lib/ai/rank-nearby";
import { guardApiRequest } from "@/lib/security/api-guard";

const MAX_CANDIDATES = 8;

/** POST { originId, candidateIds, preferences } -> { ranked }. 503 = keep distance order. */
export const POST = api("ai/rank", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as
    | { originId?: unknown; candidateIds?: unknown; preferences?: Record<string, unknown> }
    | null;
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
  const byId = new Map(places.map((p) => [p.id, p]));
  const origin = typeof body?.originId === "string" ? byId.get(body.originId) : undefined;
  const candidates = (Array.isArray(body?.candidateIds) ? body.candidateIds : [])
    .slice(0, MAX_CANDIDATES)
    .map((id) => (typeof id === "string" ? byId.get(id) : undefined))
    .filter((p): p is Place => Boolean(p));
  if (!origin || candidates.length < 2) return Response.json({ error: "Need an origin and 2+ candidates" }, { status: 400 });

  // Only the preference fields the prompt needs — nothing else from the client.
  const p = body?.preferences ?? {};
  const prefs = { group: p.group, interests: p.interests, pace: p.pace, walkingTolerance: p.walkingTolerance, foodPreferences: p.foodPreferences };
  const ranked = await rankNearby(origin, candidates, prefs as Parameters<typeof rankNearby>[2], userKeyFrom(request));
  return ranked ? Response.json({ ranked }) : Response.json({ error: "AI unavailable" }, { status: 503 });
});
