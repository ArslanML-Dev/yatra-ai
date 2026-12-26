// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import { env } from "@/config/env";
import { countUsage } from "@/lib/usage/record";
import { takeSharedSlot } from "@/lib/security/shared-limit";
import { cacheGet, cacheKey, cacheSet, once } from "@/lib/cache/shared-cache";
import { createBreaker } from "@/lib/server/breaker";

/**
 * The ONE place the app talks to Gemini. Every call gets: a schema
 * check on the output, a timeout, a response cache and a per-user rate
 * limit. It never throws — callers get `{ ok: false }` and fall back to
 * the rule-based code, so the app works without AI.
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

/** One function Gemini may call (function calling). */
export interface FunctionSpec {
  name: string;
  description: string;
  parameters: JsonSchema;
}

export interface FunctionCall {
  name: string;
  args: Record<string, unknown>;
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

interface CallOptions {
  prompt: string;
  /** Identifies the caller for rate limiting (IP today; user id later). */
  userKey: string;
  timeoutMs?: number;
  /** Optional audio or image sent with the prompt (base64). */
  media?: { mimeType: string; data: string };
}

// Flash-Lite: the larger Flash models took 30-60 s per call (2026-12-05),
// past the 15 s timeout; see tests/gemini-model.test.ts.
const DEFAULT_MODEL = "gemini-3.1-flash-lite";
const DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_TIMEOUT_MS = 15_000;
const CACHE_SECONDS = 60 * 60;
/** Gemini's own passing trouble, worth one more try. */
const PASSING = new Set([500, 502, 503]);
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_CALLS = 20;
// Backstop when the per-user key is spoofed or rotated: caps total paid
// calls per minute, on this server and across all of them.
const GLOBAL_RATE_LIMIT_MAX_CALLS = 200;
const GLOBAL_KEY = "*";

// The cache is per server. The limits are kept here and in the counter all
// servers share (lib/security/shared-limit.ts).
const callLog = new Map<string, number[]>();
const breaker = createBreaker();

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

/** Function declarations use OpenAPI-style uppercase type names. */
export function toOpenApiSchema(schema: JsonSchema): Record<string, unknown> {
  const out: Record<string, unknown> = { type: schema.type.toUpperCase() };
  if (schema.description) out.description = schema.description;
  if (schema.enum) out.enum = schema.enum;
  if (schema.required) out.required = schema.required;
  if (schema.items) out.items = toOpenApiSchema(schema.items);
  if (schema.properties) {
    out.properties = Object.fromEntries(
      Object.entries(schema.properties).map(([key, sub]) => [key, toOpenApiSchema(sub)]),
    );
  }
  return out;
}

/** Best-effort per-user key for rate limiting (no accounts yet).
 * x-real-ip is set by the platform (Vercel); x-forwarded-for can be
 * client-supplied, so it is only a fallback (the global cap backs it up). */
/** Whether Gemini is configured on this server, and which model it uses. */
export function geminiStatus(): { enabled: boolean; model: string } {
  return { enabled: Boolean(env.GEMINI_API_KEY), model: env.GEMINI_MODEL || DEFAULT_MODEL };
}

export function userKeyFrom(request: Request): string {
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0];
  return ip?.trim() || "anonymous";
}

