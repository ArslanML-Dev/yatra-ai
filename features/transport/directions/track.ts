// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates } from "@/types/place";
import { upperBound } from "@/lib/algo/binary-search";
import { bearing, metres } from "./navigation";
import type { Route } from "./route";

/**
 * Where you are along a route, measured in metres from its start.
 *
 * Everything navigation shows comes from this one number: the next turn, the
 * distance to it, what is left, and which way the arrow points. Comparing
 * straight-line distances to turns instead goes wrong on Indian roads: at a
 * U-turn on a divided road, the turn after it is closer as the crow flies
 * than the U-turn itself.
 */
export interface Track {
  line: Coordinates[];
  /** Metres from the start to each point of `line` (a prefix sum). */
  cum: Float64Array;
  /** Metres from the start to each step's manoeuvre, ascending. */
  stepAt: number[];
  /** Metres from the start to where each manoeuvre is over: the way out, for a roundabout. */
  doneAt: number[];
  total: number;
}

export interface Position {
  along: number;
  /** How far the traveller is from the route line, in metres. */
  offM: number;
  /** The nearest point on the route. */
  point: Coordinates;
}

/** Close enough to a turn that the next one should be shown. */
const TURN_DONE_M = 6;
/** The arrow looks this far ahead, so tiny kinks in the line don't make it twitch. */
const LOOK_AHEAD_M = 14;
/** Search this far behind and ahead of the last position before trying the whole route. */
const WINDOW_BACK_M = 60;
const WINDOW_AHEAD_M = 400;
/** A match this close inside the window is trusted. */
const WINDOW_OK_M = 45;

export function buildTrack(route: Pick<Route, "line" | "steps">): Track {
  const line = route.line.map(([lng, lat]) => ({ lat, lng }));
  const cum = new Float64Array(line.length);
  for (let i = 1; i < line.length; i++) cum[i] = cum[i - 1] + metres(line[i - 1], line[i]);
  const total = line.length ? cum[line.length - 1] : 0;

  // Each manoeuvre sits on a vertex of the line. Scan forward from the previous
  // one, so a road used twice (out and back) still matches in order.
  let vertex = 0;
  let planned = 0;
  const stepAt = route.steps.map((step, i) => {
    if (i === route.steps.length - 1) return total;
    const at = step.at && { lat: step.at[1], lng: step.at[0] };
    if (at) {
      for (let v = vertex; v < line.length; v++) {
        if (metres(line[v], at) <= 2) {
          vertex = v;
          planned = cum[v] + step.km * 1000;
          return cum[v];
        }
      }
    }
    const here = Math.min(planned, total);
    planned = here + step.km * 1000;
    return here;
  });
  const doneAt = stepAt.map((m, i) => Math.min(m + (route.steps[i].insideM ?? 0), stepAt[i + 1] ?? total));
  return { line, cum, stepAt, doneAt, total };
}

/** Nearest point to `p` on segment i-1..i (flat earth, fine at city scale). */
function onSegment(track: Track, i: number, p: Coordinates): Position {
  const a = track.line[i - 1];
  const b = track.line[i];
  const kx = 111_320 * Math.cos((p.lat * Math.PI) / 180);
  const ky = 110_570;
  const dx = (b.lng - a.lng) * kx;
  const dy = (b.lat - a.lat) * ky;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.lng - a.lng) * kx * dx + (p.lat - a.lat) * ky * dy) / len));
  const point = { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
  return { along: track.cum[i - 1] + (track.cum[i] - track.cum[i - 1]) * t, offM: Math.hypot((p.lng - point.lng) * kx, (p.lat - point.lat) * ky), point };
}

/**
 * Matches a GPS fix to the route. Looks near the last known position first
 * (found by binary search), so the two sides of a divided road, metres apart,
 * don't get mixed up; only a traveller who left that stretch is searched for
 * along the whole route.
 */
export function locate(track: Track, p: Coordinates, last: number | null): Position {
  const { line, cum } = track;
  if (line.length < 2) return { along: 0, offM: line.length ? metres(p, line[0]) : Infinity, point: line[0] ?? p };
  const search = (from: number, to: number, near: number | null): Position => {
    let best: Position | null = null;
    let bestScore = Infinity;
    for (let i = from; i <= to; i++) {
      const hit = onSegment(track, i, p);
      // A small cost for jumping along the route settles near-ties between parallel roads.
      const score = hit.offM + (near === null ? 0 : Math.abs(hit.along - near) * 0.05);
      if (score < bestScore) {
        best = hit;
        bestScore = score;
      }
    }
    return best!;
  };
  const end = line.length - 1;
  if (last !== null) {
    const from = Math.max(1, Math.min(end, upperBound(cum, last - WINDOW_BACK_M)));
    const to = Math.max(from, Math.min(end, upperBound(cum, last + WINDOW_AHEAD_M)));
    const near = search(from, to, last);
    if (near.offM <= WINDOW_OK_M) return near;
  }
  return search(1, end, null);
}

/** Index of the next manoeuvre after `along` metres (never the start). */
export function nextStep(track: Track, along: number): number {
  return Math.min(track.stepAt.length - 1, Math.max(1, upperBound(track.doneAt, along + TURN_DONE_M)));
}

/** The piece of the route between two distances from its start, as [lng, lat] points. */
export function slice(track: Track, from: number, to: number): [number, number][] {
  const { line, cum, total } = track;
  const [a, b] = [Math.max(0, from), Math.min(total, to)];
  if (line.length < 2 || b <= a) return [];
  const points = [pointAt(track, a), ...line.slice(upperBound(cum, a), upperBound(cum, b)), pointAt(track, b)];
  return points.map((p) => [p.lng, p.lat]);
}

export function pointAt(track: Track, along: number): Coordinates {
  const { line, cum, total } = track;
  const d = Math.max(0, Math.min(total, along));
  const i = Math.min(line.length - 1, Math.max(1, upperBound(cum, d)));
  const len = cum[i] - cum[i - 1];
  const t = len === 0 ? 0 : (d - cum[i - 1]) / len;
  const a = line[i - 1];
  const b = line[i];
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
}

/** The direction the route runs at `along`, 0-360 degrees from north. */
export function routeBearing(track: Track, along: number): number {
  const from = Math.max(0, Math.min(along, track.total - LOOK_AHEAD_M));
  return bearing(pointAt(track, from), pointAt(track, from + LOOK_AHEAD_M));
}

/** Smallest angle between two bearings, 0-180. */
export function angleBetween(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}
