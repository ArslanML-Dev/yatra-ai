// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { useSyncExternalStore } from "react";
import { createLocalStore } from "@/lib/utils/local-store";
import { LANGUAGE_CODES, hasTwoVoices } from "./languages";

/**
 * The visitor's voice language, chosen once in the header. Every voice in
 * the app (place stories, the 3D tour guide, turn-by-turn navigation) reads
 * it. Site text stays in English. Saved on the device.
 */
export const voiceLanguage = createLocalStore<string>(
  "yatra-voice-lang",
  (raw) => (typeof raw === "string" && LANGUAGE_CODES.has(raw) ? raw : "en-IN"),
  "en-IN",
);

export type VoiceKind = "woman" | "man";

/** Who reads aloud, where a language has both. Saved on the device. */
export const voiceKind = createLocalStore<VoiceKind>("yatra-voice-kind", (raw) => (raw === "man" ? "man" : "woman"), "woman");

/** Who reads `lang`: the visitor's choice, or the one voice the language has. */
export function voiceKindFor(lang: string): VoiceKind {
  return hasTwoVoices(lang) ? voiceKind.get() : "woman";
}

export function useVoiceKind(): VoiceKind {
  return useSyncExternalStore(voiceKind.subscribe, voiceKind.get, voiceKind.getServer);
}

/** The chosen voice language (a BCP 47 code such as "hi-IN"). */
export function useVoiceLanguage(): string {
  return useSyncExternalStore(voiceLanguage.subscribe, voiceLanguage.get, voiceLanguage.getServer);
}

/** Fired when a voice had to fall back to English; the header shows a note. */
export const VOICE_FALLBACK_EVENT = "yatra:voice-fallback";
