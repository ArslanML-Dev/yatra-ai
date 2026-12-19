// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { userKeyFrom } from "@/lib/ai/gemini";
import { localizeReply, translateText } from "@/lib/ai/localize";
import { LANGUAGE_CODES, languageFor } from "@/lib/i18n/languages";
import { guardApiRequest } from "@/lib/security/api-guard";

const MAX_LENGTH = 600;

/**
 * POST { text, sample } -> { text } in the sample's language, or
 * POST { text, lang } -> { text } in that language (for voices). 503 = keep English.
 */
export async function POST(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { text?: unknown; sample?: unknown; lang?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, MAX_LENGTH) : "";
  if (text && typeof body?.lang === "string" && LANGUAGE_CODES.has(body.lang)) {
    const translated = await translateText(text, languageFor(body.lang).name, userKeyFrom(request));
    return translated ? Response.json({ text: translated }) : Response.json({ error: "AI unavailable" }, { status: 503 });
  }
  const sample = typeof body?.sample === "string" ? body.sample.trim().slice(0, MAX_LENGTH) : "";
  if (!text || !sample) return Response.json({ error: "Missing text or sample" }, { status: 400 });
  const localized = await localizeReply(text, sample, userKeyFrom(request));
  return localized ? Response.json({ text: localized }) : Response.json({ error: "AI unavailable" }, { status: 503 });
}
