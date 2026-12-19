// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { UserPreferences } from "@/types/user-preferences";

/**
 * Serializes preferences into the exact query-string contract
 * app/plan/itinerary/page.tsx reads — the one shared function behind
 * every path that starts a trip via that route, so PlannerForm's
 * structured/free-text flow and the Travel Agent's chat-creation flow
 * both run through the same generateItinerary pipeline, never a
 * parallel one.
 */
export function buildItineraryQueryString(
  preferences: UserPreferences,
  lockedPlaceIds: string[] = [],
): string {
  const params = new URLSearchParams({
    days: String(preferences.days),
    group: preferences.group,
    interests: preferences.interests.join(","),
    pace: preferences.pace,
  });
  if (preferences.budget) params.set("budget", String(preferences.budget.amount));
  // Diet, spending style, walking, bags and kids must survive the trip URL,
  // or the plan silently ignores them (the old veg bug on this path).
  const diet = preferences.foodPreferences?.dietary;
  if (diet && diet !== "no-preference") params.set("diet", diet);
  if (preferences.budgetTier) params.set("tier", preferences.budgetTier);
  if (preferences.walkingTolerance) params.set("walk", preferences.walkingTolerance);
  if (preferences.luggage) params.set("bags", preferences.luggage);
  if (preferences.kidsAges?.length) params.set("kids", preferences.kidsAges.join(","));
  if (lockedPlaceIds.length > 0) params.set("locked", lockedPlaceIds.join(","));
  return params.toString();
}
