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
}

export interface Profile {
  name?: string;
  preferences: ProfilePreferences;
  updatedAt: string;
}
