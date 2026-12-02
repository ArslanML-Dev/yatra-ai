// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";
import type { AIProvider, TripPlan } from "./ai-provider";
import { ruleBasedAIProvider } from "./rule-based-ai-provider";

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
    try {
      const res = await fetch("/api/ai/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: rawText }),
        signal: AbortSignal.timeout(PLAN_TIMEOUT_MS),
      });
      const body: unknown = res.ok ? await res.json() : null;
      if (looksLikeTripPlan(body)) return body;
    } catch {
      // Fall through to the local rule-based plan.
    }
    return ruleBasedAIProvider.planTrip(rawText, places);
  }
}

export const geminiAIProvider = new GeminiAIProvider();
