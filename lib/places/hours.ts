// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { OpeningHours, Place } from "@/types/place";

type WithHours = Pick<Place, "openingHours">;

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const plurals = (days: number[]) => days.map((d) => `${DAYS[d]}s`).join(" and ");

export const NOT_CONFIRMED = "Timings not confirmed";

/** 17.5 -> "5:30 PM" */
export function clock(hour: number): string {
  const total = Math.round(hour * 60);
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

export const windowsText = (windows: [number, number][]) => windows.map(([a, b]) => `${clock(a)} to ${clock(b)}`).join(", then ");

/** The line people read: "9 AM to 5 PM. Closed Mondays". */
export function hoursText(h: Pick<OpeningHours, "windows" | "closedDays" | "reportedClosedDays">): string {
  return [
    h.windows && windowsText(h.windows),
    h.closedDays?.length && `Closed ${plurals(h.closedDays)}`,
    h.reportedClosedDays?.length && `Reported closed ${plurals(h.reportedClosedDays)}`,
  ].filter(Boolean).join(". ");
}

/** True when the whole visit fits inside the opening hours. Unknown hours
 * pass, because a plan can't be built on them; the page says they are unknown. */
export function openFor(place: WithHours, startHour: number, minutes: number, weekday?: number): boolean {
  const h = place.openingHours;
  if (!h) return true;
  if (weekday !== undefined && [...(h.closedDays ?? []), ...(h.reportedClosedDays ?? [])].includes(weekday)) return false;
  return !h.windows || h.windows.some(([from, to]) => startHour >= from && startHour + minutes / 60 <= to);
}

/** Weekday (0 = Sunday) and hour in India, whatever clock the phone uses. */
export function indiaNow(now = new Date()): { weekday: number; hour: number } {
  const ist = new Date(now.getTime() + 330 * 60_000);
  return { weekday: ist.getUTCDay(), hour: ist.getUTCHours() + ist.getUTCMinutes() / 60 };
}

/** "Open now, until 5 PM" for today, or null when the hours aren't known. */
export function statusNow(place: WithHours, at: { weekday: number; hour: number }): { open: boolean; text: string } | null {
  const h = place.openingHours;
  if (!h) return null;
  if (h.closedDays?.includes(at.weekday)) return { open: false, text: "Closed today" };
  if (h.reportedClosedDays?.includes(at.weekday)) return { open: false, text: "Reported closed today, so call or ask first" };
  if (!h.windows) return null;
  const current = h.windows.find(([a, b]) => at.hour >= a && at.hour < b);
  if (current) return { open: true, text: `Open now, until ${clock(current[1])}` };
  const next = h.windows.find(([a]) => a > at.hour);
  return { open: false, text: next ? `Closed now, opens at ${clock(next[0])}` : "Closed for today" };
}
