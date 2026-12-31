// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { trigrams } from "@/lib/algo/trigram";
import { haversineDistanceKm } from "@/lib/geo/distance";
import type { Coordinates } from "@/types/place";

/**
 * Traveller picks: places that travellers add themselves. The rules (who may
 * do what, limits, and how much support joins the main listings) live in
 * supabase/migrations/20261228000000_traveller_picks.sql.
 */
export type PickKind = "food" | "place" | "stay" | "shop";

export const KINDS: { id: PickKind; label: string; one: string; icon: "food" | "monument" | "bed" | "shop" }[] = [
  { id: "food", label: "Food", one: "Food place", icon: "food" },
  { id: "shop", label: "Shop", one: "Shop", icon: "shop" },
  { id: "stay", label: "Stay", one: "Place to stay", icon: "bed" },
  { id: "place", label: "Place to see", one: "Place to see", icon: "monument" },
];
export const kindOf = (kind: PickKind) => KINDS.find((k) => k.id === kind)!;

export const SEASONS = [
  { id: "monsoon", label: "Best in the rains" },
  { id: "winter", label: "Best in winter" },
  { id: "summer", label: "Best in summer" },
  { id: "closed-summer", label: "Closed in summer" },
  { id: "weekends", label: "Crowded at weekends" },
  { id: "festival", label: "Only during a festival" },
] as const;
export type Season = (typeof SEASONS)[number]["id"];
export const seasonWords = (p: { seasons: Season[]; festival: string }) =>
  p.seasons.map((s) => (s === "festival" && p.festival ? `Only during ${p.festival}` : SEASONS.find((x) => x.id === s)!.label));

/** 5 points for a place on show, 1 for each like it gets, 1 for each review (private.pick_points). */
export function levelOf(points: number): { name: string; next: number | null } {
  if (points >= 200) return { name: "Legend", next: null };
  if (points >= 50) return { name: "Guide", next: 200 };
  if (points >= 10) return { name: "Explorer", next: 50 };
  return { name: "Newbie", next: 10 };
}

export interface Pick extends Coordinates {
  id: string;
  kind: PickKind;
  name: string;
  why: string;
  area: string;
  cityId: string;
  city: string;
  /** The state or union territory. */
  region: string;
  by: string;
  /** Added by someone who owns it or works there. */
  own: boolean;
  /** Day it was added, "2026-12-28". */
  on: string;
  likes: number;
  reviews: number;
  stars: number | null;
  /** Support from accounts that count towards joining the listings. */
  counted: { likes: number; reviews: number };
  bar: { likes: number; reviews: number };
  /** What the traveller paid, in their words. */
  price: string;
  seasons: Season[];
  festival: string;
  photos: number;
  /** "Not worth it" from this many travellers; at three it comes off show. */
  downs: number;
  /** Past the bar: verified, and shown with the main listings. */
  listed: boolean;
}

export interface PickReview {
  id: string;
  stars: number;
  words: string;
  by: string;
  on: string;
}
export type PickWithReviews = Pick & { said: PickReview[]; points: number; underReview?: undefined };
export interface HeldPick { underReview: true; name: string }

export interface MyPicks {
  added: (Pick & { state: "waiting" | "live" | "removed" })[];
  points: number;
  liked: string[];
  downs: string[];
  reviews: { pick: string; id: string; stars: number; words: string; hidden: boolean }[];
}

export const REASONS = [
  { id: "wrong", label: "It's closed, or the details are wrong" },
  { id: "photo", label: "The photo isn't of this place, or isn't theirs" },
  { id: "person", label: "It shows me or someone I know" },
  { id: "rude", label: "It's rude or unsafe" },
  { id: "advert", label: "It's an advert or a fake" },
] as const;

export const MAX_PHOTO_BYTES = 150 * 1024;

/** What went wrong, by the database's short word for it. */
export const PROBLEMS: Record<string, string> = {
  "signed-out": "Please log in again.",
  text: "Check the words. Leave out links, email addresses and phone numbers.",
  photo: "One of those photos couldn't be used. Add two different ones.",
  "same-photo": "That photo is already on Yatranama. Use one you took yourself.",
  area: "That spot is outside the cities open so far. Check the pin, or try again when we open that city.",
  many: "That's the most for now. You can add three places a week.",
  trust: "Your first places need five likes between them before you add a fourth. Share them with people who have been there.",
  full: "We have a lot to check right now. Please try again in a few days.",
  gone: "This place isn't on Yatranama any more.",
  own: "You added this one, so others get to judge it.",
};

export const photoOf = (pick: { id: string }) => `/api/picks/photo?id=${pick.id}`;
export const secondPhotoOf = (pick: { id: string }) => `/api/picks/photo?id=${pick.id}&n=2`;
export const byLine = (pick: { by: string; own: boolean }) =>
  pick.own ? `Added by ${pick.by ? `${pick.by}, who` : "someone who"} runs it or works there` : `Added by ${pick.by || "a traveller"}`;

const plain = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** How alike two names are, 0 to 1. */
export function nameLikeness(a: string, b: string): number {
  const x = trigrams(plain(a));
  const y = trigrams(plain(b));
  let shared = 0;
  for (const piece of x) if (y.has(piece)) shared++;
  return (2 * shared) / (x.size + y.size);
}

/** The entry that is probably the same place: a similar name close by, or nearly the same name in the neighbourhood. */
export function sameAs<T extends { name: string; at: Coordinates }>(name: string, at: Coordinates, known: T[]): T | null {
  let best: { entry: T; likeness: number } | null = null;
  for (const entry of known) {
    const km = haversineDistanceKm(at, entry.at);
    if (km > 1.5) continue;
    const likeness = nameLikeness(name, entry.name);
    if (likeness >= (km <= 0.3 ? 0.5 : 0.8) && likeness > (best?.likeness ?? 0)) best = { entry, likeness };
  }
  return best?.entry ?? null;
}
