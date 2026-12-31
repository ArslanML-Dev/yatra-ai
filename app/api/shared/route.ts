// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { site } from "@/lib/db/site-db";
import { guardApiRequest } from "@/lib/security/api-guard";
import { tidySplit } from "@/features/shared/shared";

const NO_STORE = { "Cache-Control": "no-store" };
const say = (status: number, error: string) => Response.json({ error }, { status, headers: NO_STORE });
const done = () => Response.json({ ok: true }, { headers: NO_STORE });

/**
 * POST { action, id, ... } for a shared trip:
 *   vote   { name, yes }
 *   split  { key, split: { payee, vpa, total, people } }
 *   after  { key, went?, rating?, note? }
 * `key` stays on the phone that made the trip.
 */
export const POST = api("shared", async (request: Request) => {
  const blocked = await guardApiRequest(request, { own: { scope: "shared", max: 20 }, maxBodyBytes: 4096 });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = body?.id;
  if (!body || !isId(id)) return say(400, "Bad request");
  const key = typeof body.key === "string" ? body.key.slice(0, 60) : null;
  try {
    if (body.action === "vote") {
      const said = await site<string>("trip_vote", { p_id: id, p_name: typeof body.name === "string" ? body.name.slice(0, 60) : "", p_yes: body.yes === true });
      if (said === "ok") return done();
      return said === "gone" ? say(404, "This trip isn't here any more.") : say(400, said === "full" ? "Thirty people have answered already." : "Write a first name, without links or numbers.");
    }
    if (body.action === "split") {
      const split = tidySplit(body.split);
      if (!split) return say(400, "Check the UPI ID and the amount, and add at least two people.");
      return (await site<boolean>("trip_split", { p_id: id, p_owner: key ?? "", p_split: split })) ? done() : say(403, "Only the phone that made this trip can split its cost.");
    }
    if (body.action === "after") {
      const rating = [1, 2, 3].includes(body.rating as number) ? body.rating : null;
      const ok = await site<boolean>("trip_after", { p_id: id, p_owner: key ?? "", p_who: null, p_went: typeof body.went === "boolean" ? body.went : null, p_rating: rating, p_note: typeof body.note === "string" ? body.note : null });
      return ok ? done() : say(403, "Only the phone that made this trip can answer.");
    }
    return say(400, "Bad request");
  } catch {
    return say(503, "That couldn't be saved right now. Try again in a minute.");
  }
});
