// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { LUCKNOW_METRO_RED_LINE, type MetroStation } from "@/lib/data/metro-stations.lucknow";

// Suggest the metro only when it's clearly worth it: each end within a
// 1 km walk of a station, and a ride of at least 2 stops.
const MAX_WALK_KM = 1;
const MIN_STOPS = 2;

export interface MetroSuggestion {
  from: MetroStation;
  to: MetroStation;
  stops: number;
  /** Terminus in the direction of travel — what the platform signs say. */
  toward: string;
  walkToKm: number;
  walkFromKm: number;
}

function nearestStation(point: Coordinates): { index: number; km: number } {
  let best = { index: 0, km: Infinity };
  LUCKNOW_METRO_RED_LINE.forEach((s, index) => {
    const km = haversineDistanceKm(point, { lat: s.lat, lng: s.lng });
    if (km < best.km) best = { index, km };
  });
  return best;
}

/** Metro option for one hop, or null when walking/auto makes more sense. */
export function suggestMetro(from: Coordinates, to: Coordinates): MetroSuggestion | null {
  const a = nearestStation(from);
  const b = nearestStation(to);
  const stops = Math.abs(a.index - b.index);
  if (a.km > MAX_WALK_KM || b.km > MAX_WALK_KM || stops < MIN_STOPS) return null;
  const line = LUCKNOW_METRO_RED_LINE;
  return {
    from: line[a.index],
    to: line[b.index],
    stops,
    toward: b.index > a.index ? line[line.length - 1].name : line[0].name,
    walkToKm: a.km,
    walkFromKm: b.km,
  };
}
