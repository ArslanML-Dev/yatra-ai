// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place } from "@/types/place";
import { heritagePlaces } from "./places.lucknow.heritage";
import { foodPlaces } from "./places.lucknow.food";
import { shoppingPlaces } from "./places.lucknow.shopping";
import { parkPlaces } from "./places.lucknow.parks";
import { culturePlaces } from "./places.lucknow.culture";
import { transportPlaces } from "./places.lucknow.transport";
import { dayTripPlaces } from "./places.lucknow.day-trips";
import { riverfrontEveningPlaces } from "./places.lucknow.riverfront-evening";

export const allLucknowPlaces: Place[] = [
  ...heritagePlaces,
  ...foodPlaces,
  ...shoppingPlaces,
  ...parkPlaces,
  ...culturePlaces,
  ...transportPlaces,
  ...riverfrontEveningPlaces,
];

/** Everything a trip can hold: the city and the day trips around it. */
export const tripPlaces: Place[] = [...allLucknowPlaces, ...dayTripPlaces];

export function getPlacesForDestination(destinationId: string): Place[] {
  if (destinationId === "lucknow") return allLucknowPlaces;
  return [];
}
