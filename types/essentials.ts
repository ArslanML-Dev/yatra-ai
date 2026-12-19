import type { Coordinates } from "./place";

/**
 * Deliberately not a Place — practical POIs (nearest ATM, nearest
 * hospital) don't carry curated-tourism fields like whyVisit or
 * historicalContext, and never will. Kept as its own minimal shape so a
 * live/uncurated data source is never forced into the curated-content
 * type and can't accidentally leak into itinerary generation, which
 * only ever reads Place.
 */
export type EssentialCategory = "hospital" | "pharmacy" | "atm" | "police" | "grocery" | "food" | "mall" | "shop" | "gym" | "toilet" | "hotel" | "kids";

/** Display order for filter chips and the default selection. */
export const ESSENTIAL_CATEGORIES: EssentialCategory[] = ["kids", "mall", "shop", "grocery", "pharmacy", "hospital", "gym", "food", "atm", "toilet", "police"];

/** Selected when Nearby opens: everyday shopping, health and fitness. */
export const DEFAULT_ESSENTIALS: EssentialCategory[] = ["mall", "shop", "grocery", "pharmacy", "hospital", "gym"];

export interface EssentialPOI {
  id: string;
  name: string;
  category: EssentialCategory;
  coordinates: Coordinates;
  distanceKm: number;
  address?: string;
  /** A real photo of the spot, when OpenStreetMap links one on Wikimedia Commons. */
  photo?: string;
  /** The OSM type within the category, e.g. "water_park" or "guest_house". */
  kind?: string;
  /** Hotel star rating when OSM records one. */
  stars?: string;
}
