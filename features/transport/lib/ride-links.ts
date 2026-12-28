// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates } from "@/types/place";

export interface RidePoint {
  name: string;
  coordinates: Coordinates;
}

/** Uber universal link (developer.uber.com, "setPickup") for phones: opens
 * the Uber app with both ends set. Without a pickup it uses the phone's own location. */
export function uberAppLink(drop: RidePoint, pickup?: RidePoint): string {
  const params = new URLSearchParams({ action: "setPickup" });
  if (pickup) {
    params.set("pickup[latitude]", String(pickup.coordinates.lat));
    params.set("pickup[longitude]", String(pickup.coordinates.lng));
    params.set("pickup[nickname]", pickup.name);
  } else {
    params.set("pickup", "my_location");
  }
  params.set("dropoff[latitude]", String(drop.coordinates.lat));
  params.set("dropoff[longitude]", String(drop.coordinates.lng));
  params.set("dropoff[nickname]", drop.name);
  return `https://m.uber.com/ul/?${params}`;
}

/** Uber's booking site for computers. The universal link above lands on an
 * empty "Request a ride" page there; this one opens with both ends filled in
 * and the cars listed (checked 29 Dec 2026). */
export function uberWebLink(drop: RidePoint, pickup?: RidePoint): string {
  const point = (p: RidePoint) => JSON.stringify({ addressLine1: p.name, latitude: p.coordinates.lat, longitude: p.coordinates.lng, source: "SEARCH", provider: "uber_places" });
  const params = new URLSearchParams();
  if (pickup) params.set("pickup", point(pickup));
  params.set("drop[0]", point(drop));
  return `https://m.uber.com/looking?${params}`;
}

/** Ola web deep link (developers.olacabs.com/docs/deep-linking). Pickup
 * defaults to current location when not given. No affiliate token is
 * sent (we don't have one), so bookings simply aren't attributed. */
export function olaLink(drop: RidePoint, pickup?: RidePoint): string {
  const params = new URLSearchParams();
  if (pickup) {
    params.set("lat", String(pickup.coordinates.lat));
    params.set("lng", String(pickup.coordinates.lng));
  }
  params.set("drop_lat", String(drop.coordinates.lat));
  params.set("drop_lng", String(drop.coordinates.lng));
  params.set("drop_name", drop.name);
  params.set("dsw", "yes");
  return `https://book.olacabs.com/?${params}`;
}

/** Rapido has no link that takes a drop point, so the button copies the drop's name first. */
export const RAPIDO_SITE = "https://www.rapido.bike/";
export const RAPIDO_ANDROID = "https://play.google.com/store/apps/details?id=com.rapido.passenger";
