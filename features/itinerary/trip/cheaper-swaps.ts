// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { fitsDietary } from "@/types/user-preferences";
import { haversineDistanceKm } from "@/lib/geo/distance";

export interface Swap {
  fromPlaceId: string;
  toPlaceId: string;
  reason: string;
}

const MAX_SWAPS = 3;

// Most places have no verified price, so "cheaper" here can only mean
// "swap a stop whose price we don't know for one whose low price we do
// know" — never a claim that the original is expensive.
const isUnverifiedPrice = (p: Place) => !p.priceRange || p.priceRange === "unknown";
const isVerifiedCheap = (p: Place) => p.priceRange === "free" || p.priceRange === "₹";

function priceLabel(p: Place): string {
  return p.priceRange === "free" ? "free to visit" : "verified low price (₹)";
}

/** The one rule both the AI path and the rule path must satisfy. */
export function isValidSwap(swap: Swap, itinerary: Itinerary, placesById: Map<string, Place>): boolean {
  const slots = itinerary.days.flatMap((d) => d.slots);
  const fromSlot = slots.find((s) => s.placeId === swap.fromPlaceId);
  const from = placesById.get(swap.fromPlaceId);
  const to = placesById.get(swap.toPlaceId);
  if (!fromSlot || fromSlot.locked || !from || !to) return false;
  if (slots.some((s) => s.placeId === to.id)) return false;
  if (!fitsDietary(to, itinerary.preferences.foodPreferences?.dietary)) return false;
  // A day out and a place in the city are not alternatives to each other.
  if (Boolean(to.dayTripKm) !== Boolean(from.dayTripKm)) return false;
  return to.category === from.category && isUnverifiedPrice(from) && isVerifiedCheap(to);
}

/** Rule-based swaps: same category, same meal slot first, then nearest. */
export function cheaperSwapsByRules(itinerary: Itinerary, places: Place[]): Swap[] {
  const placesById = new Map(places.map((p) => [p.id, p]));
  const taken = new Set<string>();
  const swaps: Swap[] = [];

  for (const slot of itinerary.days.flatMap((d) => d.slots)) {
    const from = placesById.get(slot.placeId);
    if (!from || swaps.length >= MAX_SWAPS) continue;
    const best = places
      .filter((to) => !taken.has(to.id) && isValidSwap({ fromPlaceId: from.id, toPlaceId: to.id, reason: "" }, itinerary, placesById))
      .sort((a, b) =>
        Number(b.mealSlot === from.mealSlot) - Number(a.mealSlot === from.mealSlot) ||
        haversineDistanceKm(from.coordinates, a.coordinates) - haversineDistanceKm(from.coordinates, b.coordinates),
      )[0];
    if (!best) continue;
    taken.add(best.id);
    swaps.push({
      fromPlaceId: from.id,
      toPlaceId: best.id,
      reason: `${best.name} is ${priceLabel(best)}; ${from.name}'s price isn't verified.`,
    });
  }
  return swaps;
}
