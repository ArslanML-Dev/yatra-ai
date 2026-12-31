// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Itinerary, ItinerarySlot } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { openFor } from "@/lib/places/hours";
import { PHASE_REPRESENTATIVE_HOUR } from "./day-rhythm";

const HOUR: Record<ItinerarySlot["timeOfDay"], number> = { morning: 10.5, afternoon: 15.5, evening: 18.5, night: 20 };
/** Lucknow end to end is about 25 km. A longer hop inside the city is a wrong pin or a bad day. */
export const MAX_CITY_HOP_KM = 15;
const MAX_TRIP_HOP_KM = 45;

export type Fault = "unknown-place" | "repeated" | "shut" | "far-hop" | "out-of-order" | "clash" | "empty-day";

export const slotHour = (s: ItinerarySlot) => (s.phase ? PHASE_REPRESENTATIVE_HOUR[s.phase] : HOUR[s.timeOfDay]);

/** Everything wrong with a finished plan that a traveller would trip over. Used by the tests and by eval/. */
export function planFaults(itinerary: Itinerary, places: Place[]): { day: number; fault: Fault; detail: string }[] {
  const byId = new Map(places.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const out: { day: number; fault: Fault; detail: string }[] = [];
  for (const day of itinerary.days) {
    const add = (fault: Fault, detail: string) => out.push({ day: day.dayNumber, fault, detail });
    if (day.slots.length === 0) add("empty-day", "");
    let before: { place: Place; hour: number } | undefined;
    for (const slot of day.slots) {
      const place = byId.get(slot.placeId);
      if (!place) {
        add("unknown-place", slot.placeId);
        continue;
      }
      if (seen.has(place.id)) add("repeated", place.id);
      seen.add(place.id);
      const hour = slotHour(slot);
      if (!openFor(place, hour, place.estimatedVisitMinutes)) add("shut", `${place.id} at ${hour}`);
      if (before) {
        if (hour < before.hour) add("out-of-order", place.id);
        if (hour === before.hour) add("clash", `${before.place.id} and ${place.id}`);
        const km = haversineDistanceKm(before.place.coordinates, place.coordinates);
        const away = Boolean(before.place.dayTripKm) !== Boolean(place.dayTripKm);
        if (!away && km > (place.dayTripKm ? MAX_TRIP_HOP_KM : MAX_CITY_HOP_KM)) add("far-hop", `${before.place.id} to ${place.id}, ${km.toFixed(1)} km`);
      }
      before = { place, hour };
    }
  }
  return out;
}
