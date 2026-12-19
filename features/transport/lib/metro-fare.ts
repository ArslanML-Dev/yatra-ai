// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { fareRanges, roadKm } from "./fare";
import { fareEstimate } from "./metro-tours";

/** Approximate token fare by stations travelled (the same slabs as the station guide). */
export const metroFare = fareEstimate;

/** About 2 minutes between stations, plus about 6 minutes to enter, wait and exit. */
export function metroMinutes(stops: number): number {
  return Math.round(stops * 2 + 6);
}

export interface RideCompare {
  stops: number;
  metro: { fare: number; minutes: number };
  road: { km: number; minutes: number; auto: [number, number]; cab: [number, number] };
}

/** Metro vs road between two stations on the Red Line (indexes into LUCKNOW_METRO_RED_LINE). */
export function compareRide(fromIdx: number, toIdx: number, peakTraffic = true): RideCompare {
  const a = LUCKNOW_METRO_RED_LINE[fromIdx];
  const b = LUCKNOW_METRO_RED_LINE[toIdx];
  const stops = Math.abs(toIdx - fromIdx);
  const km = Math.round(roadKm({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }) * 10) / 10;
  const ranges = fareRanges(km);
  const auto = ranges.find((r) => r.mode.startsWith("Auto"))!;
  const cab = ranges.find((r) => r.mode.startsWith("App cab"))!;
  // City traffic: about 15 km/h at rush hour, 22 km/h otherwise, plus pickup time.
  const minutes = Math.round((km / (peakTraffic ? 15 : 22)) * 60 + 5);
  return { stops, metro: { fare: metroFare(stops), minutes: metroMinutes(stops) }, road: { km, minutes, auto: [auto.low, auto.high], cab: [cab.low, cab.high] } };
}

/** Index of the station nearest a point, and how far it is. */
export function nearestStationIndex(p: { lat: number; lng: number }): { index: number; km: number } {
  let best = { index: 0, km: Infinity };
  LUCKNOW_METRO_RED_LINE.forEach((s, index) => {
    const km = haversineDistanceKm(p, { lat: s.lat, lng: s.lng });
    if (km < best.km) best = { index, km };
  });
  return best;
}
