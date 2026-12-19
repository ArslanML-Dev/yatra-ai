// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { createHash } from "node:crypto";
import { env } from "@/config/env";
import { guardApiRequest } from "@/lib/security/api-guard";
import { LANGUAGE_CODES, languageFor } from "@/lib/i18n/languages";

/**
 * POST { text, lang } -> audio/wav. A studio-quality narrator voice for the
 * audio guide, from Gemini's text-to-speech model, using the same free-tier
 * key as the rest of the AI features. 503 when no key is set, so the client
 * falls back to the browser's own voice.
 */

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts";
/** A warm, clear documentary-style narrator. */
const VOICE = "Charon";
const MAX_CHARS = 1200;
const SAMPLE_RATE = 24000;
const CACHE_MAX = 60;
const cache = new Map<string, Buffer>();

/** Wraps raw 16-bit mono PCM in a WAV header so any browser can play it. */
export function pcmToWav(pcm: Buffer, sampleRate = SAMPLE_RATE): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function wav(body: Buffer): Response {
  return new Response(new Uint8Array(body), {
    headers: { "Content-Type": "audio/wav", "Cache-Control": "public, max-age=86400" },
  });
}

export async function POST(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request, { maxBodyBytes: 8 * 1024 });
  if (blocked) return blocked;
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return Response.json({ error: "Narrator voice not configured" }, { status: 503 });

  let text = "";
  let lang = "en-IN";
  try {
    const body = (await request.json()) as { text?: unknown; lang?: unknown };
    text = typeof body.text === "string" ? body.text.trim().slice(0, MAX_CHARS) : "";
    lang = typeof body.lang === "string" && LANGUAGE_CODES.has(body.lang) ? body.lang : "en-IN";
  } catch {
    // handled below
  }
  if (!text) return Response.json({ error: "No text" }, { status: 400 });

  const key = createHash("sha256").update(`${lang}|${text}`).digest("hex");
  const hit = cache.get(key);
  if (hit) return wav(hit);

  const style = `Read this in clear, warm ${languageFor(lang).name}, like a calm documentary narrator, at an easy pace:`;
  const model = process.env.GEMINI_TTS_MODEL || DEFAULT_TTS_MODEL;
  try {
    const res = await fetch(`${BASE_URL}/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${style}\n\n${text}` }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
        },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.warn(`[tts] HTTP ${res.status}`);
      return Response.json({ error: "Narrator voice unavailable" }, { status: 502 });
    }
    const body = (await res.json()) as {
      candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[];
    };
    const data = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;
    if (!data) return Response.json({ error: "No audio" }, { status: 502 });
    const out = pcmToWav(Buffer.from(data, "base64"));
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
    cache.set(key, out);
    return wav(out);
  } catch {
    return Response.json({ error: "Narrator voice unavailable" }, { status: 502 });
  }
}
