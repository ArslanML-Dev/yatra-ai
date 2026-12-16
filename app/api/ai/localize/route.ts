// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { userKeyFrom } from "@/lib/ai/gemini";
import { localizeReply } from "@/lib/ai/localize";
import { guardApiRequest } from "@/lib/security/api-guard";

const MAX_LENGTH = 600;

/** POST { text, sample } -> { text } in the sample's language. 503 = keep English. */
export async function POST(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { text?: unknown; sample?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, MAX_LENGTH) : "";
  const sample = typeof body?.sample === "string" ? body.sample.trim().slice(0, MAX_LENGTH) : "";
  if (!text || !sample) return Response.json({ error: "Missing text or sample" }, { status: 400 });
  const localized = await localizeReply(text, sample, userKeyFrom(request));
  return localized ? Response.json({ text: localized }) : Response.json({ error: "AI unavailable" }, { status: 503 });
}
