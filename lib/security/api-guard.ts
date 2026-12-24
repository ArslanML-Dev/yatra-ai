// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * The front door for every /api route, run before any work or any
 * Gemini call. Four cheap checks, in order of cost:
 *
 *  1. Cross-site calls are refused. The browser stamps every fetch with
 *     Sec-Fetch-Site and Origin, and our own pages are always same-origin,
 *     so another site can't use this server as a free Gemini proxy.
 *  2. Script and scraper user agents are refused (curl, python-requests,
 *     Go, Scrapy...). Not a wall, a speed bump: it stops lazy abuse.
 *  3. Bodies are capped by Content-Length before they are parsed.
 *  4. A per-IP sliding window (30 calls a minute) returns 429 with
 *     Retry-After instead of queueing work.
 *
 * The window is kept twice: in this server's memory, which is free and
 * instant, and in a counter all servers share (shared-limit.ts).
 */
import { takeSharedSlot } from "./shared-limit";

export const API_WINDOW_MS = 60_000;
export const API_MAX_CALLS_PER_WINDOW = 30;
export const DEFAULT_MAX_BODY_BYTES = 64 * 1024;
const MAX_TRACKED_CLIENTS = 5_000;

const BOT_UA =
  /\b(curl|wget|python-requests|python-urllib|aiohttp|httpx|go-http-client|okhttp|java\/|libwww|scrapy|httpclient|axios\/|node-fetch|postmanruntime|insomnia)\b/i;

const hits = new Map<string, number[]>();

export interface GuardOptions {
  maxBodyBytes?: number;
  /** A route with its own allowance, so other calls can't use it up. */
  own?: { scope: string; max: number };
  /** For tests. */
  now?: number;
}

function json(status: number, error: string, headers: Record<string, string> = {}): Response {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** The caller's IP as the platform reports it (Vercel sets x-real-ip). */
export function clientIp(request: Request): string {
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0];
  return ip?.trim() || "anonymous";
}

/** True when the request plainly comes from another website. */
export function isCrossSite(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== new URL(request.url).host;
  } catch {
    return true;
  }
}

/** True for a missing user agent or a known script/scraper client. */
export function isScriptClient(request: Request): boolean {
  const ua = request.headers.get("user-agent") ?? "";
  return ua.trim() === "" || BOT_UA.test(ua);
}

/** Records one call for `key`; returns seconds to wait, or 0 if allowed. */
export function takeSlot(key: string, now: number = Date.now(), max: number = API_MAX_CALLS_PER_WINDOW): number {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < API_WINDOW_MS);
  if (recent.length >= max) {
    hits.set(key, recent);
    return Math.max(1, Math.ceil((recent[0] + API_WINDOW_MS - now) / 1000));
  }
  recent.push(now);
  hits.delete(key);
  hits.set(key, recent);
  // Bounded memory: forget the least recently seen client first.
  if (hits.size > MAX_TRACKED_CLIENTS) hits.delete(hits.keys().next().value!);
  return 0;
}

/** Clears limiter state (tests only). */
export function resetApiGuard(): void {
  hits.clear();
}

/** Returns a ready error Response when the request must be refused, else null. */
export async function guardApiRequest(request: Request, options: GuardOptions = {}): Promise<Response | null> {
  if (isCrossSite(request)) return json(403, "Cross-site requests are not allowed");
  if (isScriptClient(request)) return json(403, "Automated clients are not allowed");

  if (request.method === "POST") {
    const length = Number(request.headers.get("content-length"));
    const max = options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;
    if (!Number.isFinite(length) || request.headers.get("content-length") === null) {
      return json(411, "Content-Length required");
    }
    if (length > max) return json(413, "Request body too large");
    if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
      return json(415, "Send JSON");
    }
  }

  const { scope, max } = options.own ?? { scope: "api", max: API_MAX_CALLS_PER_WINDOW };
  const ip = clientIp(request);
  const wait = takeSlot(`${scope}|${ip}`, options.now, max) || (await takeSharedSlot(scope, ip, max));
  if (wait > 0) return json(429, "Too many requests, try again shortly", { "Retry-After": String(wait) });
  return null;
}
