import { pickVoice, splitForSpeech } from "./speech";

/**
 * One-shot narration with the browser's speech synthesis, shared by the
 * place audio guide and the 3D flyover. It works around the Chromium bugs
 * that made the guide silent:
 * - speak() straight after cancel() is sometimes dropped, so it waits a tick;
 * - a paused synth stays paused across cancel(), so it resumes first;
 * - voices load late, so it waits briefly for them before picking one;
 * - long utterances are cut off, so text is spoken in sentence chunks;
 * - an utterance nothing references can be garbage-collected mid-speech.
 */

const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);
const tick = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Keeps utterances being spoken reachable until they end.
const live = new Set<SpeechSynthesisUtterance>();
let currentRun = 0;

export function speechSupported(): boolean {
  return synth() !== null;
}

/** Waits up to `ms` for the voice list, which Chromium fills asynchronously. */
async function loadVoices(ms = 1200): Promise<SpeechSynthesisVoice[]> {
  const s = synth();
  if (!s) return [];
  const now = s.getVoices();
  if (now.length) return now;
  await Promise.race([
    new Promise<void>((resolve) => s.addEventListener("voiceschanged", () => resolve(), { once: true })),
    tick(ms),
  ]);
  return s.getVoices();
}

// The studio narrator (Gemini TTS through /api/ai/tts) plays through one
// shared <audio>, unlocked by primeSpeech() inside a tap. If the server has
// no narrator, the browser's own voice is used for the rest of the visit.
let studioAvailable = true;
/** The studio voice must start within this, or the browser voice takes over. */
const STUDIO_WAIT_MS = 6000;
let player: HTMLAudioElement | null = null;
const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

function audioPlayer(): HTMLAudioElement | null {
  if (typeof window === "undefined" || typeof Audio === "undefined") return null;
  player ??= new Audio();
  return player;
}

/** Plays `text` with the studio narrator; null means "use the browser voice". */
async function speakStudio(text: string, lang: string, run: number): Promise<SpeakResult | null> {
  const audio = audioPlayer();
  if (!studioAvailable || !audio) return null;
  let url: string;
  try {
    const res = await fetch("/api/ai/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
      signal: AbortSignal.timeout(STUDIO_WAIT_MS),
    });
    if (res.status === 503 || res.status === 429) studioAvailable = false;
    if (!res.ok) return null;
    url = URL.createObjectURL(await res.blob());
  } catch {
    // Too slow (the free voice model can queue for minutes): use the
    // browser's own voice for the rest of the visit, which starts at once.
    studioAvailable = false;
    return null;
  }
  if (run !== currentRun) {
    URL.revokeObjectURL(url);
    return "stopped";
  }
  const result = await new Promise<SpeakResult | null>((resolve) => {
    const done = (r: SpeakResult | null) => {
      audio.onended = audio.onerror = audio.onpause = null;
      resolve(r);
    };
    audio.onended = () => done("done");
    audio.onerror = () => done(null);
    audio.onpause = () => {
      if (!audio.ended) done("stopped");
    };
    audio.src = url;
    audio.play().catch(() => done(null));
  });
  URL.revokeObjectURL(url);
  return result;
}

/** Stops any narration in progress. */
export function stopSpeaking(): void {
  currentRun++;
  if (player && !player.paused) player.pause();
  const s = synth();
  if (!s) return;
  s.resume();
  s.cancel();
  live.clear();
}

/**
 * Call from a click handler before narration that starts later (after a
 * fetch or an animation): an empty utterance inside the user gesture
 * unlocks speech on Safari and iOS.
 */
export function primeSpeech(): void {
  const audio = audioPlayer();
  if (audio && audio.paused) {
    audio.src = SILENT_WAV;
    audio.play().catch(() => {});
  }
  const s = synth();
  if (!s) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  s.speak(u);
}

export type SpeakResult = "done" | "stopped" | "failed" | "unsupported";

/** Speaks `text` and resolves when it finishes, is stopped, or fails. */
export async function speakText(text: string, lang = "en-IN"): Promise<SpeakResult> {
  stopSpeaking();
  const run = currentRun;
  const studio = await speakStudio(text, lang, run);
  if (studio) return studio;
  if (run !== currentRun) return "stopped";
  const s = synth();
  if (!s) return "unsupported";
  const [voices] = await Promise.all([loadVoices(), tick(60)]);
  if (run !== currentRun) return "stopped";
  const voice = pickVoice(voices, lang);

  for (const chunk of splitForSpeech(text)) {
    const result = await new Promise<SpeakResult>((resolve) => {
      const u = new SpeechSynthesisUtterance(chunk);
      u.lang = voice?.lang ?? lang;
      if (voice) u.voice = voice;
      u.onend = () => {
        live.delete(u);
        resolve("done");
      };
      u.onerror = (e) => {
        live.delete(u);
        resolve(e.error === "interrupted" || e.error === "canceled" ? "stopped" : "failed");
      };
      live.add(u);
      s.resume();
      s.speak(u);
    });
    if (run !== currentRun) return "stopped";
    if (result !== "done") return result;
  }
  return "done";
}

/** True once the browser has any voice for `lang` (or its base language). */
export async function hasVoiceFor(lang: string): Promise<boolean> {
  return pickVoice(await loadVoices(), lang) !== null;
}
