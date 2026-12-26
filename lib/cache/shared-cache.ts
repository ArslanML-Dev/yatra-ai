// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import { createHash } from "node:crypto";
import { createBreaker } from "@/lib/server/breaker";

/**
 * Answers worth keeping for a while: first in this server's memory, then in
 * Redis, which every server shares. Redis is optional. It is on when the
 * Upstash store is connected in Vercel (Storage), which sets the two
 * KV_REST_API_ variables; without them this is a plain in-memory cache.
 *
 * Redis only ever sees a hash as the key. A slow or broken Redis is skipped.
 */
const MAX_ENTRIES = 300;
const REDIS_TIMEOUT_MS = 500;
const memory = new Map<string, { value: unknown; until: number }>();
const running = new Map<string, Promise<unknown>>();
const redisBreaker = createBreaker(3);

const redisUrl = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const redisToken = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export const hasRedis = (): boolean => Boolean(redisUrl() && redisToken());

export function cacheKey(scope: string, ...parts: unknown[]): string {
  return `yatra:${scope}:${createHash("sha256").update(JSON.stringify(parts)).digest("hex")}`;
}

async function redis(command: (string | number)[]): Promise<unknown> {
  if (!hasRedis() || !redisBreaker.allows()) return null;
  try {
    const res = await fetch(redisUrl()!, {
      method: "POST",
      headers: { Authorization: `Bearer ${redisToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`redis ${res.status}`);
    redisBreaker.report(true);
    return ((await res.json()) as { result?: unknown }).result ?? null;
  } catch {
    redisBreaker.report(false);
    return null;
  }
}

function remember(key: string, value: unknown, seconds: number): void {
  memory.delete(key);
  // A Map keeps insertion order, so the first key is the oldest.
  if (memory.size >= MAX_ENTRIES) memory.delete(memory.keys().next().value!);
  memory.set(key, { value, until: Date.now() + seconds * 1000 });
}

/** The kept value, or undefined. `ownOnly` never looks in Redis. */
export async function cacheGet<T>(key: string, ownOnly = false): Promise<T | undefined> {
  const hit = memory.get(key);
  if (hit && hit.until > Date.now()) return hit.value as T;
  if (hit) memory.delete(key);
  if (ownOnly) return undefined;
  const text = await redis(["GET", key]);
  if (typeof text !== "string") return undefined;
  try {
    const { value, until } = JSON.parse(text) as { value: T; until: number };
    const left = (until - Date.now()) / 1000;
    if (left <= 0) return undefined;
    remember(key, value, left);
    return value;
  } catch {
    return undefined;
  }
}

export async function cacheSet(key: string, value: unknown, seconds: number, ownOnly = false): Promise<void> {
  remember(key, value, seconds);
  if (!ownOnly) await redis(["SET", key, JSON.stringify({ value, until: Date.now() + seconds * 1000 }), "EX", seconds]);
}

/** Many callers wanting the same thing at once share one piece of work. */
export function once<T>(key: string, work: () => Promise<T>): Promise<T> {
  const going = running.get(key);
  if (going) return going as Promise<T>;
  const job = work().finally(() => running.delete(key));
  running.set(key, job);
  return job;
}

/** The kept answer, or `make`'s, which is then kept. A failure is never kept. */
export function cached<T>(key: string, seconds: number, make: () => Promise<T>): Promise<T> {
  return once(key, async () => {
    const hit = await cacheGet<T>(key);
    if (hit !== undefined) return hit;
    const value = await make();
    await cacheSet(key, value, seconds);
    return value;
  });
}
