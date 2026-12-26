// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { sanitizeSearchQuery } from "@/lib/security/input";
import { searchCityByKind, searchCityByName, searchIndiaByName } from "@/lib/providers/city-search";
import { meaningfulWords } from "@/features/search/spelling";
import { topicFor } from "@/features/search/topics";

const CACHE = { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" };

/**
 * GET ?q=petrol pump -> { topic, results }: places anywhere in Lucknow that
 * the guide itself doesn't have. Cached at the CDN for a day.
 * GET ?in=india&q=... also looks across the country, for the route map.
 */
export const GET = api("search", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const params = new URL(request.url).searchParams;
  const query = meaningfulWords(sanitizeSearchQuery(params.get("q") ?? "")).join(" ");
  if (query.length < 3) return Response.json({ topic: null, results: [] });
  const topic = topicFor(query);
  try {
    if (params.get("in") === "india") {
      const [city, india] = await Promise.allSettled([searchCityByName(query, 3), searchIndiaByName(query)]);
      if (city.status === "rejected" && india.status === "rejected") throw city.reason;
      const near = city.status === "fulfilled" ? city.value : [];
      const far = (india.status === "fulfilled" ? india.value : []).filter((f) => !near.some((n) => n.name === f.name && Math.abs(n.lat - f.lat) + Math.abs(n.lng - f.lng) < 0.02));
      return Response.json({ topic: null, results: [...near, ...far] }, { headers: CACHE });
    }
    const byKind = topic ? await searchCityByKind(topic.tag) : [];
    const results = byKind.length ? byKind : await searchCityByName(query);
    return Response.json(
      { topic: byKind.length ? topic!.title : null, results },
      { headers: CACHE },
    );
  } catch {
    return Response.json({ error: "Map search unavailable" }, { status: 502 });
  }
});
