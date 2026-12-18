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
