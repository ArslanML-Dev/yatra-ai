import type { PlaceCategory } from "@/types/place";
import type { BudgetTier, OutingFocus, OutingLength } from "@/types/profile";
import { MAX_TRIP_DAYS, type Dietary, type GroupType } from "@/types/user-preferences";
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
  focus?: OutingFocus;
  budget?: BudgetTier;
  kidsCount?: number;
  /** When the outing starts: "9", "14" or "17" (hour), or "now". */
  start?: "now" | "9" | "14" | "17";
}

const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5,
};

/** "3", "three" or "teen" as a number. */
function countOf(word: string): number {
  return /^\d+$/.test(word) ? Number(word) : WORD_NUMBERS[word] ?? 0;
}
const NUM = "(\\d{1,2}|one|two|three|four|five|ek|do|teen|chaa?r|paa?nch)";

export function dietFromText(text: string): Dietary | undefined {
  const t = text.toLowerCase();
  if (/\bjain\b/.test(t)) return "jain";
  if (/\bvegan\b/.test(t)) return "vegan";
  if (/\bnon[\s-]?veg/.test(t) || /\b(kebabs?|kababs?|biryani|nihari|chicken|mutton|meat|fish|egg)\b/.test(t)) return "non-veg";
  if (/\b(pure\s*veg|veg|vegetarian|shakahari)\b/.test(t)) return "veg";
  return undefined;
}

export function parseTapHints(text: string): TapHints {
  const t = text.toLowerCase();
  const hints: TapHints = {};

  const hours = t.match(new RegExp(`\\b${NUM}\\s*(?:h|hr|hrs|hours?|ghante?)\\b`));
  const dayCount = t.match(new RegExp(`\\b${NUM}\\s*(?:-|to)?\\s*(?:days?|din|nights?)\\b`));
  if (/\bweekend\b/.test(t) && !dayCount) {
    hints.length = "multi-day";
    hints.days = 2;
  } else if (dayCount && countOf(dayCount[1]) >= 2) {
    hints.length = "multi-day";
    hints.days = Math.min(MAX_TRIP_DAYS, countOf(dayCount[1]));
  } else if (/full\s*day|whole\s*day|one\s*day|1\s*day/.test(t)) hints.length = "full-day";
  else if (/half\s*(?:a\s*)?day/.test(t)) hints.length = "half-day";
  else if (hours) {
    const h = countOf(hours[1]);
    hints.length = h <= 2 ? "2h" : h <= 3 ? "3h" : h <= 6 ? "half-day" : "full-day";
  }

  const dietary = dietFromText(t);
  if (dietary) hints.dietary = dietary;
  if (/heavy\s*(?:luggage|bags?)|suitcase|luggage|trolley/.test(t) && !/light|no\s*luggage/.test(t)) hints.luggage = "heavy";
  else if (/light\s*(?:luggage|bags?)|backpack|no\s*luggage/.test(t)) hints.luggage = "light";

  if (/\b(only|just|sirf)\s+(?:street\s+)?(?:food|eat|khana)|food\s*(?:walk|crawl|tour)|foodie/.test(t)) hints.focus = "food";
  else if (/\b(no|skip|without)\s+(?:food|eating|restaurants?)|just\s+(?:sightseeing|places|monuments)/.test(t)) hints.focus = "places";

  if (/\b(luxury|luxurious|splurge|premium|five[\s-]?star|5[\s-]?star|lavish)\b/.test(t)) hints.budget = "₹₹₹";
  else if (/\b(cheap|low[\s-]?cost|budget(?!\s*(?:of\s*)?(?:rs\.?|₹|inr)?\s*\d)|sasta|kam\s+kharch|student|backpack(?:er|ing)?)\b/.test(t)) hints.budget = "₹";
  else if (/\b(mid[\s-]?range|moderate|comfortable)\b/.test(t)) hints.budget = "₹₹";

  const kids = t.match(new RegExp(`\\b${NUM}\\s*(?:kids?|children|child|bacch?[eo]n?|bachche)\\b`));
  if (kids) hints.kidsCount = Math.min(6, countOf(kids[1]));
  else if (/\b(kids?|children|bacch?e|bachche)\b/.test(t) && !/\bno\s+(kids?|children)/.test(t)) hints.kidsCount = 1;

  if (/\b(right\s+now|abhi)\b/.test(t)) hints.start = "now";
  else if (/\b(evening|tonight|shaam|sham|night|raat|sunset)\b/.test(t)) hints.start = "17";
  else if (/\b(afternoon|dopahar|lunch\s*time)\b/.test(t)) hints.start = "14";
  else if (/\b(morning|subah|sunrise|breakfast)\b/.test(t)) hints.start = "9";

  const parsed = parsePreferences(text);
  if (!parsed.unresolvedFields.includes("group") && parsed.group !== "business") hints.group = parsed.group;
  else if (/\b(dost|dosto|doston|yaar|yaaron|gang)\b/.test(t)) hints.group = "friends";
  else if (/\b(parivar|ghar\s*wal[eo]n?|maa|papa|parents)\b/.test(t)) hints.group = "family";
  else if (/\b(wife|husband|partner|girlfriend|boyfriend|biwi|honeymoon)\b/.test(t)) hints.group = "couple";
  else if (/\b(alone|akela|akeli|by\s+myself)\b/.test(t)) hints.group = "solo";
  // "One evening" with no length said: a short evening outing.
  if (!hints.length && hints.start === "17" && /\b(one|an|ek)\s+(evening|shaam|night)\b/.test(t)) hints.length = "3h";
  const moods = parsed.interests.filter((m) => m !== "food");
  if (moods.length > 0) hints.moods = moods;
  return hints;
}
