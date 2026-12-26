// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { readKept, saveKept, sessionCookie, sessionToken } from "@/lib/db/sessions";

/** For the signed-in account (session cookie): GET -> { progress, preferences } and PUT { progress } -> 204. */

const MAX_BYTES = 120 * 1024;
const signedOut = () =>
  Response.json({ error: "Please log in again." }, { status: 401, headers: { "Cache-Control": "no-store", "Set-Cookie": sessionCookie(null) } });

export const GET = api("progress", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const token = sessionToken(request);
  if (!token) return signedOut();
  try {
    const kept = await readKept(token);
    if (!kept) return signedOut();
    const headers = { "Cache-Control": "no-store", ...(kept.token ? { "Set-Cookie": sessionCookie(kept.token) } : {}) };
    return Response.json({ progress: kept.progress, preferences: kept.preferences }, { headers });
  } catch {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }
});

export const PUT = api("progress", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: MAX_BYTES + 512 });
  if (blocked) return blocked;
  const token = sessionToken(request);
  if (!token) return signedOut();
  const body = (await request.json().catch(() => null)) as { progress?: unknown } | null;
  const progress = body?.progress;
  if (!progress || typeof progress !== "object" || Array.isArray(progress) || JSON.stringify(progress).length > MAX_BYTES) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  try {
    return (await saveKept(token, { progress })) ? new Response(null, { status: 204 }) : signedOut();
  } catch {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }
});
