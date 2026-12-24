// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * What changes from city to city on the station boards: the name in each
 * script and the local greeting. The look itself is shared by every city.
 * Adding a city = one entry here (see docs/guides/adding-a-city.md).
 */

export interface CityTheme {
  id: string;
  name: string;
  nameHi: string;
  /** The city's own greeting, shown in the footer. */
  greeting: string;
}

export const CITY_THEMES: Record<string, CityTheme> = {
  lucknow: {
    id: "lucknow",
    name: "Lucknow",
    nameHi: "लखनऊ",
    greeting: "Muskuraiye, aap Lucknow mein hain",
  },
};

/** The pilot city. Switch this (or read it from the route) when more cities go live. */
export const ACTIVE_CITY = "lucknow";

export function activeCityTheme(): CityTheme {
  return CITY_THEMES[ACTIVE_CITY];
}
