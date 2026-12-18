"use client";

import { useEffect } from "react";
import { useAudioGuide } from "@/features/audio-guide/lib/use-audio-guide";

const LANG = { en: "en-IN", hi: "hi-IN" } as const;
const btn =
  "rounded-full border border-navy-900/20 px-4 py-2 text-sm font-medium text-navy-900 transition-colors hover:bg-sandstone-100";

/** Listen / Pause / Resume / Stop for a story, using the device's own voices. */
export function AudioGuideControls({ text, lang }: { text: string; lang: "en" | "hi" }) {
  const { supported, status, failed, play, pause, resume, stop, hasVoice, voicesLoaded } = useAudioGuide();

  // Switching language (or story text) stops the current reading.
  useEffect(() => stop, [text, lang, stop]);

  if (!supported) {
    return <p className="mt-3 text-xs text-ink-soft">Audio guide isn&rsquo;t supported in this browser.</p>;
  }

  return (
    <div className="mt-3">
      <div role="group" aria-label="Audio guide" className="flex flex-wrap gap-2">
        {status === "idle" && (
          <button type="button" className={btn} onClick={() => play(text, LANG[lang])}>
            ▶ Listen
          </button>
        )}
        {status === "playing" && (
          <button type="button" className={btn} onClick={pause}>
            ❚❚ Pause
          </button>
        )}
        {status === "paused" && (
          <button type="button" className={btn} onClick={resume}>
            ▶ Resume
          </button>
        )}
        {status !== "idle" && (
          <button type="button" className={btn} onClick={stop}>
            ■ Stop
          </button>
        )}
      </div>
      {failed && (
        <p role="status" className="mt-2 text-xs text-ink-soft">
          The device couldn&rsquo;t read this aloud. Its voice may need a connection; try again online.
        </p>
      )}
      {voicesLoaded && !hasVoice(LANG[lang]) && (
        <p className="mt-2 text-xs text-ink-soft">
          {lang === "hi" ? "No Hindi voice on this device" : "No English voice on this device"}; the browser&rsquo;s default voice
          will read it.
        </p>
      )}
    </div>
  );
}
