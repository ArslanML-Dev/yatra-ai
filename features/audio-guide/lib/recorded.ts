// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { PHRASE_LANGUAGES } from "@/lib/i18n/languages";
import { voiceKind } from "@/lib/i18n/voice-language";
import keys from "./recorded-keys.json";
import { playRecording } from "./speak-text";
import { textKey } from "./text-key";

/**
 * Yatra's own voices: a woman and a man, each in English and Hindi (and
 * eight more Indian languages for navigation), recorded ahead of time (scripts/voice) and served as plain files. Nothing
 * here calls a speech service, so they work at any hour, for any number of
 * people. Texts without a recording go to the narrator in speak-text.ts.
 */
const recorded = new Set<string>(keys);

/** "en-f", "hi-m"...; null for a language without recordings. */
function voiceFor(lang: string): string | null {
  const base = lang.split("-")[0];
  return base === "en" || base === "hi" ? `${base}-${voiceKind.get() === "man" ? "m" : "f"}` : null;
}

/** The voice for navigation, which is recorded in more languages than the stories. Spoken Urdu
 * and Hindi give directions in the same words, so Urdu uses the Hindi recordings. */
function phraseVoice(lang: string): string | null {
  const base = lang.split("-")[0];
  if (base === "ur") return voiceFor("hi-IN");
  return PHRASE_LANGUAGES.includes(base) ? `${base}-${voiceKind.get() === "man" ? "m" : "f"}` : null;
}

/** Whether navigation has its own recorded voices in this language. */
export function hasPhrases(lang: string): boolean {
  return phraseVoice(lang) !== null;
}

/** The address of a text's recording, or null when it has none. */
export function recordingUrl(text: string, lang: string): string | null {
  const voice = voiceFor(lang);
  const key = textKey(text);
  return voice && recorded.has(key) ? `/voice/${voice}/${key}.mp3` : null;
}

const packs = new Map<string, Promise<Record<string, string> | null>>();
/** Longer than this and the turn has gone by: let the device speak instead. */
const PACK_WAIT_MS = 2500;

/** Fetches the navigation phrases for a language, once; null if unavailable. */
export function loadPhrases(lang: string): Promise<Record<string, string> | null> {
  const voice = phraseVoice(lang);
  if (!voice) return Promise.resolve(null);
  let pack = packs.get(voice);
  if (!pack) {
    pack = fetch(`/voice/nav-${voice}.json`)
      .then(async (res) => (res.ok ? ((await res.json()) as Record<string, string>) : null))
      .catch(() => null);
    packs.set(voice, pack);
    void pack.then((p) => p === null && packs.delete(voice));
  }
  return pack;
}

const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

/** Speaks phrases by id as one clip, without a gap. False when it couldn't, so the caller can use another voice. */
export async function speakPhrases(ids: string[], lang: string): Promise<boolean> {
  return playRecording(async () => {
    const pack = await Promise.race([loadPhrases(lang), new Promise<null>((done) => setTimeout(() => done(null), PACK_WAIT_MS))]);
    if (!pack || ids.some((id) => !pack[id])) return null;
    return new Blob(ids.map((id) => bytes(pack[id])), { type: "audio/mpeg" });
  });
}
