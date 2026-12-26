// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { isDeviceId } from "@/lib/db/preferences-db";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/db/supabase-public";
import { closeSession, deviceLabel, hexToBase32, linkSignIn, listDevices, logIn, sessionCookie, sessionToken, signUp, twoStep, type Opened } from "@/lib/db/sessions";

/**
 * GET -> { devices, events, twoStep, backupCodes } for the signed-in account.
 * POST { action, ... }:
 *   signup | login  { username, password, code?, device? }
 *   link            { accessToken, code?, device }   after Google or email sign-in
 *   signout         { id? | others? }                this device, one other, or all others
 *   two-step        { step: "start" | "on" | "off", code? }
 * A login answers with an HttpOnly session cookie, never with a key.
 */

const USERNAME = /^[a-z0-9_.]{3,24}$/;
const JWT = /^[\w-]{10,3000}\.[\w-]{10,3000}\.[\w-]{10,1000}$/;
/** One text for every failed login, so it never says which part was wrong. */
const WRONG = "Those details don't match. Check them and try again. After many tries, wait 15 minutes.";
const TEXT = {
  wrong: WRONG,
  taken: "That username can't be used. Try another.",
  weak: "Use a password of at least 8 characters.",
  code: "Enter the 6-digit code from your authenticator app.",
  "wrong-code": "That code didn't work. Wait for the next one, or use a backup code.",
} as const;

const NO_STORE = { "Cache-Control": "no-store" };
const say = (status: number, error: string, extra: object = {}) => Response.json({ error, ...extra }, { status, headers: NO_STORE });
const signedOut = () => Response.json({ error: "Please log in again." }, { status: 401, headers: { ...NO_STORE, "Set-Cookie": sessionCookie(null) } });
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

function answer(result: Opened): Response {
  if (result.token) return Response.json({ ok: true }, { headers: { ...NO_STORE, "Set-Cookie": sessionCookie(result.token) } });
  const error = result.error ?? "wrong";
  return say(error === "taken" || error === "weak" ? 400 : 401, TEXT[error] ?? WRONG, error === "code" || error === "wrong-code" ? { needsCode: true } : {});
}

/** Ends the Supabase session: ours takes over, so its refresh token must not stay usable. */
const endSupabaseSession = (accessToken: string) =>
  fetch(`${SUPABASE_URL}/auth/v1/logout?scope=local`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(3000),
  }).catch(() => {});

export const GET = api("account", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const token = sessionToken(request);
  if (!token) return signedOut();
  try {
    const info = await listDevices(token);
    return info ? Response.json(info, { headers: NO_STORE }) : signedOut();
  } catch {
    return say(503, "Accounts are unavailable right now. Try again in a minute.");
  }
});

export const POST = api("account", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: 8192 });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return say(400, "Bad request");
  const code = str(body.code, 20).trim();
  const label = deviceLabel(request.headers.get("user-agent") ?? "");

  try {
    switch (body.action) {
      case "signup":
      case "login": {
        const username = str(body.username, 60).trim().toLowerCase();
        const password = typeof body.password === "string" ? body.password : "";
        if (body.action === "login") {
          if (!USERNAME.test(username) || password.length < 8 || password.length > 72) return say(401, WRONG);
          return answer(await logIn(username, password, code, label));
        }
        if (!USERNAME.test(username)) return say(400, "Usernames are 3 to 24 letters, numbers, dots or underscores.", { field: "username" });
        if (password.length < 8 || password.length > 72) return say(400, TEXT.weak, { field: "password" });
        if (!isDeviceId(body.device)) return say(400, "Bad request");
        return answer(await signUp(username, password, body.device, label));
      }
      case "link": {
        const accessToken = str(body.accessToken, 7000);
        if (!JWT.test(accessToken) || !isDeviceId(body.device)) return say(400, "Bad request");
        const result = await linkSignIn(accessToken, body.device, code, label);
        if (result.token) await endSupabaseSession(accessToken);
        return answer(result);
      }
      case "signout": {
        const token = sessionToken(request);
        if (!token) return signedOut();
        const id = isDeviceId(body.id) ? body.id : null;
        const others = body.others === true;
        const done = await closeSession(token, id, others);
        const here = !id && !others;
        return Response.json({ ok: done }, { headers: { ...NO_STORE, ...(here || !done ? { "Set-Cookie": sessionCookie(null) } : {}) } });
      }
      case "two-step": {
        const token = sessionToken(request);
        const step = body.step;
        if (step !== "start" && step !== "on" && step !== "off") return say(400, "Bad request");
        const result = token && (await twoStep(token, step, code));
        if (!result) return signedOut();
        if (result.error) return say(400, result.error === "wrong-code" ? TEXT["wrong-code"] : "Two-step sign-in has already changed. Reopen this panel.");
        return Response.json({ ...(result.secret ? { secret: hexToBase32(result.secret) } : {}), ...(result.codes ? { codes: result.codes } : {}) }, { headers: NO_STORE });
      }
      default:
        return say(400, "Bad request");
    }
  } catch {
    return say(503, "Accounts are unavailable right now. Your trip is still saved on this device.");
  }
});
