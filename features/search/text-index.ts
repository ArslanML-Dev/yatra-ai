// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { Trie } from "@/lib/algo/trie";
import { allowedTypos, normalizeText, phoneticKey } from "./fuzzy-match";

/**
 * An inverted index: word -> the entries that contain it. The words sit in a
 * trie, and their "sounds like" keys in a second one, so a search looks only
 * at words that could match instead of comparing the query with every word of
 * every entry. Scores are the same as `scoreText` (tests/search-index.test.ts
 * checks them against each other).
 */
export class TextIndex {
  private readonly entriesByWord = new Map<string, number[]>();
  private readonly wordsBySound = new Map<string, string[]>();
  private readonly words = new Trie();
  private readonly sounds = new Trie();

  add(id: number, text: string): void {
    const raw = normalizeText(text).split(" ").filter(Boolean);
    // Neighbours joined too, so "hazrat ganj" and "hazratganj" find each other.
    for (const word of new Set([...raw, ...raw.slice(1).map((w, i) => raw[i] + w)])) {
      const entries = this.entriesByWord.get(word);
      if (entries) {
        entries.push(id);
        continue;
      }
      this.entriesByWord.set(word, [id]);
      this.words.add(word);
      const sound = phoneticKey(word);
      const alike = this.wordsBySound.get(sound);
      if (alike) alike.push(word);
      else {
        this.wordsBySound.set(sound, [word]);
        this.sounds.add(sound);
      }
    }
  }

  /** Entry id -> score for a query; entries that don't match are left out.
   * `loose` allows one more typo per word; "exact" allows none. */
  search(query: string, loose: boolean | "exact" = false): Map<number, number> {
    const words = normalizeText(query).split(" ").filter(Boolean);
    const scores = new Map<number, number>();
    if (words.length === 0) return scores;
    const perWord = words.map((word) => this.entriesFor(word, loose));
    const joined = words.length > 1 ? this.entriesFor(words.join(""), loose) : null;
    // One stray word is forgiven in a longer query ("bara imambara timings").
    const forgiven = words.length >= 3 ? 1 : 0;

    for (const id of new Set([...perWord, ...(joined ? [joined] : [])].flatMap((m) => [...m.keys()]))) {
      const hits = perWord.flatMap((m) => m.get(id) ?? []);
      const missed = words.length - hits.length;
      if (missed <= forgiven && hits.length > 0) {
        scores.set(id, (hits.reduce((a, b) => a + b, 0) / words.length) * (missed ? 0.7 : 1));
      } else if (joined?.has(id)) scores.set(id, joined.get(id)! * 0.9);
    }
    return scores;
  }

  /** Best score each entry gets for one query word. */
  private entriesFor(query: string, loose: boolean | "exact"): Map<number, number> {
    const best = new Map<number, number>();
    for (const [word, score] of this.wordsLike(query, loose)) {
      for (const id of this.entriesByWord.get(word)!) best.set(id, Math.max(best.get(id) ?? 0, score));
    }
    return best;
  }

  /** Exact 10, same start 8, sounds the same 7, typo or sounds-like start 6, contained 5, typo in the start 4. */
  private wordsLike(query: string, loose: boolean | "exact"): Map<string, number> {
    const best = new Map<string, number>();
    const keep = (word: string, score: number) => best.set(word, Math.max(best.get(word) ?? 0, score));
    for (const word of this.words.startingWith(query)) keep(word, word === query ? 10 : 8);
    if (loose === "exact") return best;
    if (query.length >= 3) {
      for (const word of this.entriesByWord.keys()) if (word.includes(query)) keep(word, 5);
      const sound = phoneticKey(query);
      for (const word of this.wordsBySound.get(sound) ?? []) keep(word, 7);
      if (sound.length >= 3) {
        for (const start of this.sounds.startingWith(sound)) for (const word of this.wordsBySound.get(start)!) keep(word, 6);
      }
    }
    const typos = allowedTypos(query, loose);
    if (typos > 0) for (const { word, part } of this.words.similar(query, typos)) keep(word, part === "whole" ? 6 : 4);
    return best;
  }
}
