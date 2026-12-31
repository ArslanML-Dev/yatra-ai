// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/db/supabase-public";
import type { Pick } from "@/features/picks/lib/pick";
import { linkAccount, type SignInFailure } from "./account";

/**
 * Sign in with Google or with email and password, through Supabase Auth's
 * REST API (no extra library). After sign-in, the user's token links them
 * to their Yatranama account (/api/account), and their saved progress loads.
 */

const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
/** Set while the owner signs in to /dashboard; the callback then hands the token to that page. */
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

/** Google sign-in for /dashboard. The traveller account on this browser stays as it is. */
export function signInToAdmin(): void {
  sessionStorage.setItem(ADMIN_PENDING, "1");
  signInWithGoogle();
}

/** On the callback page: keeps the token for /dashboard, in this tab only. False for a normal sign-in. */
export function finishAdminSignIn(accessToken: string): boolean {
  if (!sessionStorage.getItem(ADMIN_PENDING)) return false;
  sessionStorage.removeItem(ADMIN_PENDING);
  sessionStorage.setItem(ADMIN_TOKEN, accessToken);
  window.location.replace("/dashboard");
  return true;
}

export type UsageReport = {
  /** How many days it covers. */
  range: number;
  since: string;
  /** False when the security record was altered. */
  recordWhole?: boolean;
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

export interface PickQueue {
  /** How many are waiting in all; `picks` holds the ten oldest. */
  waiting: number;
  picks: (Pick & { state: "waiting" | "live"; photo: string | null; reports: string[] })[];
  reviews: { id: string; pick: string; name: string; stars: number; words: string; by: string; hidden: boolean; reports: string[] }[];
  live: Pick[];
}

/** One of the owner's functions; the database checks who is asking. */
async function askAsOwner(fn: string, args: object): Promise<Response | null> {
  const token = sessionStorage.getItem(ADMIN_TOKEN);
  if (!token) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { ...headers, Authorization: `Bearer ${token}` },
    body: JSON.stringify(args),
  }).catch(() => null);
  return res?.ok ? res : null;
}

export async function readPickQueue(): Promise<PickQueue | null> {
  const res = await askAsOwner("picks_queue", {});
  return res ? ((await res.json()) as PickQueue) : null;
}

export interface FeedbackReport {
  totals: { about: string; good: number; bad: number }[];
  words: { id: number; about: string; good: boolean; words: string; day: string }[];
}

export async function readFeedbackReport(): Promise<FeedbackReport | null> {
  const res = await askAsOwner("feedback_report", {});
  return res ? ((await res.json()) as FeedbackReport) : null;
}

export interface FounderBoard {
  messages: number; people: number; whatsapp: number; trips: number; went: number; waiting: number; picks: number; verified: Record<string, number>;
  vendorPaid: number; proPaid: number; earned: number; stuck: number; loops: number;
  vendors: { id: string; name: string; vpa: string; phone: string; city: string; about: string; state: "new" | "paid" | "verified"; flagged: boolean; on: string }[];
  notes: { title: string; went: boolean; rating: number | null; note: string | null }[];
  ideas: { id: number; name: string; place: string; dates: string; about: string }[];
  posts: { id: number; channel: string; words: string }[];
  jobs: { job: string; ok: boolean; note: string; at: string }[];
  checked: string[];
}
export async function readFounderBoard(): Promise<FounderBoard | null> {
  const res = await askAsOwner("founder_board", {});
  return res ? ((await res.json()) as FounderBoard) : null;
}
/** One of the founder's few actions (founder_do, founder_check). Null when it wasn't saved. */
export async function doAsFounder(what: string, id: string, extra?: string): Promise<object | null> {
  if (what === "check" || what === "uncheck") return (await askAsOwner("founder_check", { p_place: id, p_on: what === "check" })) && {};
  const res = await askAsOwner("founder_do", { p_what: what, p_id: id, p_extra: extra ?? null });
  return res ? ((await res.json()) as object | null) : null;
}

/** Keeps or removes a pick, or one of its reviews. True when saved. */
export const decideOnPick = async (id: string, keep: boolean, review?: string): Promise<boolean> =>
  (await askAsOwner("picks_decide", { p_id: id, p_review: review ?? null, p_keep: keep })) !== null;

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

/** One text for every failed login, so it never says whether an email has an account. */
const WRONG = "Those details don't match, or the email isn't confirmed yet. Check your inbox and try again.";

function authError(mode: "signup" | "login", body: Session): string {
  if (mode === "login") return WRONG;
  const raw = body.error_description || body.msg || body.error || "";
  if (/password/i.test(raw)) return "Use a password of at least 8 characters.";
  return "We couldn't create that account. Check the email, or log in if you already have one.";
}

/** Signs up or logs in with email. Returns an error or a notice for the screen, or null once signed in. */
export async function emailAuth(mode: "signup" | "login", email: string, password: string, code = ""): Promise<(Partial<SignInFailure> & { notice?: string }) | null> {
  const url =
    mode === "signup"
      ? `${SUPABASE_URL}/auth/v1/signup?redirect_to=${encodeURIComponent(callbackUrl())}`
      : `${SUPABASE_URL}/auth/v1/token?grant_type=password`;
  let body: Session;
  try {
    const res = await fetch(url, { method: "POST", headers, body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(15_000) });
    body = (await res.json()) as Session;
    if (!res.ok) return { error: authError(mode, body) };
  } catch {
    return { error: "You seem to be offline. Try again when you have signal." };
  }
  if (!body.access_token) return { notice: `Check ${email} for a confirmation link, then come back and log in.` };
  return linkAccount(body.access_token, body.user?.email ?? email, code);
}

/**
 * Emails a link that sets a new password. It works once and expires. The answer is the same
 * for every address, so it never says who has an account; only a lost connection is an error.
 */
export async function sendResetLink(email: string): Promise<{ error?: string; notice?: string }> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(callbackUrl())}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status >= 500) return { error: "We couldn't send a link right now. Try again in a few minutes." };
  } catch {
    return { error: "You seem to be offline. Try again when you have signal." };
  }
  return { notice: `If ${email} has an account, a link to set a new password is on its way. It works once. If nothing arrives in a few minutes, check spam, or use Google if this is a Google address.` };
}

/** Sets the new password with the token from the emailed link. Returns what went wrong, or null. */
export async function setNewPassword(accessToken: string, password: string): Promise<string | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: "PUT",
      headers: { ...headers, Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ password }),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) return null;
    const body = (await res.json().catch(() => ({}))) as { error_code?: string };
    if (body.error_code === "same_password") return "That is already your password. Choose a different one.";
    if (body.error_code === "weak_password" || res.status === 422) return "Choose a stronger password of at least 8 characters.";
    if (res.status === 401 || res.status === 403) return "This link has expired. Ask for a new one from the log-in screen.";
    return "We couldn't save that password. Try again in a minute.";
  } catch {
    return "You seem to be offline. Try again when you have signal.";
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
