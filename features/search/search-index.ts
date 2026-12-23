import { allLucknowPlaces } from "@/lib/data";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { formatCategoryLabel, formatEssentialCategoryLabel } from "@/lib/utils/format";
import { ESSENTIAL_CATEGORIES, type EssentialCategory } from "@/types/essentials";
import { scoreText } from "./fuzzy-match";

export type SearchResultKind = "feature" | "place" | "nearby" | "metro";

export interface SearchEntry {
  id: string;
  kind: SearchResultKind;
  title: string;
  subtitle: string;
  href: string;
  /** Extra words people type for this entry, Hindi included. Matched, never shown. */
  keywords: string;
}

const FEATURES: SearchEntry[] = [
  { id: "sos", kind: "feature", title: "Emergency SOS", subtitle: "Call 112, share your live location, helplines", href: "/sos", keywords: "sos emergency help police ambulance danger safety helpline 112 मदद आपातकाल बचाओ" },
  { id: "plan", kind: "feature", title: "Plan my trip", subtitle: "A day-by-day plan for Lucknow", href: "/plan", keywords: "plan trip itinerary day schedule yatra योजना यात्रा" },
  { id: "trip", kind: "feature", title: "My trips", subtitle: "Open the trips you've made", href: "/trips", keywords: "trip history previous past old itinerary current plan मेरी यात्रा" },
  { id: "hotels", kind: "feature", title: "Hotels", subtitle: "Places to stay near your stops", href: "/hotels", keywords: "hotel stay room night booking होटल" },
  { id: "explore", kind: "feature", title: "Explore Lucknow", subtitle: "Heritage, food, shopping, parks", href: "/explore", keywords: "explore places sights attractions things to do घूमना" },
  { id: "map", kind: "feature", title: "Map", subtitle: "Every curated place on one map", href: "/map", keywords: "map location where नक्शा" },
  { id: "metro", kind: "feature", title: "Metro tours", subtitle: "Red Line stations and sights near each", href: "/metro", keywords: "metro train station red line मेट्रो" },
  { id: "transport", kind: "feature", title: "Getting around", subtitle: "Auto, cab and metro fares", href: "/transport", keywords: "transport auto rickshaw cab taxi fare ola uber travel ऑटो किराया" },
  { id: "nearby", kind: "feature", title: "Nearby essentials", subtitle: "Malls, shops, groceries, medical stores, hospitals and gyms within 5 km", href: "/essentials", keywords: "nearby near me essentials पास" },
  { id: "kids", kind: "feature", title: "Lucknow with kids", subtitle: "Water parks, swimming pools, amusement parks, play zones and the zoo", href: "/kids", keywords: "kids children family child baby swimming pool water park amusement park playground zoo fun बच्चे बच्चों" },
  { id: "saved", kind: "feature", title: "Saved places", subtitle: "Places you bookmarked", href: "/saved", keywords: "saved bookmarks favourites favorites" },
];

const NEARBY_KEYWORDS: Record<EssentialCategory, string> = {
  hospital: "hospital doctor clinic emergency medical अस्पताल डॉक्टर",
  pharmacy: "pharmacy medical store chemist medicine दवा दवाई केमिस्ट",
  grocery: "grocery supermarket kirana store shop राशन किराना",
  food: "food restaurant cafe eat dhaba lunch dinner खाना भोजन रेस्टोरेंट",
  atm: "atm cash bank money एटीएम पैसा",
  toilet: "toilet washroom restroom bathroom शौचालय",
  police: "police station thana पुलिस थाना",
  mall: "mall shopping centre मॉल",
  shop: "shop store clothes electronics sweets दुकान",
  gym: "gym fitness workout exercise जिम",
  hotel: "hotel stay room guest house होटल",
  kids: "kids children family swimming pool water park amusement park playground zoo बच्चे पार्क",
};

function buildIndex(): SearchEntry[] {
  const nearby = ESSENTIAL_CATEGORIES.map<SearchEntry>((category) => ({
    id: `nearby-${category}`,
    kind: "nearby",
    title: `${formatEssentialCategoryLabel(category)} near me`,
    subtitle: "Nearby essentials, on the map",
    href: `/essentials?category=${category}`,
    keywords: NEARBY_KEYWORDS[category],
  }));

  const places = allLucknowPlaces.map<SearchEntry>((place) => ({
    id: `place-${place.id}`,
    kind: "place",
    title: place.name,
    subtitle: [formatCategoryLabel(place.category), place.subcategory].filter(Boolean).join(" · "),
    href: `/place/${place.id}`,
    keywords: [place.category, place.subcategory, ...place.tags].filter(Boolean).join(" "),
  }));

  const stations = LUCKNOW_METRO_RED_LINE.map<SearchEntry>((station) => ({
    id: `metro-${station.osmNodeId}`,
    kind: "metro",
    title: `${station.name} metro station`,
    subtitle: "Lucknow Metro Red Line",
    href: "/metro",
    keywords: station.nameHi,
  }));

  return [...FEATURES, ...nearby, ...places, ...stations];
}

let index: SearchEntry[] | null = null;

/** The searchable index, built once on first use. */
export function getSearchIndex(): SearchEntry[] {
  index ??= buildIndex();
  return index;
}

/** Title matches count double, so "metro" ranks Metro tours above a station that mentions it. */
function rank(query: string, limit: number, loose: boolean): SearchEntry[] {
  return getSearchIndex()
    .map((entry) => {
      const titleScore = scoreText(query, entry.title, loose) * 2;
      const fullScore = scoreText(query, `${entry.title} ${entry.subtitle} ${entry.keywords}`, loose);
      const kindBoost = entry.kind === "feature" ? 1 : 0;
      return { entry, score: Math.max(titleScore, fullScore) + (titleScore || fullScore ? kindBoost : 0) };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.entry);
}

/** Best matches for a query; if nothing matches, tries again allowing one more typo per word. */
export function searchSite(query: string, limit = 8): SearchEntry[] {
  if (!query.trim()) return [];
  const strict = rank(query, limit, false);
  return strict.length ? strict : rank(query, limit, true);
}
