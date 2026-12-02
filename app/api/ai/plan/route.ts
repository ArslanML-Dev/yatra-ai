// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { ruleBasedAIProvider } from "@/lib/providers/rule-based-ai-provider";
import { planTripWithGemini } from "@/lib/ai/plan-trip";

const MAX_TEXT_LENGTH = 1000;

/** Best-effort per-user key for rate limiting (no accounts yet). */
function userKeyFrom(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "anonymous";
}

/**
 * POST { text } -> { preferences, itinerary }. Gemini plans the trip
 * when configured; otherwise (or on any AI failure) the rule-based
 * engine does — this route always returns a usable plan.
 */
export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const text = typeof (body as { text?: unknown })?.text === "string" ? (body as { text: string }).text.trim() : "";
  if (!text) return Response.json({ error: "Missing text" }, { status: 400 });

  const clipped = text.slice(0, MAX_TEXT_LENGTH);
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");

  const plan =
    (await planTripWithGemini(clipped, places, userKeyFrom(request))) ??
    (await ruleBasedAIProvider.planTrip(clipped, places));
  return Response.json(plan);
}
