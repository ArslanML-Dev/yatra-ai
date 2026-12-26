// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { isDeviceId, logIn, signUp } from "@/lib/db/preferences-db";

/**
 * POST { action: "signup" | "login", username, password, device? } -> { key }.
 * The key is the account's sync key; the browser stores its trip, saved
 * places and preferences under it.
 */

const USERNAME = /^[a-z0-9_.]{3,24}$/;
const MESSAGES = {
  taken: "That username is taken. Try another.",
  wrong: "Wrong username or password.",
  locked: "Too many tries. Wait 15 minutes and try again.",
  weak: "Use a password of at least 8 characters.",
  down: "Accounts are unavailable right now. Your progress is still saved on this device.",
} as const;

export const POST = api("account", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: 1024 });
  if (blocked) return blocked;
  let body: { action?: unknown; username?: unknown; password?: unknown; device?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!USERNAME.test(username)) {
    return Response.json({ error: "Usernames are 3 to 24 letters, numbers, dots or underscores." }, { status: 400 });
  }
  if (password.length < 8 || password.length > 72) return Response.json({ error: MESSAGES.weak }, { status: 400 });

  let result;
  try {
    if (body.action === "signup") {
      if (!isDeviceId(body.device)) return Response.json({ error: "Bad request" }, { status: 400 });
      result = await signUp(username, password, body.device);
    } else if (body.action === "login") {
      result = await logIn(username, password);
    } else {
      return Response.json({ error: "Bad request" }, { status: 400 });
    }
  } catch {
    result = { error: "down" as const };
  }
  if ("key" in result) return Response.json({ key: result.key, username }, { headers: { "Cache-Control": "no-store" } });
  const status = result.error === "down" ? 503 : result.error === "locked" ? 429 : result.error === "wrong" ? 401 : 400;
  return Response.json({ error: MESSAGES[result.error] }, { status, headers: { "Cache-Control": "no-store" } });
});
