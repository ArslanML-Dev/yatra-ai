// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { site } from "@/lib/db/site-db";
import { guardApiRequest } from "@/lib/security/api-guard";

const say = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** POST { name, place, dates, about } keeps an idea for the calendar. Arslan reads them on /dashboard. */
export const POST = api("festivals", async (request: Request) => {
  const blocked = await guardApiRequest(request, { own: { scope: "festivals", max: 5 }, maxBodyBytes: 4096 });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const str = (k: string) => (typeof body?.[k] === "string" ? (body[k] as string).slice(0, 300) : "");
  try {
    const said = await site<string>("festival_idea", { p_name: str("name"), p_place: str("place"), p_dates: str("dates"), p_about: str("about") });
    if (said === "text") return say(400, "Fill in the name, place and dates. Leave out links and phone numbers.");
    if (said === "full") return say(429, "We have many ideas to read right now. Try again in a few days.");
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return say(503, "That couldn't be saved right now. Try again in a minute.");
  }
});
