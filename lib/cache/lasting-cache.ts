// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { unstable_cache } from "next/cache";

/**
 * For answers that never go stale, such as a translated button. They are kept
 * in this server's memory and in Vercel's data cache, which every server
 * shares and which outlives restarts and releases. Free, and needs no account.
 */
const MAX_ENTRIES = 6000;
const memory = new Map<string, string>();

/** Thrown inside the data cache, which never stores a failure, so looking is not the same as keeping. */
class Missing extends Error {}

function remember(key: string, value: string): string {
  if (memory.size >= MAX_ENTRIES) memory.delete(memory.keys().next().value!);
  memory.set(key, value);
  return value;
}

/** The kept text, or undefined. A data cache that is missing or broken counts as empty. */
export async function lastingGet(key: string): Promise<string | undefined> {
  const own = memory.get(key);
  if (own !== undefined) return own;
  try {
    return remember(key, await unstable_cache(async (): Promise<string> => { throw new Missing(); }, ["lasting", key])());
  } catch {
    return undefined;
  }
}

export async function lastingSet(key: string, value: string): Promise<void> {
  remember(key, value);
  try {
    await unstable_cache(async () => value, ["lasting", key])();
  } catch {
    /* kept in memory only */
  }
}
