import type { PlaceCategory } from "./place";
import type { BudgetTier } from "./profile";

/** Hard ceiling on trip length, enforced everywhere `days` can enter the
 * system (the day-selector UI and the itinerary-page query parser) so
 * the two can't silently drift apart. */
export const MAX_TRIP_DAYS = 15;

export type GroupType = "solo" | "couple" | "family" | "friends" | "business";
export type Pace = "relaxed" | "moderate" | "packed";
export type ParseConfidence = "high" | "medium" | "low";
export type WalkingTolerance = "minimal" | "moderate" | "high";

export interface Budget {
  amount: number;
  currency: "INR";
}

export type Dietary = "veg" | "non-veg" | "vegan" | "jain" | "no-preference";

/** Vegan and Jain travellers also never get a non-veg place; the place
 * data only knows veg vs non-veg, so stricter needs are flagged in the
 * plan rather than guessed. */
export function isVegLike(dietary: Dietary | undefined): boolean {
  return dietary === "veg" || dietary === "vegan" || dietary === "jain";
}

/** True when a place suits this diet. For veg-like travellers a food place
 * must be verified pure "vegetarian": a mixed ("both") kitchen or an untagged
 * place is not a safe guess. Non-veg travellers skip pure-veg-only places
 * only when they asked for non-veg. Non-food places always fit. */
export function fitsDietary(
  place: { category: PlaceCategory; dietary?: "vegetarian" | "non-veg" | "both" },
  dietary: Dietary | undefined,
): boolean {
  if (place.category !== "food") return true;
  if (isVegLike(dietary)) return place.dietary === "vegetarian";
  if (dietary === "non-veg") return place.dietary !== "vegetarian";
  return true;
}

export interface FoodPreferences {
  dietary?: Dietary;
  spiceTolerance?: "mild" | "medium" | "spicy";
}

export interface UserPreferences {
  destinationId: string;
  days: number;
  group: GroupType;
  interests: PlaceCategory[];
  pace: Pace;
  budget: Budget | null;
  rawText?: string;
  confidence: ParseConfidence;
  unresolvedFields: string[];
  /**
   * State only as of Phase 4 — carried through parsing/updates, stored
   * on the trip's preferences, but not read by the itinerary engine
   * (lib/itinerary/* is frozen this phase). Do not treat these as
   * functional itinerary controls until a later phase actually
   * consumes them.
   */
  walkingTolerance?: WalkingTolerance;
  foodPreferences?: FoodPreferences;
  /** Spending style picked in the planner (₹ / ₹₹ / ₹₹₹). */
  budgetTier?: BudgetTier;
  /** Heavy bags change how you get around (cab, not a walk or the metro). */
  luggage?: "light" | "heavy";
  /** Ages of children on the trip; small kids mean a gentler plan. */
  kidsAges?: number[];
}
