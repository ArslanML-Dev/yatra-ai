// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates } from "@/types/place";
import { ENDPOINT } from "@/features/transport/lib/osrm";
import { tileFor } from "@/lib/geo/tile";
import { createLocalStore } from "@/lib/utils/local-store";

export interface WalkStop { name: string; time: string; note: string; lat?: number; lng?: number; done?: boolean }
/** One day, kept on the phone so it opens with no signal. */
export interface WalkPack { title: string; stops: WalkStop[]; road?: [number, number][] }

export const walkPack = createLocalStore<WalkPack | null>(
  "yatra-ai:walk-pack:v1",
  (raw) => (Array.isArray((raw as WalkPack | null)?.stops) ? (raw as WalkPack) : null),
  null,
);
export const onMap = (stops: WalkStop[]) => stops.filter((s): s is WalkStop & Coordinates => typeof s.lat === "number" && typeof s.lng === "number");

const TILES = "https://tiles.openfreemap.org";
/** The few street-map pieces under the stops, once each. OpenFreeMap draws every closer zoom from level 14. */
export function piecesFor(stops: Coordinates[]): string[] {
  return [...new Set([6, 8, 10, 11, 12, 13, 14].flatMap((z) => stops.map((s) => { const t = tileFor(s, z); return `${z}/${t.x}/${t.y}`; })))].slice(0, 80);
}

/** The walking road between the stops, or undefined when it can't be fetched. */
async function road(stops: Coordinates[]): Promise<[number, number][] | undefined> {
  if (stops.length < 2) return;
  const res = await fetch(`${ENDPOINT.walk}/${stops.map((s) => `${s.lng.toFixed(5)},${s.lat.toFixed(5)}`).join(";")}?overview=simplified&geometries=geojson`, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
  const body = (await res?.json().catch(() => null)) as { routes?: { geometry?: { coordinates?: [number, number][] } }[] } | null;
  return body?.routes?.[0]?.geometry?.coordinates;
}

/** Fetches the road and the map while there is signal. The service worker keeps the pieces. True when all of it is on the phone. */
export async function saveForLater(pack: WalkPack): Promise<boolean> {
  const spots = onMap(pack.stops);
  if (!spots.length) return true;
  const [way, list] = await Promise.all([
    road(spots),
    fetch(`${TILES}/planet`).then((r) => r.json() as Promise<{ tiles: string[] }>).catch(() => null),
  ]);
  const now = walkPack.get();
  if (way && now?.title === pack.title) walkPack.set({ ...now, road: way });
  if (!list) return false;
  const got = await Promise.all(piecesFor(spots).map((p) => fetch(list.tiles[0].replace("{z}/{x}/{y}", p)).then((r) => r.ok).catch(() => false)));
  return got.every(Boolean) && Boolean(navigator.serviceWorker?.controller);
}
