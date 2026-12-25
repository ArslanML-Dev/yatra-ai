// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place } from "@/types/place";
import type { BudgetTier } from "@/types/profile";
import { fitsDietary, type UserPreferences } from "@/types/user-preferences";
import { matchNamedPlaces } from "@/features/planner/nlu/named-place-matcher";

const TIER_RANK: Record<BudgetTier, number> = { "₹": 1, "₹₹": 2, "₹₹₹": 3 };
const PRICE_RANK = { free: 0, "₹": 1, "₹₹": 2, "₹₹₹": 3, unknown: 1 };
const REFUSED = /\b(?:no|not|skip|avoid|without|except|don'?t)\b[^.,;!?]*/gi;

/** Places the traveller named and wants. "Skip Hazratganj" is not a wish to go there. */
export function namedPlaceIds(text: string, places: Place[]): string[] {
  return matchNamedPlaces(text.replace(REFUSED, " "), places)
    .filter((p) => p.category !== "transport")
    .map((p) => p.id);
}

/**
 * The places a trip may use: right for the diet and the budget, and no
 * kitchens when only sights were asked for. Gemini and
 * the rule engine both choose from this list. A place asked for by name stays.
 */
export function tripPool(places: Place[], prefs: UserPreferences, lockedIds: string[] = []): Place[] {
  const maxPrice = prefs.budgetTier ? TIER_RANK[prefs.budgetTier] : Infinity;
  const wantsFood = prefs.interests.length === 0 || prefs.interests.includes("food");
  return places.filter((p) => {
    if (lockedIds.includes(p.id)) return true;
    if (p.category === "transport" || !fitsDietary(p, prefs.foodPreferences?.dietary)) return false;
    // Walking a mall or a park costs nothing: the budget picks where you eat.
    return p.category !== "food" || (wantsFood && PRICE_RANK[p.priceRange ?? "unknown"] <= maxPrice);
  });
}
