// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { PHASE_REPRESENTATIVE_HOUR, type RhythmPhase } from "@/features/itinerary/engine/day-rhythm";

/**
 * Turns a plan into an .ics file (RFC 5545) that Google Calendar, Apple
 * Calendar and Outlook all import, so each stop shows up on the phone
 * with a reminder and a map link. Times are the planner's approximate
 * phase hours in IST, and every event says so.
 */

const TIME_OF_DAY_HOUR: Record<string, number> = { morning: 10, afternoon: 15, evening: 18.5, night: 20.5 };

/** Escapes text per RFC 5545 §3.3.11. */
function esc(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Folds lines longer than 75 octets, as the spec requires. */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let current = "";
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > (out.length ? 74 : 75)) {
      out.push(current);
      current = "";
      size = 0;
    }
    current += ch;
    size += n;
  }
  out.push(current);
  return out.join("\r\n ");
}

/** "2026-12-20" + 13.5 (IST) -> "20261220T080000Z". */
function istToUtcStamp(date: string, hourIst: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const minutesIst = Math.round(hourIst * 60);
  const utc = new Date(Date.UTC(y, m - 1, d, 0, minutesIst - 330));
  return utc.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Builds the .ics text. `startDate` is YYYY-MM-DD for day 1. */
export function itineraryToIcs(
  itinerary: Itinerary,
  placesById: Map<string, Place>,
  startDate: string,
  now: Date = new Date(),
): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Yatra AI//Trip planner//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Lucknow trip (Yatra AI)",
  ];
  for (const day of itinerary.days) {
    const date = addDays(startDate, day.dayNumber - 1);
    for (const slot of day.slots) {
      const place = placesById.get(slot.placeId);
      if (!place || slot.skipped) continue;
      const hour = slot.phase
        ? PHASE_REPRESENTATIVE_HOUR[slot.phase as RhythmPhase]
        : (TIME_OF_DAY_HOUR[slot.timeOfDay] ?? 10);
      const minutes = Math.min(Math.max(place.estimatedVisitMinutes || 60, 30), 240);
      const { lat, lng } = place.coordinates;
      const description = [
        slot.reason ?? place.whyVisit,
        `Day ${day.dayNumber}${day.theme ? `: ${day.theme}` : ""}. Approximate time, check opening hours.`,
        `Map: https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`,
      ].join("\n");
      lines.push(
        "BEGIN:VEVENT",
        `UID:${date}-${slot.id}@yatra-ai`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${istToUtcStamp(date, hour)}`,
        `DTEND:${istToUtcStamp(date, hour + minutes / 60)}`,
        `SUMMARY:${esc(place.name)}`,
        `DESCRIPTION:${esc(description)}`,
        `LOCATION:${esc(place.address ?? place.name + ", Lucknow")}`,
        `GEO:${lat};${lng}`,
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${esc(`Next: ${place.name}`)}`,
        "TRIGGER:-PT30M",
        "END:VALARM",
        "END:VEVENT",
      );
    }
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
