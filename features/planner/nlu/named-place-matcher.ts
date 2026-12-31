// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Place } from "@/types/place";

/**
 * Hand-curated short-form aliases for the current (small, known) Lucknow
 * dataset. Deliberately conservative — no fuzzy/typo matching — so a
 * match is trustworthy enough to silently lock a place as an anchor.
 * Ambiguous bare words shared across multiple places (e.g. "chowk") are
 * intentionally omitted; only unambiguous fuller phrases are included.
 */
const ALIASES: Record<string, string[]> = {
  "bara-imambara": ["bara imambara", "imambara", "bhulbhulaiya"],
  "rumi-darwaza": ["rumi darwaza", "rumi gate"],
  "chhota-imambara": ["chhota imambara", "hussainabad imambara", "palace of lights"],
  "british-residency": ["the residency", "residency", "british residency"],
  qaiserbagh: ["qaiserbagh", "qaisar bagh", "kaiserbagh", "kaiser bagh", "safed baradari"],
  "tunday-kababi": ["tunday kababi", "tunday", "tunde kababi", "galouti kebab"],
  "raheems-nihari": [
    "raheem's",
    "raheems",
    "raheem nihari",
    "raheem's kulcha nihari",
    "raheems kulcha nihari",
    "kulcha nihari",
  ],
  "royal-cafe-hazratganj": ["royal cafe", "royal café", "basket chaat"],
  "chowk-food-street": ["chowk food street", "chowk street food"],
  "janeshwar-mishra-park": ["janeshwar mishra park", "janeshwar mishra"],
  "ambedkar-memorial-park": ["ambedkar memorial park", "ambedkar park"],
  "begum-hazrat-mahal-park": ["begum hazrat mahal park", "hazrat mahal park", "victoria park"],
  "chowk-chikankari-market": ["chowk chikankari market", "chowk market", "chikankari market"],
  "aminabad-market": ["aminabad market", "aminabad"],
  "hazratganj-market": ["hazratganj"],
  "lulu-mall-lucknow": ["lulu mall", "lulu"],
  "phoenix-palassio": ["phoenix palassio", "phoenix mall", "palassio"],
  "ekana-stadium": ["ekana cricket stadium", "ekana stadium", "ekana"],
  "gomti-riverfront-park": ["gomti riverfront", "gomti riverfront park", "riverfront park"],
  "ccs-international-airport": [
    "chaudhary charan singh international airport",
    "lucknow airport",
    "ccs airport",
    "airport",
  ],
  "ram-mandir-ayodhya": ["ram mandir", "ayodhya"],
  naimisharanya: ["naimisharanya", "neemsar", "naimish"],
  "nawabganj-bird-sanctuary": ["nawabganj", "bird sanctuary"],
  "state-museum-lucknow": ["state museum"],
  "lucknow-zoo": ["lucknow zoo", "zoo"],
  "indira-gandhi-planetarium": ["planetarium"],
  "husainabad-clock-tower": ["clock tower"],
  "husainabad-picture-gallery": ["picture gallery"],
  "la-martiniere": ["la martiniere", "la martinière"],
  "lohia-park": ["lohia park"],
  "nbri-botanical-garden": ["botanical garden", "nbri"],
  "kukrail-forest": ["kukrail"],
  "charbagh-railway-station": ["charbagh railway station", "charbagh station", "charbagh"],
};

function buildAliasesForPlace(place: Place): string[] {
  const curated = ALIASES[place.id] ?? [];
  return Array.from(new Set([place.name.toLowerCase(), ...curated]));
}

/** Matches free text against known place names/aliases. Word-boundary
 * substring matching only — no fuzzy tolerance — to avoid false
 * positives that would silently lock the wrong place. */
export function matchNamedPlaces(text: string, places: Place[]): Place[] {
  // Longest name first, and each word counts once: "Chhota Imambara" is not also the Bara Imambara.
  let rest = ` ${text.toLowerCase()} `;
  const hits = new Set<string>();
  const names = places.flatMap((place) => buildAliasesForPlace(place).map((alias) => ({ id: place.id, alias })));
  for (const { id, alias } of names.sort((a, b) => b.alias.length - a.alias.length)) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const next = rest.replace(new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, "gi"), "$1 | ");
    if (next !== rest) hits.add(id);
    rest = next;
  }
  return places.filter((p) => hits.has(p.id));
}
