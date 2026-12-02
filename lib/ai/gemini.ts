// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import { createHash } from "node:crypto";
import { env } from "@/config/env";

/**
 * The ONE place the app talks to Gemini. Every call gets: structured
 * JSON output checked against a schema, a timeout, a response cache and
 * a per-user rate limit. It never throws — callers get `{ ok: false }`
 * and fall back to the rule-based code, so the app works without AI.
 */

/** JSON Schema subset we use (and Gemini's structured output accepts). */
export interface JsonSchema {
  type: "object" | "array" | "string" | "integer" | "number" | "boolean";
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  enum?: string[];
  description?: string;
}

export type GeminiFailure =
  | "no-key"
  | "rate-limited"
  | "timeout"
  | "network"
  | "http-error"
  | "bad-json"
  | "schema-mismatch";

export type GeminiResult<T> =
  | { ok: true; data: T; cached: boolean }
  | { ok: false; reason: GeminiFailure };

interface GenerateJsonOptions {
  prompt: string;
  schema: JsonSchema;
  /** Looser schema for the local check (defaults to `schema`) — lets a
   * caller drop bad items itself instead of rejecting the whole reply. */
  checkSchema?: JsonSchema;
  /** Identifies the caller for rate limiting (IP today; user id later). */
  userKey: string;
  timeoutMs?: number;
}

const DEFAULT_MODEL = "gemini-3.6-flash";
const DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_TIMEOUT_MS = 15_000;
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 200;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_CALLS = 8;

// ponytail: in-memory cache + rate limit are per server instance; move
// both to a shared store (Redis/Upstash) if per-user limits must hold
// across instances.
const cache = new Map<string, { value: unknown; expiresAt: number }>();
const callLog = new Map<string, number[]>();

/** Recursively checks a parsed value against our schema subset. */
export function matchesSchema(value: unknown, schema: JsonSchema): boolean {
  if (schema.enum && !schema.enum.includes(value as string)) return false;
  switch (schema.type) {
    case "string":
      return typeof value === "string";
    case "integer":
      return Number.isInteger(value);
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    case "array":
      return Array.isArray(value) && (!schema.items || value.every((v) => matchesSchema(v, schema.items!)));
    case "object": {
      if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
      const obj = value as Record<string, unknown>;
      if (schema.required?.some((key) => !(key in obj))) return false;
      return Object.entries(schema.properties ?? {}).every(
        ([key, sub]) => !(key in obj) || matchesSchema(obj[key], sub),
      );
    }
  }
}

function readCache(key: string): unknown {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.expiresAt < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
}

function writeCache(key: string, value: unknown): void {
  // Map keeps insertion order, so the first key is the oldest.
  if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

/** Sliding-window limit: true if this user may make another call now. */
function takeRateLimitSlot(userKey: string): boolean {
  const now = Date.now();
  const recent = (callLog.get(userKey) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_CALLS) {
    callLog.set(userKey, recent);
    return false;
  }
  recent.push(now);
  callLog.set(userKey, recent);
  return true;
}

/** Joins the non-thought text parts of the first candidate. */
function extractText(body: unknown): string | null {
  const parts = (body as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] })
    ?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return null;
  const text = parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text)
    .join("");
  return text || null;
}

/** Asks Gemini for JSON matching `schema`. Never throws. */
export async function generateJson<T>(options: GenerateJsonOptions): Promise<GeminiResult<T>> {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return { ok: false, reason: "no-key" };

  const model = env.GEMINI_MODEL || DEFAULT_MODEL;
  const cacheKey = createHash("sha256")
    .update(JSON.stringify([model, options.prompt, options.schema]))
    .digest("hex");

  const cached = readCache(cacheKey);
  if (cached !== undefined) return { ok: true, data: cached as T, cached: true };

  if (!takeRateLimitSlot(options.userKey)) return { ok: false, reason: "rate-limited" };

  const baseUrl = env.GEMINI_BASE_URL || DEFAULT_BASE_URL;
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: options.prompt }] }],
        generationConfig: {
          responseFormat: { text: { mimeType: "APPLICATION_JSON", schema: options.schema } },
        },
      }),
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    console.warn(`[gemini] request failed: ${timedOut ? "timeout" : "network"}`);
    return { ok: false, reason: timedOut ? "timeout" : "network" };
  }

  if (!res.ok) {
    // Log status only — never the request (it carries the key header).
    console.warn(`[gemini] HTTP ${res.status}`);
    return { ok: false, reason: "http-error" };
  }

  let data: unknown;
  try {
    data = JSON.parse(extractText(await res.json()) ?? "");
  } catch {
    return { ok: false, reason: "bad-json" };
  }

  if (!matchesSchema(data, options.checkSchema ?? options.schema)) {
    return { ok: false, reason: "schema-mismatch" };
  }

  writeCache(cacheKey, data);
  return { ok: true, data: data as T, cached: false };
}
