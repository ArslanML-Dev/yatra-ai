"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { pickVoice } from "./speech";
import { pauseSpeaking, primeSpeech, resumeSpeaking, speakText, stopSpeaking } from "./speak-text";
import { speakLocalized } from "./speak-localized";

export type AudioStatus = "idle" | "playing" | "paused";

const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

// Voices load asynchronously in Chromium; re-read them on "voiceschanged".
function subscribeVoices(onChange: () => void) {
  const s = synth();
  s?.addEventListener("voiceschanged", onChange);
  return () => s?.removeEventListener("voiceschanged", onChange);
}
let voiceCache: SpeechSynthesisVoice[] = [];
function getVoices() {
  const next = synth()?.getVoices() ?? [];
  // Same array identity unless the list changed, as useSyncExternalStore needs.
  if (next.length !== voiceCache.length) voiceCache = next;
  return voiceCache;
}
const noVoices: SpeechSynthesisVoice[] = [];

/** Reads text aloud with the browser's speech synthesis (no server, works offline). */
export function useAudioGuide() {
  const supported = useSyncExternalStore(subscribeVoices, () => synth() !== null, () => false);
  const voices = useSyncExternalStore(subscribeVoices, getVoices, () => noVoices);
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
    setStatus("playing");
    const speaking = english && !lang.startsWith("en") ? speakLocalized(english, lang, text) : speakText(text, lang);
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

  const hasVoice = (lang: string) => pickVoice(voices, lang) !== null;

  return { supported, status, failed, play, pause, resume, stop, hasVoice, voicesLoaded: voices.length > 0 };
}
