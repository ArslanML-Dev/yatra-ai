// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";

export type TravelMode = "walk" | "drive";

/** One hop between consecutive stops. `estimated` = straight-line fallback. */
export interface Leg {
  km: number;
  minutes: number;
  estimated: boolean;
}

// FOSSGIS OSRM servers (the ones openstreetmap.org uses). The public
// router.project-osrm.org demo is car-only: its "foot" profile silently
// returns driving times, so it is not used for walking.
export const ENDPOINT: Record<TravelMode, string> = {
  walk: "https://routing.openstreetmap.de/routed-foot/route/v1/driving",
  drive: "https://routing.openstreetmap.de/routed-car/route/v1/driving",
};
// Fallback estimate: straight line × 1.3 detour, at walking / city speeds.
const DETOUR = 1.3;
const SPEED_KMH: Record<TravelMode, number> = { walk: 4.5, drive: 15 };
const TIMEOUT_MS = 10_000;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** OSRM route response -> legs, or null unless it's Ok with `expected` legs. */
export function parseOsrmLegs(body: unknown, expected: number): Leg[] | null {
  const b = body as { code?: string; routes?: { legs?: { distance?: number; duration?: number }[] }[] } | null;
  const legs = b?.code === "Ok" ? b.routes?.[0]?.legs : undefined;
  if (!Array.isArray(legs) || legs.length !== expected) return null;
  if (legs.some((l) => typeof l.distance !== "number" || typeof l.duration !== "number")) return null;
  return legs.map((l) => ({ km: round2(l.distance! / 1000), minutes: Math.round(l.duration! / 60), estimated: false }));
}

export function straightLineLegs(points: Coordinates[], mode: TravelMode): Leg[] {
  return points.slice(1).map((p, i) => {
    const km = haversineDistanceKm(points[i], p) * DETOUR;
    return { km: round2(km), minutes: Math.round((km / SPEED_KMH[mode]) * 60), estimated: true };
  });
}

// ponytail: per-tab memory cache; a day's legs only change when its stops do.
const cache = new Map<string, Leg[]>();

/** Road legs for a day's stops via OSRM; straight-line estimates on failure. */
export async function fetchDayLegs(points: Coordinates[], mode: TravelMode): Promise<Leg[]> {
  if (points.length < 2) return [];
  const coords = points.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(";");
  const key = `${mode}:${coords}`;
  const hit = cache.get(key);
  if (hit) return hit;
  try {
    const res = await fetch(`${ENDPOINT[mode]}/${coords}?overview=false`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    const legs = res.ok ? parseOsrmLegs(await res.json(), points.length - 1) : null;
    if (legs) {
      cache.set(key, legs);
      return legs;
    }
  } catch {
    // Fall through to the estimate.
  }
  return straightLineLegs(points, mode);
}
