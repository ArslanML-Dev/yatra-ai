// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Place } from "@/types/place";
import { FOUNDER_FIFTY } from "@/lib/data/founder-fifty";
import { festivalDates, festivalsSoon } from "@/lib/data/festivals";

export const CHANNELS = ["Yatranama Lucknow", "Foodies", "Inbound", "School Trips"] as const;
export interface ChannelPost { channel: (typeof CHANNELS)[number]; words: string }

const WEEK = 7 * 86_400_000;
/** Weeks since Monday 4 January 2027; earlier days count as week 0. */
export const weekOf = (day: string) => Math.max(0, Math.floor((Date.parse(day) - Date.parse("2027-01-04")) / WEEK));
const SCHOOL = ["state-museum-lucknow", "bara-imambara", "la-martiniere", "british-residency", "husainabad-picture-gallery", "sikandar-bagh", "rumi-darwaza", "avadh-shilpgram"];

/** This week's four posts, from checked places only. WhatsApp has no way to post to a channel by itself, so Arslan pastes them from /dashboard. */
export function postsFor(day: string, places: Place[], site: string): ChannelPost[] {
  const byId = new Map(places.map((p) => [p.id, p]));
  const fifty = FOUNDER_FIFTY.flatMap((id) => byId.get(id) ?? []);
  const food = fifty.filter((p) => p.category === "food");
  const sights = fifty.filter((p) => p.category !== "food");
  const week = weekOf(day);
  const say = (p: Place, open: string) => `${open} ${p.name}. ${p.whyVisit} → ${site}/place/${p.id}`;
  const soon = festivalsSoon(day, 14, "lucknow")[0];
  const school = byId.get(SCHOOL[week % SCHOOL.length]);
  return [
    { channel: "Yatranama Lucknow", words: soon ? `Coming up: ${soon.name}, ${festivalDates(soon)}. ${soon.text} → ${site}/festivals` : say(sights[week % sights.length], "This week in Lucknow:") },
    { channel: "Foodies", words: say(food[week % food.length], "Found this:") },
    { channel: "Inbound", words: say(sights[(week + 7) % sights.length], "First time in India? Start with") },
    ...(school ? [{ channel: "School Trips" as const, words: say(school, "A good class trip:") }] : []),
  ];
}
