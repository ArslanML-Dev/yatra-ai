// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { tripPlaces } from "@/lib/data";
import { ESSENTIAL_CATEGORIES } from "@/types/essentials";
import { SECTIONS, type UsageEvent } from "./events";

const PLACE_IDS = new Set(tripPlaces.map((p) => p.id));
const SEARCHES = new Set([
  ...ESSENTIAL_CATEGORIES.map((c) => `nearby ${c}`),
  "a dish",
  "a metro station",
  "a site page",
  "somewhere else on the map",
  "nothing found",
]);

/** True for an event a browser may send. AI totals are counted on the server only. */
export function isBrowserEvent(value: unknown): value is UsageEvent {
  const e = value as UsageEvent | null;
  if (!e || typeof e !== "object" || typeof e.label !== "string") return false;
  switch (e.kind) {
    case "visit":
      return e.label === "first" || e.label === "returning";
    case "page":
      return SECTIONS.has(e.label);
    case "place":
      return PLACE_IDS.has(e.label);
    case "search":
      return PLACE_IDS.has(e.label) || SEARCHES.has(e.label);
    case "error": {
      const page = /^page ([a-z]+)$/.exec(e.label);
      return page ? SECTIONS.has(page[1]) : /^api\/[a-z]+(?:[/-][a-z]+){0,3} (?:429|5\d\d)$/.test(e.label);
    }
    default:
      return false;
  }
}
