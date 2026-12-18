// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { ItinerarySlot } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";

// Only worth proposing when the saving is real: ≥1 km and ≥10% shorter.
const MIN_SAVED_KM = 1;
const MIN_SAVED_RATIO = 0.1;
// ponytail: brute force over permutations; 7 movable stops = 5,040 orders.
// Switch to a heuristic (2-opt) if days ever get longer than this.
const MAX_MOVABLE = 7;

export interface DayOrder {
  slotIds: string[];
  beforeKm: number;
  afterKm: number;
}

/** Straight-line length of visiting the slots in order. */
export function pathKm(slots: ItinerarySlot[], placesById: Map<string, Place>): number {
  let km = 0;
  for (let i = 1; i < slots.length; i++) {
    const a = placesById.get(slots[i - 1].placeId);
    const b = placesById.get(slots[i].placeId);
    if (a && b) km += haversineDistanceKm(a.coordinates, b.coordinates);
  }
  return km;
}

function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items];
  return items.flatMap((item, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest]));
}

/**
 * Shortest order for one day's stops. The first stop, food stops (meal
 * timing) and locked stops keep their positions; the rest are permuted
 * through the remaining positions. Null when no worthwhile saving exists.
 */
export function bestDayOrder(slots: ItinerarySlot[], placesById: Map<string, Place>): DayOrder | null {
  const isFixed = (s: ItinerarySlot, i: number) => i === 0 || s.locked || placesById.get(s.placeId)?.category === "food";
  const movablePositions = slots.map((s, i) => (isFixed(s, i) ? -1 : i)).filter((i) => i >= 0);
  if (movablePositions.length < 2 || movablePositions.length > MAX_MOVABLE) return null;

  const beforeKm = pathKm(slots, placesById);
  let best = { order: slots, km: beforeKm };
  for (const perm of permutations(movablePositions.map((i) => slots[i]))) {
    const order = [...slots];
    movablePositions.forEach((pos, k) => (order[pos] = perm[k]));
    const km = pathKm(order, placesById);
    if (km < best.km) best = { order, km };
  }

  const saved = beforeKm - best.km;
  if (saved < MIN_SAVED_KM || saved < beforeKm * MIN_SAVED_RATIO) return null;
  return { slotIds: best.order.map((s) => s.id), beforeKm, afterKm: best.km };
}
