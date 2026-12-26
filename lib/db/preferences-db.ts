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
import { SUPABASE_KEY as KEY_DEFAULT, SUPABASE_URL as URL_DEFAULT } from "./supabase-public";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isDeviceId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** Calls one of the functions in supabase/migrations. */
export async function rpc(fn: string, args: Record<string, unknown>, timeoutMs = 8000, userToken?: string): Promise<Response> {
  const base = process.env.SUPABASE_URL || URL_DEFAULT;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || KEY_DEFAULT;
  return fetch(`${base}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, ...(userToken ? { Authorization: `Bearer ${userToken}` } : {}) },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(timeoutMs),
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

export interface SosTrackInput {
  id: string;
  /** Made by the sender's phone; only it can move the pin. */
  key: string | null;
  situation: string;
  sender: string;
  lat: number;
  lng: number;
  accuracy: number;
}

export async function writeSosTrack(t: SosTrackInput): Promise<void> {
  const res = await rpc("upsert_sos_track", {
    p_id: t.id,
    p_situation: t.situation,
    p_sender: t.sender,
    p_lat: t.lat,
    p_lng: t.lng,
    p_accuracy: Math.round(t.accuracy),
    p_key: t.key,
  });
  if (!res.ok) throw new Error(`upsert_sos_track ${res.status}`);
}

export async function readSosTrack(id: string): Promise<unknown | null> {
  const res = await rpc("get_sos_track", { p_id: id });
  if (!res.ok) throw new Error(`get_sos_track ${res.status}`);
  return (await res.json()) ?? null;
}
