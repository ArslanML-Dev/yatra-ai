// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

/** Hotel class shown on cards and used by the star filter. */
export type HotelClass = 5 | 4 | 3 | 2;

export interface ClassInfo {
  stars: HotelClass | null;
  /** "osm" = the star rating recorded on OpenStreetMap; "brand" = typical for that chain. */
  basis: "osm" | "brand" | null;
}

/**
 * Typical class of well-known chains in India. A guide only: the booking
 * site has the official rating, and the card says "typical for the brand".
 */
const BRANDS: [RegExp, HotelClass][] = [
  // Booking brands first: "OYO near Taj" is not a Taj.
  [/\b(oyo|spot on|collection o|capital o|treebo|fab ?hotel|fabexpress|townhouse|zostel|poshtel|hostel|guest house|homestay)\b/i, 2],
  [/\b(taj mahal|taj residency|vivanta|hyatt|renaissance|marriott lucknow|jw marriott|the centrum|novotel|radisson blu|itc|oberoi|the leela|clarks avadh|crowne plaza)\b/i, 5],
  [/\b(hilton|holiday inn|park inn by|radisson|fairfield|lemon tree|the piccadily|piccadily|best western plus|ramada|courtyard|golden tulip|mercure|fortune park|doubletree|lebua)\b/i, 4],
  [/\b(ginger|best western|surestay|clarks inn|clarks collection|omaxe|gemini continental|keys|regenta|the regnant|carlton|savvy grand|daspalla|hometel|cygnett|comfort hotel)\b/i, 3],
];

/** Stars from OSM when recorded, else the typical class for the brand, else unknown. */
export function hotelClass(name: string, osmStars?: string, kind?: string): ClassInfo {
  const n = Number.parseInt(osmStars ?? "", 10);
  if (n >= 2 && n <= 5) return { stars: n as HotelClass, basis: "osm" };
  for (const [re, stars] of BRANDS) if (re.test(name)) return { stars, basis: "brand" };
  if (kind === "hostel" || kind === "guest_house") return { stars: 2, basis: "brand" };
  return { stars: null, basis: null };
}

export const CLASS_FILTERS: { id: "all" | HotelClass | "unrated"; label: string }[] = [
  { id: "all", label: "All" },
  { id: 5, label: "5-star luxury" },
  { id: 4, label: "4-star upscale" },
  { id: 3, label: "3-star comfort" },
  { id: 2, label: "Budget" },
  { id: "unrated", label: "Not rated" },
];

export const classLabel = (stars: HotelClass | null) => (stars === null ? "Not rated" : stars === 2 ? "Budget stay" : `${stars}-star`);
