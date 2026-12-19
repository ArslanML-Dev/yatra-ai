// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Two-layer theme. The India layer (tricolour, chakra navy) is shared by
 * every city; each city adds its own accents, skyline motif and greeting.
 * Adding a city = one entry here plus a [data-city="…"] block in
 * globals.css (see docs/adding-a-city.md).
 */
export type CityMotif = "arch" | "dome" | "fort";

export interface CityTheme {
  id: string;
  name: string;
  nameHi: string;
  /** The city's own greeting, shown in the footer. */
  greeting: string;
  /** What the accents stand for, used as the motif's title. */
  motifLabel: string;
  motif: CityMotif;
}

export const INDIA = {
  saffron: "#ff9933",
  white: "#ffffff",
  green: "#138808",
  chakra: "#000080",
} as const;

export const CITY_THEMES: Record<string, CityTheme> = {
  lucknow: {
    id: "lucknow",
    name: "Lucknow",
    nameHi: "लखनऊ",
    greeting: "Muskuraiye, aap Lucknow mein hain",
    motifLabel: "Arches of the Rumi Darwaza and Bara Imambara",
    motif: "arch",
  },
};

/** The pilot city. Switch this (or read it from the route) when more cities go live. */
export const ACTIVE_CITY = "lucknow";

export function activeCityTheme(): CityTheme {
  return CITY_THEMES[ACTIVE_CITY];
}
