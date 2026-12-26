// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { parseCoaches, parseLive, type LiveAnswer } from "@/features/transport/trains/live";

/**
 * Live running details for one train, from RailRadar.
 *   GET /api/trains?no=12004                 delay, platforms, every stop
 *   GET /api/trains?no=12004&station=LKO     coach order at that station
 * The key stays on the server. Answers are cached by the CDN, so everyone
 * asking about the same train shares one lookup of the monthly allowance.
 */
const BASE = "https://api.railradar.in/v1/trains";
const LIVE_CACHE = "public, s-maxage=180, stale-while-revalidate=60";
const COACH_CACHE = "public, s-maxage=21600";
const MISS_CACHE = "public, s-maxage=60";

const answer = (body: object, cache: string) => Response.json(body, { headers: { "Cache-Control": cache } });

export const GET = api("trains", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;

  const params = new URL(request.url).searchParams;
  const no = params.get("no") ?? "";
  const station = params.get("station");
  if (!/^\d{5}$/.test(no) || (station !== null && !/^[A-Z]{1,6}$/.test(station))) {
    return Response.json({ error: "Give a five-digit train number" }, { status: 400 });
  }
  const say = (state: Exclude<LiveAnswer["state"], "live">) => answer({ state }, MISS_CACHE);

  const key = process.env.RAILRADAR_API_KEY?.trim();
  if (!key) return say("off");

  try {
    const res = await fetch(`${BASE}/${no}/${station ? `coaches/${station}` : "live"}`, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
      signal: AbortSignal.timeout(9000),
      cache: "no-store",
    });
    if (res.status === 404) return say("unknown");
    if (res.status === 429) return say("limit");
    if (!res.ok) {
      console.error("railradar", res.status);
      return say("failed");
    }
    const body: unknown = await res.json();
    if (station) return answer({ state: "live", coaches: parseCoaches(body) }, COACH_CACHE);
    const train = parseLive(body);
    return train ? answer({ state: "live", train }, LIVE_CACHE) : say("failed");
  } catch {
    return say("failed");
  }
});
