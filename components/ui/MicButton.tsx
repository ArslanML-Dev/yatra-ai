"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { stopSpeaking } from "@/features/audio-guide/lib/speak-text";
import { useVoiceInput } from "@/lib/hooks/use-voice-input";
import { languageFor } from "@/lib/i18n/languages";
import { useVoiceLanguage } from "@/lib/i18n/voice-language";
import { Icon } from "./Icon";

interface MicButtonProps {
  /** What speaking does here, e.g. "Ask by voice". */
  label: string;
  onText: (text: string) => void;
  className?: string;
}

/**
 * The one microphone button, the same everywhere on the site. It listens in
 * the language picked in the header, swells with your voice, and says what it
 * is doing in a small note under it.
 */
export function MicButton({ label, onText, className = "text-navy-900" }: MicButtonProps) {
  const lang = useVoiceLanguage();
  const { status, message, level, start, stop } = useVoiceInput(lang, onText);
  const on = status === "asking" || status === "listening";
  const language = languageFor(lang);
  const note =
    status === "asking" ? "Allow the microphone to speak" : status === "listening" ? `Listening in ${language.native}. Pause or tap to finish.` : status === "transcribing" ? "Writing down what you said…" : message;

  function listen() {
    // Don't record our own narrator.
    stopSpeaking();
    void start();
  }

  return (
    <span className="relative inline-flex shrink-0">
      <button
        type="button"
        onClick={on ? stop : listen}
        disabled={status === "transcribing"}
        aria-pressed={on}
        aria-label={on ? "Stop listening" : `${label}, in ${language.name}`}
        className={`flex h-12 w-12 items-center justify-center rounded-lg disabled:cursor-wait disabled:opacity-60 ${on ? "bg-red-700 text-white" : `${className} hover:bg-board hover:text-board-ink`}`}
        style={status === "listening" ? { boxShadow: `0 0 0 ${2 + level * 10}px rgb(185 28 28 / 0.3)` } : undefined}
      >
        <Icon name={on ? "stop" : "mic"} className="h-6 w-6" />
      </button>
      <span role="status" className={note ? "absolute right-0 top-full z-30 mt-3 w-64 rounded-lg bg-board-ink px-3 py-2 text-sm leading-snug text-white shadow-lift ring-1 ring-white/25" : "sr-only"}>
        {note}
      </span>
    </span>
  );
}
