// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** Gemini text-to-speech, server side: request format, WAV handling and one call. */

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
/** The narrators. Changing one changes that voice in every language. */
const VOICES = { woman: "Kore", man: "Charon" };
const ATTEMPT_MS = 25_000;
const SAMPLE_RATE = 24000;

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

/** What the model is asked to read, in the current request format or the older one. */
export function ttsBody(text: string, languageName: string, legacy = false, kind: keyof typeof VOICES = "woman"): object {
  // Kept short and without a person in it: a longer style makes the voice drift away from the chosen one.
  const style = "Warm and calm, at an easy pace.";
  return legacy
    ? {
        contents: [{ role: "user", parts: [{ text: `Read this in ${languageName}. ${style}\n\n${text}` }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES[kind] } } } },
      }
    : {
        contents: [{ role: "user", parts: [{ text, speech_metadata: { style } }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { voice: VOICES[kind] } } },
      };
}

/** The model may answer with a finished WAV or with raw samples; browsers need a WAV. */
export function asWav(audio: Buffer): Buffer {
  return audio.subarray(0, 4).toString("latin1") === "RIFF" ? audio : pcmToWav(audio);
}

/** One call to one model: the audio, or the HTTP status that stopped it. */
export async function synthesize(model: string, body: object, apiKey: string): Promise<Buffer | number> {
  const res = await fetch(`${BASE_URL}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(ATTEMPT_MS),
  });
  if (!res.ok) return res.status;
  const reply = (await res.json()) as { candidates?: { content?: { parts?: { inlineData?: { data?: string } }[] } }[] };
  const data = reply.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;
  return data ? asWav(Buffer.from(data, "base64")) : 502;
}
