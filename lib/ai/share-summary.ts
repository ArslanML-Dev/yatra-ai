// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import type { ShareSummary } from "@/features/itinerary/trip/share-formatter";
import { generateJson, type JsonSchema } from "./gemini";

const schema: JsonSchema = {
  type: "object",
  required: ["intro", "days"],
  properties: {
    intro: { type: "string", description: "One friendly line, max 20 words." },
    days: {
      type: "array",
      items: {
        type: "object",
        required: ["dayNumber", "line"],
        properties: { dayNumber: { type: "integer" }, line: { type: "string", description: "Max 12 words." } },
      },
    },
  },
};

/**
 * A WhatsApp-friendly intro + one line per day. Gemini only writes the
 * framing; the stop list itself is rendered from our data. Null when
 * Gemini is unavailable (the plain formatter is used instead).
 */
export async function shareSummary(itinerary: Itinerary, places: Place[], userKey: string): Promise<ShareSummary | null> {
  const byId = new Map(places.map((p) => [p.id, p]));
  const dayLines = itinerary.days.map(
    (d) => `Day ${d.dayNumber}: ${d.slots.map((s) => byId.get(s.placeId)?.name).filter(Boolean).join(", ") || "free day"}`,
  );
  const prompt = [
    "Write a short, warm summary for sharing this Lucknow trip on WhatsApp.",
    "Mention only the places listed. No prices, opening hours, distances or facts not shown. No emoji spam (max one per line).",
    `Group: ${itinerary.preferences.group}. Pace: ${itinerary.preferences.pace}.`,
    ...dayLines,
  ].join("\n");
  const result = await generateJson<ShareSummary>({ prompt, schema, userKey });
  if (!result.ok) return null;
  return {
    intro: result.data.intro.slice(0, 160),
    days: result.data.days.map((d) => ({ dayNumber: d.dayNumber, line: d.line.slice(0, 100) })),
  };
}
