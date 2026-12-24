// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";

const once = (options: PositionOptions) => new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));

/**
 * Where the device is: an exact GPS fix if one comes quickly, else the rougher
 * Wi-Fi or network position, which works indoors and on laptops. Rejects with
 * "denied" or "unavailable".
 */
export async function currentPosition(): Promise<Coordinates> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) throw new Error("unavailable");
  const denied = (e: unknown) => (e as GeolocationPositionError).code === 1;
  const at = await once({ enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 })
    .catch((e) => {
      if (denied(e)) throw e;
      return once({ enableHighAccuracy: false, timeout: 12_000, maximumAge: 5 * 60_000 });
    })
    .catch((e) => {
      throw new Error(denied(e) ? "denied" : "unavailable");
    });
  return { lat: at.coords.latitude, lng: at.coords.longitude };
}

/** A generous box around India, islands included. */
export function inIndia({ lat, lng }: Coordinates): boolean {
  return lat >= 6 && lat <= 37.5 && lng >= 68 && lng <= 97.6;
}
