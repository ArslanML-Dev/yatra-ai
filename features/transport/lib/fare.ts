// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { AUTO_FARE } from "@/config/fares";

/** Approximate auto/e-rickshaw fare in ₹ for a road distance (config/fares.ts). */
export function estimateAutoFare(km: number, rate = AUTO_FARE): number {
  const extraKm = Math.max(0, km - rate.baseKm);
  const fare = rate.baseFare + extraKm * rate.perKm;
  return Math.ceil(fare / rate.roundTo) * rate.roundTo;
}

export interface FareRange {
  mode: string;
  note: string;
  low: number;
  high: number;
}

/**
 * Typical fair prices in Lucknow for a road distance, as ranges. These are
 * Yatra's own estimates from common 2026 rates (app quotes and posted
 * auto rates), not an official tariff, so the screen says so. A quote far
 * above `high` is the warning sign.
 */
export function fareRanges(km: number): FareRange[] {
  const d = Math.max(0.5, km);
  const extra = Math.max(0, d - 2);
  const round = (n: number) => Math.round(n / 5) * 5;
  const ranges: FareRange[] = [
    { mode: "Auto (whole auto)", note: "Agree the price before you sit", low: round(30 + extra * 12), high: round(40 + extra * 16) },
    { mode: "App cab (mini)", note: "Uber / Ola / Rapido cab quote", low: round(60 + d * 13), high: round(80 + d * 18) },
    { mode: "Bike taxi", note: "Solo traveller, light bag", low: round(20 + d * 6), high: round(30 + d * 9) },
  ];
  if (d <= 6) ranges.unshift({ mode: "Shared e-rickshaw", note: "Per seat, fixed routes", low: round(10 + extra * 3), high: round(20 + extra * 5) });
  return ranges;
}

/** Straight-line distance times a city detour factor, in km. */
export function roadKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h)) * 1.3;
}
