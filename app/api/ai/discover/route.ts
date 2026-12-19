// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { PlaceCategory } from "@/types/place";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { userKeyFrom } from "@/lib/ai/gemini";
import { discover } from "@/lib/ai/discover";
import { guardApiRequest } from "@/lib/security/api-guard";

const CATEGORIES: PlaceCategory[] = ["heritage", "food", "shopping", "parks", "riverfront_evening", "culture"];

/** POST { category, vegOnly } -> { items }. 503 = show only curated data. */
export async function POST(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { category?: unknown; vegOnly?: unknown } | null;
  const category = CATEGORIES.find((c) => c === body?.category);
  if (!category) return Response.json({ error: "Unknown category" }, { status: 400 });
  const curated = await getPlaceProvider("lucknow").getPlacesByCategory("lucknow", category);
  const items = await discover(category, body?.vegOnly === true, curated.map((p) => p.name), userKeyFrom(request));
  return items ? Response.json({ items }) : Response.json({ error: "AI unavailable" }, { status: 503 });
}
