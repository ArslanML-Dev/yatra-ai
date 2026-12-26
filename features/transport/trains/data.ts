// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getJson } from "@/lib/net/get-json";
import type { BoardRow, Station, TrainName } from "./journey";

/** Raise this after rebuilding public/rail, so phones drop the saved copies. */
const VERSION = 1;
const cache = new Map<string, Promise<unknown>>();

/** Reference files, fetched once; the service worker keeps them for use without a signal. */
function load<T>(file: string): Promise<T> {
  let hit = cache.get(file);
  if (!hit) {
    hit = getJson(`/rail/${file}.json?v=${VERSION}`, { timeoutMs: 30_000 });
    hit.catch(() => cache.delete(file));
    cache.set(file, hit);
  }
  return hit as Promise<T>;
}

export interface RailIndex {
  stations: Station[];
  byCode: Map<string, Station>;
  trains: TrainName[];
}

export const railStations = (): Promise<Station[]> =>
  load<[string, string, number, number, number][]>("stations").then((s) => s.map(([code, name, lat, lng, trains]) => ({ code, name, at: { lat, lng }, trains })));

let index: Promise<RailIndex> | null = null;
export function railIndex(): Promise<RailIndex> {
  index ??= Promise.all([
    railStations(),
    load<[string, string, string, string][]>("trains"),
  ]).then(([stations, t]) => {
    return { stations, byCode: new Map(stations.map((x) => [x.code, x])), trains: t.map(([no, name, from, to]) => ({ no, name, from, to })) };
  });
  index.catch(() => (index = null));
  return index;
}

export async function routeText(no: string): Promise<string | null> {
  return (await load<Record<string, string>>(`routes/${no.slice(0, 3)}`))[no] ?? null;
}

export async function boardRows(code: string): Promise<BoardRow[]> {
  return (await load<Record<string, BoardRow[]>>(`boards/${code[0]}`))[code] ?? [];
}
