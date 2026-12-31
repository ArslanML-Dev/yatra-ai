// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Place } from "@/types/place";
import type { BudgetTier } from "@/types/profile";
import { fitsDietary, type UserPreferences } from "@/types/user-preferences";
import { matchNamedPlaces } from "@/features/planner/nlu/named-place-matcher";
import { normalizeRequest } from "@/features/planner/nlu/normalize-request";
import { REFUSED } from "@/features/planner/nlu/patterns";

const TIER_RANK: Record<BudgetTier, number> = { "₹": 1, "₹₹": 2, "₹₹₹": 3 };
const PRICE_RANK = { free: 0, "₹": 1, "₹₹": 2, "₹₹₹": 3, unknown: 1 };

/** Places the traveller named and wants. "Skip Hazratganj" is not a wish to go there. */
export function namedPlaceIds(text: string, places: Place[]): string[] {
  return matchNamedPlaces(normalizeRequest(text).replace(REFUSED, " "), places)
    .filter((p) => p.category !== "transport")
    .map((p) => p.id);
}

/** Places the traveller said no to, by name or as "no malls". */
function refusedPlaceIds(text: string, places: Place[]): string[] {
  const refused = (normalizeRequest(text).match(REFUSED) ?? []).join(" ; ");
  if (!refused) return [];
  const malls = /\bmalls?\b/.test(refused) ? places.filter((p) => p.category === "shopping" && /mall|palassio/i.test(p.name)) : [];
  return [...matchNamedPlaces(refused, places), ...malls].map((p) => p.id);
}

/**
 * The places a trip may use: right for the diet and the budget, and no
 * kitchens when only sights were asked for. Gemini and
 * the rule engine both choose from this list. A place asked for by name stays.
 */
export function tripPool(places: Place[], prefs: UserPreferences, lockedIds: string[] = [], text = ""): Place[] {
  const refused = refusedPlaceIds(text, places);
  const maxPrice = prefs.budgetTier ? TIER_RANK[prefs.budgetTier] : Infinity;
  const wantsFood = prefs.interests.length === 0 || prefs.interests.includes("food");
  return places.filter((p) => {
    if (lockedIds.includes(p.id)) return true;
    if (refused.includes(p.id) || p.category === "transport" || !fitsDietary(p, prefs.foodPreferences?.dietary)) return false;
    // Walking a mall or a park costs nothing: the budget picks where you eat.
    return p.category !== "food" || (wantsFood && PRICE_RANK[p.priceRange ?? "unknown"] <= maxPrice);
  });
}
