// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Place } from "@/types/place";
import { OPENING_HOURS } from "./opening-hours.lucknow";
import { heritagePlaces } from "./places.lucknow.heritage";
import { foodPlaces } from "./places.lucknow.food";
import { shoppingPlaces } from "./places.lucknow.shopping";
import { parkPlaces } from "./places.lucknow.parks";
import { culturePlaces } from "./places.lucknow.culture";
import { transportPlaces } from "./places.lucknow.transport";
import { dayTripPlaces } from "./places.lucknow.day-trips";
import { riverfrontEveningPlaces } from "./places.lucknow.riverfront-evening";

const withHours = (p: Place): Place => (OPENING_HOURS[p.id] ? { ...p, openingHours: OPENING_HOURS[p.id] } : p);

export const allLucknowPlaces: Place[] = [
  ...heritagePlaces,
  ...foodPlaces,
  ...shoppingPlaces,
  ...parkPlaces,
  ...culturePlaces,
  ...transportPlaces,
  ...riverfrontEveningPlaces,
].map(withHours);

/** Everything a trip can hold: the city and the day trips around it. */
export const tripPlaces: Place[] = [...allLucknowPlaces, ...dayTripPlaces.map(withHours)];

export function getPlacesForDestination(destinationId: string): Place[] {
  if (destinationId === "lucknow") return allLucknowPlaces;
  return [];
}
