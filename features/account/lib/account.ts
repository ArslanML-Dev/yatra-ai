// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { createLocalStore } from "@/lib/utils/local-store";
import { deviceId } from "@/features/profile/lib/cloud-sync";

/**
 * A light account: username and password, checked by the database. Signing
 * in gives this browser the account's sync key (it becomes the device id),
 * so the trip, saved places and preferences stored under that key load here
 * and keep saving as the traveller goes.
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
  return v && typeof v.username === "string" && /^[a-z0-9_.]{3,24}$/.test(v.username) ? { username: v.username } : null;
}

export const accountStore = createLocalStore<Account | null>("yatra-account", parseAccount, null);

/** Only same-site paths, so a stored value can't send the browser elsewhere. */
export function safePath(path: unknown): string {
  return typeof path === "string" && /^\/(?!\/)[\w\-/?=&%.]*$/.test(path) ? path : "/";
}

async function getJson(url: string): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    return res.ok ? ((await res.json()) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Signs up or logs in. Returns an error message, or null on success (the page then reloads). */
export async function authenticate(action: "signup" | "login", username: string, password: string): Promise<string | null> {
  let res: Response;
  try {
    res = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, username, password, device: deviceId() }),
    });
  } catch {
    return "You seem to be offline. Try again when you have signal.";
  }
  const body = (await res.json().catch(() => ({}))) as { key?: string; username?: string; error?: string };
  if (!res.ok || !body.key || !body.username) return body.error ?? "Something went wrong. Try again.";

  localStorage.setItem(DEVICE_KEY, body.key);
  accountStore.set({ username: body.username });
  if (action === "signup") return null;

  // Logging in: bring this account's saved state onto this device, then
  // reopen the page the traveller was last on.
  const [progressBody, prefsBody] = await Promise.all([
    getJson(`/api/progress?device=${body.key}`),
    getJson(`/api/preferences?device=${body.key}`),
  ]);
  const progress = progressBody?.progress as Progress | null | undefined;
  if (progress?.trip) localStorage.setItem(TRIP_KEY, JSON.stringify(progress.trip));
  if (Array.isArray(progress?.savedPlaceIds)) localStorage.setItem(SAVED_KEY, JSON.stringify(progress.savedPlaceIds));
  if (Array.isArray(progress?.sosContacts)) localStorage.setItem(CONTACTS_KEY, JSON.stringify(progress.sosContacts));
  if (typeof progress?.sosName === "string") localStorage.setItem(SOS_NAME_KEY, JSON.stringify(progress.sosName));
  if (prefsBody?.profile) localStorage.setItem(PROFILE_KEY, JSON.stringify(prefsBody.profile));
  window.location.assign(safePath(progress?.lastPath));
  return null;
}

/** Signs out and clears this device's copy, so the next person starts fresh. */
export function signOut(): void {
  for (const key of ["yatra-account", DEVICE_KEY, TRIP_KEY, SAVED_KEY, PROFILE_KEY, CONTACTS_KEY, SOS_NAME_KEY]) {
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
