// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";

const TIME_LABELS: Record<string, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
};

/** Gemini's optional wording; place names never come from here. */
export interface ShareSummary {
  intro: string;
  days: { dayNumber: number; line: string }[];
}

/** Renders the CURRENT (possibly edited) itinerary as human-readable
 * text — never JSON — for Web Share / clipboard / WhatsApp. `*bold*` and
 * `_italic_` are WhatsApp formatting; other apps show them as plain text. */
export function formatTripAsText(
  itinerary: Itinerary,
  placesById: Map<string, Place>,
  summary?: ShareSummary | null,
): string {
  const lines: string[] = [];
  lines.push(`*${itinerary.days.length}-Day Lucknow Trip* · Yatra AI`);
  if (summary?.intro) lines.push(summary.intro);
  lines.push("");

  for (const day of itinerary.days) {
    lines.push(`*Day ${day.dayNumber}${day.theme ? ` — ${day.theme}` : ""}*`);
    const dayLine = summary?.days.find((d) => d.dayNumber === day.dayNumber)?.line;
    if (dayLine) lines.push(`_${dayLine}_`);
    if (day.slots.length === 0) {
      lines.push("  A lighter day — revisit a favourite spot at your own pace.");
    }
    for (const slot of day.slots) {
      const place = placesById.get(slot.placeId);
      if (!place) continue;
      const lock = slot.locked ? " (must-visit)" : "";
      lines.push(`• ${TIME_LABELS[slot.timeOfDay] ?? slot.timeOfDay}: ${place.name}${lock}`);
    }
    lines.push("");
  }

  if (itinerary.disclaimer) lines.push(itinerary.disclaimer);
  lines.push("");
  lines.push("Planned with Yatra AI — yatra-ai-five.vercel.app");

  return lines.join("\n");
}
