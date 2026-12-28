import { recordingUrl } from "./recorded";
import { voiceKindFor } from "@/lib/i18n/voice-language";
import { narratorChunks, pickVoice, splitForSpeech } from "./speech";

/**
 * One-shot narration, shared by the place audio guide, the 3D flyover and
 * navigation. Place stories and turn instructions in English and Hindi are
 * recordings that ship with the app (recorded.ts). Any other text is read by
 * Yatranama's online narrator; the device's own voice is the fallback, and goes first only
 * for `quick` prompts such as "turn left", which can't wait for a download.
 * The device path works around the Chromium bugs that made the guide silent:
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

// The narrator (/api/ai/tts) plays through one shared <audio>, unlocked by
// primeSpeech() inside a tap. After a refusal it rests for a while and is
// then tried again, so one busy minute doesn't mute it for the whole visit.
const BUSY_REST_MS = 60_000;
const NO_KEY_REST_MS = 10 * 60_000;
let narratorRestsUntil = 0;
/** Give up on one clip after this; the server tries two models within it. */
const NARRATOR_WAIT_MS = 35_000;
/** With a device voice to fall back on, a listener isn't kept waiting this long. */
const PATIENCE_MS = 12_000;
const clips = new Map<string, Promise<string | null>>();
let player: HTMLAudioElement | null = null;
const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

function audioPlayer(): HTMLAudioElement | null {
  if (typeof window === "undefined" || typeof Audio === "undefined") return null;
  player ??= new Audio();
  return player;
}

/** The narrator's clip for one chunk as an object URL (fetched once, shared); null when unavailable. */
function narratorClip(chunk: string, lang: string): Promise<string | null> {
  const kind = voiceKindFor(lang);
  const key = `${kind}|${lang}|${chunk}`;
  let clip = clips.get(key);
  if (!clip) {
    if (Date.now() < narratorRestsUntil) return Promise.resolve(null);
    clip = fetch(`/api/ai/tts?${new URLSearchParams({ lang, text: chunk, ...(kind === "man" && { voice: kind }) })}`, { signal: AbortSignal.timeout(NARRATOR_WAIT_MS) })
      .then(async (res) => {
        if (res.ok) return URL.createObjectURL(await res.blob());
        narratorRestsUntil = Date.now() + (res.status === 503 ? NO_KEY_REST_MS : BUSY_REST_MS);
        return null;
      })
      .catch(() => null);
    clips.set(key, clip);
    void clip.then((url) => url === null && clips.delete(key));
  }
  return clip;
}

/** A recording that ships with the app, as an object URL (fetched once, shared). */
export function recordedClip(url: string): Promise<string | null> {
  let clip = clips.get(url);
  if (!clip) {
    clip = fetch(url, { signal: AbortSignal.timeout(PATIENCE_MS) })
      .then(async (res) => (res.ok ? URL.createObjectURL(await res.blob()) : null))
      .catch(() => null);
    clips.set(url, clip);
    void clip.then((got) => got === null && clips.delete(url));
  }
  return clip;
}

/**
 * Plays one recording by its object URL, stopping whatever is being said. True unless there was
 * nothing to play or it couldn't be played. `once` frees the URL afterwards.
 */
export async function playRecording(get: () => Promise<string | null>, once = false): Promise<boolean> {
  stopSpeaking();
  const run = currentRun;
  const audio = audioPlayer();
  const url = audio && (await get());
  if (run !== currentRun) return true;
  if (!url) return false;
  const result = await playClip(audio, url);
  if (once) URL.revokeObjectURL(url);
  return result !== null || run !== currentRun;
}

/** Fetches a text's recording ahead of time, if it has one, so Listen starts at once. */
export function warmRecording(text: string, lang: string): void {
  const url = recordingUrl(text, lang);
  if (url) void recordedClip(url);
}

/** Fetches the audio ahead of time, so the next stop of a tour speaks at once. */
export async function warmSpeech(text: string, lang: string): Promise<void> {
  const ready = recordingUrl(text, lang);
  if (ready && (await recordedClip(ready))) return;
  const [first] = narratorChunks(text);
  if (first) await narratorClip(first, lang);
}

/** Plays one clip; null means it could not be played. */
function playClip(audio: HTMLAudioElement, url: string): Promise<SpeakResult | null> {
  return new Promise((resolve) => {
    const done = (r: SpeakResult | null) => {
      audio.onended = audio.onerror = null;
      endClip = null;
      resolve(r);
    };
    endClip = () => done("stopped");
    audio.onended = () => done("done");
    audio.onerror = () => done(null);
    audio.src = url;
    audio.play().catch(() => done(null));
  });
}
/** Ends the clip being played, as a stop. */
let endClip: (() => void) | null = null;

