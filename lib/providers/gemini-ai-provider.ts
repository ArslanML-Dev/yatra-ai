// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";
import type { AIProvider, TripPlan } from "./ai-provider";
import { ruleBasedAIProvider } from "./rule-based-ai-provider";
import { postAi } from "@/lib/ai/client";

const PLAN_TIMEOUT_MS = 25_000;

function looksLikeTripPlan(value: unknown): value is TripPlan {
  const plan = value as TripPlan | null;
  return Boolean(plan?.preferences && Array.isArray(plan.itinerary?.days));
}

/**
 * Browser-side AIProvider. The Gemini key lives only on the server, so
 * planTrip calls /api/ai/plan (which itself falls back to rules). If the
 * route is unreachable — offline, timeout, bad response — it plans
 * locally with the rule-based provider. Sync methods delegate to rules.
 */
export class GeminiAIProvider implements AIProvider {
  parsePreferences(rawText: string, defaults?: Partial<UserPreferences>): UserPreferences {
    return ruleBasedAIProvider.parsePreferences(rawText, defaults);
  }

  explainItinerary(itinerary: Itinerary): string {
    return ruleBasedAIProvider.explainItinerary(itinerary);
  }

  async planTrip(rawText: string, places: Place[]): Promise<TripPlan> {
    const body = await postAi<unknown>("/api/ai/plan", { text: rawText }, PLAN_TIMEOUT_MS);
    return looksLikeTripPlan(body) ? body : ruleBasedAIProvider.planTrip(rawText, places);
  }
}

export const geminiAIProvider = new GeminiAIProvider();
