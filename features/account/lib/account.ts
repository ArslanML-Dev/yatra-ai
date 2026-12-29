// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { createLocalStore } from "@/lib/utils/local-store";
import { deviceId } from "@/features/profile/lib/cloud-sync";
import { takeReturn } from "./return-to";

/**
 * A light account. Signing in puts a session token in a cookie that page
 * scripts can't read; the trip, saved places and preferences kept under the
 * account then load here and keep saving as the traveller goes.
 */

export interface Account {
  username: string;
}

/** Same keys as features/itinerary/trip/persist.ts, saved-places-persist.ts and profile/lib/persist.ts. */
export const TRIP_KEY = "yatra-ai:trip:v1";
export const SAVED_KEY = "yatra-ai:saved-places:v1";
const PROFILE_KEY = "yatra-ai:profile:v1";
const DEVICE_KEY = "yatra-device-id";
/** features/emergency/lib/emergency-storage.ts */
const CONTACTS_KEY = "yatra-emergency-contacts";
const SOS_NAME_KEY = "yatra-sos-name";
/** features/itinerary/trip/bookings.ts */
const BOOKINGS_KEY = "yatra-ai:bookings:v1";

export interface Progress {
  trip?: unknown;
  savedPlaceIds?: string[];
  lastPath?: string;
  sosContacts?: unknown;
  sosName?: string;
  updatedAt: string;
}

function parseAccount(raw: unknown): Account | null {
  const v = raw as Account | null;
  return v && typeof v.username === "string" && v.username.length > 0 && v.username.length <= 120 ? { username: v.username } : null;
}

export const accountStore = createLocalStore<Account | null>("yatra-account", parseAccount, null);

/** Only same-site paths, so a stored value can't send the browser elsewhere. */
export function safePath(path: unknown): string {
  return typeof path === "string" && /^\/(?!\/)[\w\-/?=&%.]*$/.test(path) ? path : "/";
}

export interface SignInFailure {
  error: string;
  /** The password was right; the account also wants its second step. */
  needsCode?: boolean;
  field?: "username" | "password";
}

async function post(body: object): Promise<{ ok: boolean; status: number; body: Record<string, unknown> }> {
  try {
    const res = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    return { ok: res.ok, status: res.status, body: (await res.json().catch(() => ({}))) as Record<string, unknown> };
  } catch {
    return { ok: false, status: 0, body: { error: "You seem to be offline. Try again when you have signal." } };
  }
}

const failure = (body: Record<string, unknown>): SignInFailure => ({
  error: typeof body.error === "string" ? body.error : "Something went wrong. Try again.",
  needsCode: body.needsCode === true,
  ...(body.field === "username" || body.field === "password" ? { field: body.field } : {}),
});

/** Signs up or logs in with a username. Returns what went wrong, or null on success (the page then reloads). */
export async function authenticate(action: "signup" | "login", username: string, password: string, code = ""): Promise<SignInFailure | null> {
  const res = await post({ action, username, password, code, device: deviceId() });
  if (!res.ok) return failure(res.body);
  const name = username.trim().toLowerCase();
  if (action === "signup") accountStore.set({ username: name });
  else await adoptAccount(name);
  return null;
}

/**
 * Turns a Google or email sign-in (Supabase token) into a Yatranama session.
 * After a password reset, `closeOthers` signs out every other device.
 */
export async function linkAccount(accessToken: string, label: string, code = "", closeOthers = false): Promise<SignInFailure | null> {
  const res = await post({ action: "link", accessToken, code, device: deviceId() });
  if (!res.ok) return failure(res.body);
  if (closeOthers) await closeDevices({ others: true });
  await adoptAccount(label);
  return null;
}

/**
 * Brings the account's saved trip, places, contacts and preferences onto this
 * device (when it has any), then reopens the page the traveller was last on.
 */
async function adoptAccount(label: string): Promise<void> {
  accountStore.set({ username: label });
  const kept = await fetch("/api/progress", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<{ progress?: Progress | null; preferences?: unknown }>) : null))
    .catch(() => null);
  const progress = kept?.progress;
  if (progress?.trip) localStorage.setItem(TRIP_KEY, JSON.stringify(progress.trip));
  if (Array.isArray(progress?.savedPlaceIds)) localStorage.setItem(SAVED_KEY, JSON.stringify(progress.savedPlaceIds));
  if (Array.isArray(progress?.sosContacts)) localStorage.setItem(CONTACTS_KEY, JSON.stringify(progress.sosContacts));
  if (typeof progress?.sosName === "string") localStorage.setItem(SOS_NAME_KEY, JSON.stringify(progress.sosName));
  if (kept?.preferences) localStorage.setItem(PROFILE_KEY, JSON.stringify(kept.preferences));
  window.location.assign(safePath(takeReturn() ?? progress?.lastPath));
}

export interface AccountInfo {
  devices: { id: string; label: string; since: string; seen: string; here: boolean }[];
  events: { kind: string; label: string; at: string }[];
  twoStep: boolean;
  backupCodes: number;
}

/** The server says this device is no longer signed in. What is saved on the device stays. */
export function sessionEnded(): void {
  if (accountStore.get()) accountStore.set(null);
}

export async function readAccount(): Promise<AccountInfo | "signed-out" | "down"> {
  try {
    const res = await fetch("/api/account", { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (res.status === 401) return "signed-out";
    return res.ok ? ((await res.json()) as AccountInfo) : "down";
  } catch {
    return "down";
  }
}

/** Signs out one other device, or every other device. */
export const closeDevices = async (which: { id: string } | { others: true }): Promise<boolean> => (await post({ action: "signout", ...which })).ok;

export async function changeTwoStep(step: "start" | "on" | "off", code = ""): Promise<{ secret?: string; codes?: string[]; error?: string }> {
  return (await post({ action: "two-step", step, code })).body;
}

/** Signs out and clears this device's copy, so the next person starts fresh. */
export async function signOut(): Promise<void> {
  await post({ action: "signout" });
  for (const key of ["yatra-account", "yatra-auth", DEVICE_KEY, TRIP_KEY, SAVED_KEY, PROFILE_KEY, CONTACTS_KEY, SOS_NAME_KEY, BOOKINGS_KEY]) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
  // A full reload, so every store starts again from the cleared storage.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/");
}
