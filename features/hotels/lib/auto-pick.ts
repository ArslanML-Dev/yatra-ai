// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Itinerary } from "@/types/itinerary";
import type { Coordinates, Place } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { MinHeap } from "@/lib/algo/min-heap";
import { hotelClass, type HotelClass } from "./hotel-class";

/** One hotel row of the OpenStreetMap snapshot. */
export interface HotelOption {
  id: string;
  name: string;
  coordinates: Coordinates;
  kind?: string;
  stars?: string;
}

export interface HotelPick {
  hotel: HotelOption;
  stars: HotelClass | null;
  /** Average straight-line distance to the trip's stops. */
  avgKm: number;
  score: number;
}

/** A trip this short needs no bed. */
export const MIN_DAYS_FOR_HOTEL = 2;

/** One star away from the budget weighs as much as this many km further from the sights. */
const KM_PER_STAR = 1.2;
/** Hotels with no known class are a gamble: pick one only if it's clearly closer. */
const UNKNOWN_CLASS_KM = 2;

const WANTED: Record<NonNullable<UserPreferences["budgetTier"]>, HotelClass> = { "₹": 2, "₹₹": 3, "₹₹₹": 5 };

/** The hotel class that fits the traveller's budget. */
export function wantedClass(prefs: Pick<UserPreferences, "budgetTier" | "budget" | "days">): HotelClass {
  if (prefs.budgetTier) return WANTED[prefs.budgetTier];
  if (!prefs.budget) return 3;
  const perDay = prefs.budget.amount / Math.max(1, prefs.days);
  return perDay < 2500 ? 2 : perDay < 8000 ? 3 : perDay < 15000 ? 4 : 5;
}

/** Coordinates of every stop still in the plan. The hotel is in Lucknow, so days out don't pull it away. */
export function stopCoordinates(itinerary: Itinerary, placesById: Map<string, Place>): Coordinates[] {
  return itinerary.days.flatMap((d) => d.slots.filter((s) => !s.skipped).flatMap((s) => {
    const place = placesById.get(s.placeId);
    return place && !place.dayTripKm ? [place.coordinates] : [];
  }));
}

/** Average straight-line distance to the trip's stops. */
export const avgKmTo = (from: Coordinates, stops: Coordinates[]) => stops.reduce((sum, s) => sum + haversineDistanceKm(from, s), 0) / stops.length;

/**
 * The best hotels for a plan: close to its stops and right for the budget.
 * A heap keeps the best few without sorting the whole city.
 */
export function rankHotels(hotels: HotelOption[], stops: Coordinates[], wanted: HotelClass, count = 3): HotelPick[] {
  if (!stops.length) return [];
  const heap = new MinHeap<HotelPick>((p) => p.score);
  for (const hotel of hotels) {
    const { stars } = hotelClass(hotel.name, hotel.stars, hotel.kind);
    const avgKm = avgKmTo(hotel.coordinates, stops);
    const misfit = stars === null ? UNKNOWN_CLASS_KM : Math.abs(stars - wanted) * KM_PER_STAR;
    heap.push({ hotel, stars, avgKm, score: avgKm + misfit });
  }
  const best: HotelPick[] = [];
  while (best.length < count && heap.size) best.push(heap.pop()!);
  return best;
}
