"use client";

import { useEffect, useState } from "react";
import { LANGUAGES } from "@/lib/i18n/languages";
import { VOICE_FALLBACK_EVENT, useVoiceLanguage, voiceLanguage } from "@/lib/i18n/voice-language";

/**
 * Header picker for the voice language. Site text stays in English; place
 * stories, the 3D tour guide and navigation speak in the chosen language.
 * Shows a short note when a voice had to fall back to English.
 */
export function LanguagePicker() {
  const lang = useVoiceLanguage();
  const [fallback, setFallback] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onFallback = (e: Event) => {
      setFallback((e as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setFallback(null), 6000);
    };
    window.addEventListener(VOICE_FALLBACK_EVENT, onFallback);
    return () => {
      window.removeEventListener(VOICE_FALLBACK_EVENT, onFallback);
      clearTimeout(timer);
    };
  }, []);

  const short = lang.split("-")[0].toUpperCase();

  return (
    <div className="relative">
      <label
        className="relative flex h-11 min-w-11 items-center justify-center gap-1 rounded-full px-2 text-sm font-semibold text-navy-900 transition-colors focus-within:ring-2 focus-within:ring-saffron-500 hover:bg-sandstone-100"
        title="Voice language"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
          <path d="M11 5v3a3 3 0 0 0 6 0V5a3 3 0 0 0-6 0Z" />
          <path d="M8 9a6 6 0 0 0 12 0M14 15v4M4 7h3M4 11h3" />
        </svg>
        <span aria-hidden="true" className="hidden min-[400px]:inline">{short}</span>
        <span className="sr-only">Voice language</span>
        <select
          value={lang}
          onChange={(e) => voiceLanguage.set(e.target.value)}
          className="absolute inset-0 cursor-pointer appearance-none opacity-0"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code} lang={l.code}>
              {l.native}
              {l.native !== l.name ? ` · ${l.name}` : ""}
            </option>
          ))}
        </select>
      </label>
      {fallback && (
        <p role="status" className="absolute right-0 top-12 z-10 w-56 rounded-xl bg-navy-900 px-3 py-2 text-xs text-ivory shadow-lg">
          No {fallback} voice is available right now, so this is read in English.
        </p>
      )}
    </div>
  );
}
