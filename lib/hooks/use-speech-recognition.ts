"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionResultLike {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultLike>>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type SpeechRecognitionStatus =
  | "idle"
  | "listening"
  | "received"
  | "transcribing"
  | "denied"
  | "unsupported"
  | "error";

/** Real Web Speech API error codes, mapped to honest copy — never a
 * generic silent failure. https://wicg.github.io/speech-api/#speechreco-error */
const ERROR_MESSAGES: Record<string, string> = {
  "not-allowed": "Microphone access was denied. Allow it in your browser settings to use voice input.",
  "service-not-allowed": "Microphone access was denied. Allow it in your browser settings to use voice input.",
  "audio-capture": "No microphone was found on this device.",
  "no-speech": "Didn't catch that — try again.",
  network: "Voice recognition needs a network connection.",
  aborted: "Voice input was cancelled.",
};

export interface UseSpeechRecognitionResult {
  status: SpeechRecognitionStatus;
  transcript: string;
  errorMessage: string | null;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

/**
 * Single-utterance capture, feature-detected, only starts listening
 * (and only then triggers the browser's microphone permission prompt)
 * when start() is explicitly called from a user action. Every real
 * Web Speech API error is classified into `status` and a human message
 * — never silently swallowed into an unlabeled "not listening" state.
 */
/** If the browser's recognizer never fires onresult/onerror/onend at all
 * (confirmed via real testing: this happens, leaving the mic stuck on
 * "listening" indefinitely with no feedback), this is the longest a user
 * should ever be left waiting before we force an honest failure state. */
const LISTENING_TIMEOUT_MS = 8000;
/** Longest recording; the mic stops sooner once the speaker goes quiet. */
const RECORD_MAX_MS = 8000;
const SILENCE_STOP_MS = 1400;
const SPEECH_RMS = 0.02;
const WAV_RATE = 16000;

function canRecord(): boolean {
  return typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
}

/** Mono 16 kHz WAV: a format Gemini reads, whatever the browser recorded in
 * (Chrome/Firefox record WebM or Ogg, Safari MP4). Null if decoding fails. */
async function toWav(blob: Blob): Promise<Blob | null> {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx || typeof OfflineAudioContext === "undefined") return null;
    const ctx = new Ctx();
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    void ctx.close();
    const frames = Math.ceil(decoded.duration * WAV_RATE);
    const offline = new OfflineAudioContext(1, frames, WAV_RATE);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start();
    const pcm = (await offline.startRendering()).getChannelData(0);
    const view = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const text = (o: number, t: string) => [...t].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
    text(0, "RIFF");
    view.setUint32(4, 36 + pcm.length * 2, true);
    text(8, "WAVEfmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, WAV_RATE, true);
    view.setUint32(28, WAV_RATE * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    text(36, "data");
    view.setUint32(40, pcm.length * 2, true);
    pcm.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true));
    return new Blob([view], { type: "audio/wav" });
  } catch {
    return null;
  }
}

/** Stops the recorder once speech is followed by a pause. Returns a cleanup. */
function stopOnSilence(stream: MediaStream, recorder: MediaRecorder): () => void {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return () => {};
    const ctx = new Ctx();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    let heard = false;
    let quietSince = 0;
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      const rms = Math.sqrt(buf.reduce((sum, v) => sum + v * v, 0) / buf.length);
      const now = Date.now();
      if (rms > SPEECH_RMS) {
        heard = true;
        quietSince = 0;
      } else if (heard) {
        quietSince ||= now;
        if (now - quietSince > SILENCE_STOP_MS && recorder.state === "recording") recorder.stop();
      }
    }, 100);
    return () => {
      clearInterval(timer);
      void ctx.close();
    };
  } catch {
    return () => {};
  }
}

