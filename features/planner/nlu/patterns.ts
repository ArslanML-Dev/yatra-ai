// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { GroupType, Pace } from "@/types/user-preferences";
import type { PlaceCategory } from "@/types/place";

/** "Skip Hazratganj": a stretch of text about what the traveller does not want. */
export const REFUSED = /\b(?:no|not|skip|avoid|without|except|don'?t)\b[^.,;!?]*/gi;

export const GROUP_KEYWORDS: Record<GroupType, string[]> = {
  family: ["family", "kids", "kid", "children", "child", "parents"],
  couple: ["wife", "husband", "partner", "honeymoon", "girlfriend", "boyfriend", "couple"],
  friends: ["friends", "buddies", "group of friends", "gang"],
  solo: ["solo", "alone", "by myself", "myself"],
  business: ["business", "work trip", "conference", "colleagues", "corporate"],
};

export const INTEREST_KEYWORDS: Record<PlaceCategory, string[]> = {
  heritage: [
    "heritage",
    "history",
    "historical",
    "imambara",
    "monument",
    "monuments",
    "culture",
    "cultural",
    "architecture",
    "famous places",
    "landmark",
    "landmarks",
    "sightseeing",
    "sights",
    "attraction",
    "attractions",
    "must-see",
    "must see",
    "iconic",
  ],
  food: [
    "food",
    "eat",
    "eating",
    "kebab",
    "kebabs",
    "cuisine",
    "restaurant",
    "restaurants",
    "street food",
    "awadhi",
    "biryani",
    "kababi",
  ],
  shopping: ["shopping", "mall", "malls", "chikankari", "chikan", "markets", "market", "bazaar", "souvenirs"],
  parks: ["park", "parks", "garden", "gardens", "green", "nature", "walk", "riverfront"],
  culture: ["museum", "museums", "zoo", "stadium", "art", "gallery", "leisure", "kids"],
  riverfront_evening: ["evening", "gomti", "riverside", "sunset"],
  transport: ["airport", "station", "transport"],
};

export const PACE_KEYWORDS: Record<Exclude<Pace, "moderate">, string[]> = {
  relaxed: ["relaxed", "slow", "not rushed", "no rush", "leisurely", "peaceful", "easy"],
  packed: ["packed", "fast", "maximum", "see everything", "jam-packed", "jam packed", "action-packed"],
};
