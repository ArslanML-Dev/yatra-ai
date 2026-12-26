// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";

/**
 * Same-origin relay for the Nearby Essentials Overpass query. Most public
 * Overpass mirrors reject requests that carry a real browser User-Agent
 * (406, see overpass-essentials-provider.ts), and a browser cannot change
 * its User-Agent. From the server we can, so this route can use every
 * mirror, not just the one that tolerates browsers. It only relays the
 * exact query shape the app builds, so it can't be used as an open proxy.
 */

const MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const TIMEOUT_MS = 18000;
const MAX_QUERY_CHARS = 2000;
const CLAUSE = String.raw`(?:node|way)\["(?:amenity|shop|leisure|tourism)"~"\^\([a-z_|]+\)\$"\]\(around:\d{1,5},-?\d{1,3}(?:\.\d+)?,-?\d{1,3}(?:\.\d+)?\);`;
const QUERY_SHAPE = new RegExp(String.raw`^\[out:json\]\[timeout:\d{1,2}\];\(\n(?:${CLAUSE}\n?){1,8}\n?\);out center;$`);

/** True only for the query shape buildQuery() produces. */
export function isAllowedOverpassQuery(query: string): boolean {
  return query.length <= MAX_QUERY_CHARS && QUERY_SHAPE.test(query);
}

async function ask(mirror: string, query: string): Promise<unknown> {
  const res = await fetch(mirror, {
    method: "POST",
    body: `data=${encodeURIComponent(query)}`,
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
      "User-Agent": "YatraAI/1.0 (non-commercial travel agent app; nearby essentials)",
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${mirror} returned ${res.status}`);
  const body: unknown = await res.json();
  if (!body || !Array.isArray((body as { elements?: unknown }).elements)) throw new Error(`${mirror} sent no elements`);
  return body;
}

export const POST = api("overpass", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: 4096 });
  if (blocked) return blocked;

  const form = new URLSearchParams(await request.text());
  const query = form.get("data") ?? "";
  if (!isAllowedOverpassQuery(query)) {
    return Response.json({ error: "Unsupported query" }, { status: 400 });
  }

  try {
    const body = await Promise.any(MIRRORS.map((m) => ask(m, query)));
    return Response.json(body, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } });
  } catch {
    return Response.json({ error: "All Overpass mirrors failed" }, { status: 502 });
  }
});
