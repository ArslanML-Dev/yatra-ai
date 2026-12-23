// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { languageFor } from "@/lib/i18n/languages";
import { VOICE_FALLBACK_EVENT } from "@/lib/i18n/voice-language";
import { speakText, speechRun, stopSpeaking, type SpeakResult } from "./speak-text";

const translations = new Map<string, Promise<string | null>>();

/** English text in `lang` through Gemini (cached); null when the AI is unavailable. */
export function translateForVoice(text: string, lang: string): Promise<string | null> {
  const key = `${lang}|${text}`;
  let pending = translations.get(key);
  if (!pending) {
    pending = fetch("/api/ai/localize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
      signal: AbortSignal.timeout(8000),
    })
      .then(async (res) => (res.ok ? ((await res.json()) as { text?: string }).text ?? null : null))
      .catch(() => null);
    translations.set(key, pending);
    void pending.then((t) => t === null && translations.delete(key));
  }
  return pending;
}

function noteFallback(lang: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(VOICE_FALLBACK_EVENT, { detail: languageFor(lang).name }));
}

/**
 * Speaks `english` in the chosen language: `localized` text when given, else
 * a Gemini translation. Yatra's narrator reads it (the device voice for
 * `quick` prompts); when neither can speak the language, it reads the
 * English with a note.
 */
export async function speakLocalized(
  english: string,
  lang: string,
  localized?: string | null,
  opts: { quick?: boolean; onStart?: () => void } = {},
): Promise<SpeakResult> {
  if (lang.startsWith("en")) return speakText(english, "en-IN", opts);
  stopSpeaking();
  const run = speechRun();
  const text = localized ?? (await translateForVoice(english, lang));
  if (run !== speechRun()) return "stopped";
  if (text) {
    const result = await speakText(text, lang, { ...opts, strict: true });
    if (result !== "novoice") return result;
  }
  noteFallback(lang);
  return speakText(english, "en-IN", opts);
}
