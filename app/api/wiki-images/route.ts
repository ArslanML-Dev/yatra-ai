// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { wikipediaPages } from "@/lib/ai/discover";
import { guardApiRequest } from "@/lib/security/api-guard";

const MAX_TITLES = 20;

/**
 * GET ?t=Kulfi|Jalebi -> { images: { "Kulfi": "https://upload.wikimedia.org/..." } }
 * Free-licensed lead photos of Wikipedia articles, for dish and transport
 * thumbnails. Cached at the CDN for a week, so a crowd of visitors costs
 * Wikipedia one request per list, not one per visitor.
 */
export async function GET(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request);
  if (blocked) return blocked;
  const raw = new URL(request.url).searchParams.get("t") ?? "";
  const titles = [...new Set(raw.split("|").map((t) => t.trim().slice(0, 80)).filter(Boolean))].slice(0, MAX_TITLES);
  if (!titles.length) return Response.json({ images: {} });
  const pages = await wikipediaPages(titles);
  const images: Record<string, string> = {};
  for (const [t, page] of pages) if (page.image) images[t] = page.image;
  return Response.json(
    { images },
    { headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800" } },
  );
}
