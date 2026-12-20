import type { PlaceCategory } from "@/types/place";
import type { OutingLength } from "@/types/profile";
import type { Dietary, GroupType } from "@/types/user-preferences";
import { parsePreferences } from "./parse-preferences";

/** What a typed sentence says about the planner's taps. Only fields the
 * sentence actually mentions are set, so saved preferences fill the rest. */
export interface TapHints {
  length?: OutingLength;
  days?: number;
  dietary?: Dietary;
  luggage?: "light" | "heavy";
  group?: GroupType;
  moods?: PlaceCategory[];
}

export function dietFromText(text: string): Dietary | undefined {
  const t = text.toLowerCase();
  if (/\bjain\b/.test(t)) return "jain";
  if (/\bvegan\b/.test(t)) return "vegan";
  if (/\bnon[\s-]?veg/.test(t) || /\b(kebab|kabab|biryani|nihari|chicken|mutton|meat)\b/.test(t)) return "non-veg";
  if (/\b(pure\s*veg|veg|vegetarian|shakahari)\b/.test(t)) return "veg";
  return undefined;
}

export function parseTapHints(text: string): TapHints {
  const t = text.toLowerCase();
  const hints: TapHints = {};

  const hours = t.match(/(\d{1,2})\s*(?:h|hr|hrs|hour|hours)\b/);
  const dayCount = t.match(/(\d{1,2})\s*(?:-|to)?\s*days?\b/);
  if (dayCount && Number(dayCount[1]) >= 2) {
    hints.length = "multi-day";
    hints.days = Math.min(5, Number(dayCount[1]));
  } else if (/full\s*day|whole\s*day|one\s*day|1\s*day/.test(t)) hints.length = "full-day";
  else if (/half\s*(?:a\s*)?day/.test(t)) hints.length = "half-day";
  else if (hours) {
    const h = Number(hours[1]);
    hints.length = h <= 2 ? "2h" : h <= 3 ? "3h" : h <= 6 ? "half-day" : "full-day";
  }

  const dietary = dietFromText(t);
  if (dietary) hints.dietary = dietary;
  if (/heavy\s*(?:luggage|bags?)|suitcase|luggage|trolley/.test(t) && !/light|no\s*luggage/.test(t)) hints.luggage = "heavy";
  else if (/light\s*(?:luggage|bags?)|backpack|no\s*luggage/.test(t)) hints.luggage = "light";

  const parsed = parsePreferences(text);
  if (!parsed.unresolvedFields.includes("group") && parsed.group !== "business") hints.group = parsed.group;
  const moods = parsed.interests.filter((m) => m !== "food");
  if (moods.length > 0) hints.moods = moods;
  return hints;
}
