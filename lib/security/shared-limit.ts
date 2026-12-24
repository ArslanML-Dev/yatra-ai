// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import { createHmac } from "node:crypto";
import { env } from "@/config/env";
import { rpc } from "@/lib/db/preferences-db";

/**
 * Request limits that every server shares, counted in Postgres
 * (take_api_slot in supabase/migrations). The in-memory limits in
 * api-guard.ts and gemini.ts run first and cost nothing; this one catches a
 * caller whose requests land on several servers.
 *
 * The database never sees an IP address. It gets a hash made with a server
 * secret, different each day, so nobody can turn it back into an address or
 * use up someone else's limit. If the database is slow or down, the call goes
 * ahead on the in-memory limit alone: a traveller must never be locked out
 * because a counter failed.
 */

const TIMEOUT_MS = 600;
/** After a failure, skip the database for a while instead of slowing every call. */
const PAUSE_MS = 30_000;
let pausedUntil = 0;

function bucketFor(scope: string, key: string, secret: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return createHmac("sha256", secret).update(`${day}|${scope}|${key}`).digest("hex").slice(0, 40);
}

/** Counts one call by `key` in `scope`; returns seconds to wait, or 0 if allowed. */
export async function takeSharedSlot(scope: string, key: string, max: number, windowSeconds = 60): Promise<number> {
  const secret = env.GEMINI_API_KEY;
  if (!env.IS_LIVE || !secret || Date.now() < pausedUntil) return 0;
  try {
    const res = await rpc("take_api_slot", { p_bucket: bucketFor(scope, key, secret), p_max: max, p_window_s: windowSeconds }, TIMEOUT_MS);
    if (!res.ok) throw new Error(`take_api_slot ${res.status}`);
    const wait: unknown = await res.json();
    return typeof wait === "number" && wait > 0 ? wait : 0;
  } catch {
    pausedUntil = Date.now() + PAUSE_MS;
    console.warn("[limits] shared counter unavailable, using this server's own");
    return 0;
  }
}
