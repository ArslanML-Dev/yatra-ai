// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { upperBound } from "@/lib/algo/binary-search";
import { buildTrack, locate, type Track } from "@/features/transport/directions/track";

export interface Station {
  code: string;
  name: string;
  at: Coordinates;
  /** How many trains in our list stop here: busier stations are suggested first. */
  trains: number;
}

export interface TrainName {
  no: string;
  name: string;
  from: string;
  to: string;
}

/** One station on a train's way, whether or not the train stops there. */
export interface RouteStop {
  station: Station;
  halt: boolean;
  /** Kilometres from the first station, along the line of stations. */
  km: number;
}

/** Minutes after midnight on the first day, from the 2016 data: only for order and "usually in the evening". */
export type BoardRow = [no: string, min: number];

export interface Between {
  no: string;
  board: Station;
  leave: Station;
  /** Usual minutes between the two, from the old data. */
  minutes: number;
  part: string;
  min: number;
}

export function parseRoute(text: string, stations: Map<string, Station>): RouteStop[] {
  const stops: RouteStop[] = [];
  let km = 0;
  for (const part of text.split(",")) {
    const [code, min] = part.split("*");
    const station = stations.get(code);
    if (!station) continue;
    const before = stops[stops.length - 1];
    if (before) km += haversineDistanceKm(before.station.at, station.at);
    stops.push({ station, halt: min !== undefined, km });
  }
  return stops;
}

export function partOfDay(min: number): string {
  const h = (min % 1440) / 60;
  if (h < 4 || h >= 21) return "night";
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

/** Trains that stop at one of `from` and later at one of `to`, in the order they leave. */
export function trainsBetween(from: { station: Station; rows: BoardRow[] }[], to: { station: Station; rows: BoardRow[] }[]): Between[] {
  const arrivals = new Map<string, { station: Station; min: number }[]>();
  for (const { station, rows } of to) {
    for (const [no, min] of rows) {
      const list = arrivals.get(no);
      if (list) list.push({ station, min });
      else arrivals.set(no, [{ station, min }]);
    }
  }
  // `from` and `to` come nearest first, so the first match is the station that was asked for.
  const found = new Map<string, Between>();
  for (const { station, rows } of from) {
    for (const [no, min] of rows) {
      if (found.has(no)) continue;
      const end = arrivals.get(no)?.find((a) => a.min > min);
      if (end) found.set(no, { no, board: station, leave: end.station, minutes: end.min - min, part: partOfDay(min), min: min % 1440 });
    }
  }
  return [...found.values()].sort((a, b) => a.min - b.min);
}

/** The station itself, then others in the same city (New Delhi: also Old Delhi, Nizamuddin, Anand Vihar). */
export function sameCity(station: Station, all: Station[], km = 10, max = 6): Station[] {
  const near = all
    .filter((s) => s.code !== station.code && s.trains >= 5 && haversineDistanceKm(s.at, station.at) <= km)
    .slice(0, max - 1);
  return [station, ...near];
}

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Best matches for what is typed: exact code or number, then names that start with it, then any word. */
export function suggest<T>(query: string, items: T[], key: (item: T) => string, name: (item: T) => string, max = 7): T[] {
  const q = plain(query);
  if (!q) return [];
  const ranked: T[][] = [[], [], [], []];
  for (const item of items) {
    const k = key(item).toLowerCase();
    const n = plain(name(item));
    const rank = k === q ? 0 : n.startsWith(q) || (q.length > 2 && k.startsWith(q)) ? 1 : n.includes(` ${q}`) ? 2 : q.split(" ").every((w) => n.includes(w)) ? 3 : -1;
    if (rank >= 0) ranked[rank].push(item);
  }
  return ranked.flat().slice(0, max);
}

/* ---------- On board: the phone's own position matched to the line ---------- */

/** Further than this from the line of stations, you are not on this train. */
export const OFF_LINE_KM = 8;
/** Below this speed an arrival estimate would be noise. */
const MOVING_KMH = 15;
/** Track bends a little more than the straight line between two stations. */
const TRACK_BENDS = 1.06;

export interface OnBoard {
  km: number;
  offKm: number;
  /** Index in the route of the last station passed, and of the next one. */
  last: number;
  next: number;
  /** Index of the next station where the train stops. */
  nextHalt: number;
}

export function trainTrack(stops: RouteStop[]): Track {
  return buildTrack({ line: stops.map((s) => [s.station.at.lng, s.station.at.lat]), steps: [] });
}

export function whereOnLine(track: Track, stops: RouteStop[], p: Coordinates): OnBoard {
  const pos = locate(track, p, null);
  const end = stops.length - 1;
  // A station counts as passed from 300 m before its centre, so "next" is right while standing in it.
  const last = Math.max(0, Math.min(end, upperBound(track.cum, pos.along + 300) - 1));
  const next = Math.min(end, last + 1);
  const halt = stops.findIndex((s, i) => i >= next && s.halt);
  return { km: pos.along / 1000, offKm: pos.offM / 1000, last, next, nextHalt: halt < 0 ? end : halt };
}

/** Minutes to cover `km` at the speed the train is moving now, or null when it is standing. */
export function minutesAt(km: number, kmh: number | null): number | null {
  return kmh !== null && kmh >= MOVING_KMH ? Math.max(1, Math.round((km * TRACK_BENDS * 60) / kmh)) : null;
}
