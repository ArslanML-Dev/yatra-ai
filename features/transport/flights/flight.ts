// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";

/** Airline code on a ticket -> [code used on the radio, name]. */
export const AIRLINES: Record<string, [icao: string, name: string]> = {
  "6E": ["IGO", "IndiGo"],
  AI: ["AIC", "Air India"],
  IX: ["AXB", "Air India Express"],
  QP: ["AKJ", "Akasa Air"],
  SG: ["SEJ", "SpiceJet"],
  "9I": ["LLR", "Alliance Air"],
  S5: ["SDG", "Star Air"],
  EK: ["UAE", "Emirates"],
  QR: ["QTR", "Qatar Airways"],
  EY: ["ETD", "Etihad"],
  FZ: ["FDB", "flydubai"],
  G9: ["ABY", "Air Arabia"],
  SV: ["SVA", "Saudia"],
  WY: ["OMA", "Oman Air"],
  SQ: ["SIA", "Singapore Airlines"],
  TG: ["THA", "Thai Airways"],
  BA: ["BAW", "British Airways"],
  LH: ["DLH", "Lufthansa"],
  UL: ["ALK", "SriLankan Airlines"],
  GF: ["GFA", "Gulf Air"],
  KU: ["KAC", "Kuwait Airways"],
};
const BY_ICAO = new Map(Object.entries(AIRLINES).map(([iata, [icao, name]]) => [icao, { iata, name }]));

export interface FlightNo {
  iata: string;
  icao: string;
  number: string;
  airline: string;
}

/** Reads "6E 2052", "ai-0411" or "IGO2052". Null when it isn't a flight number we know. */
export function parseFlightNo(input: string): FlightNo | null {
  const s = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = /^([A-Z]{3}|[A-Z0-9]{2})0*([1-9]\d{0,3}[A-Z]{0,2})$/.exec(s);
  if (!m) return null;
  const known = AIRLINES[m[1]] ? { iata: m[1], icao: AIRLINES[m[1]][0], airline: AIRLINES[m[1]][1] } : null;
  const radio = BY_ICAO.get(m[1]);
  if (known) return { ...known, number: m[2] };
  return radio ? { iata: radio.iata, icao: m[1], number: m[2], airline: radio.name } : null;
}

export interface Airport {
  iata: string;
  city: string;
  name: string;
  at: Coordinates;
  country: string;
}

/** An aircraft as its own transponder reports it. */
export interface Plane {
  callsign: string;
  at: Coordinates;
  /** Feet; 0 on the ground. */
  altitude: number | null;
  onGround: boolean;
  kmh: number | null;
  heading: number | null;
  /** Feet per minute, positive when climbing. */
  climb: number | null;
  type: string | null;
  /** When the position was received, in milliseconds. */
  seenAt: number;
}

type Json = Record<string, unknown>;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Positions older than this are not "now". */
export const STALE_MS = 3 * 60_000;

export function parsePlanes(body: unknown, now: number): Plane[] {
  const root = (body ?? {}) as Json;
  const list = Array.isArray(root.ac) ? (root.ac as Json[]) : [];
  return list.flatMap((a) => {
    const callsign = typeof a.flight === "string" ? a.flight.trim() : "";
    const lat = num(a.lat);
    const lng = num(a.lon);
    const age = num(a.seen_pos);
    if (!callsign || lat === null || lng === null || age === null || age * 1000 > STALE_MS) return [];
    const onGround = a.alt_baro === "ground";
    const knots = num(a.gs);
    return [
      {
        callsign,
        at: { lat, lng },
        altitude: onGround ? 0 : num(a.alt_baro),
        onGround,
        kmh: knots === null ? null : Math.round(knots * 1.852),
        heading: num(a.track),
        climb: num(a.baro_rate),
        type: typeof a.t === "string" ? a.t : null,
        seenAt: Math.round(now - age * 1000),
      },
    ];
  });
}

export interface Leg {
  from: Airport;
  to: Airport;
  doneKm: number;
  leftKm: number;
  /** An estimate from distance and present speed, plus the slow approach. */
  minutesLeft: number | null;
}

/** The leg of the route the plane is on: the one its position bends least. */
export function currentLeg(route: Airport[], plane: Plane): Leg | null {
  let best: Leg | null = null;
  let bestDetour = Infinity;
  for (let i = 1; i < route.length; i++) {
    const from = route[i - 1];
    const to = route[i];
    const doneKm = haversineDistanceKm(from.at, plane.at);
    const leftKm = haversineDistanceKm(plane.at, to.at);
    const detour = doneKm + leftKm - haversineDistanceKm(from.at, to.at);
    if (detour < bestDetour) {
      bestDetour = detour;
      const flying = !plane.onGround && plane.kmh !== null && plane.kmh > 250;
      best = { from, to, doneKm, leftKm, minutesLeft: flying ? Math.round((leftKm / plane.kmh!) * 60 + 8) : null };
    }
  }
  // Far off the usual route: the number is probably flying somewhere else today.
  return bestDetour > 700 ? null : best;
}

/** Minutes in the air for a direct flight: a jet at about 780 km/h, plus the climb and approach. */
export function flightMinutes(km: number): number {
  return Math.round(((km / 780) * 60 + 25) / 5) * 5;
}

export function phase(p: Plane): string {
  if (p.onGround) return p.kmh !== null && p.kmh > 5 ? "Taxiing" : "On the ground";
  if (p.climb !== null && p.climb > 500) return "Climbing";
  if (p.climb !== null && p.climb < -500) return "Coming down";
  return "Cruising";
}

/** "6E 2052" for IGO2052; other callsigns are shown as they are. */
export function ticketNo(callsign: string): string {
  const known = BY_ICAO.get(callsign.slice(0, 3));
  return known && /^\d/.test(callsign.slice(3)) ? `${known.iata} ${callsign.slice(3)}` : callsign;
}

export const airlineOf = (callsign: string): string | null => BY_ICAO.get(callsign.slice(0, 3))?.name ?? null;
