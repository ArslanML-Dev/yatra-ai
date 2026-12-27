// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * A calmer place to go when a famous one is packed. Hand-picked, and only
 * where the place's own entry already describes it as quieter. `why` says
 * what you still get, so nobody expects the same building.
 */
export interface Quieter {
  id: string;
  why: string;
}

const SHAH_NAJAF = "Also a Nawabi imambara, white-domed and known for its chandeliers. It has no maze.";
const DILKUSHA = "Ruins of a Nawab's hunting lodge, with wide lawns and room to sit.";
const DASTARKHWAN = "Kebabs, korma and biryani at a table, away from the old-city lanes.";

const QUIETER: Record<string, Quieter> = {
  "bara-imambara": { id: "shah-najaf-imambara", why: SHAH_NAJAF },
  "chhota-imambara": { id: "shah-najaf-imambara", why: "Also a Nawabi imambara known for its chandeliers, near Hazratganj." },
  "rumi-darwaza": { id: "dilkusha-kothi", why: DILKUSHA },
  "husainabad-clock-tower": { id: "dilkusha-kothi", why: DILKUSHA },
  "tunday-kababi": { id: "dastarkhwan-lalbagh", why: DASTARKHWAN },
  "chowk-food-street": { id: "dastarkhwan-lalbagh", why: DASTARKHWAN },
};

export const quieterThan = (placeId: string): Quieter | undefined => QUIETER[placeId];
export const QUIETER_PAIRS = Object.entries(QUIETER).map(([from, to]) => ({ from, to: to.id }));
