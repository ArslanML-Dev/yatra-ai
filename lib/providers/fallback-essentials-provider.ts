// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import type { EssentialCategory } from "@/types/essentials";
import type { EssentialsProvider, EssentialsQueryResult } from "./essentials-provider";
import { snapshotEssentialsProvider } from "./snapshot-essentials-provider";
import { overpassEssentialsProvider } from "./overpass-essentials-provider";
import { locationIQEssentialsProvider } from "./locationiq-essentials-provider";

/** The longest a visitor waits on live map data before we answer. */
export const LIVE_BUDGET_MS = 3000;

const UNREACHABLE: EssentialsQueryResult = { status: "unreachable", results: [] };

/** Resolves with the first "ok" answer, or "unreachable" once all fail or the time is up. */
export function firstOk(tries: Promise<EssentialsQueryResult>[], budgetMs: number): Promise<EssentialsQueryResult> {
  return new Promise((resolve) => {
    let left = tries.length;
    const timer = setTimeout(() => resolve(UNREACHABLE), budgetMs);
    const done = (r: EssentialsQueryResult) => {
      clearTimeout(timer);
      resolve(r);
    };
    for (const t of tries) {
      t.then(
        (r) => (r.status === "ok" ? done(r) : --left === 0 && done(UNREACHABLE)),
        () => --left === 0 && done(UNREACHABLE),
      );
    }
  });
}

/**
 * Inside Lucknow the city snapshot answers at once (no network wait).
 * Outside it, the two live sources (Overpass, LocationIQ) race each
 * other and the visitor waits at most LIVE_BUDGET_MS: free public map
 * servers can take 20-30 seconds under load, and nobody should stare at
 * a spinner that long. Never fabricates results.
 */
class FallbackEssentialsProvider implements EssentialsProvider {
  async findNearby(center: Coordinates, categories: EssentialCategory[], radiusKm: number): Promise<EssentialsQueryResult> {
    const snapshot = await snapshotEssentialsProvider.findNearby(center, categories, radiusKm);
    if (snapshot.status === "ok") return snapshot;
    return firstOk(
      [
        overpassEssentialsProvider.findNearby(center, categories, radiusKm),
        locationIQEssentialsProvider.findNearby(center, categories, radiusKm),
      ],
      LIVE_BUDGET_MS,
    );
  }
}

export const fallbackEssentialsProvider: EssentialsProvider = new FallbackEssentialsProvider();
