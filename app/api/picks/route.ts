// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { sessionCookie, sessionToken } from "@/lib/db/sessions";
import { addPick, downPick, likePick, listPicks, readMyPicks, reportPick, reviewPick, takeBackPick, type Outcome } from "@/lib/db/picks-db";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { MAX_PHOTO_BYTES, PROBLEMS, SEASONS, sameAs } from "@/features/picks/lib/pick";

/**
 * Traveller picks, for the signed-in account.
 * GET -> { added, liked, reviews }.
 * POST { action, ... }:
 *   add        { kind, name, why, area, lat, lng, by, own, photo, photo2, price, seasons, festival, sure? }   409 { same } when it looks like a place we have
 *   take-back  { id }
 *   like       { id, on }
 *   down       { id, on }     "not worth it"; three that count hide the place
 *   review     { id, stars, words, by }     stars null takes it back
 *   report     { id, review?, reason }
 * The database checks everything again (supabase/migrations).
 */

const NO_STORE = { "Cache-Control": "no-store" };
/** Two photos as base64, and room for the words. */
const MAX_BODY = Math.ceil((MAX_PHOTO_BYTES * 8) / 3) + 8192;
const say = (status: number, error: string, extra: object = {}) => Response.json({ error, ...extra }, { status, headers: NO_STORE });
const signedOut = () => Response.json({ error: PROBLEMS["signed-out"] }, { status: 401, headers: { ...NO_STORE, "Set-Cookie": sessionCookie(null) } });
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function answer({ error, ...rest }: Outcome): Response {
  if (error === "signed-out") return signedOut();
  if (error) return say(error === "many" || error === "full" || error === "trust" ? 429 : 400, PROBLEMS[error] ?? "Something went wrong. Try again.");
  return Response.json(rest, { headers: NO_STORE });
}

/** A place Yatranama already has that this is probably another entry for. */
async function alreadyHere(name: string, lat: number, lng: number): Promise<{ name: string; href: string } | null> {
  const [places, picks] = await Promise.all([getPlaceProvider("lucknow").getAllPlaces("lucknow"), listPicks()]);
  const known = [
    ...places.flatMap((p) => [p.coordinates, ...(p.branches ?? []).map((b) => b.coordinates)].map((at) => ({ name: p.name, href: `/place/${p.id}`, at }))),
    ...(picks ?? []).map((p) => ({ name: p.name, href: `/picks/${p.id}`, at: { lat: p.lat, lng: p.lng } })),
  ];
  const same = sameAs(name, { lat, lng }, known);
  return same && { name: same.name, href: same.href };
}

export const GET = api("picks", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const token = sessionToken(request);
  if (!token) return signedOut();
  try {
    const mine = await readMyPicks(token);
    return mine ? Response.json(mine, { headers: NO_STORE }) : signedOut();
  } catch {
    return say(503, "This can't be loaded right now. Try again in a minute.");
  }
});

export const POST = api("picks", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: MAX_BODY });
  if (blocked) return blocked;
  const token = sessionToken(request);
  if (!token) return signedOut();
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return say(400, "Bad request");

  try {
    if (body.action === "add") {
      const lat = num(body.lat);
      const lng = num(body.lng);
      if (lat === null || lng === null) return say(400, "Show where it is on the map.");
      const name = str(body.name, 100).trim();
      if (body.sure !== true) {
        const same = await alreadyHere(name, lat, lng);
        if (same) return say(409, `We may already have this: ${same.name}.`, { same });
      }
      const pick = { kind: str(body.kind, 10), name, why: str(body.why, 600), area: str(body.area, 100), lat, lng, by: str(body.by, 40), own: body.own === true, photo: str(body.photo, MAX_BODY), photo2: str(body.photo2, MAX_BODY), price: str(body.price, 60), festival: str(body.festival, 60), seasons: Array.isArray(body.seasons) ? body.seasons.filter((s) => SEASONS.some((x) => x.id === s)) : [] };
      return answer(await addPick(token, pick));
    }
    if (!isId(body.id)) return say(400, "Bad request");
    switch (body.action) {
      case "take-back":
        return answer(await takeBackPick(token, body.id));
      case "like":
        return answer(await likePick(token, body.id, body.on === true));
      case "down":
        return answer(await downPick(token, body.id, body.on === true));
      case "review": {
        const stars = body.stars === null ? null : num(body.stars);
        if (body.stars !== null && (stars === null || !Number.isInteger(stars) || stars < 1 || stars > 5)) return say(400, "Choose how many stars.");
        return answer(await reviewPick(token, body.id, stars, str(body.words, 600), str(body.by, 40)));
      }
      case "report":
        return answer(await reportPick(token, body.id, isId(body.review) ? body.review : null, str(body.reason, 10)));
      default:
        return say(400, "Bad request");
    }
  } catch {
    return say(503, "That couldn't be saved right now. Try again in a minute.");
  }
});
