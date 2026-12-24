// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { World } from "@/lib/theme/worlds";
import type { WidePhotoName } from "./wide-photos";

/** A couplet: two half-lines. */
export type Couplet = readonly [string, string];

/**
 * One line for each side of the city, in its own temper.
 * Pages people open in a hurry (SOS, travel, nearby) have none, on purpose.
 */
export const WORLD_VERSE: Partial<Record<World, string>> = {
  heritage: "The walls are old, but they still rise when a guest walks in.",
  food: "Here even the spices wait their turn.",
  shopping: "A needle whispers for weeks so that one sleeve can speak.",
  parks: "The trees gossip all day. The benches keep the secrets.",
  river: "The Gomti carries the evening home in her lap.",
  culture: "The paintings stay quiet, so that you can hear them.",
  kids: "A kite is a small letter to the wind.",
  stay: "A lit window is a house saying: sit, you must be tired.",
  trip: "A trip is a thread. Pull it gently and the city follows.",
};

export interface HourVerse {
  /** First hour (0 to 23, Lucknow time) this verse belongs to. */
  from: number;
  verse: Couplet;
  /** What suits the hour, in plain words. */
  link: { href: string; label: string };
  /** The photo behind it, taken in the same light. */
  photo: WidePhotoName;
}

/** Every raga has its hour. So does every corner of Lucknow. */
export const HOUR_VERSES: readonly HourVerse[] = [
  { from: 5, verse: ["Morning comes in barefoot,", "so as not to wake the parks."], link: { href: "/explore/parks", label: "Parks for a morning walk" }, photo: "lohia" },
  { from: 9, verse: ["The old doors have been up for hours,", "waiting to say: after you."], link: { href: "/explore/heritage", label: "Monuments to see today" }, photo: "rumi" },
  { from: 13, verse: ["Noon shouts in the street.", "The old halls answer in a whisper."], link: { href: "/explore/culture", label: "Museums and indoor places" }, photo: "bara-imambara" },
  { from: 16, verse: ["The sun leaves like a Lucknow guest:", "at the door, with one more story."], link: { href: "/explore/riverfront_evening", label: "Evenings by the Gomti" }, photo: "lake-sunset" },
  { from: 19, verse: ["Night puts on her lamps, and every", "lane smells like an invitation."], link: { href: "/explore/food", label: "Where to eat tonight" }, photo: "la-martiniere" },
  { from: 23, verse: ["The city has closed its eyes,", "but never its door."], link: { href: "/plan", label: "Plan tomorrow" }, photo: "ambedkar" },
];

/** The verse for an hour; before dawn it is still last night's. */
export function verseForHour(hour: number): HourVerse {
  return HOUR_VERSES.findLast((v) => hour >= v.from) ?? HOUR_VERSES[HOUR_VERSES.length - 1];
}
