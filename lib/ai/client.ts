// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

const DEFAULT_TIMEOUT_MS = 20_000;

/**
 * Browser-side call to one of our /api/ai/* routes. Returns null on any
 * failure (offline, timeout, non-2xx, bad JSON) so every caller has one
 * simple branch: null -> use the rule-based behaviour.
 */
export async function postAi<T>(path: string, body: unknown, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T | null> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** A place's story through the CDN-cached GET endpoint; null on any failure. */
export async function getStory<T>(placeId: string, lang?: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T | null> {
  try {
    const q = new URLSearchParams({ placeId, ...(lang ? { lang } : {}) });
    const res = await fetch(`/api/ai/place?${q}`, { signal: AbortSignal.timeout(timeoutMs) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
