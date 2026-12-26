// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { userKeyFrom } from "@/lib/ai/gemini";
import { shareSummary } from "@/lib/ai/share-summary";
import { isBoundedItinerary } from "@/lib/ai/request-guards";
import { guardApiRequest } from "@/lib/security/api-guard";

/** POST { itinerary } -> { intro, days }. 503 = use the plain formatter. */
export const POST = api("ai/share", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { itinerary?: unknown } | null;
  if (!isBoundedItinerary(body?.itinerary)) return Response.json({ error: "Missing itinerary" }, { status: 400 });
  const places = await getPlaceProvider("lucknow").getTripPlaces("lucknow");
  const summary = await shareSummary(body.itinerary, places, userKeyFrom(request));
  return summary ? Response.json(summary) : Response.json({ error: "AI unavailable" }, { status: 503 });
});
