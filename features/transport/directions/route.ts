// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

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
  maneuver: { type: string; modifier?: string; location?: [number, number] };
}

/** A plain-English line for one OSRM manoeuvre. */
export function stepText(s: OsrmStep): string {
  const road = s.name ? ` onto ${s.name}` : "";
  const turn = s.maneuver.modifier ?? "";
  switch (s.maneuver.type) {
    case "depart":
      return `Start${s.name ? ` on ${s.name}` : ""}`;
    case "arrive":
      return "Arrive at your destination";
    case "roundabout":
    case "rotary":
      return `At the roundabout, take the exit${road}`;
    case "merge":
    case "on ramp":
    case "off ramp":
    case "fork":
      return `Keep ${turn || "straight"}${road}`;
    default:
      return turn === "straight" || !turn ? `Continue${road}` : `Turn ${turn}${road}`;
  }
}

/** OSRM response -> Route, or null if it isn't a usable route. */
export function parseRoute(body: unknown): Route | null {
  const r = (body as { code?: string; routes?: { distance: number; duration: number; geometry?: { coordinates?: [number, number][] }; legs?: { steps?: OsrmStep[] }[] }[] })?.routes?.[0];
  if ((body as { code?: string })?.code !== "Ok" || !r?.geometry?.coordinates?.length) return null;
  const steps = (r.legs?.[0]?.steps ?? []).map((s) => ({
    text: stepText(s),
    km: Math.round(s.distance / 10) / 100,
    at: s.maneuver.location,
    type: s.maneuver.type,
    modifier: s.maneuver.modifier,
    name: s.name || undefined,
  }));
  return { km: Math.round(r.distance / 10) / 100, minutes: Math.max(1, Math.round(r.duration / 60)), line: r.geometry.coordinates, steps, estimated: false };
}

const SPEED_KMH: Record<TravelMode, number> = { walk: 4.5, drive: 18 };

/** Road route between two points; a straight-line estimate if the router fails. */
export async function fetchRoute(from: Coordinates, to: Coordinates, mode: TravelMode): Promise<Route> {
  const coords = `${from.lng.toFixed(6)},${from.lat.toFixed(6)};${to.lng.toFixed(6)},${to.lat.toFixed(6)}`;
  try {
    const res = await fetch(`${ENDPOINT[mode]}/${coords}?overview=full&geometries=geojson&steps=true`, { signal: AbortSignal.timeout(10000) });
    const route = res.ok ? parseRoute(await res.json()) : null;
    if (route) return route;
  } catch {
    // Fall through to the estimate.
  }
  const km = Math.round(roadKm(from, to) * 100) / 100;
  return { km, minutes: Math.max(1, Math.round((km / SPEED_KMH[mode]) * 60)), line: [[from.lng, from.lat], [to.lng, to.lat]], steps: [], estimated: true };
}
