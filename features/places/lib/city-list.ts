// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";

/** One line of public/data/<city>-places.json, which scripts/city-places.py makes from open map data. */
export type CityRow = [name: string, lat: number, lng: number, kind: string, address?: string];
export interface CityData {
  source: string;
  release: string;
  eat: CityRow[];
  shops: CityRow[];
}
export type CityListName = "eat" | "shops";

/** The groups a visitor picks from, and the kinds of place in each. */
export const CITY_GROUPS: Record<CityListName, { label: string; kinds: string[] }[]> = {
  eat: [
    { label: "Kebabs and biryani", kinds: ["kebab", "biryani", "nihari", "awadhi"] },
    { label: "Chaat and snacks", kinds: ["chaat", "kachori", "street", "south"] },
    { label: "Sweets and kulfi", kinds: ["sweets", "kulfi", "lassi", "bakery"] },
    { label: "Tea and coffee", kinds: ["tea", "coffee"] },
    { label: "Restaurants", kinds: ["restaurant", "dhaba", "veg"] },
  ],
  shops: [
    { label: "Chikan", kinds: ["chikan"] },
    { label: "Handloom", kinds: ["handloom"] },
    { label: "Attar", kinds: ["attar"] },
    { label: "Zari and zardozi", kinds: ["zari"] },
    { label: "Books", kinds: ["books"] },
  ],
};

export const KIND_LABEL: Record<string, string> = {
  kebab: "Kebabs",
  biryani: "Biryani",
  nihari: "Nihari",
  awadhi: "Awadhi and Mughlai",
  chaat: "Chaat",
  kachori: "Kachori",
  street: "Street food",
  south: "South Indian",
  sweets: "Sweets",
  kulfi: "Kulfi and ice cream",
  lassi: "Lassi",
  bakery: "Bakery",
  tea: "Tea",
  coffee: "Café",
  restaurant: "Restaurant",
  dhaba: "Dhaba",
  veg: "Vegetarian kitchen",
  chikan: "Chikan embroidery",
  handloom: "Handloom and khadi",
  attar: "Attar",
  zari: "Zari and zardozi",
  books: "Books",
};

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();

/** The rows that fit the kinds and the words typed, nearest first when we know where the traveller is. */
export function pickRows(rows: CityRow[], { kinds, words = "", from }: { kinds?: string[]; words?: string; from?: Coordinates | null }): CityRow[] {
  const asked = plain(words).split(" ").filter(Boolean);
  const out = rows.filter((r) => {
    if (kinds && !kinds.includes(r[3])) return false;
    const text = plain(`${r[0]} ${r[4] ?? ""} ${KIND_LABEL[r[3]] ?? ""}`);
    return asked.every((w) => text.includes(w));
  });
  if (!from) return out;
  return out
    .map((r) => ({ r, km: haversineDistanceKm(from, { lat: r[1], lng: r[2] }) }))
    .sort((a, b) => a.km - b.km)
    .map((x) => x.r);
}
