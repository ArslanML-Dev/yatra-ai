// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import { MAX_TRIP_DAYS } from "@/types/user-preferences";

/** Generous: the engine and Gemini plans cap days at 7-8 stops. */
const MAX_SLOTS_PER_DAY = 12;

/**
 * Shape check for an itinerary sent by the browser, with size caps —
 * it goes into a Gemini prompt, so an oversized one would mean an
 * unbounded (paid) prompt.
 */
export function isBoundedItinerary(value: unknown): value is Itinerary {
  const it = value as Itinerary | null;
  return (
    Boolean(it?.preferences) &&
    Array.isArray(it?.days) &&
    it.days.length <= MAX_TRIP_DAYS &&
    it.days.every(
      (d) =>
        Number.isInteger(d?.dayNumber) &&
        Array.isArray(d?.slots) &&
        d.slots.length <= MAX_SLOTS_PER_DAY &&
        d.slots.every((s) => typeof s?.placeId === "string"),
    )
  );
}
