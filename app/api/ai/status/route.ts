import { api } from "@/lib/server/api";
import { geminiStatus } from "@/lib/ai/gemini";

/**
 * GET -> { enabled, model }. Lets the UI show whether answers come from
 * Gemini or the rule-based fallback. Never exposes the key itself.
 */
export const GET = api("ai/status", () => {
  return Response.json(geminiStatus(), { headers: { "Cache-Control": "public, max-age=60" } });
});
