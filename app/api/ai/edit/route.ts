// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import type { Trip } from "@/types/trip";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { userKeyFrom } from "@/lib/ai/gemini";
import { editTripWithGemini } from "@/lib/ai/edit-trip";
import { isBoundedItinerary } from "@/lib/ai/request-guards";
import { guardApiRequest } from "@/lib/security/api-guard";

const MAX_TEXT_LENGTH = 500;

function looksLikeTrip(value: unknown): value is Trip {
  return isBoundedItinerary((value as Trip | null)?.itinerary);
}

/**
 * POST { text, trip } -> { intents, reply }. 503 when Gemini is
 * unavailable — the client then uses the regex intent router.
 */
export const POST = api("ai/edit", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { text?: unknown; trip?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, MAX_TEXT_LENGTH) : "";
  if (!text || !looksLikeTrip(body?.trip)) return Response.json({ error: "Missing text or trip" }, { status: 400 });

  const places = await getPlaceProvider("lucknow").getTripPlaces("lucknow");
  const result = await editTripWithGemini(text, body.trip, places, userKeyFrom(request));
  return result ? Response.json(result) : Response.json({ error: "AI unavailable" }, { status: 503 });
});
