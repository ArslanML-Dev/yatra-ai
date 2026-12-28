import { tripPlaces } from "@/lib/data";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { formatCategoryLabel, formatEssentialCategoryLabel } from "@/lib/utils/format";
import { ESSENTIAL_CATEGORIES, type EssentialCategory } from "@/types/essentials";
import { topK } from "@/lib/algo/top-k";
import { getDirectionsLink } from "@/lib/geo/directions-url";
import { loadSnapshot, type Snapshot } from "@/lib/providers/snapshot-essentials-provider";
import { LUCKNOW_DISHES } from "@/lib/data/lucknow-dishes";
import { dishHref } from "@/lib/data/dishes";
import { normalizeText } from "./fuzzy-match";
import { meaningfulWords, SpellingGuide } from "./spelling";
import { SEARCH_TOPICS, topicFor } from "./topics";
import { TextIndex } from "./text-index";

export type SearchResultKind = "feature" | "place" | "nearby" | "metro" | "dish" | "local" | "action";

export interface SearchEntry {
  id: string;
  kind: SearchResultKind;
  title: string;
  subtitle: string;
  /** A page, or "action:…" for something search does on the spot. */
  href: string;
  /** Extra words people type for this entry, Hindi included. Matched, never shown. */
  keywords: string;
}

const FEATURES: SearchEntry[] = [
  { id: "sos", kind: "feature", title: "Emergency SOS", subtitle: "Call 112, share your live location, helplines", href: "/sos", keywords: "sos emergency help police ambulance danger safety helpline 112 मदद आपातकाल बचाओ" },
  { id: "plan", kind: "feature", title: "Plan my trip", subtitle: "A day-by-day plan for Lucknow", href: "/plan", keywords: "plan trip itinerary day schedule yatra योजना यात्रा" },
  { id: "trip", kind: "feature", title: "My trips", subtitle: "Open the trips you've made", href: "/trips", keywords: "trip history previous past old itinerary current plan मेरी यात्रा" },
  { id: "hotels", kind: "feature", title: "Hotels", subtitle: "Places to stay near your stops", href: "/hotels", keywords: "hotel stay room night booking होटल" },
  { id: "explore", kind: "feature", title: "Explore Lucknow", subtitle: "Heritage, food, shopping, parks", href: "/explore", keywords: "explore places sights attractions things to do river front घूमना" },
  { id: "map", kind: "feature", title: "Map", subtitle: "Every curated place on one map", href: "/map", keywords: "map location where नक्शा" },
  { id: "trains", kind: "feature", title: "Where is my train", subtitle: "Trains between stations, every stop, GPS on board", href: "/trains", keywords: "train railway station rail running status live platform coach delay pnr irctc ntes late cancelled refund tdr ट्रेन रेल रेलगाड़ी स्टेशन" },
  { id: "flights", kind: "feature", title: "Flights to Lucknow", subtitle: "Direct flights, live position, airport to city", href: "/flights", keywords: "flight plane aeroplane airplane airport live status indigo air india delayed cancelled refund compensation उड़ान हवाई जहाज फ्लाइट" },
  { id: "metro", kind: "feature", title: "Metro tours", subtitle: "Red Line stations and sights near each", href: "/metro", keywords: "metro train station red line मेट्रो" },
  { id: "transport", kind: "feature", title: "Getting around", subtitle: "Auto, cab and metro fares", href: "/transport", keywords: "transport auto rickshaw cab taxi fare ola uber travel ऑटो किराया" },
  { id: "nearby", kind: "feature", title: "Nearby essentials", subtitle: "Malls, shops, groceries, medical stores, hospitals and gyms within 5 km", href: "/essentials", keywords: "nearby near me essentials पास" },
  { id: "kids", kind: "feature", title: "Lucknow with kids", subtitle: "Water parks, swimming pools, amusement parks, play zones and the zoo", href: "/kids", keywords: "kids children family child baby swimming pool water park amusement park playground zoo fun बच्चे बच्चों" },
  { id: "saved", kind: "feature", title: "Saved places", subtitle: "Places you bookmarked", href: "/saved", keywords: "saved bookmarks favourites favorites" },
];

