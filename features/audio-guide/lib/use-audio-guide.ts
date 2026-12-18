"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { pickVoice, splitForSpeech } from "./speech";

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

// Chromium keeps the paused flag across cancel(), so the next speak() would
// stay silent after Pause -> Stop; resume first, then cancel.
function cancelAll() {
  const s = synth();
  if (!s) return;
  s.resume();
  s.cancel();
}

/** Reads text aloud with the browser's speech synthesis (no server, works offline). */
export function useAudioGuide() {
  const supported = useSyncExternalStore(subscribeVoices, () => synth() !== null, () => false);
  const voices = useSyncExternalStore(subscribeVoices, getVoices, () => noVoices);
  const [status, setStatus] = useState<AudioStatus>("idle");
  // True when the last reading stopped on a synthesis error (e.g. a network
  // voice while offline), so the UI can say so instead of going quiet.
  const [failed, setFailed] = useState(false);
  // Chromium can garbage-collect an utterance nothing references, and then
  // its onend never fires; keep the one being spoken.
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  // Each play gets a run id; callbacks from a cancelled run are ignored
  // (Chromium fires onend/onerror for utterances dropped by cancel()).
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    cancelAll();
    current.current = null;
    setStatus("idle");
  }, []);

  const play = useCallback(
    (text: string, lang: string) => {
      const s = synth();
      if (!s) return;
      cancelAll();
      setFailed(false);
      const id = ++run.current;
      const chunks = splitForSpeech(text);
      const voice = pickVoice(voices, lang);
      const speakFrom = (i: number) => {
        if (run.current !== id) return;
        if (i >= chunks.length) {
          current.current = null;
          return setStatus("idle");
        }
        const u = new SpeechSynthesisUtterance(chunks[i]);
        current.current = u;
        u.lang = lang;
        if (voice) u.voice = voice;
        u.onend = () => speakFrom(i + 1);
        u.onerror = (e) => {
          if (run.current !== id) return;
          current.current = null;
          setStatus("idle");
          // "interrupted"/"canceled" come from our own stop or a new play.
          if (e.error !== "interrupted" && e.error !== "canceled") setFailed(true);
        };
        s.speak(u);
      };
      setStatus("playing");
      speakFrom(0);
    },
    [voices],
  );

  const pause = useCallback(() => {
    synth()?.pause();
    setStatus("paused");
  }, []);

  const resume = useCallback(() => {
    synth()?.resume();
    setStatus("playing");
  }, []);

  // Stop speaking when the component goes away (e.g. leaving the page).
  useEffect(() => () => {
    run.current += 1;
    cancelAll();
  }, []);

  const hasVoice = (lang: string) => pickVoice(voices, lang) !== null;

  return { supported, status, failed, play, pause, resume, stop, hasVoice, voicesLoaded: voices.length > 0 };
}
