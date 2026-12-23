// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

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
  [/\b(taj|vivanta|hyatt|renaissance|marriott|the centrum|novotel|radisson blu|itc|oberoi|leela|jw)\b/i, 5],
  [/\b(hilton|holiday inn|clarks avadh|park inn|radisson|fairfield|lemon tree|piccadily|crowne|best western plus|ramada|courtyard|golden tulip)\b/i, 4],
  [/\b(ginger|best western|sapna clarks|clarks inn|omaxe|gemini continental|keys|regenta|the regnant|carlton|hotel savvy|daspalla)\b/i, 3],
  [/\b(oyo|treebo|fabhotel|zostel|poshtel|hostel|guest house|homestay|inn)\b/i, 2],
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
