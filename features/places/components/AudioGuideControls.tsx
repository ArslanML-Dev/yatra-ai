"use client";

import { useEffect } from "react";
import { Icon } from "@/components/ui/Icon";
import { useAudioGuide } from "@/features/audio-guide/lib/use-audio-guide";
import { warmRecording } from "@/features/audio-guide/lib/speak-text";
import { useVoiceKind } from "@/lib/i18n/voice-language";
import { LANGUAGES } from "@/lib/i18n/languages";

/** "hi" -> "hi-IN": the speech code for a short language tag. */
function speechCode(lang: string): string {
  return LANGUAGES.find((l) => l.code.startsWith(`${lang}-`))?.code ?? lang;
}
const btn =
  "flex min-h-11 items-center gap-2 rounded-xl border border-navy-900/20 px-4 text-sm font-semibold text-navy-900 transition-colors hover:bg-sandstone-100";

/** Listen / Pause / Resume / Stop for a story, read by Yatra's narrator. */
export function AudioGuideControls({ text, lang, english }: { text: string; lang: string; english?: string }) {
  const { supported, status, failed, play, pause, resume, stop } = useAudioGuide();

  const kind = useVoiceKind();
  useEffect(() => warmRecording(text, speechCode(lang)), [text, lang, kind]);

  // Switching language (or story text) stops the current reading.
  useEffect(() => stop, [text, lang, stop]);

  if (!supported) {
    return <p className="mt-3 text-xs text-ink-soft">Audio guide isn&rsquo;t supported in this browser.</p>;
  }

  return (
    <div className="mt-3">
      <div role="group" aria-label="Audio guide" className="flex flex-wrap gap-2">
        {status === "idle" && (
          <button type="button" className={btn} onClick={() => play(text, speechCode(lang), english)}>
            <Icon name="play" /> Listen
          </button>
        )}
        {status === "preparing" && (
          <p role="status" className="flex min-h-11 items-center text-sm text-ink-soft">Getting the narrator ready…</p>
        )}
        {status === "playing" && (
          <button type="button" className={btn} onClick={pause}>
            <Icon name="pause" /> Pause
          </button>
        )}
        {status === "paused" && (
          <button type="button" className={btn} onClick={resume}>
            <Icon name="play" /> Resume
          </button>
        )}
        {status !== "idle" && (
          <button type="button" className={btn} onClick={stop}>
            <Icon name="stop" /> Stop
          </button>
        )}
      </div>
      {failed && (
        <p role="status" className="mt-2 text-xs text-ink-soft">
          This couldn&rsquo;t be read aloud just now. Check your connection and try again.
        </p>
      )}
    </div>
  );
}
