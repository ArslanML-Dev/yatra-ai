/**
 * Typo-tolerant matching: the rules for when two words count as the same.
 * The site search applies them through text-index.ts, which avoids comparing
 * every word; `scoreText` compares one text directly.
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

/**
 * A rough "sounds like" key for romanised Hindi/Urdu names, so spellings
 * people actually type match: imambada/imambara, chowk/chauk,
 * kabab/kebab, rumi darwaja/darwaza, hazrat ganj/hazratganj.
 */
export function phoneticKey(word: string): string {
  return word
    .replace(/ph/g, "f")
    .replace(/([kgcjtdpbs])h/g, "$1")
    .replace(/ck|q|c/g, "k")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/ee|ie|ey/g, "i")
    .replace(/oo|ou|au|ow/g, "u")
    .replace(/[ae]/g, "a")
    .replace(/y$/g, "i")
    .replace(/(.)\1+/g, "$1")
    .replace(/(?<=.)[dr]/g, "r");
}

/** Typos allowed for a query word: none for very short words. `loose` adds one. */
export function allowedTypos(word: string, loose = false): number {
  const base = word.length <= 3 ? 0 : word.length <= 6 ? 1 : word.length <= 9 ? 2 : 3;
  return loose && word.length >= 3 ? base + 1 : base;
}

/**
 * Scores one query word against one candidate word, 0 meaning no match.
 * Exact beats prefix beats a typo; a typo is also tried against the
 * candidate's prefix so "imamb" and "imambra" both find "imambara".
 */
function scoreWord(query: string, word: string, loose = false): number {
  if (word === query) return 10;
  if (word.startsWith(query)) return 8;
  const inside = query.length >= 3 && word.includes(query) ? 5 : 0;
  if (query.length >= 3) {
    const pq = phoneticKey(query);
    const pw = phoneticKey(word);
    if (pq === pw) return 7;
    if (pq.length >= 3 && pw.startsWith(pq)) return 6;
  }
  const typos = allowedTypos(query, loose);
  if (typos === 0) return inside;
  if (editDistance(query, word, typos) <= typos) return 6;
  const prefix = word.slice(0, query.length);
  if (editDistance(query, prefix, typos) <= typos) return Math.max(4, inside);
  return inside;
}

/**
 * Scores a query against an entry's text. Every query word must match
 * some word, so "hospital food" doesn't return every hospital. Returns 0
 * when there is no match.
 */
export function scoreText(query: string, text: string, loose = false): number {
  const queryWords = normalizeText(query).split(" ").filter(Boolean);
  if (queryWords.length === 0) return 0;
  const raw = normalizeText(text).split(" ").filter(Boolean);
  // Also try neighbouring words joined, so "hazrat ganj" finds "hazratganj"
  // and "bara imambara" still matches when typed as one word.
  const words = [...raw, ...raw.slice(1).map((w, i) => raw[i] + w)];
  const joinedQuery = queryWords.join("");
  let total = 0;
  let missed = 0;
  for (const q of queryWords) {
    let best = 0;
    for (const w of words) {
      best = Math.max(best, scoreWord(q, w, loose));
      if (best === 10) break;
    }
    if (best === 0) {
      // One stray word is forgiven in a longer query ("bara imambara timings").
      if (queryWords.length >= 3 && missed === 0) {
        missed++;
        continue;
      }
      if (queryWords.length > 1) {
        const whole = Math.max(...words.map((w) => scoreWord(joinedQuery, w, loose)));
        return whole > 0 ? whole * 0.9 : 0;
      }
      return 0;
    }
    total += best;
  }
  return (total / queryWords.length) * (missed ? 0.7 : 1);
}
