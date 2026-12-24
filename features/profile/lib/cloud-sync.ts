import type { Profile } from "@/types/profile";

/**
 * Keeps the traveller's preferences in the database as well as on the
 * device, keyed by a random id made once per browser. Every call is best
 * effort: offline or a database outage leaves the device copy working.
 */

const DEVICE_KEY = "yatra-device-id";
let pending: ReturnType<typeof setTimeout> | undefined;

export function deviceId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

function isProfile(value: unknown): value is Profile {
  const v = value as Profile | null;
  return Boolean(v && typeof v === "object" && typeof v.preferences === "object" && typeof v.updatedAt === "string");
}

export async function fetchCloudProfile(): Promise<Profile | null> {
  const id = deviceId();
  if (!id) return null;
  try {
    const res = await fetch("/api/preferences", { cache: "no-store", headers: { "x-yatra-device": id } });
    if (!res.ok) return null;
    const { profile } = (await res.json()) as { profile?: unknown };
    return isProfile(profile) ? profile : null;
  } catch {
    return null;
  }
}

/** Saves after a short pause, so a burst of taps is one write. */
export function saveCloudProfile(profile: Profile): void {
  const id = deviceId();
  if (!id) return;
  clearTimeout(pending);
  pending = setTimeout(() => {
    void fetch("/api/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ device: id, profile }),
      keepalive: true,
    }).catch(() => {});
  }, 600);
}

/** True when `remote` is newer than `local` and should replace it. */
export function remoteWins(local: Profile | null, remote: Profile | null): boolean {
  if (!remote) return false;
  if (!local) return true;
  return Date.parse(remote.updatedAt) > Date.parse(local.updatedAt);
}
