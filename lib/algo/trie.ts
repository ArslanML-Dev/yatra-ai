// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

class TrieNode {
  readonly next = new Map<string, TrieNode>();
  word: string | null = null;
}

export interface TypoMatch {
  word: string;
  /** "whole": the word itself is within the typo limit. "start": its beginning is. */
  part: "whole" | "start";
}

/**
 * Words stored letter by letter, so words that start alike share a path.
 * One walk finds every word within a few typos: the edit-distance table is
 * filled once per shared beginning, and a branch is dropped as soon as every
 * way through it has too many typos.
 */
export class Trie {
  private readonly root = new TrieNode();

  add(word: string): void {
    let node = this.root;
    for (const letter of word) {
      let child = node.next.get(letter);
      if (!child) node.next.set(letter, (child = new TrieNode()));
      node = child;
    }
    node.word = word;
  }

  /** Every word that starts with `prefix`. */
  startingWith(prefix: string): string[] {
    let node: TrieNode | undefined = this.root;
    for (const letter of prefix) {
      node = node.next.get(letter);
      if (!node) return [];
    }
    return wordsUnder(node);
  }

  /** Words within `typos` edits of `query`; a swap of two neighbours counts as one. */
  similar(query: string, typos: number): TypoMatch[] {
    const letters = [...query];
    const found: TypoMatch[] = [];
    const walk = (node: TrieNode, depth: number, letter: string, row: number[], before: { row: number[]; letter: string } | null) => {
      const distance = row[letters.length];
      if (node.word !== null && distance <= typos) found.push({ word: node.word, part: "whole" });
      if (depth === letters.length && distance <= typos) {
        for (const word of wordsUnder(node)) found.push({ word, part: "start" });
      }
      for (const [nextLetter, child] of node.next) {
        const nextRow = [row[0] + 1];
        for (let i = 1; i <= letters.length; i++) {
          let cost = Math.min(nextRow[i - 1] + 1, row[i] + 1, row[i - 1] + (letters[i - 1] === nextLetter ? 0 : 1));
          if (before && i > 1 && letters[i - 1] === letter && letters[i - 2] === nextLetter) cost = Math.min(cost, before.row[i - 2] + 1);
          nextRow.push(cost);
        }
        if (Math.min(...nextRow) <= typos) walk(child, depth + 1, nextLetter, nextRow, { row, letter });
      }
    };
    walk(this.root, 0, "", letters.map((_, i) => i).concat(letters.length), null);
    return found;
  }
}

function wordsUnder(node: TrieNode, out: string[] = []): string[] {
  if (node.word !== null) out.push(node.word);
  for (const child of node.next.values()) wordsUnder(child, out);
  return out;
}
