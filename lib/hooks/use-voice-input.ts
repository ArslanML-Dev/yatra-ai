"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useCallback, useEffect, useRef, useState } from "react";
import { base64 } from "@/lib/voice/base64";
import { LiveWords } from "@/lib/voice/live-words";
import { VoiceActivity } from "@/lib/voice/voice-activity";
import { toWav } from "@/lib/voice/wav";

export type VoiceStatus = "idle" | "asking" | "listening" | "transcribing" | "error";

/** Longest recording. The mic stops sooner, after a pause. */
const RECORD_MAX_MS = 20_000;
const SAMPLE_MS = 100;
/** The boxes take this many characters. */
const MAX_TEXT = 500;

const MESSAGE = {
  denied: "The microphone is blocked. Allow it for this site in your browser settings, then tap again.",
  missing: "No microphone found on this device.",
  busy: "Another app is using the microphone. Close it and tap again.",
  silent: "I couldn't hear anything. Check the mic isn't muted, then tap again.",
  offline: "You're offline. Voice needs the internet, so type it instead.",
  limit: "Too many voice tries in a minute. Wait a little, or type it.",
  unclear: "I couldn't make that out. Tap to try again, or type it.",
  unsupported: "This browser can't use the microphone. Type it instead.",
} as const;

type Failure = keyof typeof MESSAGE;

/** What getUserMedia's error names mean for the person holding the phone. */
export function micFailure(errorName: string): Failure {
  if (errorName === "NotFoundError" || errorName === "OverconstrainedError") return "missing";
  if (errorName === "NotReadableError" || errorName === "AbortError") return "busy";
  return "denied";
}

function audioContext(): AudioContext | null {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  try {
    return Ctx ? new Ctx() : null;
  } catch {
    return null;
  }
}

async function transcribe(audio: Blob, lang: string): Promise<{ text: string } | { failure: Failure }> {
  if (!navigator.onLine) return { failure: "offline" };
  try {
    const res = await fetch("/api/ai/transcribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audio: base64(new Uint8Array(await audio.arrayBuffer())), mimeType: audio.type, lang }),
      signal: AbortSignal.timeout(25_000),
    });
    if (res.status === 429) return { failure: "limit" };
    const text = res.ok ? ((await res.json()) as { text?: string }).text?.trim() : "";
    return text ? { text } : { failure: "unclear" };
  } catch {
    return { failure: navigator.onLine ? "unclear" : "offline" };
  }
}

/** One recording from tap to text: everything that has to be shut down after it. */
interface Session {
  cancelled: boolean;
  ctx: AudioContext | null;
  stream?: MediaStream;
  recorder?: MediaRecorder;
  live?: LiveWords;
  timers: ReturnType<typeof setTimeout>[];
}

function release(session: Session) {
  session.timers.forEach(clearTimeout);
  session.stream?.getTracks().forEach((t) => t.stop());
  session.live?.close();
  if (session.ctx && session.ctx.state !== "closed") void session.ctx.close();
}

/**
 * Tap, speak, and the words appear as you say them: `onText` gets the whole
 * sentence so far, again and again. Every browser uses Gemini's live
 * transcription, because built-in recognition is missing or silently deaf in
 * several browsers (Brave, for one). A recording runs alongside, and is
 * transcribed at the end if live words fail. It stops by itself after a pause,
 * on a second tap, or when the page is left.
 */
export function useVoiceInput(lang: string, onText: (text: string) => void) {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);
  /** 0 to 1, so the button can show that it hears you. */
  const [level, setLevel] = useState(0);
  /** True once words are showing in the box. */
  const [hasWords, setHasWords] = useState(false);
  const current = useRef<Session | null>(null);

  const cancel = useCallback(() => {
    const session = current.current;
    current.current = null;
    if (!session) return;
    session.cancelled = true;
    if (session.recorder?.state === "recording") session.recorder.stop();
    release(session);
  }, []);

  useEffect(() => cancel, [cancel]);

  const start = useCallback(async () => {
    cancel();
    const fail = (why: Failure) => {
      setMessage(MESSAGE[why]);
      setStatus("error");
      setLevel(0);
    };
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) return fail("unsupported");

    // Made inside the tap: Safari keeps a context created later suspended,
    // and a suspended one hears only silence.
    const session: Session = { cancelled: false, ctx: audioContext(), timers: [] };
    current.current = session;
    void session.ctx?.resume();
    setMessage(null);
    setHasWords(false);
    setStatus("asking");
    const live = new LiveWords(lang, session.ctx, (text) => {
      if (session.cancelled) return;
      setHasWords(true);
      onText(text.slice(0, MAX_TEXT));
    });
    session.live = live;

    try {
      session.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch (error) {
      release(session);
      if (!session.cancelled) fail(micFailure(error instanceof Error ? error.name : ""));
      return;
    }
    // Left the page, or tapped again, while the permission prompt was open.
    if (session.cancelled) return release(session);

    // The phone may have paused the meter while the prompt was open.
    if (session.ctx?.state === "suspended") await Promise.race([session.ctx.resume(), new Promise((done) => setTimeout(done, 500))]);
    if (session.cancelled) return release(session);

    const mimeType = ["audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported(m));
    const recorder = new MediaRecorder(session.stream, mimeType ? { mimeType } : undefined);
    session.recorder = recorder;
    const stop = () => recorder.state === "recording" && recorder.stop();
    const activity = watch(session, stop, setLevel);
    if (session.ctx) void live.listen(session.ctx, session.stream);

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = async () => {
      if (session.cancelled) return;
      session.timers.forEach(clearTimeout);
      session.stream?.getTracks().forEach((t) => t.stop());
      setLevel(0);
      if (activity && !activity.heard && !live.text) {
        release(session);
        return fail("silent");
      }
      setStatus("transcribing");
      const words = await live.finish();
      if (session.cancelled) return;
      if (words) {
        release(session);
        setStatus("idle");
        return onText(words.slice(0, MAX_TEXT));
      }
      const recording = new Blob(chunks, { type: recorder.mimeType || mimeType });
      const audio = (session.ctx && (await toWav(recording, session.ctx))) ?? recording;
      release(session);
      const result = await transcribe(audio, lang);
      if (session.cancelled) return;
      if ("failure" in result) return fail(result.failure);
      setStatus("idle");
      onText(result.text);
    };
    recorder.start();
    setStatus("listening");
    session.timers.push(setTimeout(stop, RECORD_MAX_MS));
  }, [cancel, lang, onText]);

  /** Second tap: finish the sentence, or call off a permission prompt. */
  const stop = useCallback(() => {
    if (current.current?.recorder?.state === "recording") current.current.recorder.stop();
    else {
      cancel();
      setStatus("idle");
    }
  }, [cancel]);

  /** Stops at once and leaves the box as it is. */
  const dismiss = useCallback(() => {
    cancel();
    setStatus("idle");
    setLevel(0);
  }, [cancel]);

  return { status, message, level, hasWords, start, stop, dismiss };
}

/** Samples the loudness and stops the recording at the end of the sentence.
 * Null when the browser can't measure it; then only a tap or the time limit stops it. */
function watch(session: Session, stop: () => void, onLevel: (level: number) => void): VoiceActivity | null {
  const { ctx, stream } = session;
  if (!ctx || !stream || ctx.state !== "running") return null;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  const activity = new VoiceActivity(Date.now());
  session.timers.push(
    setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const rms = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
      onLevel(Math.min(1, Math.round(rms * 80) / 10));
      const verdict = activity.add(rms, Date.now());
      if (verdict === "finished" || verdict === "silent") stop();
    }, SAMPLE_MS),
  );
  return activity;
}
