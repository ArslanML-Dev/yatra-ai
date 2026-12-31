// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

/**
 * What the site counts: totals per day, never who. The server keeps only
 * labels on the fixed lists in allowed.ts, so nothing a traveller types, and nothing about them, can end up
 * in a count. The privacy page describes this; keep the two in step.
 */
export type UsageKind = "visit" | "page" | "place" | "search" | "ai" | "error" | "speed";
export interface UsageEvent {
  kind: UsageKind;
  label: string;
}

export const MAX_EVENTS = 20;

/** Sections, by the first part of the address. Live tracking pages are left out on purpose. */
export const SECTIONS = new Set(
  "home about app ask blog credits directions essentials explore festivals flights hotels kids map metro picks place plan privacy saved search sos t terms trains transport trips vendor walk".split(" "),
);

/** The section a path belongs to, or null when it isn't counted. */
export function sectionOf(path: string): string | null {
  const first = path.split("/")[1] || "home";
  return SECTIONS.has(first) ? first : null;
}

/** The place page a path shows, or null. */
export function placeOf(path: string): string | null {
  const [, section, id] = path.split("/");
  return section === "place" && id ? id : null;
}

/** What to count when a search result is opened: a Yatranama place by name, anything else by type only. */
export function searchLabel(entry: { id: string; kind: string }): string {
  const id = entry.id.replace(/^[a-z]+-/, "");
  if (entry.kind === "place") return id;
  if (entry.kind === "nearby") return `nearby ${id}`;
  if (entry.kind === "dish") return "a dish";
  if (entry.kind === "metro") return "a metro station";
  if (entry.kind === "feature") return "a site page";
  return "somewhere else on the map";
}
