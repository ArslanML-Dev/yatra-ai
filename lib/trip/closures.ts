// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place } from "@/types/place";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** Is the place closed on this YYYY-MM-DD? "closed" = verified weekly
 * closure, "reported" = some sources say so (not verified), null = open
 * as far as our data knows. */
export function closureOn(place: Place, date: string): "closed" | "reported" | null {
  const weekday = weekdayOf(date);
  const hours = place.openingHours;
  if (hours?.closedDays?.includes(weekday)) return "closed";
  if (hours?.reportedClosedDays?.includes(weekday)) return "reported";
  return null;
}
