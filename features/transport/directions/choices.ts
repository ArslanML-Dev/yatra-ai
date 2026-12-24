// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { fareRanges } from "@/features/transport/lib/fare";
import { AUTO_PICKUP_MIN, autoFare, doorToDoor, type DoorToDoor, type TripLeg } from "@/features/transport/lib/multimodal";
import type { TravelMode } from "@/features/transport/lib/osrm";
import type { Route } from "./route";

/**
 * The ways to get from one point to another, side by side: up to three road
 * routes, walking and the metro. The best one weighs time against money and changes, and
 * since a fare grows with every kilometre, a longer road only wins when it
 * saves enough time to be worth it.
 */

export type LatLngPair = [number, number];

export interface ChoicePart {
  kind: "road" | "walk" | "metro";
  line: LatLngPair[];
}

export interface RouteChoice {
  id: string;
  kind: "road" | "walk" | "metro";
  /** Door to door, with the wait for a ride. */
  minutes: number;
  km: number;
  /** ₹, lowest and highest. */
  cost: { low: number; high: number };
  /** "via Shahid Path" */
  name: string;
  parts: ChoicePart[];
  /** What live navigation follows: the whole way, or the first leg of a metro trip. */
  route: Route;
  by: TravelMode;
  headTo: { name: string | null; coordinates: Coordinates };
  legs?: TripLeg[];
  estimated: boolean;
  /** Outside Lucknow, where Yatra has no fares to quote. */
  noFare?: boolean;
}

/** ₹ that one minute is worth when comparing: a ₹40 dearer ride has to save 5 minutes. */
const RUPEES_PER_MIN = 8;

/**
 * The router assumes clear roads, about 45 km/h across Lucknow. This is Yatra's
 * own allowance for city traffic by hour of the day: airport to Hazratganj
 * comes to about 40 minutes at rush hour. An estimate, and the screen says so.
 */
export function cityMinutes(clearRoadMinutes: number, hour: number): number {
  const busy = (hour >= 8 && hour < 11) || (hour >= 17 && hour < 21);
  const quiet = hour >= 23 || hour < 6;
  return Math.max(1, Math.round(clearRoadMinutes * (busy ? 2.3 : quiet ? 1.2 : 1.8)));
}

/** The road's minutes for this hour. A straight-line guess already uses a city speed. */
const paced = (route: Route, hour: number): Route => (route.estimated ? route : { ...route, minutes: cityMinutes(route.minutes, hour) });

/** Longer than this is a highway trip, not a ride across town. */
export const HIGHWAY_KM = 50;

/** Clear-road minutes on a highway, plus a quarter for tolls, towns and traffic. */
const highwayPaced = (route: Route): Route => (route.estimated ? route : { ...route, minutes: Math.round(route.minutes * 1.25) });

/** A route planned on the move, with the same allowance for traffic as before setting off. */
export const pacedOnTheWay = (route: Route, hour: number): Route => (route.km > HIGHWAY_KM ? highwayPaced(route) : paced(route, hour));

/** Road routes outside Lucknow, anywhere in India: time and distance, without Lucknow's fares. */
export function awayChoices(routes: Route[], to: Coordinates, hour: number): RouteChoice[] {
  return roadChoices(routes, to, hour).map((c, i) => {
    const route = pacedOnTheWay(routes[i], hour);
    return { ...c, route, minutes: route.minutes, cost: { low: 0, high: 0 }, noFare: true };
  });
}

