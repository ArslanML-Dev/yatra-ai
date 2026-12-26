// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { userKeyFrom } from "@/lib/ai/gemini";
import { understandTrip } from "@/lib/ai/understand-trip";
import { guardApiRequest } from "@/lib/security/api-guard";

const MAX_TEXT_LENGTH = 1000;

/** POST { text } -> { hints } for the planner's taps. 503 = use the on-device reading. */
export const POST = api("ai/understand", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, MAX_TEXT_LENGTH) : "";
  if (!text) return Response.json({ error: "Missing text" }, { status: 400 });
  const hints = await understandTrip(text, userKeyFrom(request));
  return hints ? Response.json({ hints }) : Response.json({ error: "AI unavailable" }, { status: 503 });
});
