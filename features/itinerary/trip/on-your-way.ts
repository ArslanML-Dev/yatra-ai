// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Itinerary, ItinerarySlot } from "@/types/itinerary";
import type { Place, TimeOfDaySuitability } from "@/types/place";
import { fitsDietary } from "@/types/user-preferences";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { findsAt } from "@/lib/data/lucknow-finds";
import { isSnack, PHASE_REPRESENTATIVE_HOUR, PHASE_TO_TIME_OF_DAY } from "@/features/itinerary/engine/day-rhythm";
import { travellerFrom } from "@/features/transport/lib/choose-ride";
import { openFor } from "@/lib/places/hours";
import { closureOn } from "./closures";

/** A market or a snack that the day already passes. An offer, never a stop until the visitor adds it. */
export interface WayFind {
  kind: "market" | "snack";
  place: Place;
  /** It comes after this stop (index in the day's slots). */
  afterSlot: number;
  from: Place;
  /** Rough walking distance from that stop. */
  walkKm: number;
  /** Hour (24h) it would start if added. Null when there is no time before the next stop. */
  startHour: number | null;
}

/** Streets are longer than a straight line. */
const STREET_FACTOR = 1.3;
/** Most market shops are open between these hours. */
const MARKET_OPEN = 11;
const MARKET_CLOSE = 19;
const SNACK_MAX_KM = 0.8;
/** Time to finish the stop before, and the least a market is worth stopping for. */
const HOURS_AFTER_STOP = 1;
const HOURS_AT_MARKET = 1.5;

const hourOf = (slot: ItinerarySlot) => (slot.phase ? PHASE_REPRESENTATIVE_HOUR[slot.phase] : null);

/** 14.5 as "2:30 PM", the form a stop's note is read as a clock time. */
export function clockLabel(hour: number): string {
  const h = Math.floor(hour);
  return `${((h + 11) % 12) + 1}:${hour % 1 ? "30" : "00"} ${h < 12 ? "AM" : "PM"}`;
}

/**
 * For each day, at most one market and one snack within a walk of a stop, at
 * an hour they are open. Each is offered once in the whole trip, on the day
 * that passes closest. Places already in the trip are left out.
 */
export function onYourWay(itinerary: Itinerary, places: Place[], dateOf: (dayNumber: number) => string | undefined): Map<number, WayFind[]> {
  const byId = new Map(places.map((p) => [p.id, p]));
  const prefs = itinerary.preferences;
  const inTrip = new Set(itinerary.days.flatMap((d) => d.slots.map((s) => s.placeId)));
  const maxWalk = travellerFrom(prefs).maxWalkKm;
  const options: (WayFind & { dayNumber: number })[] = [];

  for (const day of itinerary.days) {
    const date = dateOf(day.dayNumber);
    day.slots.forEach((slot, i) => {
      const from = byId.get(slot.placeId);
      const hour = hourOf(slot);
      if (!from || hour === null) return;
      const next = day.slots[i + 1];
      const nextHour = next ? (hourOf(next) ?? 24) : 24;
      const start = hour + HOURS_AFTER_STOP;
      const startHour = nextHour - start >= HOURS_AT_MARKET ? start : null;

      for (const place of places) {
        if (inTrip.has(place.id)) continue;
        const kind = place.category === "shopping" && findsAt(place.id).length > 0 ? "market" : isSnack(place) ? "snack" : null;
        if (!kind || (date && closureOn(place, date))) continue;
        const walkKm = haversineDistanceKm(from.coordinates, place.coordinates) * STREET_FACTOR;
        if (walkKm > (kind === "market" ? maxWalk : Math.min(SNACK_MAX_KM, maxWalk))) continue;
        const at = startHour ?? hour;
        if (kind === "market" && (at < MARKET_OPEN || at > MARKET_CLOSE)) continue;
        if (kind === "snack") {
          const now: TimeOfDaySuitability = slot.phase ? PHASE_TO_TIME_OF_DAY[slot.phase] : slot.timeOfDay;
          // Nobody wants a snack straight after a meal.
          if (from.category === "food" || !openFor(place, at, place.estimatedVisitMinutes) || !place.suitableTimesOfDay.includes(now) || !fitsDietary(place, prefs.foodPreferences?.dietary)) continue;
        }
        options.push({ dayNumber: day.dayNumber, kind, place, afterSlot: i, from, walkKm, startHour: kind === "market" ? startHour : null });
      }
    });
  }

  // A market with room in the day beats one without; then the shorter walk.
  options.sort((a, b) => Number(b.startHour !== null) - Number(a.startHour !== null) || a.walkKm - b.walkKm);
  const used = new Set<string>();
  const out = new Map<number, WayFind[]>();
  for (const { dayNumber, ...find } of options) {
    const today = out.get(dayNumber) ?? [];
    if (used.has(find.place.id) || today.some((f) => f.kind === find.kind)) continue;
    used.add(find.place.id);
    out.set(dayNumber, [...today, find]);
  }
  return out;
}
