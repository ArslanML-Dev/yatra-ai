// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { createHash } from "node:crypto";
import { env } from "@/config/env";
import { synthesize, ttsBody } from "@/lib/ai/tts";
import { guardApiRequest } from "@/lib/security/api-guard";
import { takeSharedSlot } from "@/lib/security/shared-limit";
import { LANGUAGE_CODES, languageFor } from "@/lib/i18n/languages";

/**
 * GET ?lang=hi-IN&text=...[&voice=man] -> audio/wav: Yatra's narrator, a woman
 * unless a man is asked for, from Gemini's text-to-speech models on the same
 * key as the other AI features. GET, so Vercel's CDN keeps each clip and a
 * story is generated once, not once per listener. 503 when no key is set, so
 * the client falls back to the device's own voice.
 */

/** Fast model first; the larger one steps in when it is busy or retired. */
const TTS_MODELS = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"];
const MAX_CHARS = 600;
const CACHE_MAX = 60;
/** Recordings a minute for everyone together, so one caller can't use up the AI allowance. */
const MAX_PER_MINUTE = 100;
const cache = new Map<string, Buffer>();

export const maxDuration = 60;

function wav(body: Buffer): Response {
  return new Response(new Uint8Array(body), {
    headers: { "Content-Type": "audio/wav", "Cache-Control": "public, max-age=604800, s-maxage=31536000, immutable" },
  });
}

export const GET = api("ai/tts", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const fail = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return fail(503, "Narrator voice not configured");

  const query = new URL(request.url).searchParams;
  const text = (query.get("text") ?? "").trim();
  const lang = query.get("lang") ?? "en-IN";
  if (!text || text.length > MAX_CHARS || !LANGUAGE_CODES.has(lang)) return fail(400, "Bad text or language");

  const kind = query.get("voice") === "man" ? "man" : "woman";
  const key = createHash("sha256").update(`${kind}|${lang}|${text}`).digest("hex");
  const hit = cache.get(key);
  if (hit) return wav(hit);

  if ((await takeSharedSlot("tts-all", "*", MAX_PER_MINUTE)) > 0) return fail(429, "Narrator is busy");

  const name = languageFor(lang).name;
  const models = process.env.GEMINI_TTS_MODEL ? [process.env.GEMINI_TTS_MODEL, ...TTS_MODELS] : TTS_MODELS;
  let last = 502;
  for (const model of models) {
    try {
      let out = await synthesize(model, ttsBody(text, name, false, kind), apiKey);
      if (out === 400) out = await synthesize(model, ttsBody(text, name, true, kind), apiKey);
      if (typeof out !== "number") {
        if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
        cache.set(key, out);
        return wav(out);
      }
      last = out;
      console.warn(`[tts] ${model} HTTP ${out}`);
    } catch {
      // Two slow attempts would outlive the function, so a timeout ends it.
      console.warn(`[tts] ${model} timed out`);
      break;
    }
  }
  return fail(last === 429 ? 429 : 502, "Narrator voice unavailable");
});
