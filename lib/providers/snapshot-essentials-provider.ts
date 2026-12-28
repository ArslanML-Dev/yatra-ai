// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates } from "@/types/place";
import type { EssentialCategory, EssentialPOI } from "@/types/essentials";
import { KdTree } from "@/lib/algo/kd-tree";
import { topK } from "@/lib/algo/top-k";
import type { EssentialsProvider, EssentialsQueryResult } from "./essentials-provider";
import { categoryFallbackName } from "./overpass-essentials-provider";

/** One row of public/data/lucknow-osm.json: id, name, lat, lng, address. */
type Row = [string, string, number, number, string?, ...string[]];
export interface Snapshot {
  bbox: string;
  /** When it was read from OpenStreetMap (every Monday, .github/workflows/osm-snapshot.yml). */
  generatedAt?: string;
  cats: Partial<Record<EssentialCategory, Row[]>>;
  /** OSM id -> a Wikimedia photo of the place, when OSM links one. */
  photos?: Record<string, string>;
}

/** When nothing is inside the asked radius, look this far before giving up. */
export const WIDEST_KM = 15;

const SNAPSHOT_URL = "/data/lucknow-osm.json";
let pending: Promise<Snapshot | null> | null = null;

/** Loads the city snapshot once per page; null when it is missing. */
export function loadSnapshot(): Promise<Snapshot | null> {
  if (typeof fetch === "undefined") return Promise.resolve(null);
  pending ??= fetch(SNAPSHOT_URL)
    .then((res) => (res.ok ? (res.json() as Promise<Snapshot>) : null))
    .catch(() => null);
  return pending;
}

function insideBbox(snapshot: Snapshot, c: Coordinates): boolean {
  const [south, west, north, east] = snapshot.bbox.split(",").map(Number);
  return c.lat >= south && c.lat <= north && c.lng >= west && c.lng <= east;
}

const MAX_RESULTS = 150;
const trees = new WeakMap<Row[], KdTree<Row>>();

/** Each category's k-d tree, built the first time it is asked for. */
function treeFor(rows: Row[]): KdTree<Row> {
  let tree = trees.get(rows);
  if (!tree) trees.set(rows, (tree = new KdTree(rows, ([, , lat, lng]) => ({ lat, lng }))));
  return tree;
}

/** Pure lookup, exported for tests: places of these categories within radiusKm, nearest first. */
export function nearbyFromSnapshot(snapshot: Snapshot, center: Coordinates, categories: EssentialCategory[], radiusKm: number): EssentialPOI[] {
  const out: EssentialPOI[] = [];
  for (const category of categories) {
    for (const { item: row, distanceKm } of treeFor(snapshot.cats[category] ?? []).within(center, radiusKm)) {
      const [id, name, lat, lng, address] = row;
      out.push({
        id: `osm-${id}`,
        name: name || categoryFallbackName(category),
        category,
        coordinates: { lat, lng },
        distanceKm,
        address: address || undefined,
        photo: snapshot.photos?.[id],
        kind: row[5] || undefined,
        stars: category === "hotel" ? row[6] || undefined : undefined,
      });
    }
  }
  return topK(out, MAX_RESULTS, (poi) => -poi.distanceKm);
}

/**
 * Answers instantly from a monthly OpenStreetMap snapshot of the city
 * (scripts/osm-snapshot.mjs) instead of a live Overpass query, which can
 * take 20-30 seconds under load. Inside the city it always answers: if
 * nothing is within the radius it widens the search (up to WIDEST_KM) and
 * says so. Only outside the city does it report "unreachable", so the
 * caller tries the live sources.
 */
class SnapshotEssentialsProvider implements EssentialsProvider {
  async findNearby(center: Coordinates, categories: EssentialCategory[], radiusKm: number): Promise<EssentialsQueryResult> {
    const snapshot = await loadSnapshot();
    if (!snapshot || !insideBbox(snapshot, center)) return { status: "unreachable", results: [] };
    for (const km of [radiusKm, 10, WIDEST_KM]) {
      if (km < radiusKm) continue;
      const results = nearbyFromSnapshot(snapshot, center, categories, km);
      if (results.length) return { status: "ok", results, radiusUsedKm: km };
    }
    return { status: "ok", results: [], radiusUsedKm: WIDEST_KM };
  }
}

export const snapshotEssentialsProvider: EssentialsProvider = new SnapshotEssentialsProvider();
