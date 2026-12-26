// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Reading JSON from our own server. Two callers asking for the same address at
 * once share one request, and a dropped connection or a server hiccup is tried
 * again after a short, growing, slightly random wait. A 4xx answer is final.
 */
const going = new Map<string, Promise<unknown>>();
const FIRST_WAIT_MS = 400;

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function load(url: string, tries: number, timeoutMs: number): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new HttpError(res.status);
      return await res.json();
    } catch (error) {
      if (attempt >= tries || (error instanceof HttpError && error.status < 500)) throw error;
      await wait(FIRST_WAIT_MS * 2 ** (attempt - 1) * (0.5 + Math.random()));
    }
  }
}

export function getJson<T>(url: string, { tries = 3, timeoutMs = 12_000 } = {}): Promise<T> {
  let job = going.get(url);
  if (!job) {
    job = load(url, tries, timeoutMs).finally(() => going.delete(url));
    going.set(url, job);
  }
  return job as Promise<T>;
}
