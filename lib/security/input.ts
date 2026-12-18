/**
 * Validation for text people type into the app. There is no database
 * behind these inputs (search runs on the device and contacts stay in
 * localStorage), so the goal is to keep values short, printable and in
 * the expected shape before they are stored, rendered or put in a link.
 */

const MAX_QUERY_LENGTH = 80;
const MAX_NAME_LENGTH = 40;

// Control characters (C0, DEL, C1) never belong in typed text.
const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/g;

/** Trims, drops control characters and caps the length of a search query. */
export function sanitizeSearchQuery(raw: string): string {
  return raw.replace(CONTROL_CHARS, " ").replace(/\s+/g, " ").trimStart().slice(0, MAX_QUERY_LENGTH);
}

/** A contact name: printable text only, no markup characters. */
export function sanitizeContactName(raw: string): string {
  return raw.replace(CONTROL_CHARS, "").replace(/[<>"'`]/g, "").trim().slice(0, MAX_NAME_LENGTH);
}

/**
 * Normalizes an Indian mobile number to its 10 digits, accepting +91,
 * 91 or 0 prefixes and spaces or dashes. Returns null when it isn't one.
 */
export function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/[\s()-]/g, "").replace(/^(\+91|0091|91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}
