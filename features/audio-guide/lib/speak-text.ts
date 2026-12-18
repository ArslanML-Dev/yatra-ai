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

/** Stops any narration in progress. */
export function stopSpeaking(): void {
  currentRun++;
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
  const s = synth();
  if (!s) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  s.speak(u);
}

export type SpeakResult = "done" | "stopped" | "failed" | "unsupported";

/** Speaks `text` and resolves when it finishes, is stopped, or fails. */
export async function speakText(text: string, lang = "en-IN"): Promise<SpeakResult> {
  const s = synth();
  if (!s) return "unsupported";
  stopSpeaking();
  const run = currentRun;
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
