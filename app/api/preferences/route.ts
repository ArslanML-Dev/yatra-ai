// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { isDeviceId, readPreferences, writePreferences } from "@/lib/db/preferences-db";
import { readKept, saveKept, sessionCookie, sessionToken } from "@/lib/db/sessions";

/**
 * GET with the header x-yatra-device: <uuid> -> { profile } and PUT { device, profile } -> 204.
 * Saves a traveller's preferences automatically: under the account when signed
 * in (session cookie), otherwise under this browser's random id.
 */

const MAX_BYTES = 6 * 1024;
/** Called on every page load, and a hostel or a mobile network shares one address, so it must not use up the AI allowance. */
const OWN = { scope: "preferences", max: 120 };

export const GET = api("preferences", async (request: Request) => {
  const blocked = await guardApiRequest(request, { own: OWN });
  if (blocked) return blocked;
  const device = request.headers.get("x-yatra-device");
  if (!isDeviceId(device)) return Response.json({ error: "Bad device id" }, { status: 400 });
  const token = sessionToken(request);
  try {
    const kept = token && (await readKept(token));
    if (kept) {
      const headers = { "Cache-Control": "no-store", ...(kept.token ? { "Set-Cookie": sessionCookie(kept.token) } : {}) };
      return Response.json({ profile: kept.preferences }, { headers });
    }
    const profile = await readPreferences(device);
    return Response.json({ profile }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }
});

export const PUT = api("preferences", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: MAX_BYTES + 512, own: OWN });
  if (blocked) return blocked;
  let body: { device?: unknown; profile?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400 });
  }
  const profile = body.profile;
  if (
    !isDeviceId(body.device) ||
    !profile ||
    typeof profile !== "object" ||
    Array.isArray(profile) ||
    JSON.stringify(profile).length > MAX_BYTES
  ) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const token = sessionToken(request);
  try {
    if (token && (await saveKept(token, { preferences: profile }))) return new Response(null, { status: 204 });
    await writePreferences(body.device, profile);
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }
});