/** Reads the chunks with the narrator. Returns how it ended and which chunks are left to read. */
async function narrate(chunks: string[], lang: string, run: number, onStart?: () => void, patience = NARRATOR_WAIT_MS): Promise<{ result: SpeakResult | null; left: string[] }> {
  const audio = audioPlayer();
  if (!audio) return { result: null, left: chunks };
  for (let i = 0; i < chunks.length; i++) {
    const url = await Promise.race([narratorClip(chunks[i], lang), tick(patience).then(() => null)]);
    if (run !== currentRun) return { result: "stopped", left: [] };
    if (!url) return { result: null, left: chunks.slice(i) };
    // Fetch the next passage while this one plays, so there is no gap.
    if (chunks[i + 1]) void narratorClip(chunks[i + 1], lang);
    onStart?.();
    const result = await playClip(audio, url);
    if (run !== currentRun) return { result: "stopped", left: [] };
    if (result !== "done") return { result, left: chunks.slice(i) };
  }
  return { result: "done", left: [] };
}

/** Pauses narration (browser voice or narrator). */
export function pauseSpeaking(): void {
  if (player && !player.paused) player.pause();
  synth()?.pause();
}

/** Resumes paused narration. */
export function resumeSpeaking(): void {
  if (player?.src && player.paused && !player.ended && player.currentTime > 0) void player.play().catch(() => {});
  synth()?.resume();
}

/** Stops any narration in progress. */
export function stopSpeaking(): void {
  currentRun++;
  if (player && !player.paused) player.pause();
  endClip?.();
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

/** "novoice": only with `strict`, when neither the device nor the narrator can speak `lang`. */
export type SpeakResult = "done" | "stopped" | "failed" | "unsupported" | "novoice";

/** Increments on every stop, so a caller that awaited something can tell it was cancelled. */
export function speechRun(): number {
  return currentRun;
}

interface SpeakOptions {
  /** Report "novoice" instead of reading `lang` in some other language's voice. */
  strict?: boolean;
  /** Short prompts that must be heard now: the device voice first, then the narrator. */
  quick?: boolean;
  /** Called when sound actually begins, so a button can say "Preparing" until then. */
  onStart?: () => void;
}

/** Speaks `text` and resolves when it finishes, is stopped, or fails. */
export async function speakText(text: string, lang = "en-IN", opts: SpeakOptions = {}): Promise<SpeakResult> {
  stopSpeaking();
  const run = currentRun;
  const ready = recordingUrl(text, lang);
  if (ready) {
    const url = await recordedClip(ready);
    if (run !== currentRun) return "stopped";
    const audio = audioPlayer();
    if (url && audio) {
      opts.onStart?.();
      const result = await playClip(audio, url);
      if (run !== currentRun) return "stopped";
      if (result) return result;
    }
  }
  let left = narratorChunks(text);
  // Ask for the narrator now, not after the wait for the device's voices.
  if (!opts.quick && left[0]) void narratorClip(left[0], lang);
  const s = synth();
  const [voices] = await Promise.all([loadVoices(), tick(60)]);
  if (run !== currentRun) return "stopped";
  const voice = pickVoice(voices, lang, voiceKindFor(lang));
  const useNarrator = !opts.quick || !voice || !s;

  if (useNarrator) {
    const told = await narrate(left, lang, run, opts.onStart, voice ? PATIENCE_MS : undefined);
    if (told.result) return told.result;
    left = told.left;
    if (opts.strict && !voice) return "novoice";
  }
  if (!s) return "unsupported";

  for (const chunk of splitForSpeech(left.join(" "))) {
    const result = await speakOnDevice(s, chunk, lang, voice, opts.onStart);
    if (run !== currentRun) return "stopped";
    if (result === "failed" && !useNarrator) {
      // A network voice (e.g. "Google हिन्दी") can fail offline or mid-read: try the narrator.
      return (await narrate(left, lang, run, opts.onStart)).result ?? "failed";
    }
    if (result !== "done") return result;
  }
  return "done";
}

/** One sentence in the device's own voice. */
function speakOnDevice(s: SpeechSynthesis, chunk: string, lang: string, voice: SpeechSynthesisVoice | null, onStart?: () => void): Promise<SpeakResult> {
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(chunk);
    u.lang = voice?.lang ?? lang;
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.onstart = () => onStart?.();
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
}

/** True once the browser has any voice for `lang` (or its base language). */
export async function hasVoiceFor(lang: string): Promise<boolean> {
  return pickVoice(await loadVoices(), lang) !== null;
}
