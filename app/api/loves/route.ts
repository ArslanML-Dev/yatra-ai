// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { sessionToken } from "@/lib/db/sessions";
import { setLoves } from "@/lib/db/picks-db";
import { getPlaceProvider } from "@/lib/providers/provider-registry";

/** POST { places: string[], on } counts the signed-in traveller's hearts on Yatranama's own places. Always 204: saving works without it. */
export const POST = api("loves", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: 8192 });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { places?: unknown; on?: unknown } | null;
  const token = sessionToken(request);
  if (!token || !Array.isArray(body?.places)) return new Response(null, { status: 204 });
  const known = new Set((await getPlaceProvider("lucknow").getAllPlaces("lucknow")).map((p) => p.id));
  const places = body.places.filter((id): id is string => typeof id === "string" && known.has(id)).slice(0, 100);
  if (places.length) await setLoves(token, places, body.on === true).catch(() => false);
  return new Response(null, { status: 204 });
});
