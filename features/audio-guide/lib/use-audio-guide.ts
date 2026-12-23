"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { pauseSpeaking, primeSpeech, resumeSpeaking, speakText, stopSpeaking } from "./speak-text";
import { speakLocalized } from "./speak-localized";

export type AudioStatus = "idle" | "preparing" | "playing" | "paused";

const canSpeak = () => typeof window !== "undefined" && (typeof Audio !== "undefined" || "speechSynthesis" in window);
const noChange = () => () => {};

/** Reads text aloud with Yatra's narrator, or the device's own voice when offline. */
export function useAudioGuide() {
  const supported = useSyncExternalStore(noChange, canSpeak, () => false);
  const [status, setStatus] = useState<AudioStatus>("idle");
  // True when the last reading stopped on a synthesis error (e.g. a network
  // voice while offline), so the UI can say so instead of going quiet.
  const [failed, setFailed] = useState(false);
  // Each play gets a run id, so a finished or failed older run can't
  // overwrite the state of a newer one.
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    stopSpeaking();
    setStatus("idle");
  }, []);

  /** With `english`, a language no voice can read falls back to the English text. */
  const play = useCallback((text: string, lang: string, english?: string) => {
    const id = ++run.current;
    // Inside the tap: unlock audio so the narrator can play after its fetch.
    primeSpeech();
    setFailed(false);
    setStatus("preparing");
    const onStart = () => {
      if (run.current === id) setStatus((now) => (now === "preparing" ? "playing" : now));
    };
    const speaking = english && !lang.startsWith("en") ? speakLocalized(english, lang, text, { onStart }) : speakText(text, lang, { onStart });
    void speaking.then((result) => {
      if (run.current !== id) return;
      setStatus("idle");
      if (result === "failed") setFailed(true);
    });
  }, []);

  const pause = useCallback(() => {
    pauseSpeaking();
    setStatus("paused");
  }, []);

  const resume = useCallback(() => {
    resumeSpeaking();
    setStatus("playing");
  }, []);

  // Stop speaking when the component goes away (e.g. leaving the page).
  useEffect(() => () => {
    run.current += 1;
    stopSpeaking();
  }, []);

  return { supported, status, failed, play, pause, resume, stop };
}
