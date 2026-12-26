// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { userKeyFrom } from "@/lib/ai/gemini";
import { askAboutPlace, fallbackStory, storyForPlace, type ChatTurn, type PlaceStory, type PlaceSurroundings } from "@/lib/ai/place-guide";
import { PLACE_STORIES } from "@/lib/data/place-stories";
import type { Place } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { LANGUAGE_CODES, languageFor } from "@/lib/i18n/languages";
import { factAnswer } from "@/lib/ai/place-fact-answer";
import { guardApiRequest } from "@/lib/security/api-guard";

const MAX_QUESTION_LENGTH = 300;
const NEAR_KM = 2.5;

/** Up to eight of our places within NEAR_KM, and the nearest metro station. */
async function surroundingsOf(place: Place): Promise<PlaceSurroundings> {
  const all = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
  const nearby = all
    .filter((p) => p.id !== place.id)
    .map((p) => ({ name: p.name, category: p.category, km: Math.round(haversineDistanceKm(place.coordinates, p.coordinates) * 10) / 10 }))
    .filter((p) => p.km <= NEAR_KM)
    .sort((a, b) => a.km - b.km)
    .slice(0, 8);
  let metro: PlaceSurroundings["metro"];
  for (const s of LUCKNOW_METRO_RED_LINE) {
    const km = Math.round(haversineDistanceKm(place.coordinates, { lat: s.lat, lng: s.lng }) * 10) / 10;
    if (!metro || km < metro.km) metro = { name: `${s.name} metro station`, km };
  }
  return { nearby, metro };
}

/**
 * The place's own written story, which is also recorded in Yatra's voices.
 * Gemini is asked only for another language, or for a place without a story.
 */
async function storyOf(place: Place, userKey: string, extra?: string): Promise<PlaceStory> {
  const written = PLACE_STORIES[place.id];
  if (written && !extra) return { ...written, written: true };
  const ai = await storyForPlace(place, userKey, extra);
  if (!written) return ai ?? fallbackStory(place);
  return { ...written, written: true, ...(ai?.local ? { local: ai.local } : { fallback: true }) };
}

/** Earlier turns from the client, trimmed and capped. */
function readHistory(raw: unknown): ChatTurn[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((t): t is ChatTurn => typeof t?.q === "string" && typeof t?.a === "string")
    .slice(-6)
    .map((t) => ({ q: t.q.slice(0, MAX_QUESTION_LENGTH), a: t.a.slice(0, 600) }));
}

/**
 * POST { placeId, question, history?, lang? } -> { answer, inData, followUps }
 * POST { placeId, story: true, lang? } -> { en, hi, local? }
 * Always 200 with a usable body; `fallback: true` when Gemini wasn't used.
 */
export const POST = api("ai/place", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: 16 * 1024 });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { placeId?: unknown; question?: unknown; story?: unknown; history?: unknown; lang?: unknown } | null;
  const place = typeof body?.placeId === "string" ? await getPlaceProvider("lucknow").getPlaceById(body.placeId) : null;
  if (!place) return Response.json({ error: "Unknown place" }, { status: 400 });
  const lang = typeof body?.lang === "string" && LANGUAGE_CODES.has(body.lang) ? languageFor(body.lang) : null;

  if (body?.story === true) {
    const extra = lang && !["en-IN", "hi-IN"].includes(lang.code) ? lang.name : undefined;
    return Response.json(await storyOf(place, userKeyFrom(request), extra));
  }

  const question = typeof body?.question === "string" ? body.question.trim().slice(0, MAX_QUESTION_LENGTH) : "";
  if (!question) return Response.json({ error: "Missing question" }, { status: 400 });
  const answer = await askAboutPlace(place, question, userKeyFrom(request), {
    history: readHistory(body?.history),
    surroundings: await surroundingsOf(place),
    language: lang?.name,
  });
  return Response.json(answer ?? { ...factAnswer(place, question), fallback: true });
});

/**
 * GET ?placeId=…&lang=… -> the place's story, cached at the CDN for a day.
 * A story is the same for every visitor, so a crowd arriving together
 * costs one Gemini call per place, not one per person. A fallback story
 * (AI busy or off) is cached for five minutes only.
 */
export const GET = api("ai/place", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const params = new URL(request.url).searchParams;
  const placeId = params.get("placeId") ?? "";
  const place = placeId ? await getPlaceProvider("lucknow").getPlaceById(placeId) : null;
  if (!place) return Response.json({ error: "Unknown place" }, { status: 400 });
  const code = params.get("lang");
  const lang = code && LANGUAGE_CODES.has(code) ? languageFor(code) : null;
  const extra = lang && !["en-IN", "hi-IN"].includes(lang.code) ? lang.name : undefined;
  const story = await storyOf(place, userKeyFrom(request), extra);
  const maxAge = story.fallback ? 300 : 86_400;
  return Response.json(story, { headers: { "Cache-Control": `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=${maxAge}` } });
});
