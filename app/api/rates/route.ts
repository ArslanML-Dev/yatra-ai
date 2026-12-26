// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { cached, cacheKey } from "@/lib/cache/shared-cache";
import { guardApiRequest } from "@/lib/security/api-guard";
import { api } from "@/lib/server/api";

const DAY = 24 * 60 * 60;

/** GET -> { date, rates }: what one rupee is worth in other currencies, from the European Central Bank's daily list (frankfurter.dev, no key). */
export const GET = api("rates", async (request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  try {
    const body = await cached(cacheKey("rates"), DAY / 2, async () => {
      const res = await fetch("https://api.frankfurter.dev/v1/latest?base=INR", { signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`rates ${res.status}`);
      const { date, rates } = (await res.json()) as { date?: unknown; rates?: Record<string, unknown> };
      const good = Object.entries(rates ?? {}).filter((r): r is [string, number] => /^[A-Z]{3}$/.test(r[0]) && typeof r[1] === "number" && r[1] > 0);
      if (typeof date !== "string" || good.length === 0) throw new Error("rates empty");
      return { date, rates: Object.fromEntries(good) };
    });
    return Response.json(body, { headers: { "Cache-Control": `public, max-age=3600, s-maxage=${DAY}, stale-while-revalidate=${DAY}` } });
  } catch {
    return Response.json({ error: "Rates unavailable" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
});
