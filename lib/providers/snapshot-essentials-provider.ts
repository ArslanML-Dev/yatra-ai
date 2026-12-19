// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import type { EssentialCategory, EssentialPOI } from "@/types/essentials";
import { haversineDistanceKm } from "@/lib/geo/distance";
import type { EssentialsProvider, EssentialsQueryResult } from "./essentials-provider";
import { categoryFallbackName } from "./overpass-essentials-provider";

/** One row of public/data/lucknow-osm.json: id, name, lat, lng, address. */
type Row = [string, string, number, number, string?, ...string[]];
interface Snapshot {
  bbox: string;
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

/** Pure lookup, exported for tests: places of these categories within radiusKm, nearest first. */
export function nearbyFromSnapshot(snapshot: Snapshot, center: Coordinates, categories: EssentialCategory[], radiusKm: number): EssentialPOI[] {
  const out: EssentialPOI[] = [];
  for (const category of categories) {
    for (const row of snapshot.cats[category] ?? []) {
      const [id, name, lat, lng, address] = row;
      const coordinates = { lat, lng };
      const distanceKm = haversineDistanceKm(center, coordinates);
      if (distanceKm > radiusKm) continue;
      out.push({
        id: `osm-${id}`,
        name: name || categoryFallbackName(category),
        category,
        coordinates,
        distanceKm,
        address: address || undefined,
        photo: snapshot.photos?.[id],
        kind: row[5] || undefined,
        stars: category === "hotel" ? row[6] || undefined : undefined,
      });
    }
  }
  return out.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 150);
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
