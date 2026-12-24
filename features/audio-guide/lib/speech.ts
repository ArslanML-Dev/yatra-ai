// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** Chromium cuts off long utterances, so the guide speaks in chunks. */
export const MAX_CHUNK = 220;

/** The narrator reads longer passages, which keeps its intonation natural. */
export const NARRATOR_CHUNK = 450;

/** Split text into sentence chunks of at most `max` characters.
 * A sentence ends at . ! ? or the Hindi danda (।) followed by a space, so
 * "3.5 km" stays whole. Pieces with no letters or digits are dropped. */
export function splitForSpeech(text: string, max = MAX_CHUNK): string[] {
  const sentences = text
    .trim()
    .split(/(?<=[.!?।])\s+/)
    .filter((s) => /[\p{L}\p{N}]/u.test(s));
  const chunks: string[] = [];
  let current = "";
  const flush = () => {
    if (current) chunks.push(current);
    current = "";
  };
  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;
    if (sentence.length > max) {
      flush();
      // Hard-split at spaces.
      // A single token longer than the limit (e.g. a URL) is sliced.
      const words = sentence.split(/\s+/).flatMap((w) => w.match(new RegExp(`.{1,${max}}`, "gsu")) ?? []);
      for (const word of words) {
        if (current && current.length + 1 + word.length > max) flush();
        current = current ? `${current} ${word}` : word;
      }
      flush();
    } else if (current && current.length + 1 + sentence.length > max) {
      flush();
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  flush();
  return chunks;
}

/** The first passage is short, so its audio is ready sooner; the rest is fetched while it plays. */
const FIRST_CHUNK = 160;

export function narratorChunks(text: string): string[] {
  const [first, ...rest] = splitForSpeech(text, FIRST_CHUNK);
  return first ? [first, ...splitForSpeech(rest.join(" "), NARRATOR_CHUNK)] : [];
}

/** The subset of SpeechSynthesisVoice we use (so tests need no browser). */
export interface VoiceLike {
  lang: string;
  name: string;
  /** false = a network voice (e.g. "Google हिन्दी"), which fails offline. */
  localService?: boolean;
}

const norm = (lang: string) => lang.replace("_", "-").toLowerCase();

/** Exact language match (e.g. hi-IN), else same base language (hi), else
 * null; within each, an on-device voice wins so the guide works offline. */
const NEURAL = /natural|neural|premium|enhanced/i;
/** Device voices don't say who they are, but the common ones can be told by name. */
const MAN = /\bmale\b|\b(ravi|prabhat|hemant|madhur|rishi|valluvar|mohan|niranjan|manohar|gagan|midhun|bashkar|salman|ojas|ojash)\b/i;
const WOMAN = /\bfemale\b|\b(heera|neerja|kalpana|swara|lekha|veena|isha|pallavi|shruti|sapna|sobhana|tanishaa|gul|dhwani|vaani|aarohi)\b/i;

export function pickVoice<V extends VoiceLike>(voices: V[], lang: string, kind?: "woman" | "man"): V | null {
  const want = norm(lang);
  const base = want.split("-")[0];
  // Neural voices ("Natural", "Neural", "Premium", "Enhanced") are far
  // clearer than the robotic defaults, so they win; otherwise an on-device
  // voice, which also works offline.
  const best = (match: (v: V) => boolean) => {
    const all = voices.filter(match);
    const [own, other] = kind === "man" ? [MAN, WOMAN] : [WOMAN, MAN];
    const right = kind ? [all.filter((v) => own.test(v.name)), all.filter((v) => !other.test(v.name))].find((l) => l.length > 0) : undefined;
    const found = right ?? all;
    return found.find((v) => NEURAL.test(v.name ?? "")) ?? found.find((v) => v.localService !== false) ?? found[0];
  };
  return best((v) => norm(v.lang) === want) ?? best((v) => norm(v.lang).split("-")[0] === base) ?? null;
}
