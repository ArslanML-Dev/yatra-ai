// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { Trie } from "@/lib/algo/trie";
import { TrigramIndex } from "@/lib/algo/trigram";
import { allowedTypos, editDistance, normalizeText, phoneticKey } from "./fuzzy-match";

/** Words that say how someone asks, not what they want: "best X in lucknow near me". */
const FILLER = new Set(
  "a an the in on at of to for from by with and or is are am i me my we our you do does can could please want need find show give tell get go near nearby nearest close around here there where which what who when how some any good best top famous nice great cheap lucknow lko city place places spot spots open now today tonight ka ki ke ko mein main me se hai hain kahan kaha kidhar kya mujhe chahiye wala wali sabse accha achha paas pass aas batao dikhao का की के को में से है हैं कहाँ कहां क्या मुझे चाहिए सबसे अच्छा पास लखनऊ".split(" "),
);

/** The words that carry the request; everything, when it is all filler ("near me"). */
export function meaningfulWords(query: string): string[] {
  const words = normalizeText(query).split(" ").filter(Boolean);
  const kept = words.filter((w) => !FILLER.has(w));
  return kept.length ? kept : words;
}

/** Below this, two words merely share a few letters. */
const ALIKE = 0.55;
/** A rare spelling this many times less common than a near twin is itself a typo ("hosptial" in map data). */
const MUCH_COMMONER = 15;

/**
 * "Did you mean": every word the search knows, how often it appears, and
 * three ways to find the one meant: few typos (trie), sounds the same
 * (phonetic key), or shares most of its letter groups (trigrams).
 */
export class SpellingGuide {
  private readonly count = new Map<string, number>();
  private readonly words = new Trie();
  private readonly pieces = new TrigramIndex();
  private readonly bySound = new Map<string, string[]>();

  add(text: string): void {
    for (const word of normalizeText(text).split(" ")) {
      if (word.length < 3 || /\d/.test(word)) continue;
      const seen = this.count.get(word) ?? 0;
      this.count.set(word, seen + 1);
      if (seen) continue;
      this.words.add(word);
      this.pieces.add(word);
      const sound = phoneticKey(word);
      this.bySound.set(sound, [...(this.bySound.get(sound) ?? []), word]);
    }
  }

  /** The query with its misspelled words put right, or null when nothing needs it. */
  suggest(query: string): string | null {
    const words = normalizeText(query).split(" ").filter(Boolean);
    const fixed = words.map((word) => this.correct(word));
    return fixed.some((w, i) => w !== words[i]) ? fixed.join(" ") : null;
  }

  private correct(word: string): string {
    if (word.length < 4 || FILLER.has(word) || /\d/.test(word)) return word;
    const seen = this.count.get(word);
    if (seen === undefined && this.words.startingWith(word).length) return word; // still typing
    if (seen !== undefined && (seen > 2 || word.length < 6)) return word;
    const typos = allowedTypos(word);
    const sound = phoneticKey(word);
    const candidates = new Set([
      ...this.words.similar(word, typos).filter((m) => m.part === "whole").map((m) => m.word),
      ...(this.bySound.get(sound) ?? []),
    ]);
    if (seen !== undefined) for (const c of candidates) if (this.count.get(c)! < seen * MUCH_COMMONER) candidates.delete(c);
    // Four letters are too few to guess from unless it sounds the same: "puri" isn't "pure".
    if (word.length < 5) for (const c of candidates) if (phoneticKey(c) !== sound) candidates.delete(c);
    if (seen === undefined && !candidates.size && word.length >= 7) for (const { word: w } of this.pieces.similar(word, ALIKE)) candidates.add(w);
    let best = word;
    let bestCost = Infinity;
    for (const c of candidates) {
      // Fewer typos first; sounding the same or starting the same settles near ties, then the commoner word.
      const cost =
        editDistance(word, c) - (phoneticKey(c) === sound ? 1.5 : 0) - (c[0] === word[0] ? 0.5 : 0) - Math.min(0.4, Math.log10(this.count.get(c)!) / 5);
      if (cost < bestCost) [best, bestCost] = [c, cost];
    }
    return best;
  }
}