/** Calls by `key` inside the current window (also prunes old entries). */
function recentCalls(key: string, now: number): number[] {
  const recent = (callLog.get(key) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  callLog.set(key, recent);
  return recent;
}

/** Sliding-window limit, per user and in total: true if a call may go out now. */
async function takeRateLimitSlot(userKey: string): Promise<boolean> {
  const allowed =
    takeLocalSlot(userKey) &&
    (await takeSharedSlot("ai", userKey, RATE_LIMIT_MAX_CALLS)) === 0 &&
    (await takeSharedSlot("ai-all", GLOBAL_KEY, GLOBAL_RATE_LIMIT_MAX_CALLS)) === 0;
  await countUsage("ai", allowed ? "asked" : "over the limit");
  return allowed;
}

function takeLocalSlot(userKey: string): boolean {
  const now = Date.now();
  const mine = recentCalls(userKey, now);
  const all = recentCalls(GLOBAL_KEY, now);
  if (mine.length >= RATE_LIMIT_MAX_CALLS || all.length >= GLOBAL_RATE_LIMIT_MAX_CALLS) return false;
  mine.push(now);
  all.push(now);
  return true;
}

type Part = { text?: string; thought?: boolean; functionCall?: { name?: string; args?: Record<string, unknown> } };

/** Non-thought parts of the first candidate. */
function responseParts(body: unknown): Part[] {
  const parts = (body as { candidates?: { content?: { parts?: Part[] } }[] })?.candidates?.[0]?.content?.parts;
  return Array.isArray(parts) ? parts.filter((p) => !p.thought) : [];
}

function partsText(parts: Part[]): string {
  return parts.map((p) => (typeof p.text === "string" ? p.text : "")).join("");
}

/**
 * Shared core: cache lookup, then one call to Gemini however many people are
 * waiting for the same answer. Only successful results are cached. Voice and
 * pictures never leave this server's memory.
 */
async function postGenerate<T>(
  options: CallOptions,
  extraBody: Record<string, unknown>,
  parse: (body: unknown) => GeminiResult<T>,
): Promise<GeminiResult<T>> {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return { ok: false, reason: "no-key" };

  const model = env.GEMINI_MODEL || DEFAULT_MODEL;
  const key = cacheKey("ai", model, options.prompt, extraBody, options.media?.data ?? "");
  const ownOnly = options.media !== undefined;
  const kept = await cacheGet<T>(key, ownOnly);
  if (kept !== undefined) return { ok: true, data: kept, cached: true };

  return once(key, async () => {
    // While Gemini is down, answer from the rules at once and don't use up anyone's allowance.
    if (!breaker.allows()) return { ok: false, reason: "network" };
    if (!(await takeRateLimitSlot(options.userKey))) return { ok: false, reason: "rate-limited" };
    const result = await askGemini(model, apiKey, options, extraBody, parse);
    if (result.ok) await cacheSet(key, result.data, CACHE_SECONDS, ownOnly);
    return result;
  });
}

/** POST with timeout, then `parse` turns the reply into the result (or a failure). */
async function askGemini<T>(
  model: string,
  apiKey: string,
  options: CallOptions,
  extraBody: Record<string, unknown>,
  parse: (body: unknown) => GeminiResult<T>,
): Promise<GeminiResult<T>> {
  const baseUrl = env.GEMINI_BASE_URL || DEFAULT_BASE_URL;
  const signal = AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const send = () =>
    fetch(`${baseUrl}/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: options.prompt }, ...(options.media ? [{ inlineData: options.media }] : [])] }],
        ...extraBody,
      }),
      signal,
    });
  let res: Response;
  try {
    res = await send();
    if (PASSING.has(res.status)) {
      await new Promise((done) => setTimeout(done, 300 + Math.random() * 400));
      res = await send();
    }
  } catch (error) {
    breaker.report(false);
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    console.warn(`[gemini] request failed: ${timedOut ? "timeout" : "network"}`);
    await countUsage("error", timedOut ? "ai timeout" : "ai network");
    return { ok: false, reason: timedOut ? "timeout" : "network" };
  }
  // 429 is Google's own limit: resting is the right answer to that too.
  breaker.report(res.status < 500 && res.status !== 429);

  if (!res.ok) {
    // Log status only — never the request (it carries the key header).
    console.warn(`[gemini] HTTP ${res.status}`);
    await countUsage("error", `ai http ${res.status}`);
    return { ok: false, reason: "http-error" };
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { ok: false, reason: "bad-json" };
  }
  const result = parse(body);
  if (!result.ok) await countUsage("error", `ai ${result.reason}`);
  return result;
}

/** Asks Gemini for JSON matching `schema`. Never throws. */
export async function generateJson<T>(
  options: CallOptions & {
    schema: JsonSchema;
    /** Looser schema for the local check (defaults to `schema`) — lets a
     * caller drop bad items itself instead of rejecting the whole reply. */
    checkSchema?: JsonSchema;
  },
): Promise<GeminiResult<T>> {
  const extraBody = {
    generationConfig: { responseFormat: { text: { mimeType: "APPLICATION_JSON", schema: options.schema } } },
  };
  return postGenerate<T>(options, extraBody, (body) => {
    let data: unknown;
    try {
      data = JSON.parse(partsText(responseParts(body)));
    } catch {
      return { ok: false, reason: "bad-json" };
    }
    if (!matchesSchema(data, options.checkSchema ?? options.schema)) return { ok: false, reason: "schema-mismatch" };
    return { ok: true, data: data as T, cached: false };
  });
}

/**
 * Function calling: Gemini either calls some of `functions` or replies in
 * text. Arguments are NOT trusted here — the caller validates each call.
 */
export async function callFunctions(
  options: CallOptions & { functions: FunctionSpec[] },
): Promise<GeminiResult<{ calls: FunctionCall[]; text: string }>> {
  const extraBody = {
    tools: [
      {
        functionDeclarations: options.functions.map((f) => ({
          name: f.name,
          description: f.description,
          parameters: toOpenApiSchema(f.parameters),
        })),
      },
    ],
    toolConfig: { functionCallingConfig: { mode: "AUTO" } },
  };
  return postGenerate(options, extraBody, (body) => {
    const parts = responseParts(body);
    const calls = parts
      .filter((p) => typeof p.functionCall?.name === "string")
      .map((p) => ({ name: p.functionCall!.name!, args: p.functionCall!.args ?? {} }));
    const text = partsText(parts).trim();
    if (calls.length === 0 && !text) return { ok: false, reason: "bad-json" };
    return { ok: true, data: { calls, text }, cached: false };
  });
}

/** Long enough for one sentence at the mic, short enough to be useless if copied. */
const LIVE_TOKEN_MS = 90_000;

/**
 * A one-use pass for a browser to open one Gemini Live session, locked to
 * `setup`. The API key never leaves the server.
 */
export async function createLiveToken(userKey: string, setup: Record<string, unknown>): Promise<GeminiResult<string>> {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return { ok: false, reason: "no-key" };
  if (!(await takeRateLimitSlot(userKey))) return { ok: false, reason: "rate-limited" };
  // Live tokens exist only in v1alpha.
  const baseUrl = (env.GEMINI_BASE_URL || DEFAULT_BASE_URL).replace(/\/v1\w*$/, "");
  const expireTime = new Date(Date.now() + LIVE_TOKEN_MS).toISOString();
  try {
    const res = await fetch(`${baseUrl}/v1alpha/auth_tokens`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ uses: 1, expireTime, newSessionExpireTime: expireTime, bidiGenerateContentSetup: setup }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.warn(`[gemini] live token HTTP ${res.status}`);
      return { ok: false, reason: "http-error" };
    }
    const { name } = (await res.json()) as { name?: unknown };
    return typeof name === "string" ? { ok: true, data: name, cached: false } : { ok: false, reason: "schema-mismatch" };
  } catch {
    return { ok: false, reason: "network" };
  }
}
