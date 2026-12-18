// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";

/** Uber universal link (developer.uber.com, "setPickup"): opens the app if
 * installed, else Uber's site. Pickup = the rider's current location. */
export function uberLink(drop: Coordinates, dropName: string): string {
  const params = new URLSearchParams({
    action: "setPickup",
    pickup: "my_location",
    "dropoff[latitude]": String(drop.lat),
    "dropoff[longitude]": String(drop.lng),
    "dropoff[nickname]": dropName,
  });
  return `https://m.uber.com/ul/?${params}`;
}

/** Ola web deep link (developers.olacabs.com/docs/deep-linking). Pickup
 * defaults to current location when not given. No affiliate token is
 * sent (we don't have one), so bookings simply aren't attributed. */
export function olaLink(drop: Coordinates, dropName: string, pickup?: Coordinates): string {
  const params = new URLSearchParams();
  if (pickup) {
    params.set("lat", String(pickup.lat));
    params.set("lng", String(pickup.lng));
  }
  params.set("drop_lat", String(drop.lat));
  params.set("drop_lng", String(drop.lng));
  params.set("drop_name", dropName);
  params.set("dsw", "yes");
  return `https://book.olacabs.com/?${params}`;
}

/** Rapido publishes no deep-link format, so this only opens Rapido;
 * the rider enters the drop point there. */
export const RAPIDO_LINK = "https://www.rapido.bike/";
