// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import { rpc } from "./preferences-db";

/**
 * Signed-in devices (supabase/migrations/20261227000000…). Each login gets a
 * random token in an HttpOnly cookie, so no script on the page can read it.
 * The database keeps only its hash, replaces it once a day and closes the
 * session if a replaced token is ever used again.
 */

const COOKIE = "__Host-yatra";
const MAX_AGE_S = 60 * 24 * 60 * 60;
const TOKEN = /^[0-9a-f]{64}$/;

export function sessionToken(request: Request): string | null {
  const found = (request.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  const value = found?.slice(COOKIE.length + 1) ?? "";
  return TOKEN.test(value) ? value : null;
}

/** The Set-Cookie value for a token, or for signing out when it is null. */
export function sessionCookie(token: string | null): string {
  return `${COOKIE}=${token ?? ""}; Path=/; Max-Age=${token ? MAX_AGE_S : 0}; HttpOnly; Secure; SameSite=Lax`;
}

async function call<T>(fn: string, args: Record<string, unknown>, userToken?: string): Promise<T> {
  const res = await rpc(fn, args, 8000, userToken);
  if (!res.ok) throw new Error(`${fn} ${res.status}`);
  return (await res.json()) as T;
}

export type OpenError = "wrong" | "code" | "wrong-code" | "taken" | "weak";
export type Opened = { token: string; error?: undefined } | { error: OpenError; token?: undefined };

export const signUp = (username: string, password: string, device: string, label: string) =>
  call<Opened>("session_signup", { p_username: username, p_password: password, p_device_id: device, p_label: label });

export const logIn = (username: string, password: string, code: string, label: string) =>
  call<Opened>("session_login", { p_username: username, p_password: password, p_code: code, p_label: label });

/** Google or email sign-in; `userToken` is the person's own Supabase token. */
export const linkSignIn = (userToken: string, device: string, code: string, label: string) =>
  call<Opened>("session_link", { p_device_id: device, p_code: code, p_label: label }, userToken);

export interface Kept {
  /** Set when the token was renewed. */
  token: string | null;
  progress: unknown;
  preferences: unknown;
}
/** Null when the session is over. */
export const readKept = (token: string) => call<Kept | null>("session_read", { p_token: token });

export const saveKept = (token: string, kept: { progress?: unknown; preferences?: unknown }) =>
  call<boolean>("session_save", { p_token: token, p_progress: kept.progress ?? null, p_preferences: kept.preferences ?? null });

export const listDevices = (token: string) => call<Record<string, unknown> | null>("session_list", { p_token: token });

export const closeSession = (token: string, id: string | null, others: boolean) =>
  call<boolean>("session_close", { p_token: token, p_id: id, p_others: others });

export const twoStep = (token: string, action: "start" | "on" | "off", code: string) =>
  call<{ secret?: string; codes?: string[]; error?: string } | null>("session_two_step", { p_token: token, p_action: action, p_code: code });

/** "Chrome on Android": enough to recognise a device, and nothing more. */
export function deviceLabel(userAgent: string): string {
  const pick = (rules: [RegExp, string][], other: string) => rules.find(([re]) => re.test(userAgent))?.[1] ?? other;
  const browser = pick([[/Edg/, "Edge"], [/OPR|Opera/, "Opera"], [/SamsungBrowser/, "Samsung Internet"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]], "Browser");
  const system = pick([[/Android/, "Android"], [/iPhone/, "iPhone"], [/iPad/, "iPad"], [/Windows/, "Windows"], [/CrOS/, "ChromeOS"], [/Mac OS X/, "Mac"], [/Linux/, "Linux"]], "another device");
  return `${browser} on ${system}`;
}

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
/** The secret as authenticator apps expect it typed. */
export function hexToBase32(hex: string): string {
  const bits = [...hex].map((c) => parseInt(c, 16).toString(2).padStart(4, "0")).join("");
  return (bits.match(/.{1,5}/g) ?? []).map((b) => BASE32[parseInt(b.padEnd(5, "0"), 2)]).join("");
}
