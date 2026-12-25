// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";

/** A free-text request turned into preferences plus a full plan. */
export interface TripPlan {
  preferences: UserPreferences;
  itinerary: Itinerary;
  /** Gemini's English restatement of the request (Hindi/Hinglish in). */
  understoodAs?: string;
}

/**
 * Seam between the planner UI and whatever does natural-language
 * understanding. RuleBasedAIProvider implements this with deterministic
 * regex/keyword parsing; GeminiAIProvider adds an LLM-planned trip and
 * falls back to the rule-based one whenever the AI path fails.
 */
export interface AIProvider {
  parsePreferences(rawText: string, defaults?: Partial<UserPreferences>): UserPreferences;
  explainItinerary?(itinerary: Itinerary): string;
  /** Free text ("2 days, food, with parents") -> full itinerary. `chosen`
   * is what the traveller confirmed in the planner; it wins over the text. */
  planTrip(rawText: string, places: Place[], chosen?: UserPreferences): Promise<TripPlan>;
}
