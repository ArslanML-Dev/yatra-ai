// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/db/supabase-public";
import { deviceId } from "@/features/profile/lib/cloud-sync";
import { adoptAccount } from "./account";

/**
 * Sign in with Google or with email and password, through Supabase Auth's
 * REST API (no extra library). After sign-in, the user's token links them
 * to their sync key (link_auth_account), and their saved progress loads.
 */

const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
/** Set while the owner signs in to /admin; the callback then hands the token to that page. */
const ADMIN_PENDING = "yatra-admin-pending";
const ADMIN_TOKEN = "yatra-admin-token";

const callbackUrl = () => `${window.location.origin}/auth/callback`;

let googleCheck: Promise<boolean> | null = null;

/** True once Google sign-in is switched on in the Supabase project; checked once per page. */
export function googleSignInEnabled(): Promise<boolean> {
  googleCheck ??= fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
    .then((r) => (r.ok ? r.json() : null))
    .then((s: { external?: { google?: boolean } } | null) => s?.external?.google === true)
    .catch(() => false);
  return googleCheck;
}

export function signInWithGoogle(): void {
  const url = `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(callbackUrl())}`;
  // An external page (Supabase, then Google), not an app route.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(url);
}

/** Google sign-in for /admin. The traveller account on this browser stays as it is. */
export function signInToAdmin(): void {
  sessionStorage.setItem(ADMIN_PENDING, "1");
  signInWithGoogle();
}

/** On the callback page: keeps the token for /admin, in this tab only. False for a normal sign-in. */
export function finishAdminSignIn(accessToken: string): boolean {
  if (!sessionStorage.getItem(ADMIN_PENDING)) return false;
  sessionStorage.removeItem(ADMIN_PENDING);
  sessionStorage.setItem(ADMIN_TOKEN, accessToken);
  window.location.replace("/admin");
  return true;
}

export type UsageReport = {
  /** How many days it covers. */
  range: number;
  since: string;
  accounts: number;
  days: { day: string; hits: number }[];
  totals: { kind: string; label: string; hits: number }[];
};

/** Reads the totals. The database checks who is asking; "signed-out" also covers an expired hour-long token. */
export async function readUsageReport(days: number): Promise<UsageReport | "signed-out" | "not-admin" | "down"> {
  const token = sessionStorage.getItem(ADMIN_TOKEN);
  if (!token) return "signed-out";
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/usage_report`, {
      method: "POST",
      headers: { ...headers, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ p_days: days }),
    });
    if (res.ok) return { ...((await res.json()) as Omit<UsageReport, "range">), range: days };
    if (res.status === 401) {
      sessionStorage.removeItem(ADMIN_TOKEN);
      return "signed-out";
    }
    return (await res.text()).includes("not_admin") ? "not-admin" : "down";
  } catch {
    return "down";
  }
}

export function signOutOfAdmin(): void {
  sessionStorage.removeItem(ADMIN_TOKEN);
}

interface Session {
  access_token?: string;
  user?: { email?: string };
  error_description?: string;
  msg?: string;
  error?: string;
}

function authError(body: Session): string {
  const raw = body.error_description || body.msg || body.error || "";
  if (/invalid login/i.test(raw)) return "Wrong email or password.";
  if (/not confirmed/i.test(raw)) return "Please confirm your email first: open the link we sent you.";
  if (/already registered/i.test(raw)) return "That email already has an account. Log in instead.";
  if (/password/i.test(raw)) return "Use a password of at least 8 characters.";
  return raw || "Something went wrong. Try again.";
}

/** Signs up or logs in with email. Returns an error or a notice for the screen, or null once signed in. */
export async function emailAuth(mode: "signup" | "login", email: string, password: string): Promise<{ error?: string; notice?: string } | null> {
  const url =
    mode === "signup"
      ? `${SUPABASE_URL}/auth/v1/signup?redirect_to=${encodeURIComponent(callbackUrl())}`
      : `${SUPABASE_URL}/auth/v1/token?grant_type=password`;
  let body: Session;
  try {
    const res = await fetch(url, { method: "POST", headers, body: JSON.stringify({ email, password }) });
    body = (await res.json()) as Session;
    if (!res.ok) return { error: authError(body) };
  } catch {
    return { error: "You seem to be offline. Try again when you have signal." };
  }
  if (!body.access_token) return { notice: `Check ${email} for a confirmation link, then come back and log in.` };
  const failed = await finishSignIn(body.access_token, body.user?.email ?? email);
  return failed ? { error: failed } : null;
}

/** Links the signed-in user to their saved progress and loads it. Returns an error message, or null. */
export async function finishSignIn(accessToken: string, label: string): Promise<string | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/link_auth_account`, {
      method: "POST",
      headers: { ...headers, Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ p_device_id: deviceId() }),
    });
    const key = (await res.json()) as unknown;
    if (!res.ok || typeof key !== "string") return "Couldn't load your account. Try again.";
    localStorage.setItem("yatra-auth", JSON.stringify({ email: label }));
    await adoptAccount(key, label);
    return null;
  } catch {
    return "Couldn't reach your account. Check your connection and try again.";
  }
}

/** Reads the email from a Supabase access token (its payload), for the account label. */
export function emailFromToken(token: string): string {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))) as { email?: string };
    return payload.email || "Google account";
  } catch {
    return "Google account";
  }
}
