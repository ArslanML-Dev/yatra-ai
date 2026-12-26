// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";

/**
 * Stops asking a service that keeps failing. After `failures` in a row it
 * stays "open" for `restMs`: callers get their fallback at once instead of
 * waiting for another timeout. Then one call is let through to try again.
 */
export interface Breaker {
  /** True when a call may go out now. */
  allows(now?: number): boolean;
  report(ok: boolean, now?: number): void;
}

export function createBreaker(failures = 5, restMs = 30_000): Breaker {
  let failed = 0;
  let openUntil = 0;
  return {
    allows(now = Date.now()) {
      if (failed < failures) return true;
      if (now < openUntil) return false;
      // One trial call; everyone else waits another rest period for its answer.
      openUntil = now + restMs;
      return true;
    },
    report(ok, now = Date.now()) {
      failed = ok ? 0 : failed + 1;
      if (failed >= failures) openUntil = now + restMs;
    },
  };
}
