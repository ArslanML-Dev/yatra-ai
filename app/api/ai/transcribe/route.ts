// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { generateJson, userKeyFrom, type JsonSchema } from "@/lib/ai/gemini";
import { guardApiRequest } from "@/lib/security/api-guard";
import { languageFor } from "@/lib/i18n/languages";

/** About 10 seconds of 16 kHz mono WAV (or compressed audio), base64-encoded. */
const MAX_AUDIO_BYTES = 512 * 1024;
const MIME = /^audio\/(webm|ogg|mp4|mpeg|wav|aac)(;.*)?$/;

const schema: JsonSchema = {
  type: "object",
  required: ["text"],
  properties: { text: { type: "string", description: "Exactly what was said, in the script it was spoken in. Empty if nothing was said." } },
};

/**
 * POST { audio (base64), mimeType, lang } -> { text }. Voice search for
 * browsers without built-in speech recognition (Firefox, Brave, the
 * Android app's WebView): the recording is transcribed by Gemini.
 * 503 when AI is off, so the mic says so instead of failing silently.
 */
export async function POST(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request, { maxBodyBytes: MAX_AUDIO_BYTES + 2048 });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { audio?: unknown; mimeType?: unknown; lang?: unknown } | null;
  const audio = typeof body?.audio === "string" ? body.audio : "";
  const mimeType = typeof body?.mimeType === "string" && MIME.test(body.mimeType) ? body.mimeType.split(";")[0] : "";
  if (!audio || !mimeType || audio.length > MAX_AUDIO_BYTES || !/^[A-Za-z0-9+/=]+$/.test(audio)) {
    return Response.json({ error: "Missing or invalid audio" }, { status: 400 });
  }
  const lang = languageFor(typeof body?.lang === "string" ? body.lang : null);
  const hint = `The speaker is probably using ${lang.name}${lang.code === "en-IN" ? " or Hindi" : ""}.`;
  const result = await generateJson<{ text: string }>({
    prompt: `Transcribe this short voice search for a Lucknow travel app. ${hint} Return only the spoken words; do not answer them.`,
    schema,
    userKey: userKeyFrom(request),
    media: { mimeType, data: audio },
    timeoutMs: 8000,
  });
  if (!result.ok) return Response.json({ error: "Transcription unavailable" }, { status: result.reason === "no-key" ? 503 : 502 });
  return Response.json({ text: result.data.text.trim().slice(0, 120) });
}
