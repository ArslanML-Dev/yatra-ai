// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { parsePlanes } from "@/features/transport/flights/flight";

/**
 * Live aircraft positions from adsb.lol: volunteers' receivers pick up what
 * planes broadcast, shared as open data (ODbL), with no key.
 *   GET /api/flights?callsign=IGO2052
 *   GET /api/flights?lat=26.76&lng=80.88     planes within about 90 km
 */
const BASE = "https://api.adsb.lol/v2";
const NEAR_NM = 50;

export const GET = api("flights", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;

  const params = new URL(request.url).searchParams;
  const callsign = params.get("callsign");
  const lat = Number(params.get("lat") ?? NaN);
  const lng = Number(params.get("lng") ?? NaN);
  let path: string;
  if (callsign !== null && /^[A-Z]{3}\d{1,4}[A-Z]{0,2}$/.test(callsign)) path = `callsign/${callsign}`;
  // Whole tenths keep the cache shared and the caller's exact place private.
  else if (callsign === null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) path = `point/${lat.toFixed(1)}/${lng.toFixed(1)}/${NEAR_NM}`;
  else return Response.json({ error: "Give a callsign or a position" }, { status: 400 });

  try {
    const res = await fetch(`${BASE}/${path}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(9000), cache: "no-store" });
    if (!res.ok) throw new Error(`adsb.lol ${res.status}`);
    const planes = parsePlanes(await res.json(), Date.now());
    return Response.json({ planes }, { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=15" } });
  } catch (error) {
    console.error("flights", error instanceof Error ? error.message : "failed");
    return Response.json({ error: "Live positions are not available right now" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
});
