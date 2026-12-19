// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { userKeyFrom } from "@/lib/ai/gemini";
import { askAboutPlace, fallbackStory, storyForPlace } from "@/lib/ai/place-guide";
import { factAnswer } from "@/lib/ai/place-fact-answer";
import { guardApiRequest } from "@/lib/security/api-guard";

const MAX_QUESTION_LENGTH = 300;

/**
 * POST { placeId, question } -> { answer, inData }
 * POST { placeId, story: true } -> { en, hi }
 * Always 200 with a usable body; `fallback: true` when Gemini wasn't used.
 */
export async function POST(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { placeId?: unknown; question?: unknown; story?: unknown } | null;
  const place = typeof body?.placeId === "string" ? await getPlaceProvider("lucknow").getPlaceById(body.placeId) : null;
  if (!place) return Response.json({ error: "Unknown place" }, { status: 400 });

  if (body?.story === true) {
    return Response.json((await storyForPlace(place, userKeyFrom(request))) ?? fallbackStory(place));
  }

  const question = typeof body?.question === "string" ? body.question.trim().slice(0, MAX_QUESTION_LENGTH) : "";
  if (!question) return Response.json({ error: "Missing question" }, { status: 400 });
  return Response.json((await askAboutPlace(place, question, userKeyFrom(request))) ?? factAnswer(place, question));
}
