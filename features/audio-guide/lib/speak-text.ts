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
// shared <audio>, unlocked by primeSpeech() inside a tap. The browser's own
// voice goes first because it starts at once; the narrator is used only when
// the device has no voice for the language (often Hindi), or when its audio
// for this exact text is already cached from an earlier listen.
let studioAvailable = true;
/** The narrator can queue on the free model; give up after this. */
const STUDIO_WAIT_MS = 25000;
const studioCache = new Map<string, string>();
let player: HTMLAudioElement | null = null;
const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

function audioPlayer(): HTMLAudioElement | null {
  if (typeof window === "undefined" || typeof Audio === "undefined") return null;
  player ??= new Audio();
  return player;
}

const studioPending = new Map<string, Promise<string | null>>();

/** The narrator's audio for `text` as an object URL (fetched once, shared); null when unavailable. */
function studioAudio(text: string, lang: string): Promise<string | null> {
  const cacheKey = `${lang}|${text}`;
  const cached = studioCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);
  if (!studioAvailable) return Promise.resolve(null);
  let pending = studioPending.get(cacheKey);
  if (!pending) {
    pending = fetch("/api/ai/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
      signal: AbortSignal.timeout(STUDIO_WAIT_MS),
    })
      .then(async (res) => {
        if (res.status === 503 || res.status === 429) studioAvailable = false;
        if (!res.ok) return null;
        const url = URL.createObjectURL(await res.blob());
        studioCache.set(cacheKey, url);
        return url;
      })
      .catch(() => null)
      .finally(() => studioPending.delete(cacheKey));
    studioPending.set(cacheKey, pending);
  }
  return pending;
}

/**
 * Fetches the narrator's audio ahead of time when the device has no voice
 * for `lang`, so the next stop of a tour starts speaking at once.
 */
export async function warmSpeech(text: string, lang: string): Promise<void> {
  if (!text || studioCache.has(`${lang}|${text}`)) return;
  if (synth() && pickVoice(await loadVoices(), lang)) return;
  await studioAudio(text, lang);
}

/** Plays `text` with the studio narrator; null means "use the browser voice". */
async function speakStudio(text: string, lang: string, run: number): Promise<SpeakResult | null> {
  const audio = audioPlayer();
  if (!audio) return null;
  const url = await studioAudio(text, lang);
  if (!url) return null;
  if (run !== currentRun) return "stopped";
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
  return result;
}

/** Pauses narration (browser voice or narrator). */
export function pauseSpeaking(): void {
  if (player && !player.paused) {
    player.onpause = null;
    player.pause();
  }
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

/** Speaks `text` and resolves when it finishes, is stopped, or fails. */
export async function speakText(text: string, lang = "en-IN", opts: { strict?: boolean } = {}): Promise<SpeakResult> {
  stopSpeaking();
  const run = currentRun;
  const s = synth();
  const [voices] = await Promise.all([loadVoices(), tick(60)]);
  if (run !== currentRun) return "stopped";
  const voice = pickVoice(voices, lang);
  // Narrator when it's cached, or when the device has no voice for this language.
  const triedStudio = studioCache.has(`${lang}|${text}`) || studioPending.has(`${lang}|${text}`) || !voice || !s;
  if (triedStudio) {
    const studio = await speakStudio(text, lang, run);
    if (studio) return studio;
    if (run !== currentRun) return "stopped";
    if (opts.strict && !voice) return "novoice";
  }
  if (!s) return "unsupported";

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
    if (result === "failed" && !triedStudio) {
      // A network voice (e.g. "Google हिन्दी") can fail offline or mid-read: try the narrator.
      return (await speakStudio(text, lang, run)) ?? "failed";
    }
    if (result !== "done") return result;
  }
  return "done";
}

/** True once the browser has any voice for `lang` (or its base language). */
export async function hasVoiceFor(lang: string): Promise<boolean> {
  return pickVoice(await loadVoices(), lang) !== null;
}
