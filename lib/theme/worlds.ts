// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { PlaceCategory } from "@/types/place";

/**
 * A "world" is one side of Lucknow that a page belongs to. It sets the page's
 * colours (app/worlds.css) and the photo at the top (WorldHead.tsx).
 * To add one: name it here, give it colours there, and pick its photo.
 */
export type World =
  | "heritage"
  | "food"
  | "shopping"
  | "parks"
  | "river"
  | "culture"
  | "travel"
  | "kids"
  | "stay"
  | "nearby"
  | "trip"
  | "sos";

export const CATEGORY_WORLD: Record<PlaceCategory, World> = {
  heritage: "heritage",
  food: "food",
  shopping: "shopping",
  parks: "parks",
  riverfront_evening: "river",
  culture: "culture",
  transport: "travel",
};
