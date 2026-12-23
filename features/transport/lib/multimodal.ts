// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { shortestPath, type Edge, type Graph } from "@/lib/algo/dijkstra";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { fareRanges, roadKm } from "./fare";
import { metroFare } from "./metro-fare";

/**
 * Door-to-door trips that mix walking, an auto and the metro, found with
 * Dijkstra's algorithm. The graph has the two ends, and each station twice:
 * its street gate and its platform, so entering, waiting and leaving cost
 * time like they do in life.
 */

export type LegMode = "walk" | "auto" | "metro";

export interface TripLeg {
  mode: LegMode;
  from: string;
  to: string;
  minutes: number;
  km: number;
  /** ₹ for one person; an auto is for the whole auto. */
  cost: number;
  /** Metro only: stations travelled, and the terminus on the platform sign. */
  stops?: number;
  toward?: string;
}

export interface DoorToDoor {
  legs: TripLeg[];
  minutes: number;
  cost: number;
}

const WALK_KMH = 4.5;
const AUTO_KMH = 18;
/** Finding an auto or waiting for a cab. */
export const AUTO_PICKUP_MIN = 5;
/** Security, ticket and the average wait for a train. */
const ENTER_MIN = 5;
const EXIT_MIN = 2;
const PER_STATION_MIN = 2;
const MAX_WALK_KM = 2;
/** What a minute is worth when looking for the cheapest trip, in ₹: stops a ₹10 saving costing an hour. */
const RUPEES_PER_MIN = 1;
const OPENS_HOUR = 6;
const CLOSES_HOUR = 22;

interface Hop {
  mode: LegMode | "enter" | "exit";
  minutes: number;
  km: number;
  cost: number;
  from: string;
  to: string;
}

export function autoFare(km: number): number {
  const auto = fareRanges(km).find((r) => r.mode.startsWith("Auto"))!;
  return (auto.low + auto.high) / 2;
}

function buildGraph(from: Coordinates, to: Coordinates, price: (hop: Hop) => number, metroOpen: boolean): Graph<Hop> {
  const graph: Graph<Hop> = new Map();
  const link = (a: string, b: string, hop: Hop) => {
    const edges: Edge<Hop>[] = graph.get(a) ?? [];
    edges.push({ to: b, cost: price(hop), data: hop });
    graph.set(a, edges);
  };
  const street = (a: string, b: string, aName: string, bName: string, km: number) => {
    if (km <= MAX_WALK_KM) link(a, b, { mode: "walk", minutes: (km / WALK_KMH) * 60, km, cost: 0, from: aName, to: bName });
    link(a, b, { mode: "auto", minutes: (km / AUTO_KMH) * 60 + AUTO_PICKUP_MIN, km, cost: autoFare(km), from: aName, to: bName });
  };

  street("start", "end", "Start", "Destination", roadKm(from, to));
  if (!metroOpen) return graph;
  LUCKNOW_METRO_RED_LINE.forEach((s, i) => {
    street("start", `gate${i}`, "Start", s.name, roadKm(from, s));
    street(`gate${i}`, "end", s.name, "Destination", roadKm(s, to));
    link(`gate${i}`, `platform${i}`, { mode: "enter", minutes: ENTER_MIN, km: 0, cost: 0, from: s.name, to: s.name });
    link(`platform${i}`, `gate${i}`, { mode: "exit", minutes: EXIT_MIN, km: 0, cost: 0, from: s.name, to: s.name });
    for (const j of [i - 1, i + 1]) {
      const next = LUCKNOW_METRO_RED_LINE[j];
      // Fares are slabs of the whole ride; ₹3 a station is their average, corrected in `toLegs`.
      if (next) link(`platform${i}`, `platform${j}`, { mode: "metro", minutes: PER_STATION_MIN, km: roadKm(s, next) / 1.3, cost: 3, from: s.name, to: next.name });
    }
  });
  return graph;
}

/** Joins station-to-station hops into one ride, with its real fare. */
function toLegs(hops: Hop[]): TripLeg[] {
  const legs: TripLeg[] = [];
  let gateMinutes = 0;
  for (const hop of hops) {
    const last = legs[legs.length - 1];
    if (hop.mode === "enter") gateMinutes = hop.minutes;
    else if (hop.mode === "exit") {
      if (last?.mode === "metro") last.minutes += hop.minutes;
    } else if (hop.mode === "metro" && last?.mode === "metro") {
      last.to = hop.to;
      last.minutes += hop.minutes;
      last.km += hop.km;
      last.stops! += 1;
    } else if (hop.mode === "metro") {
      const names = LUCKNOW_METRO_RED_LINE.map((s) => s.name);
      const toward = names.indexOf(hop.to) > names.indexOf(hop.from) ? names[names.length - 1] : names[0];
      legs.push({ ...hop, mode: "metro", minutes: hop.minutes + gateMinutes, stops: 1, toward });
    } else legs.push({ ...hop, mode: hop.mode });
  }
  return legs.map((l) => ({ ...l, minutes: Math.max(1, Math.round(l.minutes)), cost: l.mode === "metro" ? metroFare(l.stops!) : Math.round(l.cost / 5) * 5 }));
}

function solve(from: Coordinates, to: Coordinates, price: (hop: Hop) => number, metroOpen: boolean): DoorToDoor {
  const path = shortestPath(buildGraph(from, to, price, metroOpen), "start", "end")!;
  const legs = toLegs(path.edges.map((e) => e.data));
  return { legs, minutes: legs.reduce((s, l) => s + l.minutes, 0), cost: legs.reduce((s, l) => s + l.cost, 0) };
}

/** The quickest way and the best-value way; the same trip can be both. */
export function doorToDoor(from: Coordinates, to: Coordinates, hour = 12): { fastest: DoorToDoor; cheapest: DoorToDoor } {
  const metroOpen = hour >= OPENS_HOUR && hour < CLOSES_HOUR;
  return {
    fastest: solve(from, to, (h) => h.minutes, metroOpen),
    cheapest: solve(from, to, (h) => h.cost + h.minutes * RUPEES_PER_MIN, metroOpen),
  };
}
