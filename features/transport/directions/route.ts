// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates } from "@/types/place";
import { ENDPOINT, type TravelMode } from "@/features/transport/lib/osrm";
import { roadKm } from "@/features/transport/lib/fare";

export interface RouteStep {
  text: string;
  km: number;
  /** Where the manoeuvre happens, [lng, lat]. */
  at?: [number, number];
  /** OSRM manoeuvre type and direction, for the turn arrow. */
  type?: string;
  modifier?: string;
  /** Road name, for the Hindi instruction. */
  name?: string;
  /** Which exit to take, at a roundabout. */
  exit?: number;
  /** How far a roundabout turns you from the way you came in, -180 to 180 degrees (right is positive). */
  turn?: number;
  /** Metres driven inside a roundabout before leaving it. */
  insideM?: number;
}
export interface Route {
  km: number;
  minutes: number;
  line: [number, number][];
  steps: RouteStep[];
  /** True when the road router was unreachable and this is a straight-line guess. */
  estimated: boolean;
}

interface OsrmStep {
  distance: number;
  name?: string;
  maneuver: { type: string; modifier?: string; exit?: number; location?: [number, number]; bearing_before?: number; bearing_after?: number };
  /** Filled in while parsing, from the step where the roundabout is left. */
  left?: { bearing?: number; insideM: number };
}

const ORDINAL = ["", "first", "second", "third", "fourth", "fifth", "sixth"];

/** A plain-English line for one OSRM manoeuvre. */
export function stepText(s: OsrmStep): string {
  const road = s.name ? ` onto ${s.name}` : "";
  const on = s.name ? ` on ${s.name}` : "";
  const turn = s.maneuver.modifier ?? "";
  if (turn === "uturn") return `Make a U-turn${on}`;
  switch (s.maneuver.type) {
    case "depart":
      return `Start${on}`;
    case "arrive":
      return "Arrive at your destination";
    case "roundabout":
    case "rotary":
    case "roundabout turn": {
      const exit = ORDINAL[s.maneuver.exit ?? 0];
      return `At the roundabout, take the ${exit ? `${exit} ` : ""}exit${road}`;
    }
    case "merge":
    case "on ramp":
    case "off ramp":
    case "fork":
      return `Keep ${turn.replace(/^(slight|sharp) /, "") || "straight"}${road}`;
    default:
      if (turn === "straight" || !turn) return `Continue straight${on}`;
      return turn.startsWith("slight") ? `Bear ${turn.slice(7)}${road}` : turn.startsWith("sharp") ? `Take a sharp ${turn.slice(6)}${road}` : `Turn ${turn}${road}`;
  }
}

/**
 * Manoeuvres that aren't decisions: the road only changes its name, or OSRM
 * marks where a roundabout ends. They are folded into the step before.
 */
function isNoise(s: OsrmStep): boolean {
  const { type, modifier } = s.maneuver;
  return type === "exit roundabout" || type === "exit rotary" || type === "notification" || (type === "new name" && (!modifier || modifier.includes("straight") || modifier.includes("slight")));
}

interface OsrmRoute {
  distance: number;
  duration: number;
  geometry?: { coordinates?: [number, number][] };
  legs?: { steps?: OsrmStep[] }[];
}

/** OSRM response -> its routes, the router's favourite first. Empty if none is usable. */
export function parseRoutes(body: unknown): Route[] {
  const b = body as { code?: string; routes?: OsrmRoute[] } | null;
  return b?.code === "Ok" ? (b.routes ?? []).map(toRoute).filter((r) => r !== null) : [];
}

/** OSRM response -> Route, or null if it isn't a usable route. */
export function parseRoute(body: unknown): Route | null {
  return parseRoutes(body)[0] ?? null;
}

/** Degrees from one bearing to another, -180 to 180. */
function turnBetween(before?: number, after?: number): number | undefined {
  return before === undefined || after === undefined ? undefined : ((after - before + 540) % 360) - 180;
}

function toRoute(r: OsrmRoute): Route | null {
  if (!r.geometry?.coordinates?.length) return null;
  const kept: OsrmStep[] = [];
  for (const s of r.legs?.[0]?.steps ?? []) {
    const before = kept[kept.length - 1];
    if (before && isNoise(s)) {
      const left = s.maneuver.type.startsWith("exit r") ? { bearing: s.maneuver.bearing_after, insideM: before.distance } : before.left;
      kept[kept.length - 1] = { ...before, distance: before.distance + s.distance, left };
    }
    else kept.push(s);
  }
  const steps = kept.map((s) => ({
    text: stepText(s),
    km: Math.round(s.distance / 10) / 100,
    at: s.maneuver.location,
    type: s.maneuver.type,
    modifier: s.maneuver.modifier,
    name: s.name || undefined,
    exit: s.maneuver.exit,
    ...(s.left && { insideM: s.left.insideM, turn: turnBetween(s.maneuver.bearing_before, s.left.bearing) }),
  }));
  return { km: Math.round(r.distance / 10) / 100, minutes: Math.max(1, Math.round(r.duration / 60)), line: r.geometry.coordinates, steps, estimated: false };
}

const SPEED_KMH: Record<TravelMode, number> = { walk: 4.5, drive: 18 };

/** A route across the country is a large reply; give a slow phone time to receive it. */
const FAR_KM = 100;
const waitMs = (km: number) => (km > FAR_KM ? 25_000 : 10_000);

/** Tried in order. The OSRM demo server only knows cars, so it backs up driving alone. */
const ROUTERS: Record<TravelMode, string[]> = {
  walk: [ENDPOINT.walk],
  drive: [ENDPOINT.drive, "https://router.project-osrm.org/route/v1/driving"],
};

/**
 * Road route between two points; a straight-line estimate if every router fails.
 * With `heading` (re-planning on the move) the route starts the way you're facing,
 * instead of opening with a turn back.
 */
export async function fetchRoute(from: Coordinates, to: Coordinates, mode: TravelMode, heading?: number | null): Promise<Route> {
  return (await fetchRoutes(from, to, mode, { heading }))[0];
}

/** Like `fetchRoute`, with up to two other ways to go when `alternatives` is set. Never empty. */
export async function fetchRoutes(from: Coordinates, to: Coordinates, mode: TravelMode, { heading, alternatives = false }: { heading?: number | null; alternatives?: boolean } = {}): Promise<Route[]> {
  const coords = `${from.lng.toFixed(6)},${from.lat.toFixed(6)};${to.lng.toFixed(6)},${to.lat.toFixed(6)}`;
  const facing = mode === "drive" && typeof heading === "number" ? `&bearings=${Math.round(heading) % 360},60;` : "";
  const crowKm = roadKm(from, to);
  const query = `/${coords}?overview=full&geometries=geojson&steps=true${alternatives && crowKm <= FAR_KM ? "&alternatives=3" : ""}`;
  const urls = ROUTERS[mode].map((base) => base + query);
  // If no road runs the way you're facing, the plain request comes next.
  if (facing) urls.unshift(urls[0] + facing);
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(waitMs(crowKm)) });
      const routes = res.ok ? parseRoutes(await res.json()) : [];
      if (routes.length) return routes;
    } catch {
      // Try the next router.
    }
  }
  const km = Math.round(crowKm * 100) / 100;
  return [{ km, minutes: Math.max(1, Math.round((km / SPEED_KMH[mode]) * 60)), line: [[from.lng, from.lat], [to.lng, to.lat]], steps: [], estimated: true }];
}
