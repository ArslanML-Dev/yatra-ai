// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";
import { suggestMetro, type MetroSuggestion } from "./metro";
import { fareRanges, roadKm } from "./fare";
import type { IconName } from "@/components/ui/icon-paths";

export type RideChoice = "walk" | "metro" | "auto" | "cab";

export interface RidePick {
  mode: RideChoice;
  km: number;
  /** Approximate group cost in ₹ (0 for a walk). */
  cost: number;
  /** One short reason, e.g. "near stations, skips traffic". */
  why: string;
  metro?: MetroSuggestion;
}

export interface Traveller {
  people: number;
  heavyLuggage: boolean;
  smallKids: boolean;
  maxWalkKm: number;
}

/** Longest hop we suggest walking, by walking tolerance. */
export const MAX_WALK_KM = { minimal: 0.8, moderate: 1.5, high: 2.5 } as const;

/** Past this, the ride leaves the city and an auto is no choice. */
const MAX_AUTO_KM = 25;

const GROUP_SIZE = { solo: 1, couple: 2, family: 4, friends: 4, business: 1 } as const;

/** The traveller facts that change how a person gets around. */
export function travellerFrom(prefs: UserPreferences, people?: number): Traveller {
  const kids = prefs.kidsAges ?? [];
  const smallKids = kids.some((a) => a < 6);
  const tolerance = prefs.walkingTolerance ?? (smallKids ? "minimal" : "moderate");
  return {
    people: Math.max(1, people ?? (GROUP_SIZE[prefs.group] + (prefs.group === "family" ? 0 : kids.length))),
    heavyLuggage: prefs.luggage === "heavy",
    smallKids,
    maxWalkKm: MAX_WALK_KM[tolerance],
  };
}

/** Lucknow Metro: about ₹10 base plus ₹4 a km, capped at ₹60 a person (typical 2026 fare). */
export function metroFare(km: number): number {
  return Math.min(60, Math.round((10 + km * 4) / 5) * 5);
}

const mid = (r?: { low: number; high: number }) => (r ? (r.low + r.high) / 2 : 0);
const round10 = (n: number) => Math.round(n / 10) * 10;

/**
 * How a real person would make this hop: walk if it's short and easy, the
 * metro when both ends sit by a station (it skips traffic and is cheapest,
 * e.g. airport ↔ Charbagh), a cab with heavy bags, small kids on a long
 * ride, a big group or late at night, and an auto for everything else.
 */
export function chooseRide(from: Coordinates, to: Coordinates, t: Traveller, hour?: number): RidePick {
  const km = roadKm(from, to);
  const late = hour !== undefined && (hour >= 21.5 || hour < 6);
  if (km <= t.maxWalkKm && !t.heavyLuggage && !late) {
    return { mode: "walk", km, cost: 0, why: "short, easy walk" };
  }
  const metro = suggestMetro(from, to);
  const metroWalk = metro ? metro.walkToKm + metro.walkFromKm : Infinity;
  if (metro && km > 3 && metroWalk <= (t.smallKids ? 0.8 : 1.4) && !late) {
    return { mode: "metro", km, cost: metroFare(km) * t.people, why: "both ends near stations, skips traffic", metro };
  }
  const ranges = fareRanges(km);
  const outOfTown = km > MAX_AUTO_KM;
  if (outOfTown || t.heavyLuggage || t.people > 3 || (t.smallKids && km > 3) || late) {
    const cab = ranges.find((r) => r.mode.startsWith("App cab"));
    const why = outOfTown ? "too far for an auto" : t.heavyLuggage ? "room for your bags" : late ? "safer late at night" : t.smallKids ? "comfier with small kids" : "fits your group";
    return { mode: "cab", km, cost: round10(mid(cab) * Math.ceil(t.people / 4)), why };
  }
  const auto = ranges.find((r) => r.mode.startsWith("Auto"));
  return { mode: "auto", km, cost: round10(mid(auto) * Math.ceil(t.people / 3)), why: "quick and cheap for this distance" };
}

export const RIDE_ICON: Record<RideChoice, IconName> = { walk: "walk", metro: "metro", auto: "auto", cab: "car" };
export const RIDE_NAME: Record<RideChoice, string> = { walk: "Walk", metro: "Metro", auto: "Auto", cab: "Cab" };
