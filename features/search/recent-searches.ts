import { createLocalStore } from "@/lib/utils/local-store";

/** Recent searches, newest first, stored on this device only. */

const MAX_RECENT = 5;
const EMPTY: string[] = [];

function parseRecent(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string").slice(0, MAX_RECENT) : EMPTY;
}

export const recentSearchesStore = createLocalStore("yatra-recent-searches", parseRecent, EMPTY);

export function saveRecentSearch(query: string): void {
  const trimmed = query.trim();
  if (!trimmed) return;
  const rest = recentSearchesStore.get().filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
  recentSearchesStore.set([trimmed, ...rest].slice(0, MAX_RECENT));
}

export function clearRecentSearches(): void {
  recentSearchesStore.set(EMPTY);
}