const ACTIONS: SearchEntry[] = [
  { id: "action-theme", kind: "action", title: "Switch light and dark", subtitle: "Changes the colours now", href: "action:theme", keywords: "dark light mode theme night colour color" },
  { id: "action-tour", kind: "action", title: "Show me around", subtitle: "Yatranama in four cards", href: "action:tour", keywords: "tour guide help how to use start introduction" },
  { id: "action-call", kind: "action", title: "Call 112", subtitle: "Police, fire and ambulance, anywhere in India", href: "action:call", keywords: "call 112 emergency police ambulance fire" },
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

  const places = tripPlaces.map<SearchEntry>((place) => ({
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

  const dishes = LUCKNOW_DISHES.map<SearchEntry>((dish) => ({
    id: `dish-${normalizeText(dish.name)}`,
    kind: "dish",
    title: dish.name,
    subtitle: dish.note,
    href: dishHref(dish),
    keywords: dish.veg ? `${dish.kind} veg vegetarian ${dish.hi}` : `${dish.kind} non veg meat ${dish.hi}`,
  }));

  return [...FEATURES, ...ACTIONS, ...nearby, ...places, ...stations, ...dishes];
}

/** Every named hospital, shop, cafe and hotel in the city's map snapshot. */
function localEntries(snapshot: Snapshot): SearchEntry[] {
  const known = new Set(tripPlaces.map((p) => normalizeText(p.name)));
  const out: SearchEntry[] = [];
  for (const category of ESSENTIAL_CATEGORIES) {
    for (const [id, name, lat, lng, address] of snapshot.cats[category] ?? []) {
      const key = normalizeText(name ?? "");
      if (!key || known.has(key)) continue;
      out.push({
        id: `local-${category}-${id}`,
        kind: "local",
        title: name,
        subtitle: [formatEssentialCategoryLabel(category), address].filter(Boolean).join(" · "),
        href: getDirectionsLink({ lat, lng }, undefined, name).url,
        keywords: "",
      });
    }
  }
  return out;
}

interface Site {
  entries: SearchEntry[];
  titles: TextIndex;
  everything: TextIndex;
  spelling: SpellingGuide;
}

let site: Site | null = null;
let localsLoaded = false;

function addTo(target: Site, entries: SearchEntry[]): void {
  for (const entry of entries) {
    const id = target.entries.push(entry) - 1;
    target.titles.add(id, entry.title);
    target.everything.add(id, `${entry.title} ${entry.subtitle} ${entry.keywords}`);
    target.spelling.add(`${entry.title} ${entry.keywords}`);
  }
}

function getSite(): Site {
  if (!site) {
    site = { entries: [], titles: new TextIndex(), everything: new TextIndex(), spelling: new SpellingGuide() };
    addTo(site, buildIndex());
    for (const topic of SEARCH_TOPICS) site.spelling.add(`${topic.title} ${topic.words}`);
  }
  return site;
}

/** Adds the snapshot's places to the search (tests pass their own). */
export function addLocalPlaces(snapshot: Snapshot): void {
  if (localsLoaded) return;
  localsLoaded = true;
  addTo(getSite(), localEntries(snapshot));
}

/** Loads them once, when the search is first opened. True if they were added. */
export async function loadLocalPlaces(): Promise<boolean> {
  if (localsLoaded) return false;
  const snapshot = await loadSnapshot();
  if (!snapshot || localsLoaded) return false;
  addLocalPlaces(snapshot);
  return true;
}

/** The searchable entries. */
export function getSearchIndex(): SearchEntry[] {
  return getSite().entries;
}

/** Title matches count double, so "metro" ranks Metro tours above a station that mentions it. */
function rank(query: string, limit: number, loose: boolean | "exact"): SearchEntry[] {
  const { entries, titles, everything } = getSite();
  const byTitle = titles.search(query, loose);
  const byText = everything.search(query, loose);
  const score = (id: number): number => {
    const best = Math.max((byTitle.get(id) ?? 0) * 2, byText.get(id) ?? 0);
    // Our own guide comes before the hundreds of map entries with a common word in the name.
    return entries[id].kind === "local" ? best / 2 : entries[id].kind === "feature" ? best + 1 : best;
  };
  const ids = [...new Set([...byTitle.keys(), ...byText.keys()])].sort((a, b) => a - b);
  return topK(ids, limit, score).map((id) => entries[id]);
}

/** For "gifts for mom chikan": entries that match the most of the words, when none matches all. */
function rankAnyWord(words: string[], limit: number): SearchEntry[] {
  const total = new Map<SearchEntry, number>();
  for (const word of words) {
    // Longer words say more: in "gud coffee shop", coffee counts most.
    rank(word, limit * 2, "exact").forEach((entry, i) => total.set(entry, (total.get(entry) ?? 0) + word.length * (1 - i / (limit * 4))));
  }
  return topK([...total.keys()], limit, (entry) => total.get(entry)!);
}

/**
 * Best matches for a query. Words like "best" and "near me" are ignored. The
 * corrected spelling is tried first, then the words as typed, then entries
 * that match some of the words, and for a single word one more typo.
 */
export function searchSite(query: string, limit = 8): SearchEntry[] {
  // Something search does on the spot must be asked for by name: "park" is not "dark".
  const typed = normalizeText(query);
  return findEntries(query, limit).filter((e) => e.kind !== "action" || normalizeText(`${e.title} ${e.keywords}`).split(" ").some((w) => typed.split(" ").includes(w)));
}

function findEntries(query: string, limit: number): SearchEntry[] {
  const words = meaningfulWords(query);
  if (!words.length) return [];
  const typed = words.join(" ");
  const corrected = didYouMean(typed);
  const wanted = corrected ?? typed;
  // A petrol pump isn't in our guide. The city search finds those; a shop whose
  // address says "opposite petrol pump" only gets in the way.
  if (topicFor(wanted)) {
    const named = wanted.split(" ");
    return rank(wanted, limit, false).filter((e) => e.kind !== "local" || named.some((w) => normalizeText(e.title).includes(w)));
  }
  const exact = corrected ? rank(corrected, limit, false) : [];
  if (exact.length) return exact;
  const strict = rank(typed, limit, false);
  if (strict.length) return strict;
  return words.length > 1 ? rankAnyWord(wanted.split(" "), limit) : rank(typed, limit, true);
}

/** "Did you mean": the query with misspelled words corrected, or null. */
export function didYouMean(query: string): string | null {
  return getSite().spelling.suggest(query);
}
