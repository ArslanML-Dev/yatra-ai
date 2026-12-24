// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place, PriceRange } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";

const ANCHOR_HERITAGE_TAGS = ["anchor"];

/** Guarantees a user-locked place always sorts before anything else. */
const LOCKED_PLACE_BONUS = 100;

/** Rough per-day budget below which premium-priced places are nudged down. */
const TIGHT_BUDGET_PER_DAY_INR = 1200;
const PREMIUM_PRICE_RANGES: PriceRange[] = ["₹₹₹"];

export function scorePlace(
  place: Place,
  preferences: UserPreferences,
  lockedPlaceIds: string[] = [],
): number {
  let score = 0;

  if (lockedPlaceIds.includes(place.id)) score += LOCKED_PLACE_BONUS;

  const interestTags = new Set<string>(preferences.interests);
  const interestMatches = place.tags.filter((tag) => interestTags.has(tag)).length;
  if (interestTags.has(place.category)) score += 2;
  score += interestMatches;

  const withKids = preferences.group === "family" || (preferences.kidsAges?.length ?? 0) > 0;
  if (withKids && place.tags.includes("family-friendly")) score += 2;
  // Small kids: long, tiring visits (big forts, mazes) drop down the list.
  if (preferences.kidsAges?.some((a) => a < 6) && place.estimatedVisitMinutes > 120) score -= 2;

  if (preferences.pace === "packed" && place.estimatedVisitMinutes < 60) score += 1;
  if (preferences.pace === "relaxed" && place.estimatedVisitMinutes > 90) score += 1;

  if (place.tags.some((tag) => ANCHOR_HERITAGE_TAGS.includes(tag))) score += 3;

  // The planner's spending style: ₹ travellers rarely get ₹₹₹ (or ₹₹) places.
  const tierRank = preferences.budgetTier ? { "₹": 1, "₹₹": 2, "₹₹₹": 3 }[preferences.budgetTier] : 3;
  const priceRank = place.priceRange ? { free: 0, "₹": 1, "₹₹": 2, "₹₹₹": 3, unknown: 1 }[place.priceRange] : 1;
  if (priceRank > tierRank) score -= 2 * (priceRank - tierRank);

  if (preferences.budget && place.priceRange && PREMIUM_PRICE_RANGES.includes(place.priceRange)) {
    const perDay = preferences.budget.amount / Math.max(1, preferences.days);
    if (perDay < TIGHT_BUDGET_PER_DAY_INR) score -= 1;
  }

  return score;
}