/** Names each route after the longest road that the others don't use. */
export function roadNames(routes: Route[]): string[] {
  const lengths = routes.map((r) => {
    const km = new Map<string, number>();
    for (const s of r.steps) if (s.name) km.set(s.name, (km.get(s.name) ?? 0) + s.km);
    return km;
  });
  return lengths.map((own, i) => {
    const byLength = [...own.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
    const unique = byLength.find((name) => lengths.every((other, j) => j === i || !other.has(name)));
    const name = unique ?? byLength[0];
    return name ? `via ${name}` : "By road";
  });
}

export function roadChoices(routes: Route[], to: Coordinates, hour: number): RouteChoice[] {
  const names = roadNames(routes);
  return routes.map((r, i) => {
    const route = paced(r, hour);
    const auto = fareRanges(route.km).find((f) => f.mode.startsWith("Auto"))!;
    return {
      id: `road${i}`,
      kind: "road",
      minutes: route.minutes + AUTO_PICKUP_MIN,
      km: route.km,
      cost: { low: auto.low, high: auto.high },
      name: names[i],
      parts: [{ kind: "road", line: route.line }],
      route,
      by: "drive",
      headTo: { name: null, coordinates: to },
      estimated: route.estimated,
    };
  });
}

export function walkChoice(route: Route, to: Coordinates): RouteChoice {
  return {
    id: "walk",
    kind: "walk",
    minutes: route.minutes,
    km: route.km,
    cost: { low: 0, high: 0 },
    name: "On foot",
    parts: [{ kind: "walk", line: route.line }],
    route,
    by: "walk",
    headTo: { name: null, coordinates: to },
    estimated: route.estimated,
  };
}

/** Minutes of bother in each change, such as finding a second auto. */
const CHANGE_MIN = 5;

const effort = (minutes: number, rupees: number, legs = 1) => minutes + rupees / RUPEES_PER_MIN + (legs - 1) * CHANGE_MIN;

/** The best trip that rides the metro, or null when it isn't worth taking or has closed. */
export function metroTrip(from: Coordinates, to: Coordinates, hour: number): DoorToDoor | null {
  const { fastest, cheapest } = doorToDoor(from, to, hour);
  const riding = [cheapest, fastest].filter((t) => t.legs.some((l) => l.mode === "metro"));
  riding.sort((a, b) => effort(a.minutes, a.cost, a.legs.length) - effort(b.minutes, b.cost, b.legs.length));
  return riding[0] ?? null;
}

/** The airport station's full official name fills a phone's whole width. */
export const stationLabel = (name: string) => (name.endsWith("International Airport") ? "Airport" : name);

const stationIndex = (name: string) => LUCKNOW_METRO_RED_LINE.findIndex((s) => s.name === name);
const pair = (c: Coordinates): LatLngPair => [c.lng, c.lat];

/** Where each leg of a metro trip begins and ends. */
export function legEnds(legs: TripLeg[], from: Coordinates, to: Coordinates): { from: Coordinates; to: Coordinates }[] {
  const at = (name: string) => LUCKNOW_METRO_RED_LINE[stationIndex(name)];
  return legs.map((l) => ({ from: l.from === "Start" ? from : at(l.from), to: l.to === "Destination" ? to : at(l.to) }));
}

/**
 * A metro trip as a choice. `streets` holds the real routes of its walking and
 * auto legs, by leg number; a leg without one keeps its straight-line estimate.
 */
export function metroChoice(trip: DoorToDoor, streets: (Route | undefined)[], from: Coordinates, to: Coordinates, hour: number): RouteChoice {
  const ends = legEnds(trip.legs, from, to);
  const routes = trip.legs.map((leg, i): Route => {
    const real = streets[i];
    if (real && !real.estimated) return leg.mode === "auto" ? paced(real, hour) : real;
    return { km: leg.km, minutes: leg.minutes, line: [pair(ends[i].from), pair(ends[i].to)], steps: [], estimated: true };
  });
  const legs = trip.legs.map((leg, i): TripLeg => {
    const r = routes[i];
    if (leg.mode === "metro" || r.estimated) return leg;
    return leg.mode === "walk" ? { ...leg, km: r.km, minutes: r.minutes } : { ...leg, km: r.km, minutes: r.minutes + AUTO_PICKUP_MIN, cost: Math.round(autoFare(r.km) / 5) * 5 };
  });
  const parts = legs.map((leg, i): ChoicePart => {
    if (leg.mode !== "metro") return { kind: leg.mode === "walk" ? "walk" : "road", line: routes[i].line };
    const [a, b] = [stationIndex(leg.from), stationIndex(leg.to)];
    const stations = LUCKNOW_METRO_RED_LINE.slice(Math.min(a, b), Math.max(a, b) + 1).map(pair);
    return { kind: "metro", line: a < b ? stations : stations.reverse() };
  });
  const cost = legs.reduce((sum, l) => sum + l.cost, 0);
  const ride = legs.find((l) => l.mode === "metro")!;
  return {
    id: "metro",
    kind: "metro",
    minutes: legs.reduce((sum, l) => sum + l.minutes, 0),
    km: Math.round(legs.reduce((sum, l) => sum + l.km, 0) * 100) / 100,
    cost: { low: cost, high: cost },
    name: `${stationLabel(ride.from)} to ${stationLabel(ride.to)}`,
    parts,
    route: routes[0],
    by: legs[0].mode === "walk" ? "walk" : "drive",
    headTo: { name: `${stationLabel(legs[0].to)} metro station`, coordinates: ends[0].to },
    legs,
    estimated: routes.some((r, i) => legs[i].mode !== "metro" && r.estimated),
  };
}

const price = (c: RouteChoice) => (c.cost.low + c.cost.high) / 2;

/** Best first. */
export function rankChoices(choices: RouteChoice[]): RouteChoice[] {
  return [...choices].sort((a, b) => effort(a.minutes, price(a), a.legs?.length) - effort(b.minutes, price(b), b.legs?.length));
}

const least = (choices: RouteChoice[], value: (c: RouteChoice) => number) => {
  const low = Math.min(...choices.map(value));
  const hits = choices.filter((c) => value(c) === low);
  return hits.length === 1 ? hits[0] : null;
};

/** What each choice wins at. A tie wins nothing. */
export function choiceTags(choices: RouteChoice[]): Map<string, string[]> {
  const tags = new Map<string, string[]>(choices.map((c) => [c.id, []]));
  if (choices.length < 2) return tags;
  const wins: [string, (c: RouteChoice) => number][] = [["Quickest", (c) => c.minutes], ["Shortest", (c) => c.km], ["Cheapest", price]];
  for (const [label, value] of wins) {
    const winner = least(choices, value);
    if (winner) tags.get(winner.id)!.push(label);
  }
  return tags;
}

/** One sentence on why the first of the ranked choices is the best. */
export function whyBest(ranked: RouteChoice[]): string | null {
  const [best, ...rest] = ranked;
  if (!best || rest.length === 0) return null;
  const quickest = ranked.reduce((a, b) => (b.minutes < a.minutes ? b : a));
  const slower = best.minutes - quickest.minutes;
  if (slower === 0) return best.km <= Math.min(...rest.map((c) => c.km)) ? "The quickest and the shortest way." : "The quickest way, and worth the distance.";
  const gains: string[] = [];
  const shorter = quickest.km - best.km;
  const cheaper = Math.round((price(quickest) - price(best)) / 5) * 5;
  if (shorter >= 0.2) gains.push(`${shorter.toFixed(1)} km shorter`);
  if (cheaper >= 5) gains.push(`about ₹${cheaper} cheaper`);
  return gains.length ? `${slower} min slower than the quickest, but ${gains.join(" and ")}.` : null;
}

function sample(line: LatLngPair[], count: number, start = 0, end = 1): LatLngPair[] {
  const last = line.length - 1;
  return Array.from({ length: count }, (_, i) => line[Math.round(last * (start + ((end - start) * i) / (count - 1)))]);
}

/** Where a route's time bubble goes: on its middle stretch, as far as possible from the other routes. */
export function labelPoint(line: LatLngPair[], others: LatLngPair[][]): LatLngPair {
  const mine = sample(line, 21, 0.2, 0.8);
  const theirs = others.flatMap((o) => sample(o, 60));
  if (theirs.length === 0) return mine[10];
  const gap = ([lng, lat]: LatLngPair) => Math.min(...theirs.map((t) => haversineDistanceKm({ lat, lng }, { lat: t[1], lng: t[0] })));
  return mine.map((p) => ({ p, d: gap(p) })).reduce((a, b) => (b.d > a.d ? b : a)).p;
}
