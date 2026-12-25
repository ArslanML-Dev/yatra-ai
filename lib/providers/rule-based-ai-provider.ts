// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";
import { parsePreferences } from "@/features/planner/nlu/parse-preferences";
import { namedPlaceIds, tripPool } from "@/features/itinerary/engine/trip-pool";
import { generateItinerary } from "@/features/itinerary/engine/generate-itinerary";
import { formatCategoryLabel } from "@/lib/utils/format";
import type { AIProvider, TripPlan } from "./ai-provider";

/** First sentence of the place's own curated whyVisit — a sourced reason. */
function reasonFromData(place: Place | undefined): string | undefined {
  return place?.whyVisit.split(/(?<=[.!?])\s/)[0];
}

/** Runs the deterministic engine and fills each slot's reason from data. */
export function planWithRules(preferences: UserPreferences, places: Place[], lockedPlaceIds: string[]): Itinerary {
  const itinerary = generateItinerary(places, preferences, { lockedPlaceIds });
  const placesById = new Map(places.map((p) => [p.id, p]));
  return {
    ...itinerary,
    plannedBy: "rule-based",
    days: itinerary.days.map((day) => ({
      ...day,
      slots: day.slots.map((slot) => ({ ...slot, reason: reasonFromData(placesById.get(slot.placeId)) })),
    })),
  };
}

export class RuleBasedAIProvider implements AIProvider {
  parsePreferences(rawText: string, defaults?: Partial<UserPreferences>): UserPreferences {
    return parsePreferences(rawText, defaults);
  }

  explainItinerary(itinerary: Itinerary): string {
    const dayCount = itinerary.days.length;
    const interestList =
      itinerary.preferences.interests.map(formatCategoryLabel).join(", ") || "a balanced mix";
    return `A ${dayCount}-day plan for ${itinerary.preferences.group}, built around ${interestList}, at a ${itinerary.preferences.pace} pace.`;
  }

  async planTrip(rawText: string, places: Place[], chosen?: UserPreferences): Promise<TripPlan> {
    const preferences = chosen ?? parsePreferences(rawText);
    const lockedPlaceIds = namedPlaceIds(rawText, places);
    return { preferences, itinerary: planWithRules(preferences, tripPool(places, preferences, lockedPlaceIds), lockedPlaceIds) };
  }
}

export const ruleBasedAIProvider = new RuleBasedAIProvider();
