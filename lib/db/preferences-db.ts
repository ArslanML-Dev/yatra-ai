// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";

/**
 * Traveller preferences in Postgres (Supabase), keyed by a random device id.
 * The table has row-level security with no policies, so the publishable
 * key can only reach it through the get_/save_preferences functions (see
 * supabase/migrations). The URL and publishable key are public by design;
 * env vars override them for another project.
 */
const URL_DEFAULT = "https://yhrkfzpwckzkiwybkmxf.supabase.co";
const KEY_DEFAULT = "sb_publishable_qGg3Sz0g27cQmLoB8paxIw_G4vHEkSy";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isDeviceId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

async function rpc(fn: string, args: Record<string, unknown>): Promise<Response> {
  const base = process.env.SUPABASE_URL || URL_DEFAULT;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || KEY_DEFAULT;
  return fetch(`${base}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
}

export async function readPreferences(deviceId: string): Promise<unknown | null> {
  const res = await rpc("get_preferences", { p_device_id: deviceId });
  if (!res.ok) throw new Error(`get_preferences ${res.status}`);
  return (await res.json()) ?? null;
}

export async function writePreferences(deviceId: string, profile: unknown): Promise<void> {
  const res = await rpc("save_preferences", { p_device_id: deviceId, p_preferences: profile });
  if (!res.ok) throw new Error(`save_preferences ${res.status}`);
}
