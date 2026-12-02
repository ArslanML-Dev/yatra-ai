// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

export type ChatLanguage = "en" | "hi" | "hinglish";

const DEVANAGARI = /[ऀ-ॿ]/;
// Common romanised-Hindi words. Words that are also English ("do", "me",
// "to", "hi") are left out so ordinary English isn't misread.
const HINGLISH_WORDS = new Set([
  "ka", "ki", "ke", "kar", "karo", "kardo", "karna", "aur", "hai", "hain", "mujhe", "mera", "meri",
  "kya", "nahi", "nahin", "chahiye", "din", "halka", "wala", "wali", "mein", "bhi", "ko", "ek",
  "jana", "dikhao", "batao", "kahan", "kaise", "accha", "acha", "thoda", "zyada", "jaldi",
]);
const MIN_HINGLISH_WORDS = 2;

/** Which language/script the user wrote in, for matching the reply. */
export function detectLanguage(text: string): ChatLanguage {
  if (DEVANAGARI.test(text)) return "hi";
  const words = new Set(text.toLowerCase().match(/[a-z]+/g) ?? []);
  let hits = 0;
  for (const word of words) if (HINGLISH_WORDS.has(word)) hits++;
  return hits >= MIN_HINGLISH_WORDS ? "hinglish" : "en";
}
