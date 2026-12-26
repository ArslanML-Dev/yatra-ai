// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { userKeyFrom } from "@/lib/ai/gemini";
import { localizeReply, translateText, translateUiStrings } from "@/lib/ai/localize";
import { LANGUAGE_CODES, languageFor } from "@/lib/i18n/languages";
import { guardApiRequest } from "@/lib/security/api-guard";

const MAX_LENGTH = 600;
const MAX_BATCH = 60;
const MAX_BATCH_CHARS = 5000;

/**
 * POST { text, sample } -> { text } in the sample's language, or
 * POST { text, lang } -> { text } in that language (for voices), or
 * POST { texts, lang } -> { texts } for site text, when the visitor opts in. 503 = keep English.
 */
export const POST = api("ai/localize", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { text?: unknown; texts?: unknown; sample?: unknown; lang?: unknown } | null;
  if (Array.isArray(body?.texts) && typeof body.lang === "string" && LANGUAGE_CODES.has(body.lang)) {
    const texts = body.texts.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, MAX_LENGTH));
    if (texts.length === 0 || texts.length > MAX_BATCH || texts.join("").length > MAX_BATCH_CHARS || texts.some((t) => !t)) {
      return Response.json({ error: "Bad batch" }, { status: 400 });
    }
    const translated = await translateUiStrings(texts, languageFor(body.lang).name, userKeyFrom(request));
    return translated ? Response.json({ texts: translated }) : Response.json({ error: "AI unavailable" }, { status: 503 });
  }
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, MAX_LENGTH) : "";
  if (text && typeof body?.lang === "string" && LANGUAGE_CODES.has(body.lang)) {
    const translated = await translateText(text, languageFor(body.lang).name, userKeyFrom(request));
    return translated ? Response.json({ text: translated }) : Response.json({ error: "AI unavailable" }, { status: 503 });
  }
  const sample = typeof body?.sample === "string" ? body.sample.trim().slice(0, MAX_LENGTH) : "";
  if (!text || !sample) return Response.json({ error: "Missing text or sample" }, { status: 400 });
  const localized = await localizeReply(text, sample, userKeyFrom(request));
  return localized ? Response.json({ text: localized }) : Response.json({ error: "AI unavailable" }, { status: 503 });
});