/** Sends a short recording to /api/ai/transcribe; null on any failure. */
async function transcribe(blob: Blob, lang: string): Promise<string | null> {
  try {
    const audio = (await toWav(blob)) ?? blob;
    const buf = new Uint8Array(await audio.arrayBuffer());
    let bin = "";
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    const res = await fetch("/api/ai/transcribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audio: btoa(bin), mimeType: audio.type, lang }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { text?: string };
    return body.text?.trim() || null;
  } catch {
    return null;
  }
}

/** `lang`: a BCP 47 tag — "en-IN" (default) or "hi-IN" for Hindi. */
export function useSpeechRecognition(lang = "en-IN"): UseSpeechRecognitionResult {
  const [status, setStatus] = useState<SpeechRecognitionStatus>("idle");
  const [transcript, setTranscript] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const useRecorder = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const clearListeningTimeout = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    // One-time client-only capability detection after mount — required to
    // avoid an SSR/hydration mismatch (the server has no `window` at all).
    if (canRecord()) useRecorder.current = true;
    else if (getSpeechRecognitionConstructor() !== null) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    else setStatus("unsupported");
  }, []);

  // Every browser that can record does so, and our server transcribes
  // with Gemini. Built-in recognition only exists in some browsers and
  // silently hears nothing in others (Edge, Opera, Android WebView), so
  // it is kept only for the rare browser that can't record at all.
  const startRecording = useCallback(async () => {
    setTranscript("");
    setErrorMessage(null);
    setStatus("listening");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setErrorMessage(ERROR_MESSAGES["not-allowed"]);
      setStatus("denied");
      return;
    }
    const mimeType = ["audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported?.(m)) ?? "";
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    let stopWatching = () => {};
    recorder.onstop = async () => {
      clearListeningTimeout();
      stopWatching();
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
      if (blob.size < 1000) {
        setErrorMessage(ERROR_MESSAGES["no-speech"]);
        setStatus("error");
        return;
      }
      setStatus("transcribing");
      const text = await transcribe(blob, lang);
      if (text) {
        setTranscript(text);
        setStatus("received");
      } else {
        setErrorMessage("Couldn't understand that. Try again, or type it.");
        setStatus("error");
      }
    };
    recorderRef.current = recorder;
    recorder.start();
    stopWatching = stopOnSilence(stream, recorder);
    timeoutRef.current = setTimeout(() => recorder.state === "recording" && recorder.stop(), RECORD_MAX_MS);
  }, [clearListeningTimeout, lang]);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionConstructor();
    if (useRecorder.current || !Ctor) {
      if (canRecord()) {
        useRecorder.current = true;
        void startRecording();
      } else setStatus("unsupported");
      return;
    }

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      clearListeningTimeout();
      const result = event.results[0]?.[0];
      if (result) {
        setTranscript(result.transcript);
        setStatus("received");
      }
    };
    recognition.onerror = (event) => {
      clearListeningTimeout();
      const code = event.error;
      // Built-in recognition exists but can't work here (no Google speech
      // service, e.g. Brave): switch to recording for the rest of the visit.
      if ((code === "network" || code === "service-not-allowed" || code === "language-not-supported") && canRecord()) {
        useRecorder.current = true;
        void startRecording();
        return;
      }
      setErrorMessage(ERROR_MESSAGES[code] ?? "Couldn't hear that — try again.");
      setStatus(code === "not-allowed" || code === "service-not-allowed" ? "denied" : "error");
    };
    recognition.onend = () => {
      clearListeningTimeout();
      // onresult/onerror already moved status away from "listening" on
      // a real outcome; only downgrade to idle if the session ended
      // with neither (e.g. the browser gave up with no result at all).
      setStatus((prev) => (prev === "listening" ? "idle" : prev));
    };

    recognitionRef.current = recognition;
    setTranscript("");
    setErrorMessage(null);
    setStatus("listening");
    try {
      recognition.start();
    } catch {
      // Already running, or blocked: fall back to recording.
      clearListeningTimeout();
      if (canRecord()) {
        useRecorder.current = true;
        void startRecording();
      } else setStatus("error");
      return;
    }

    // Belt-and-braces: some browsers/environments never fire onresult,
    // onerror, or onend at all (confirmed via real testing — the mic
    // just stays "listening" forever with no recourse but the manual
    // stop button). Force an honest timeout instead of an silent hang.
    timeoutRef.current = setTimeout(() => {
      recognitionRef.current?.stop();
      setErrorMessage("Didn't catch that — try again.");
      setStatus("error");
    }, LISTENING_TIMEOUT_MS);
  }, [clearListeningTimeout, lang, startRecording]);

  const stop = useCallback(() => {
    clearListeningTimeout();
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    recognitionRef.current?.stop();
  }, [clearListeningTimeout]);

  const reset = useCallback(() => {
    clearListeningTimeout();
    setTranscript("");
    setErrorMessage(null);
    setStatus("idle");
  }, [clearListeningTimeout]);

  return { status, transcript, errorMessage, start, stop, reset };
}
