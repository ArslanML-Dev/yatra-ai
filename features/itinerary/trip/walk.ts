// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates } from "@/types/place";
import type { ItineraryDay, ItinerarySlot } from "@/types/itinerary";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { createLocalStore } from "@/lib/utils/local-store";
import { tripDayDate } from "./auto-checks";

/** Standing this close to a stop counts as being there: big enough for the grounds of an imambara. */
export const ARRIVE_M = 100;
/** A fix rougher than this could be two streets away, so it never says "you're here". */
export const ROUGH_FIX_M = 150;

export interface WalkStop {
  slotId: string;
  coordinates: Coordinates;
  pending: boolean;
}

export const isPending = (slot: ItinerarySlot): boolean => !slot.visited && !slot.skipped;

/**
 * The stop the traveller has just reached, or null. Only the nearest stop of
 * the day counts, so standing at Bara Imambara doesn't set off Rumi Darwaza
 * next door, and stops may be reached in any order.
 */
export function arrivedAt(stops: WalkStop[], at: Coordinates, accuracyM: number): string | null {
  if (accuracyM > ROUGH_FIX_M) return null;
  let best: WalkStop | null = null;
  let bestM = Infinity;
  for (const stop of stops) {
    const m = haversineDistanceKm(at, stop.coordinates) * 1000;
    if (m < bestM) [best, bestM] = [stop, m];
  }
  return best?.pending && bestM <= ARRIVE_M + Math.min(accuracyM, 50) ? best.slotId : null;
}

/** The day to walk: today's by the calendar, else the first with a stop still to see, else the first. */
export function dayToWalk(days: ItineraryDay[], startDate: string | null | undefined, today: string): number {
  const byDate = startDate ? days.find((d) => tripDayDate(startDate, d.dayNumber) === today) : undefined;
  return (byDate ?? days.find((d) => d.slots.some(isPending)) ?? days[0])?.dayNumber ?? 1;
}

export interface Walk {
  tripId: string;
  day: number;
  /** The date it was started (YYYY-MM-DD): a walk never carries on into the next day. */
  date: string;
}

/** The walk in progress, so opening the route map and coming back carries on. */
export const walkStore = createLocalStore<Walk | null>(
  "yatra-ai:walk:v1",
  (raw) => {
    const w = raw as Walk | null;
    return w && typeof w.tripId === "string" && typeof w.day === "number" && typeof w.date === "string" ? { tripId: w.tripId, day: w.day, date: w.date } : null;
  },
  null,
);

/** Whether stories are read aloud on arrival. Off suits a shrine or a museum. */
export const walkSound = createLocalStore<boolean>("yatra-ai:walk-sound:v1", (raw) => raw !== false, true);

/** Today's date on this phone (YYYY-MM-DD). */
export const todayHere = (): string => new Date().toLocaleDateString("en-CA");
