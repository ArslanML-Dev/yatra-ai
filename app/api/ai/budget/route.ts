// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { userKeyFrom } from "@/lib/ai/gemini";
import { suggestCheaperSwaps } from "@/lib/ai/budget-swaps";
import { isBoundedItinerary } from "@/lib/ai/request-guards";
import { guardApiRequest } from "@/lib/security/api-guard";

/** POST { itinerary } -> { swaps, source }. Always usable (rule fallback). */
export const POST = api("ai/budget", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { itinerary?: unknown } | null;
  if (!isBoundedItinerary(body?.itinerary)) return Response.json({ error: "Missing itinerary" }, { status: 400 });
  const places = await getPlaceProvider("lucknow").getTripPlaces("lucknow");
  return Response.json(await suggestCheaperSwaps(body.itinerary, places, userKeyFrom(request)));
});
