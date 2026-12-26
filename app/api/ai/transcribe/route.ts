// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { generateJson, userKeyFrom, type JsonSchema } from "@/lib/ai/gemini";
import { guardApiRequest } from "@/lib/security/api-guard";
import { languageFor } from "@/lib/i18n/languages";

/** The mic records up to 20 seconds: 16 kHz mono WAV is 640 KB, 854 KB in base64. */
const MAX_AUDIO_BYTES = 1024 * 1024;
/** A spoken trip is a sentence or three; the trip box takes this many characters. */
const MAX_TEXT = 500;
const MIME = /^audio\/(webm|ogg|mp4|mpeg|wav|aac)(;.*)?$/;

const schema: JsonSchema = {
  type: "object",
  required: ["text"],
  properties: { text: { type: "string", description: "Exactly what was said, in the script it was spoken in. Empty if nothing was said." } },
};

/**
 * POST { audio (base64), mimeType, lang } -> { text }. The recording
 * behind every microphone on the site is transcribed by Gemini.
 * 503 when AI is off, so the mic says so instead of failing silently.
 */
export const POST = api("ai/transcribe", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: MAX_AUDIO_BYTES + 2048 });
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
    prompt: `Transcribe this short recording for a Lucknow travel app: a trip someone wants, a change to a trip, or a question about a place. ${hint} Return only the spoken words, all of them; do not answer them. If there is no speech, return an empty string.`,
    schema,
    userKey: userKeyFrom(request),
    media: { mimeType, data: audio },
    timeoutMs: 20_000,
  });
  if (!result.ok) return Response.json({ error: "Transcription unavailable" }, { status: result.reason === "no-key" ? 503 : 502 });
  return Response.json({ text: result.data.text.trim().slice(0, MAX_TEXT) });
});
