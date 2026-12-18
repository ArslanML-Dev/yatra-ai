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

export async function readProgress(deviceId: string): Promise<unknown | null> {
  const res = await rpc("get_progress", { p_device_id: deviceId });
  if (!res.ok) throw new Error(`get_progress ${res.status}`);
  return (await res.json()) ?? null;
}

export async function writeProgress(deviceId: string, data: unknown): Promise<void> {
  const res = await rpc("save_progress", { p_device_id: deviceId, p_data: data });
  if (!res.ok) throw new Error(`save_progress ${res.status}`);
}

export type AccountResult = { key: string } | { error: "taken" | "wrong" | "locked" | "weak" | "down" };

/** Postgres raises these by name (supabase/migrations/…accounts_and_progress.sql). */
function accountError(body: string): AccountResult {
  if (body.includes("taken")) return { error: "taken" };
  if (body.includes("locked")) return { error: "locked" };
  if (body.includes("weak_password")) return { error: "weak" };
  return { error: "down" };
}

export async function signUp(username: string, password: string, deviceId: string): Promise<AccountResult> {
  const res = await rpc("account_signup", { p_username: username, p_password: password, p_device_id: deviceId });
  if (!res.ok) return accountError(await res.text());
  const key = await res.json();
  return isDeviceId(key) ? { key } : { error: "down" };
}

export async function logIn(username: string, password: string): Promise<AccountResult> {
  const res = await rpc("account_login", { p_username: username, p_password: password });
  if (!res.ok) return accountError(await res.text());
  const key = await res.json();
  return isDeviceId(key) ? { key } : { error: "wrong" };
}

export interface SosTrackInput {
  id: string;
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
  });
  if (!res.ok) throw new Error(`upsert_sos_track ${res.status}`);
}

export async function readSosTrack(id: string): Promise<unknown | null> {
  const res = await rpc("get_sos_track", { p_id: id });
  if (!res.ok) throw new Error(`get_sos_track ${res.status}`);
  return (await res.json()) ?? null;
}

export async function linkTelegram(code: string, chatId: number, name: string): Promise<void> {
  const res = await rpc("link_telegram", { p_code: code, p_chat_id: chatId, p_name: name });
  if (!res.ok) throw new Error(`link_telegram ${res.status}`);
}

export async function telegramChats(codes: string[]): Promise<number[]> {
  const res = await rpc("telegram_chats", { p_codes: codes });
  if (!res.ok) throw new Error(`telegram_chats ${res.status}`);
  return ((await res.json()) as number[] | null) ?? [];
}

export async function telegramLinked(codes: string[]): Promise<string[]> {
  const res = await rpc("telegram_linked", { p_codes: codes });
  if (!res.ok) throw new Error(`telegram_linked ${res.status}`);
  return ((await res.json()) as string[] | null) ?? [];
}
