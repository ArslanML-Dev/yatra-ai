// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { isDeviceId, readSosTrack, writeSosTrack } from "@/lib/db/preferences-db";

/** Live SOS has its own allowance: a busy network must not cut off someone in trouble. */
const OWN = { scope: "sos-track", max: 90 };

/** GET ?id=<uuid> -> { track } for the /track page; POST updates the live position. */

export const GET = api("sos/track", async (request: Request) => {
  const blocked = await guardApiRequest(request, { own: OWN });
  if (blocked) return blocked;
  const id = new URL(request.url).searchParams.get("id");
  if (!isDeviceId(id)) return Response.json({ error: "Bad id" }, { status: 400 });
  try {
    return Response.json({ track: await readSosTrack(id) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Unavailable" }, { status: 503 });
  }
});

export const POST = api("sos/track", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: 1024, own: OWN });
  if (blocked) return blocked;
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const lat = Number(b?.lat);
  const lng = Number(b?.lng);
  if (!b || !isDeviceId(b.id) || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  try {
    await writeSosTrack({
      id: b.id,
      key: isDeviceId(b.key) ? b.key : null,
      situation: String(b.situation ?? "Needs help").slice(0, 60),
      sender: String(b.sender ?? "").slice(0, 40),
      lat,
      lng,
      accuracy: Number(b.accuracy) || 0,
    });
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Unavailable" }, { status: 503 });
  }
});
