// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { guardApiRequest } from "@/lib/security/api-guard";
import { sanitizeSearchQuery } from "@/lib/security/input";
import { searchCityByKind, searchCityByName } from "@/lib/providers/city-search";
import { meaningfulWords } from "@/features/search/spelling";
import { topicFor } from "@/features/search/topics";

/**
 * GET ?q=petrol pump -> { topic, results }: places anywhere in Lucknow that
 * the guide itself doesn't have. Cached at the CDN for a day.
 */
export async function GET(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request);
  if (blocked) return blocked;
  const query = meaningfulWords(sanitizeSearchQuery(new URL(request.url).searchParams.get("q") ?? "")).join(" ");
  if (query.length < 3) return Response.json({ topic: null, results: [] });
  const topic = topicFor(query);
  try {
    const byKind = topic ? await searchCityByKind(topic.tag) : [];
    const results = byKind.length ? byKind : await searchCityByName(query);
    return Response.json(
      { topic: byKind.length ? topic!.title : null, results },
      { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch {
    return Response.json({ error: "Map search unavailable" }, { status: 502 });
  }
}
