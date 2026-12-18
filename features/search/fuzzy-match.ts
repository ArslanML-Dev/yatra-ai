/**
 * Typo-tolerant matching for the site search. Small on purpose: the index
 * is a few hundred entries, so a straight scan with an edit-distance check
 * is fast enough on any phone and needs no search library.
 */

/** Lowercases, strips accents and punctuation, and collapses spaces. */
export function normalizeText(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Optimal string alignment distance (Levenshtein plus adjacent swaps),
 * stopping early once it is certain to exceed `limit`.
 */
export function editDistance(a: string, b: string, limit = Infinity): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) => {
    const row = new Array<number>(cols).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j < cols; j++) d[0][j] = j;

  for (let i = 1; i < rows; i++) {
    let rowMin = Infinity;
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, d[i - 2][j - 2] + 1);
      }
      d[i][j] = value;
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > limit) return limit + 1;
  }
  return d[a.length][b.length];
}

/** Typos allowed for a query word: none for very short words. */
function allowedTypos(word: string): number {
  if (word.length <= 3) return 0;
  if (word.length <= 6) return 1;
  return 2;
}

/**
 * Scores one query word against one candidate word, 0 meaning no match.
 * Exact beats prefix beats a typo; a typo is also tried against the
 * candidate's prefix so "imamb" and "imambra" both find "imambara".
 */
function scoreWord(query: string, word: string): number {
  if (word === query) return 10;
  if (word.startsWith(query)) return 8;
  if (query.length >= 3 && word.includes(query)) return 5;
  const typos = allowedTypos(query);
  if (typos === 0) return 0;
  if (editDistance(query, word, typos) <= typos) return 6;
  const prefix = word.slice(0, query.length);
  if (editDistance(query, prefix, typos) <= typos) return 4;
  return 0;
}

/**
 * Scores a query against an entry's text. Every query word must match
 * some word, so "hospital food" doesn't return every hospital. Returns 0
 * when there is no match.
 */
export function scoreText(query: string, text: string): number {
  const queryWords = normalizeText(query).split(" ").filter(Boolean);
  if (queryWords.length === 0) return 0;
  const words = normalizeText(text).split(" ").filter(Boolean);
  let total = 0;
  for (const q of queryWords) {
    let best = 0;
    for (const w of words) {
      best = Math.max(best, scoreWord(q, w));
      if (best === 10) break;
    }
    if (best === 0) return 0;
    total += best;
  }
  return total / queryWords.length;
}
