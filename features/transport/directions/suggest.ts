// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { topK } from "@/lib/algo/top-k";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { formatDistanceKm } from "@/lib/geo/format-distance";
import type { Spot } from "./SpotField";

/** A stop from the train data: `trains` is how many call there. */
export interface Stop {
  name: string;
  at: Coordinates;
  trains: number;
}

const STATION_KM = 25;
const AIRPORT_KM = 150;
/** Closer than this to a point already chosen is the same place. */
const SAME_KM = 0.15;

const nearest = <T>(items: T[], from: Coordinates, at: (item: T) => Coordinates, n: number) => topK(items, n, (i) => -haversineDistanceKm(from, at(i)));

/** Railway stations and the airport around a traveller who is outside Lucknow. */
export function hubsNear(at: Coordinates, stations: Stop[], airports: Spot[]): Spot[] {
  const [closest] = nearest(stations, at, (s) => s.at, 1);
  // The main station: many trains, but not on the far side of the city.
  const [main] = topK(stations.filter((s) => haversineDistanceKm(at, s.at) <= STATION_KM), 1, (s) => s.trains / (haversineDistanceKm(at, s.at) + 3));
  const [airport] = nearest(airports, at, (a) => a.coordinates, 1);
  return [
    ...[...new Set([main, closest])].filter((s) => s !== undefined).map((s) => ({ name: `${s.name} station`, coordinates: s.at })),
    ...(airport && haversineDistanceKm(at, airport.coordinates) <= AIRPORT_KM ? [airport] : []),
  ];
}

/**
 * What an empty field offers. In the city, a start is the nearest known place
 * and a destination is a well-known one. Elsewhere both are the stations and
 * airport nearby, and a destination can also be a sight in Lucknow.
 */
export function firstSpots(end: "from" | "to", near: Coordinates | null, city: Spot[], hubs: Spot[] | null, taken: (Coordinates | undefined)[]): Spot[] {
  const free = (s: Spot) => !taken.some((t) => t && haversineDistanceKm(t, s.coordinates) < SAME_KM);
  if (!near) return city.filter(free).slice(0, 4);
  const far = (s: Spot) => `${formatDistanceKm(haversineDistanceKm(near, s.coordinates))} away`;
  const around = (list: Spot[]) => list.map((s) => ({ ...s, detail: far(s) }));
  if (!hubs) return around(end === "from" ? nearest(city.filter(free), near, (s) => s.coordinates, 4) : city.filter(free).slice(0, 4));
  const sights = city.filter((s) => free(s) && !/station|airport/i.test(s.name)).slice(0, 2);
  return [...around(hubs.filter(free)), ...(end === "to" ? sights : [])];
}

/** Places found by name, nearest the traveller first when they are outside Lucknow. */
export function sortFound<T extends { lat: number; lng: number }>(found: T[], near: Coordinates | null): T[] {
  return near ? [...found].sort((a, b) => haversineDistanceKm(near, a) - haversineDistanceKm(near, b)) : found;
}
