// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { World } from "@/lib/theme/worlds";

/**
 * One line for each side of the city, in its own temper.
 * Pages people open in a hurry (SOS, travel, nearby) have none, on purpose.
 */
export const WORLD_VERSE: Partial<Record<World, string>> = {
  heritage: "The walls are old, but they still rise when a guest walks in.",
  food: "Here even the spices wait their turn.",
  shopping: "A needle whispers for weeks so that one sleeve can speak.",
  parks: "The trees gossip all day. The benches keep the secrets.",
  river: "The Gomti carries the evening home in her lap.",
  culture: "The paintings stay quiet, so that you can hear them.",
  kids: "A kite is a small letter to the wind.",
  stay: "A lit window is a house saying: sit, you must be tired.",
  trip: "A trip is a thread. Pull it gently and the city follows.",
};
