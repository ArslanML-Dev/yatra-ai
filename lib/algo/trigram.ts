// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** The three-letter pieces of a word, with its edges marked: "chai" -> "  c", " ch", "cha", "hai", "ai ". */
export function trigrams(word: string): Set<string> {
  const padded = `  ${word} `;
  const out = new Set<string>();
  for (let i = 0; i + 3 <= padded.length; i++) out.add(padded.slice(i, i + 3));
  return out;
}

/**
 * Finds words that share pieces with a badly misspelled one, where counting
 * typos gives up. Each piece lists the words that contain it, so a search
 * reads only the lists it needs. Similarity runs from 0 to 1 (Dice).
 */
export class TrigramIndex {
  private readonly wordsByPiece = new Map<string, string[]>();
  private readonly sizes = new Map<string, number>();

  add(word: string): void {
    if (this.sizes.has(word)) return;
    const pieces = trigrams(word);
    this.sizes.set(word, pieces.size);
    for (const piece of pieces) {
      const words = this.wordsByPiece.get(piece);
      if (words) words.push(word);
      else this.wordsByPiece.set(piece, [word]);
    }
  }

  similar(query: string, atLeast: number): { word: string; similarity: number }[] {
    const pieces = trigrams(query);
    const shared = new Map<string, number>();
    for (const piece of pieces) for (const word of this.wordsByPiece.get(piece) ?? []) shared.set(word, (shared.get(word) ?? 0) + 1);
    const out: { word: string; similarity: number }[] = [];
    for (const [word, n] of shared) {
      const similarity = (2 * n) / (pieces.size + this.sizes.get(word)!);
      if (similarity >= atLeast) out.push({ word, similarity });
    }
    return out.sort((a, b) => b.similarity - a.similarity);
  }
}
