import { createLocalStore } from "@/lib/utils/local-store";
import { normalizeIndianMobile, sanitizeContactName } from "@/lib/security/input";

/**
 * Emergency data kept on the device so the SOS page works with no signal:
 * trusted contacts and the last location this phone reported.
 */

export interface TrustedContact {
  name: string;
  /** Ten-digit Indian mobile number. */
  phone: string;
}

export interface LastKnownLocation {
  lat: number;
  lng: number;
  accuracyM: number;
  at: string;
}

export const MAX_CONTACTS = 5;
const NO_CONTACTS: TrustedContact[] = [];

/** Contacts are re-validated on read, so a hand-edited entry can't reach a tel: link. */
export function parseContacts(raw: unknown): TrustedContact[] {
  if (!Array.isArray(raw)) return NO_CONTACTS;
  return raw
    .map((c) => ({ name: sanitizeContactName(String(c?.name ?? "")), phone: normalizeIndianMobile(String(c?.phone ?? "")) }))
    .filter((c): c is TrustedContact => Boolean(c.name && c.phone))
    .slice(0, MAX_CONTACTS);
}

export function parseLastLocation(raw: unknown): LastKnownLocation | null {
  const value = raw as Partial<LastKnownLocation> | null;
  if (!value || typeof value.lat !== "number" || typeof value.lng !== "number" || typeof value.at !== "string") return null;
  return { lat: value.lat, lng: value.lng, accuracyM: Number(value.accuracyM) || 0, at: value.at };
}

export const contactsStore = createLocalStore("yatra-emergency-contacts", parseContacts, NO_CONTACTS);
export const lastLocationStore = createLocalStore<LastKnownLocation | null>("yatra-last-location", parseLastLocation, null);

/**
 * An sms: link to several people at once. Android separates recipients
 * with commas and takes "?body="; iOS reads the same form.
 */
export function smsLink(phones: string[], body: string): string {
  return `sms:${phones.map((p) => `+91${p}`).join(",")}?body=${encodeURIComponent(body)}`;
}
