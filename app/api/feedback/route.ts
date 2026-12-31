// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { addFeedback } from "@/lib/db/feedback-db";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { MAX_WORDS } from "@/features/feedback/words";

const say = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** POST { about: "trip" or a place id, good, words? }. Nobody has to sign in, and nothing about the sender is saved. */
export const POST = api("feedback", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: 4096, own: { scope: "feedback", max: 6 } });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { about?: unknown; good?: unknown; words?: unknown } | null;
  const about = body?.about;
  if (typeof about !== "string" || typeof body?.good !== "boolean") return say(400, "That answer can't be read.");
  const words = typeof body.words === "string" ? body.words.trim().slice(0, MAX_WORDS) : "";
  if (about !== "trip" && !(await getPlaceProvider("lucknow").getTripPlaces("lucknow")).some((p) => p.id === about)) return say(400, "We don't know that place.");
  const saved = await addFeedback(about, body.good, words).catch(() => false);
  return saved ? new Response(null, { status: 204 }) : say(503, "That wasn't saved. Try again in a minute.");
});
