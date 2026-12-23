// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Trip } from "@/types/trip";
import { createLocalStore } from "@/lib/utils/local-store";
import { isTrip } from "./persist";

/** Enough history to be useful, small enough for localStorage. */
export const MAX_TRIPS = 20;

const byNewest = (a: Trip, b: Trip) => b.updatedAt.localeCompare(a.updatedAt);

/** Puts a trip in the catalogue: replaces its older copy, newest first. */
export function upsertTrip(trips: Trip[], trip: Trip): Trip[] {
  return [trip, ...trips.filter((t) => t.id !== trip.id)].sort(byNewest).slice(0, MAX_TRIPS);
}

/** Every trip made on this device, newest first. */
export const tripsStore = createLocalStore<Trip[]>("yatra-ai:trips:v1", (raw) => (Array.isArray(raw) ? raw.filter(isTrip).sort(byNewest) : []), []);

export function rememberTrip(trip: Trip): void {
  const trips = tripsStore.get();
  if (trips.find((t) => t.id === trip.id)?.updatedAt === trip.updatedAt) return;
  tripsStore.set(upsertTrip(trips, trip));
}

export function forgetTrip(id: string): void {
  tripsStore.set(tripsStore.get().filter((t) => t.id !== id));
}
