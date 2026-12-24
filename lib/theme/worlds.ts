// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { PlaceCategory } from "@/types/place";

/**
 * A "world" is one side of Lucknow that a page belongs to. It sets the page's
 * colours (app/worlds.css) and the scene at the top (WorldScene.tsx).
 * To add one: name it here, give it colours there, and draw its scene.
 */
export type World =
  | "heritage" // lakhauri brick and scalloped arches
  | "food" // the dastarkhwan: a turmeric cloth and copper thalis
  | "shopping" // dyed chikankari drying on a line
  | "parks" // neem leaves
  | "river" // the Gomti and its old bridge at dusk
  | "culture" // a gallery wall
  | "travel" // Charbagh in winter fog
  | "kids" // kites
  | "stay" // lamplit haveli windows
  | "nearby" // shop awnings
  | "trip" // white chikankari
  | "sos"; // red, and nothing else

export const CATEGORY_WORLD: Record<PlaceCategory, World> = {
  heritage: "heritage",
  food: "food",
  shopping: "shopping",
  parks: "parks",
  riverfront_evening: "river",
  culture: "culture",
  transport: "travel",
};
