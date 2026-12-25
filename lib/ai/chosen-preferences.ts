// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { PlaceCategory } from "@/types/place";
import type { BudgetTier } from "@/types/profile";
import { MAX_TRIP_DAYS, type Dietary, type GroupType, type Pace, type UserPreferences, type WalkingTolerance } from "@/types/user-preferences";

const INTERESTS: PlaceCategory[] = ["heritage", "food", "shopping", "parks", "riverfront_evening", "culture"];
const GROUPS: GroupType[] = ["solo", "couple", "family", "friends", "business"];
const PACES: Pace[] = ["relaxed", "moderate", "packed"];
const DIETS: Dietary[] = ["veg", "non-veg", "vegan", "jain"];
const TIERS: BudgetTier[] = ["₹", "₹₹", "₹₹₹"];
const WALKS: WalkingTolerance[] = ["minimal", "moderate", "high"];

const oneOf = <T extends string>(v: unknown, allowed: T[]): T | undefined => allowed.find((a) => a === v);

/** The choices confirmed in the planner, rebuilt from allowed values only. Null when days or group make no sense. */
export function readChosenPreferences(raw: unknown): UserPreferences | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const group = oneOf(r.group, GROUPS);
  if (!Number.isInteger(r.days) || (r.days as number) < 1 || (r.days as number) > MAX_TRIP_DAYS || !group) return null;
  const wanted: unknown[] = Array.isArray(r.interests) ? r.interests : [];
  const dietary = oneOf((r.foodPreferences as { dietary?: unknown } | undefined)?.dietary, DIETS);
  const budgetTier = oneOf(r.budgetTier, TIERS);
  const walkingTolerance = oneOf(r.walkingTolerance, WALKS);
  const luggage = oneOf(r.luggage, ["light", "heavy"]);
  const kidsAges = Array.isArray(r.kidsAges) ? r.kidsAges.filter((a): a is number => Number.isInteger(a) && a >= 0 && a < 18).slice(0, 6) : [];
  return {
    destinationId: "lucknow",
    days: r.days as number,
    group,
    interests: INTERESTS.filter((i) => wanted.includes(i)),
    pace: oneOf(r.pace, PACES) ?? "moderate",
    budget: null,
    confidence: "high",
    unresolvedFields: [],
    ...(dietary ? { foodPreferences: { dietary } } : {}),
    ...(budgetTier ? { budgetTier } : {}),
    ...(walkingTolerance ? { walkingTolerance } : {}),
    ...(luggage ? { luggage } : {}),
    ...(kidsAges.length > 0 ? { kidsAges } : {}),
  };
}
