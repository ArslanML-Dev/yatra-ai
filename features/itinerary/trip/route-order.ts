// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { ItinerarySlot } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";

// Only worth proposing when the saving is real: ≥1 km and ≥10% shorter.
const MIN_SAVED_KM = 1;
const MIN_SAVED_RATIO = 0.1;
// Held-Karp needs 2^n * n states: 12 movable stops is 49,152, a few milliseconds.
const MAX_MOVABLE = 12;

export interface DayOrder {
  slotIds: string[];
  beforeKm: number;
  afterKm: number;
}

function hopKm(from: ItinerarySlot, to: ItinerarySlot, placesById: Map<string, Place>): number {
  const a = placesById.get(from.placeId);
  const b = placesById.get(to.placeId);
  return a && b ? haversineDistanceKm(a.coordinates, b.coordinates) : 0;
}

/** Straight-line length of visiting the slots in order. */
export function pathKm(slots: ItinerarySlot[], placesById: Map<string, Place>): number {
  return slots.slice(1).reduce((km, slot, i) => km + hopKm(slots[i], slot, placesById), 0);
}

interface PartialOrder {
  km: number;
  order: ItinerarySlot[];
}

/** The shortest full order, filling `positions` with the stops that sit there now. */
function heldKarp(slots: ItinerarySlot[], positions: number[], km: (a: ItinerarySlot, b: ItinerarySlot) => number): PartialOrder {
  const movable = positions.map((i) => slots[i]);
  const free = new Set(positions);
  // Best way to have used the stops in `mask`, standing at the last one of `order`.
  let layer = new Map<string, PartialOrder & { mask: number }>([["", { mask: 0, km: 0, order: [] }]]);
  slots.forEach((slot, i) => {
    const next: typeof layer = new Map();
    for (const state of layer.values()) {
      const options = free.has(i) ? movable.map((s, bit) => ({ s, bit: 1 << bit })).filter((o) => !(state.mask & o.bit)) : [{ s: slot, bit: 0 }];
      for (const { s, bit } of options) {
        const last = state.order[state.order.length - 1];
        const total = state.km + (last ? km(last, s) : 0);
        const mask = state.mask | bit;
        const key = `${mask}:${s.id}`;
        if (total < (next.get(key)?.km ?? Infinity)) next.set(key, { mask, km: total, order: [...state.order, s] });
      }
    }
    layer = next;
  });
  return [...layer.values()].reduce((a, b) => (b.km < a.km ? b : a));
}

/**
 * Shortest order for one day's stops. The first stop, food stops (meal
 * timing) and locked stops keep their positions; the rest are permuted
 * through the remaining positions. Null when no worthwhile saving exists.
 *
 * Solved exactly with Held-Karp dynamic programming, O(2^n * n^2) instead of
 * trying all n! orders. A state is (which movable stops are used, which stop
 * we stand at); fixed stops simply sit between the choices.
 */
export function bestDayOrder(slots: ItinerarySlot[], placesById: Map<string, Place>): DayOrder | null {
  const isFixed = (s: ItinerarySlot, i: number) => i === 0 || s.locked || placesById.get(s.placeId)?.category === "food";
  const movablePositions = slots.map((s, i) => (isFixed(s, i) ? -1 : i)).filter((i) => i >= 0);
  if (movablePositions.length < 2 || movablePositions.length > MAX_MOVABLE) return null;

  const beforeKm = pathKm(slots, placesById);
  const best = heldKarp(slots, movablePositions, (a, b) => hopKm(a, b, placesById));

  const saved = beforeKm - best.km;
  if (saved < MIN_SAVED_KM || saved < beforeKm * MIN_SAVED_RATIO) return null;
  return { slotIds: best.order.map((s) => s.id), beforeKm, afterKm: best.km };
}
