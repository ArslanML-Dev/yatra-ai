import type { FoodPreferences, GroupType, Pace, WalkingTolerance } from "./user-preferences";
import type { PlaceCategory } from "./place";

/**
 * The lightweight local-only profile — name + long-lived travel
 * preferences, never trip-specific fields like days/budget. Explicitly
 * not a real account: no server, no auth, localStorage only.
 */
/** How long the person has: the planner fits the plan to this. */
export type OutingLength = "2h" | "3h" | "half-day" | "full-day" | "multi-day";
/** Whether the plan should include places, food or both. */
export type OutingFocus = "both" | "places" | "food";
export type BudgetTier = "₹" | "₹₹" | "₹₹₹";

export interface ProfilePreferences {
  outingLength?: OutingLength;
  /** Only used with outingLength "multi-day". */
  days?: number;
  focus?: OutingFocus;
  budgetTier?: BudgetTier;
  group?: GroupType;
  pace?: Pace;
  interests?: PlaceCategory[];
  walkingTolerance?: WalkingTolerance;
  foodPreferences?: FoodPreferences;
  luggage?: "light" | "heavy";
  kidsCount?: number;
  /** Age band of the youngest child: "under6" | "6to12" | "teen". */
  youngestKid?: KidBand;
}

export type KidBand = "under6" | "6to12" | "teen";
export const KID_BAND_AGE: Record<KidBand, number> = { under6: 4, "6to12": 9, teen: 14 };

/** Ages to plan around: the youngest band, the rest assumed 6–12. */
export function kidsAgesFrom(count: number | undefined, youngest: KidBand | undefined): number[] {
  const n = Math.max(0, Math.min(6, count ?? 0));
  if (n === 0) return [];
  return [KID_BAND_AGE[youngest ?? "6to12"], ...Array.from({ length: n - 1 }, () => KID_BAND_AGE["6to12"])];
}

export interface Profile {
  name?: string;
  preferences: ProfilePreferences;
  updatedAt: string;
}
