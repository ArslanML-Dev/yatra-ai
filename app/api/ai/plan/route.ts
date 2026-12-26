// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { ruleBasedAIProvider } from "@/lib/providers/rule-based-ai-provider";
import { planTripWithGemini } from "@/lib/ai/plan-trip";
import { readChosenPreferences } from "@/lib/ai/chosen-preferences";
import { userKeyFrom } from "@/lib/ai/gemini";
import { guardApiRequest } from "@/lib/security/api-guard";

const MAX_TEXT_LENGTH = 1000;

/**
 * POST { text, preferences? } -> { preferences, itinerary }. The planner
 * sends the choices the traveller confirmed; text alone also works. Gemini
 * plans the trip when configured; otherwise (or on any AI failure) the
 * rule-based engine does, so this route always returns a usable plan.
 */
export const POST = api("ai/plan", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const body: unknown = await request.json().catch(() => null);
  const text = typeof (body as { text?: unknown })?.text === "string" ? (body as { text: string }).text.trim() : "";
  const chosen = readChosenPreferences((body as { preferences?: unknown } | null)?.preferences) ?? undefined;
  if (!text && !chosen) return Response.json({ error: "Missing text" }, { status: 400 });

  const clipped = text.slice(0, MAX_TEXT_LENGTH);
  const places = await getPlaceProvider("lucknow").getTripPlaces("lucknow");

  const plan =
    (await planTripWithGemini(clipped, places, userKeyFrom(request), chosen)) ??
    (await ruleBasedAIProvider.planTrip(clipped, places, chosen));
  return Response.json(plan);
});
