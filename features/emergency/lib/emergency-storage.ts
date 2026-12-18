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
  /** Optional: alerts also go here by email when the server has email switched on. */
  email?: string;
  /** Random code this contact uses once to link the Telegram alert bot. */
  telegramCode?: string;
}

export interface LastKnownLocation {
  lat: number;
  lng: number;
  accuracyM: number;
  at: string;
}

export const MAX_CONTACTS = 5;
export const EMAIL = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[a-z]{2,}$/i;

/** The traveller's own name, used to sign alerts ("This is Arslan"). */
export const senderNameStore = createLocalStore("yatra-sos-name", (raw) => sanitizeContactName(String(raw ?? "")), "");

export function newTelegramCode(): string {
  return crypto.randomUUID().replace(/-/g, "");
}
const NO_CONTACTS: TrustedContact[] = [];

/** Contacts are re-validated on read, so a hand-edited entry can't reach a tel: link. */
export function parseContacts(raw: unknown): TrustedContact[] {
  if (!Array.isArray(raw)) return NO_CONTACTS;
  return raw
    .map((c) => ({
      name: sanitizeContactName(String(c?.name ?? "")),
      phone: normalizeIndianMobile(String(c?.phone ?? "")),
      ...(typeof c?.email === "string" && EMAIL.test(c.email) ? { email: c.email as string } : {}),
      ...(typeof c?.telegramCode === "string" && /^[A-Za-z0-9_-]{16,40}$/.test(c.telegramCode) ? { telegramCode: c.telegramCode as string } : {}),
    }))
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
  return `sms:${phones.map((p) => (/^\d{10}$/.test(p) ? `+91${p}` : p)).join(",")}?body=${encodeURIComponent(body)}`;
}

/** A WhatsApp chat with this contact, message already typed. */
export function whatsappLink(phone: string, body: string): string {
  return `https://wa.me/91${phone}?text=${encodeURIComponent(body)}`;
}
