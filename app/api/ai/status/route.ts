import { geminiStatus } from "@/lib/ai/gemini";

/**
 * GET -> { enabled, model }. Lets the UI show whether answers come from
 * Gemini or the rule-based fallback. Never exposes the key itself.
 */
export function GET(): Response {
  return Response.json(geminiStatus(), { headers: { "Cache-Control": "public, max-age=60" } });
}
