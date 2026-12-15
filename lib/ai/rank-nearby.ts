// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import type { Place } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";
import { generateJson, type JsonSchema } from "./gemini";

export interface Ranked {
  placeId: string;
  reason?: string;
}

/**
 * Applies Gemini's order to the candidates: keeps only candidate ids,
 * first mention wins, and appends anything Gemini skipped in the
 * original (distance) order — so no suggestion is ever lost or invented.
 */
export function applyRanking(candidateIds: string[], ranked: { placeId: string; reason: string }[]): Ranked[] {
  const allowed = new Set(candidateIds);
  const out: Ranked[] = [];
  for (const r of ranked) {
    if (!allowed.has(r.placeId) || out.some((o) => o.placeId === r.placeId)) continue;
    out.push({ placeId: r.placeId, reason: r.reason.slice(0, 140) });
  }
  for (const id of candidateIds) if (!out.some((o) => o.placeId === id)) out.push({ placeId: id });
  return out;
}

const schema: JsonSchema = {
  type: "object",
  required: ["ranked"],
  properties: {
    ranked: {
      type: "array",
      items: {
        type: "object",
        required: ["placeId", "reason"],
        properties: {
          placeId: { type: "string" },
          reason: { type: "string", description: "Max 12 words, tied to the traveller's preferences." },
        },
      },
    },
  },
};

type Prefs = Partial<Pick<UserPreferences, "group" | "interests" | "pace" | "walkingTolerance" | "foodPreferences">>;

/** Ranks candidates for this traveller; null when Gemini is unavailable. */
export async function rankNearby(origin: Place, candidates: Place[], prefs: Prefs, userKey: string): Promise<Ranked[] | null> {
  const prompt = [
    `Rank these places near ${origin.name}, Lucknow, best first, for this traveller. Use only the facts shown.`,
    `Traveller preferences: ${JSON.stringify(prefs)}`,
    "CANDIDATES:",
    ...candidates.map((p) =>
      JSON.stringify({ id: p.id, name: p.name, category: p.category, dietary: p.dietary ?? "not verified", why: p.whyVisit }),
    ),
  ].join("\n");
  const result = await generateJson<{ ranked: { placeId: string; reason: string }[] }>({ prompt, schema, userKey });
  return result.ok ? applyRanking(candidates.map((p) => p.id), result.data.ranked) : null;
}
