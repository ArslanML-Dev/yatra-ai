// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { cheaperSwapsByRules, isValidSwap, type Swap } from "@/features/itinerary/trip/cheaper-swaps";
import { generateJson, type JsonSchema } from "./gemini";

const MAX_SWAPS = 3;

const schema: JsonSchema = {
  type: "object",
  required: ["swaps"],
  properties: {
    swaps: {
      type: "array",
      items: {
        type: "object",
        required: ["fromPlaceId", "toPlaceId", "reason"],
        properties: {
          fromPlaceId: { type: "string" },
          toPlaceId: { type: "string" },
          reason: { type: "string", description: "One line, max 20 words." },
        },
      },
    },
  },
};

/** Every swap the rules allow — Gemini may only choose among these. */
function validPairs(itinerary: Itinerary, places: Place[]): Swap[] {
  const byId = new Map(places.map((p) => [p.id, p]));
  return itinerary.days.flatMap((d) => d.slots).flatMap((slot) =>
    places
      .map((to) => ({ fromPlaceId: slot.placeId, toPlaceId: to.id, reason: "" }))
      .filter((swap) => isValidSwap(swap, itinerary, byId)),
  );
}

/**
 * Up to 3 cheaper swaps. Gemini picks among rule-valid pairs and words
 * the reason for this traveller; every pick is re-validated. Falls back
 * to the rule-based picks when Gemini is unavailable or picks nothing valid.
 */
export async function suggestCheaperSwaps(
  itinerary: Itinerary,
  places: Place[],
  userKey: string,
): Promise<{ swaps: Swap[]; source: "gemini" | "rules" }> {
  const pairs = validPairs(itinerary, places);
  if (pairs.length === 0) return { swaps: [], source: "rules" };

  const byId = new Map(places.map((p) => [p.id, p]));
  const describe = (id: string) => {
    const p = byId.get(id)!;
    return `${p.id} (${p.name}, ${p.category}, price ${p.priceRange ?? "unknown"})`;
  };
  const prompt = [
    "A traveller's Lucknow trip is over their budget. Pick up to 3 swaps from ALLOWED SWAPS that best keep the trip's spirit.",
    "Rules: choose only from ALLOWED SWAPS, at most one swap per stop. Reasons may only use the facts shown;",
    'never claim the original stop is expensive — its price is "unknown"/not verified.',
    `Traveller: ${JSON.stringify({ group: itinerary.preferences.group, interests: itinerary.preferences.interests, pace: itinerary.preferences.pace })}`,
    "",
    "ALLOWED SWAPS (from -> to):",
    ...pairs.map((s) => `${describe(s.fromPlaceId)} -> ${describe(s.toPlaceId)}`),
  ].join("\n");

  const result = await generateJson<{ swaps: Swap[] }>({ prompt, schema, userKey });
  if (result.ok) {
    const seenFrom = new Set<string>();
    const picked = result.data.swaps.filter((s) => {
      if (seenFrom.has(s.fromPlaceId) || !isValidSwap(s, itinerary, byId)) return false;
      seenFrom.add(s.fromPlaceId);
      return true;
    });
    if (picked.length > 0) {
      return { swaps: picked.slice(0, MAX_SWAPS).map((s) => ({ ...s, reason: s.reason.slice(0, 160) })), source: "gemini" };
    }
  }
  return { swaps: cheaperSwapsByRules(itinerary, places), source: "rules" };
}
