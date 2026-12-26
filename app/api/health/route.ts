// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { env } from "@/config/env";
import { hasRedis } from "@/lib/cache/shared-cache";
import { rpc } from "@/lib/db/preferences-db";
import { api } from "@/lib/server/api";

/**
 * GET -> is Yatra itself working, for the uptime check in
 * .github/workflows/watch.yml. Kept for 30 seconds at the CDN, so asking often
 * never reaches the database more than twice a minute. The site works without
 * the database or AI, so only the word changes, not the status.
 */
export const GET = api("health", async () => {
  // Asks for a device that doesn't exist: a real round trip that reads nothing.
  const database = await rpc("get_preferences", { p_device_id: "00000000-0000-4000-8000-000000000000" }, 3000)
    .then((r) => (r.ok ? "up" : "down"))
    .catch(() => "down");
  return Response.json(
    { ok: true, database, ai: env.GEMINI_API_KEY ? "on" : "off", sharedCache: hasRedis() ? "on" : "off", version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local" },
    { headers: { "Cache-Control": "public, s-maxage=30" } },
  );
});
