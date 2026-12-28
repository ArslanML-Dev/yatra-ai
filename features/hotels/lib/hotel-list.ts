// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { haversineDistanceKm } from "@/lib/geo/distance";
import { loadSnapshot } from "@/lib/providers/snapshot-essentials-provider";
import type { HotelOption } from "./auto-pick";

type Row = [id: string, name: string, lat: number, lng: number, ...rest: string[]];

export interface HotelList {
  hotels: HotelOption[];
  /** The day the OpenStreetMap part was last read. */
  updatedAt: string | null;
}

/** Words that differ between two records of one hotel. */
const FILLER = /\b(the|hotels?|lucknow|by|and|city|cent(?:er|re)|gomti nagar|airport|convention|ihg)\b/g;
const keyOf = (name: string) => name.toLowerCase().replace(FILLER, "").replace(/[^a-z]/g, "");

/** Same name, or one inside the other, within 600 m: the same hotel mapped twice. */
export function sameHotel(a: HotelOption, b: HotelOption): boolean {
  if (haversineDistanceKm(a.coordinates, b.coordinates) > 0.6) return false;
  const [x, y] = [keyOf(a.name), keyOf(b.name)];
  return x.length > 3 && y.length > 3 && (x.includes(y) || y.includes(x));
}

/** The surer extra list wins on names; OpenStreetMap keeps its star rating. Exported for tests. */
export function mergeHotels(osm: HotelOption[], extra: HotelOption[]): HotelOption[] {
  const merged = extra.map((h) => ({ ...h, stars: h.stars ?? osm.find((o) => o.stars && sameHotel(o, h))?.stars }));
  return [...merged, ...osm.filter((o) => !extra.some((h) => sameHotel(o, h)))];
}

const toOption = ([id, name, lat, lng, , kind, stars]: Row): HotelOption => ({ id, name, coordinates: { lat, lng }, kind: kind || undefined, stars: stars || undefined });

let pending: Promise<HotelList> | null = null;

/** Every Lucknow hotel we know of: OpenStreetMap plus Overture Maps (scripts/city-hotels.py). Loaded once per page. */
export function loadHotels(): Promise<HotelList> {
  pending ??= Promise.all([
    loadSnapshot(),
    fetch("/data/lucknow-hotels.json")
      .then((r) => (r.ok ? (r.json() as Promise<{ hotels: Row[] }>) : null))
      .catch(() => null),
  ]).then(([snapshot, extra]) => {
    const osm = ((snapshot?.cats.hotel ?? []) as Row[]).filter(([, name]) => name).map(toOption);
    const hotels = mergeHotels(osm, (extra?.hotels ?? []).map(toOption));
    if (!hotels.length) pending = null; // Offline: let the next visit try again.
    return { hotels, updatedAt: snapshot?.generatedAt ?? null };
  });
  return pending;
}
